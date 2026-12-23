const orderLineId = "PO-104-L1";
const currency = "USD";

export const ledger = {
  id: "WH-AP-DEC",
  currency,
  order: {
    id: "PO-104",
    currency,
    lines: [{ id: orderLineId, item: "Shipping cartons · case of 25", quantity: 100, unitPriceMinor: 2500, taxBps: 0 }],
  },
  receipts: [
    { id: "GR-118", lines: [{ orderLineId, quantity: 40 }] },
    { id: "GR-129", lines: [{ orderLineId, quantity: 24 }] },
  ],
  priorInvoices: [
    { id: "INV-018", lines: [{ orderLineId, quantity: 32 }] },
  ],
  postings: [
    { id: "AP-021", invoiceId: "INV-021", amountMinor: 100_000 },
    { id: "AP-022", invoiceId: "INV-022", amountMinor: 80_000 },
  ],
};

export const examples = [
  { id: "over-allocation", name: "Ledger match with 8 units unsupported", invoiceId: "INV-021", quantity: 40, totalMinor: 100_000 },
  { id: "valid-partial", name: "Valid partial invoice", invoiceId: "INV-022", quantity: 32, totalMinor: 80_000 },
].map(({ id, name, invoiceId, quantity, totalMinor }) => ({
  id,
  name,
  invoice: {
    id: invoiceId,
    orderId: ledger.order.id,
    currency,
    totalMinor,
    lines: [{ orderLineId, quantity, unitPriceMinor: 2500, taxMinor: 0 }],
  },
}));

export const invoices = new Map(examples.map(({ invoice }) => [invoice.id, invoice]));
export const ledgers = new Map([[ledger.id, ledger]]);
