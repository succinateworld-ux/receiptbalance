const supportedCurrencies = new Set(["USD", "EUR", "NGN"]);
const maxLines = 50;
const maxQuantity = 100_000;
const maxUnitPriceMinor = 1_000_000;
const maxAmountMinor = 10_000_000_000_000;

export class RequestError extends Error {
  constructor(message, status = 422) {
    super(message);
    this.status = status;
  }
}

export function requireObject(value, label) {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw new RequestError(label + " must be a JSON object.");
  }
  return value;
}

function requireId(value, label) {
  if (typeof value !== "string" || !/^[A-Za-z0-9][A-Za-z0-9._-]{0,63}$/.test(value)) {
    throw new RequestError(label + " must be an identifier of 1–64 letters, numbers, dots, underscores or hyphens.");
  }
}

function integer(value, min, max, label) {
  if (!Number.isSafeInteger(value) || value < min || value > max) {
    throw new RequestError(label + " must be a whole number from " + min + " through " + max + ".");
  }
}

function uniqueRows(value, key, label, minimum = 0) {
  if (!Array.isArray(value) || value.length < minimum || value.length > maxLines) {
    throw new RequestError(label + " must contain " + minimum + "–" + maxLines + " records.");
  }

  const rows = new Map();
  for (const row of value) {
    requireObject(row, label + " record");
    requireId(row[key], label + "." + key);
    if (rows.has(row[key])) {
      throw new RequestError(label + " repeats " + row[key] + ".");
    }
    rows.set(row[key], row);
  }
  return rows;
}

function indexAllocations(documents, orderLines, label, currentInvoiceId) {
  const byOrderLine = new Map();

  for (const doc of uniqueRows(documents, "id", label).values()) {
    if (doc.id === currentInvoiceId) {
      throw new RequestError("The current invoice appears in its own prior allocations.");
    }

    for (const line of uniqueRows(doc.lines, "orderLineId", label + " " + doc.id, 1).values()) {
      if (!orderLines.has(line.orderLineId)) {
        throw new RequestError(label + " " + doc.id + " references an unknown purchase-order line.");
      }
      integer(line.quantity, 1, maxQuantity, label + " quantity");

      const totals = byOrderLine.get(line.orderLineId) ?? { quantity: 0, ids: [] };
      totals.quantity += line.quantity;
      totals.ids.push(doc.id);
      byOrderLine.set(line.orderLineId, totals);
    }
  }

  return byOrderLine;
}

function centsAtRate(netMinor, basisPoints) {
  return Math.floor((netMinor * basisPoints + 5000) / 10_000);
}

function formatMinor(value, currency) {
  return new Intl.NumberFormat("en", {
    style: "currency",
    currency,
    currencyDisplay: "code",
  }).format(value / 100);
}

export function reconcile(invoice, ledger) {
  requireObject(invoice, "invoice");
  requireObject(ledger, "ledger");
  const order = requireObject(ledger.order, "ledger.order");
  requireId(invoice.id, "invoice.id");
  requireId(invoice.orderId, "invoice.orderId");
  requireId(ledger.id, "ledger.id");
  requireId(order.id, "ledger.order.id");
  integer(invoice.totalMinor, 0, maxAmountMinor, "invoice.totalMinor");

  if (!supportedCurrencies.has(invoice.currency) || invoice.currency !== ledger.currency || invoice.currency !== order.currency) {
    throw new RequestError("Invoice, ledger and purchase order must use the same supported currency (USD, EUR or NGN).");
  }
  if (invoice.orderId !== order.id) {
    throw new RequestError("The invoice refers to a different purchase order.");
  }

  const orderLines = uniqueRows(order.lines, "id", "purchase-order lines", 1);
  for (const line of orderLines.values()) {
    integer(line.quantity, 1, maxQuantity, "ordered quantity");
    integer(line.unitPriceMinor, 0, maxUnitPriceMinor, "approved unit price");
    integer(line.taxBps, 0, 10_000, "approved tax rate");
  }

  const received = indexAllocations(ledger.receipts, orderLines, "receipts");
  const prior = indexAllocations(ledger.priorInvoices, orderLines, "prior invoices", invoice.id);
  const exceptions = [];
  const lines = [];
  let lineTotalMinor = 0;
  let supportedMinor = 0;

  for (const line of uniqueRows(invoice.lines, "orderLineId", "invoice lines", 1).values()) {
    integer(line.quantity, 1, maxQuantity, "billed quantity");
    integer(line.unitPriceMinor, 0, maxUnitPriceMinor, "billed unit price");
    integer(line.taxMinor, 0, maxQuantity * maxUnitPriceMinor, "billed line tax");

    const orderLine = orderLines.get(line.orderLineId);
    const netMinor = line.quantity * line.unitPriceMinor;
    const billedMinor = netMinor + line.taxMinor;
    lineTotalMinor += billedMinor;

    if (!orderLine) {
      exceptions.push({
        code: "UNKNOWN_ORDER_LINE",
        orderLineId: line.orderLineId,
        message: "The invoice line has no matching purchase-order line.",
      });
      lines.push({
        orderLineId: line.orderLineId,
        ordered: 0, received: 0, previouslyInvoiced: 0, remaining: 0,
        billed: line.quantity, supported: 0, receiptIds: [], priorInvoiceIds: [],
        unsupportedMinor: billedMinor,
      });
      continue;
    }

    const receipts = received.get(line.orderLineId) ?? { quantity: 0, ids: [] };
    const history = prior.get(line.orderLineId) ?? { quantity: 0, ids: [] };
    const receivedOnOrder = Math.min(orderLine.quantity, receipts.quantity);
    const remaining = Math.max(0, receivedOnOrder - history.quantity);

    if (history.quantity > receivedOnOrder) {
      exceptions.push({
        code: "PRIOR_ALLOCATION_EXCEEDS_RECEIPTS",
        orderLineId: line.orderLineId,
        message: "Earlier invoices already exceed the received quantity within this order.",
      });
    }
    if (line.quantity > remaining) {
      exceptions.push({
        code: "INSUFFICIENT_UNBILLED_RECEIPTS",
        orderLineId: line.orderLineId,
        expected: remaining,
        actual: line.quantity,
        message: (line.quantity - remaining) + " billed units exceed the unbilled received quantity.",
      });
    }
    if (line.unitPriceMinor !== orderLine.unitPriceMinor) {
      exceptions.push({
        code: "UNIT_PRICE_MISMATCH",
        orderLineId: line.orderLineId,
        message: "The billed unit price differs from the purchase order.",
      });
    }
    if (line.taxMinor !== centsAtRate(netMinor, orderLine.taxBps)) {
      exceptions.push({
        code: "LINE_TAX_MISMATCH",
        orderLineId: line.orderLineId,
        message: "The billed tax differs from the purchase-order rate applied to the billed line.",
      });
    }

    const supported = Math.min(remaining, line.quantity);
    const supportedNetMinor = supported * Math.min(line.unitPriceMinor, orderLine.unitPriceMinor);
    const supportedLineMinor = supportedNetMinor + Math.min(line.taxMinor, centsAtRate(supportedNetMinor, orderLine.taxBps));
    supportedMinor += supportedLineMinor;
    lines.push({
      orderLineId: line.orderLineId,
      item: typeof orderLine.item === "string" ? orderLine.item.slice(0, 120) : undefined,
      ordered: orderLine.quantity,
      received: receipts.quantity,
      previouslyInvoiced: history.quantity,
      remaining,
      billed: line.quantity,
      supported,
      receiptIds: receipts.ids,
      priorInvoiceIds: history.ids,
      unsupportedMinor: billedMinor - supportedLineMinor,
    });
  }

  if (lineTotalMinor !== invoice.totalMinor) {
    exceptions.push({ code: "INVOICE_TOTAL_MISMATCH", message: "The invoice header total differs from its line totals." });
  }

  const postings = [];
  for (const posting of uniqueRows(ledger.postings, "id", "ledger postings").values()) {
    requireId(posting.invoiceId, "posting invoice identifier");
    integer(posting.amountMinor, 0, maxAmountMinor, "posted amount");
    if (posting.invoiceId === invoice.id) {
      postings.push(posting);
    }
  }

  const postedMinor = postings.reduce((total, posting) => total + posting.amountMinor, 0);
  if (postedMinor > maxAmountMinor) {
    throw new RequestError("The combined posted amount exceeds the supported range.");
  }
  if (postings.length !== 1) {
    exceptions.push({
      code: postings.length === 0 ? "POSTING_MISSING" : "REPEATED_POSTING",
      message: "Expected one current ledger posting and found " + postings.length + ".",
    });
  }

  const ledgerDifferenceMinor = invoice.totalMinor - postedMinor;
  if (postings.length && ledgerDifferenceMinor !== 0) {
    exceptions.push({ code: "LEDGER_TOTAL_MISMATCH", message: "The invoice total differs from its current ledger posting." });
  }

  const unsupportedMinor = Math.max(0, invoice.totalMinor - supportedMinor, lineTotalMinor - supportedMinor);
  const reconciled = exceptions.length === 0;
  const discrepancyMinor = unsupportedMinor || ledgerDifferenceMinor;
  const ledgerSummary = postings.length ? "Ledger difference " + formatMinor(ledgerDifferenceMinor, invoice.currency) + "." : "Ledger posting missing.";
  const explanation = [
    ledgerSummary,
    "Unsupported on current evidence " + formatMinor(unsupportedMinor, invoice.currency) + ".",
    ...exceptions.map((entry) => (entry.orderLineId ? entry.orderLineId + " · " : "") + entry.message),
  ].join(" ");

  return {
    reconciled,
    discrepancy: discrepancyMinor / 100,
    explanation,
    decision: reconciled ? "matched" : "review",
    currency: invoice.currency,
    invoiceId: invoice.id,
    ledgerId: ledger.id,
    purchaseOrderId: order.id,
    invoicedMinor: invoice.totalMinor,
    postedMinor,
    ledgerDifferenceMinor,
    supportedMinor,
    unsupportedMinor,
    postingIds: postings.map((posting) => posting.id),
    lines,
    exceptions,
  };
}
