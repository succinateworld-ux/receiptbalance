const byId = (id) => document.getElementById(id);
const sample = byId("sample");
const form = byId("request-form");
const button = byId("run");
const invoiceEditor = byId("invoice-json");
const ledgerEditor = byId("ledger-json");
const message = byId("message");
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

function displayMoney(amount, currency) {
  return new Intl.NumberFormat("en-US", { style: "currency", currency }).format(amount / 100);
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
    pair("Invoice", example.invoice.id + " · " + displayMoney(example.invoice.totalMinor, example.invoice.currency)),
    pair("Purchase order", data.ledger.order.id),
    pair("Receiving reports", data.ledger.receipts.map((record) => record.id).join(", ")),
    pair("Earlier invoice", data.ledger.priorInvoices.map((record) => record.id).join(", ")),
  );
  clearResult();
  message.textContent = "Run the check to see the available quantity.";
}

function clearResult() {
  decision.hidden = true;
  result.hidden = true;
  message.hidden = false;
  message.classList.remove("error");
}

function showLine(line, currency) {
  const article = document.createElement("article");
  const heading = document.createElement("h4");
  const header = document.createElement("div");
  const amount = document.createElement("strong");
  const counts = document.createElement("dl");
  const references = document.createElement("p");

  heading.textContent = line.item || line.orderLineId;
  amount.textContent = displayMoney(line.unsupportedMinor, currency);
  header.className = "row-header";
  header.append(heading, amount);
  counts.className = "line-counts";
  counts.append(
    pair("Received", line.received),
    pair("Already billed", line.previouslyInvoiced),
    pair("Remaining", line.remaining),
    pair("Billed now", line.billed),
  );
  references.className = "record-refs";
  const ids = [line.orderLineId, ...line.receiptIds, ...line.priorInvoiceIds];
  references.textContent = ids.join(" · ");
  article.append(header, counts, references);
  return article;
}

function showResult(output) {
  const money = (amount) => displayMoney(amount, output.currency);
  result.dataset.decision = output.decision;
  decision.dataset.decision = output.decision;
  decision.textContent = output.reconciled ? "Matched" : "Review required";
  byId("unsupported").textContent = money(output.unsupportedMinor);
  byId("invoice-ref").textContent = output.invoiceId;
  byId("amounts").replaceChildren(
    pair("Invoiced", money(output.invoicedMinor)),
    pair("Posted", money(output.postedMinor)),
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
  message.hidden = true;
  decision.hidden = false;
  result.hidden = false;
}

async function init() {
  try {
    const response = await fetch("/samples");
    if (!response.ok) throw new Error("Sample records could not be loaded.");
    data = await response.json();
    for (const example of data.examples) {
      sample.add(new Option(example.name, example.id));
    }
    sample.disabled = false;
    button.disabled = false;
    loadSelectedSample();
  } catch (error) {
    message.textContent = error.message;
    message.classList.add("error");
  }
}

sample.addEventListener("change", loadSelectedSample);
form.addEventListener("submit", async (event) => {
  event.preventDefault();
  button.disabled = true;
  sample.disabled = true;
  clearResult();
  message.textContent = "Comparing the invoice, receipts and earlier postings…";
  const payload = {
    invoice: invoiceEditor.value === original.invoiceText ? original.payload.invoice : invoiceEditor.value,
    ledger: ledgerEditor.value === original.ledgerText ? original.payload.ledger : ledgerEditor.value,
  };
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
    message.textContent = error.message;
    message.classList.add("error");
  } finally {
    button.disabled = false;
    sample.disabled = false;
  }
});

init();
