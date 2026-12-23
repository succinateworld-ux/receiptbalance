import assert from "node:assert/strict";
import { once } from "node:events";
import test from "node:test";
import { examples, ledger } from "./fixtures.mjs";
import { reconcile } from "./reconcile.mjs";
import { createApplication, handleInput } from "./server.mjs";

function sample(index = 0) {
  return { input: structuredClone(examples[index].invoice), book: structuredClone(ledger) };
}

test("cumulative receipts catch the $200 exception hidden by a balanced posting", () => {
  const result = handleInput({ invoice: "INV-021", ledger: "WH-AP-DEC" });
  assert.equal(result.reconciled, false);
  assert.equal(result.ledgerDifferenceMinor, 0);
  assert.equal(result.discrepancy, 200);
  assert.equal(result.lines[0].remaining, 32);
  assert.deepEqual(result.lines[0].priorInvoiceIds, ["INV-018"]);
  assert.deepEqual(result.lines[0].receiptIds, ["GR-118", "GR-129"]);
});

test("an invoice for just the available units clears", () => {
  const result = handleInput({ invoice: "INV-022", ledger: "WH-AP-DEC" });
  assert.equal(result.reconciled, true);
  assert.equal(result.discrepancy, 0);
  assert.deepEqual(result.exceptions, []);
});

test("an unseen prior allocation changes the result through the two-string contract", () => {
  const { input, book } = sample();
  book.priorInvoices[0].lines[0].quantity = 24;
  const result = handleInput({ invoice: JSON.stringify(input), ledger: JSON.stringify(book) });
  assert.equal(result.reconciled, true);
  assert.equal(result.lines[0].remaining, 40);
});

test("quantity left on another purchase-order line cannot cover the billed line", () => {
  const { input, book } = sample();
  const otherLine = structuredClone(book.order.lines[0]);
  otherLine.id = "PO-104-L2";
  book.order.lines.push(otherLine);
  book.receipts[0].lines.push({ orderLineId: otherLine.id, quantity: 100 });
  assert.equal(reconcile(input, book).unsupportedMinor, 20_000);
});

test("the order quantity caps receipts and previous over-allocation is flagged", () => {
  const { input, book } = sample();
  book.order.lines[0].quantity = 30;
  const result = reconcile(input, book);
  assert.equal(result.lines[0].remaining, 0);
  assert.equal(result.unsupportedMinor, 100_000);
  assert.equal(result.exceptions[0].code, "PRIOR_ALLOCATION_EXCEEDS_RECEIPTS");
});

test("tax rounds to integer cents for the verified quantity", () => {
  const { input, book } = sample();
  const invoiceLine = input.lines[0];
  invoiceLine.unitPriceMinor = 125;
  book.order.lines[0].unitPriceMinor = 125;
  book.order.lines[0].taxBps = 825;
  invoiceLine.taxMinor = 413;
  input.totalMinor = 5_413;
  book.postings[0].amountMinor = 5_413;
  const result = reconcile(input, book);
  assert.equal(result.supportedMinor, 4_330);
  assert.equal(result.unsupportedMinor, 1_083);
  assert.equal(result.exceptions.some((item) => item.code === "LINE_TAX_MISMATCH"), false);
});

test("a ledger discrepancy is shown separately from delivery support", () => {
  const { input, book } = sample(1);
  book.postings[1].amountMinor = 77_500;
  const result = reconcile(input, book);
  assert.equal(result.reconciled, false);
  assert.equal(result.unsupportedMinor, 0);
  assert.equal(result.discrepancy, 25);
  assert.equal(result.exceptions[0].code, "LEDGER_TOTAL_MISMATCH");
});

test("repeated ledger postings are not accepted as a match", () => {
  const { input, book } = sample(1);
  book.postings[1].amountMinor /= 2;
  book.postings.push({ ...book.postings[1], id: "AP-022-B" });
  const result = reconcile(input, book);
  assert.equal(result.reconciled, false);
  assert.equal(result.ledgerDifferenceMinor, 0);
  assert.equal(result.exceptions[0].code, "REPEATED_POSTING");
});

test("records for a different currency or invoice history fail clearly", () => {
  const { input, book } = sample();
  assert.throws(() => reconcile({ ...input, currency: "NGN" }, book), /same supported currency/);
  book.priorInvoices[0].id = input.id;
  assert.throws(() => reconcile(input, book), /own prior allocations/);
});

test("duplicate receipt identifiers cannot inflate the receiving evidence", () => {
  const { input, book } = sample();
  book.receipts.push(book.receipts[0]);
  assert.throws(() => reconcile(input, book), /repeats GR-118/);
});

test("HTTP entry points serve the reviewer screen and canonical requests", async (context) => {
  const server = createApplication().listen(0, "127.0.0.1");
  context.after(() => new Promise((resolve) => server.close(resolve)));
  await once(server, "listening");
  const base = "http://127.0.0.1:" + server.address().port;

  const page = await fetch(base);
  assert.equal(page.status, 200);
  assert.match(await page.text(), /Run reconciliation/);
  assert.equal((await fetch(base + "/app.mjs")).status, 200);
  assert.equal((await fetch(base + "/styles.css")).status, 200);

  const request = { invoice: "INV-021", ledger: "WH-AP-DEC" };
  const query = await fetch(base + "/reconcile?" + new URLSearchParams(request));
  assert.equal(query.status, 200);
  assert.equal((await query.json()).discrepancy, 200);

  const post = (body) => fetch(base + "/reconcile", {
    method: "POST", headers: { "Content-Type": "application/json" }, body,
  });
  const postResponse = await post(JSON.stringify(request));
  assert.equal(postResponse.status, 200);
  assert.equal((await postResponse.json()).unsupportedMinor, 20_000);
  const unknown = await post(JSON.stringify({ ...request, ledger: "OTHER" }));
  assert.equal(unknown.status, 404);
  assert.match((await unknown.json()).error, /Unknown ledger reference/);
  assert.equal((await post("{")).status, 400);
  assert.equal((await post("x".repeat(129 * 1024))).status, 413);
});
