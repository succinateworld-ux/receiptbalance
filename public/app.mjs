import { revealAmount } from "./motion.mjs";

const byId = (id) => document.getElementById(id);
const sample = byId("sample");
const form = byId("request-form");
const button = byId("run");
const heroButton = byId("run-example");
const invoiceEditor = byId("invoice-json");
const ledgerEditor = byId("ledger-json");
const message = byId("message");
const announcement = byId("announcement");
const placeholder = byId("placeholder");
const result = byId("result");
const decision = byId("decision");

let data;
let original;

function pair(label, value) {
  const group = document.createElement("div");
  const name = document.createElement("dt");
  const detail = document.createElement("dd");
  name.textContent = label;
  detail.textContent = value;
  group.append(name, detail);
  return group;
}

function moneyText(amount, currency) {
  return new Intl.NumberFormat("en-US", { style: "currency", currency }).format(amount / 100);
}

function setPending(text, state = "ready") {
  decision.hidden = true;
  result.hidden = true;
  placeholder.hidden = false;
  placeholder.dataset.state = state;
  message.textContent = text;
  announcement.textContent = text;
}

function loadSelectedSample() {
  const example = data.examples.find((candidate) => candidate.id === sample.value);
  original = {
    payload: { invoice: example.invoice.id, ledger: data.ledger.id },
    invoiceText: JSON.stringify(example.invoice, null, 2),
    ledgerText: JSON.stringify(data.ledger, null, 2),
  };
  invoiceEditor.value = original.invoiceText;
  ledgerEditor.value = original.ledgerText;

  byId("sample-records").replaceChildren(
    pair("Invoice", example.invoice.id),
    pair("Invoice total", moneyText(example.invoice.totalMinor, example.invoice.currency)),
    pair("Purchase order", data.ledger.order.id),
    pair("Receiving reports", data.ledger.receipts.map((record) => record.id).join(", ")),
    pair("Earlier invoices", data.ledger.priorInvoices.map((record) => record.id).join(", ")),
  );
  setPending("Run this invoice to see what the delivery records support.");
}

function showLine(line, currency) {
  const article = document.createElement("article");
  const heading = document.createElement("h5");
  const header = document.createElement("div");
  const amount = document.createElement("strong");
  const counts = document.createElement("dl");
  const meter = document.createElement("div");
  const coverage = document.createElement("span");
  const coverageText = document.createElement("p");
  const references = document.createElement("p");
  const unsupported = line.billed - line.supported;

  heading.textContent = line.item || line.orderLineId;
  amount.textContent = moneyText(line.unsupportedMinor, currency) + " unsupported";
  amount.className = line.unsupportedMinor > 0 ? "line-warning" : "muted";
  header.className = "row-header";
  header.append(heading, amount);
  counts.className = "line-counts";
  counts.append(
    pair("Received", line.received),
    pair("Already billed", line.previouslyInvoiced),
    pair("Remaining", line.remaining),
    pair("Billed now", line.billed),
  );

  meter.className = "coverage-meter";
  meter.setAttribute("aria-hidden", "true");
  coverage.style.width = (100 * line.supported / line.billed) + "%";
  meter.append(coverage);
  coverageText.className = "coverage-label";
  coverageText.textContent = line.supported + " of " + line.billed + " billed units supported" +
    (unsupported > 0 ? " · " + unsupported + " to review" : "");

  references.className = "record-refs";
  const ids = [line.orderLineId, ...line.receiptIds, ...line.priorInvoiceIds];
  references.textContent = ids.join(" · ");
  article.append(header, counts, meter, coverageText, references);
  return article;
}

function showResult(output) {
  const formatter = new Intl.NumberFormat("en-US", { style: "currency", currency: output.currency });
  const money = (amount) => formatter.format(amount / 100);
  const verdict = output.reconciled ? "Matched" : "Review required";
  result.dataset.decision = output.decision;
  decision.dataset.decision = output.decision;
  decision.textContent = verdict;
  revealAmount(byId("unsupported"), output.unsupportedMinor, money);
  byId("invoice-ref").textContent = output.invoiceId;
  byId("amounts").replaceChildren(
    pair("Invoiced", money(output.invoicedMinor)),
    pair("Posted", money(output.postedMinor)),
    pair("Supported", money(output.supportedMinor)),
    pair("Ledger difference", money(output.ledgerDifferenceMinor)),
  );
  byId("evidence-rows").replaceChildren(...output.lines.map((line) => showLine(line, output.currency)));
  byId("exceptions").replaceChildren(...output.exceptions.map((exception) => {
    const item = document.createElement("li");
    item.textContent = exception.message;
    return item;
  }));
  byId("findings").hidden = output.exceptions.length === 0;
  byId("response-json").textContent = JSON.stringify(output, null, 2);
  placeholder.hidden = true;
  decision.hidden = false;
  result.hidden = false;
  announcement.textContent = verdict + ". " + money(output.unsupportedMinor) + " unsupported.";
  if (window.matchMedia("(max-width: 740px)").matches) {
    const editorMotion = invoiceEditor.closest("details").getAnimations({ subtree: true });
    Promise.allSettled(editorMotion.map((animation) => animation.finished)).then(() => {
      requestAnimationFrame(() => {
        if (!result.hidden) byId("reconciliation").scrollIntoView({ block: "start" });
      });
    });
  }
}

function setBusy(busy) {
  button.disabled = busy;
  heroButton.disabled = busy;
  sample.disabled = busy;
  byId("run-label").textContent = busy ? "Checking invoice…" : "Run reconciliation";
  form.setAttribute("aria-busy", busy.toString());
}

async function init() {
  try {
    const response = await fetch("/samples");
    if (!response.ok) throw new Error("Sample records could not be loaded.");
    data = await response.json();
    sample.replaceChildren(...data.examples.map((example) => new Option(example.name, example.id)));
    loadSelectedSample();
    setBusy(false);
  } catch (error) {
    setPending(error.message, "error");
  }
}

sample.addEventListener("change", loadSelectedSample);
form.addEventListener("input", (event) => {
  if ((event.target === invoiceEditor || event.target === ledgerEditor) && !button.disabled) {
    setPending("Run the check to review your edited documents.");
  }
});

heroButton.addEventListener("click", () => {
  sample.value = data.examples[0].id;
  loadSelectedSample();
  byId("workspace-heading").focus({ preventScroll: true });
  byId("workspace").scrollIntoView({ block: "start" });
  form.requestSubmit();
});

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!original || button.disabled) return;
  setBusy(true);
  setPending("Comparing invoice lines, receipts and earlier bills…", "busy");
  const payload = {
    invoice: invoiceEditor.value === original.invoiceText ? original.payload.invoice : invoiceEditor.value,
    ledger: ledgerEditor.value === original.ledgerText ? original.payload.ledger : ledgerEditor.value,
  };
  invoiceEditor.readOnly = true;
  ledgerEditor.readOnly = true;

  try {
    const response = await fetch("/reconcile", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const output = await response.json();
    if (!response.ok) throw new Error(output.error);
    showResult(output);
  } catch (error) {
    setPending(error.message, "error");
  } finally {
    invoiceEditor.readOnly = false;
    ledgerEditor.readOnly = false;
    setBusy(false);
  }
});

init();
