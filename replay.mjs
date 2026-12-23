import assert from "node:assert/strict";
import { handleInput } from "./server.mjs";

const control = handleInput({ invoice: "INV-022", ledger: "WH-AP-DEC" });
const exception = handleInput({ invoice: "INV-021", ledger: "WH-AP-DEC" });

assert.equal(control.reconciled, true);
assert.equal(exception.reconciled, false);
assert.equal(exception.ledgerDifferenceMinor, 0);
assert.equal(exception.unsupportedMinor, 20_000);

for (const result of [exception, control]) {
  const {
    invoiceId, decision, ledgerDifferenceMinor, unsupportedMinor, currency, lines, explanation,
  } = result;
  console.log(JSON.stringify({ invoiceId, decision, currency, ledgerDifferenceMinor, unsupportedMinor, lines, explanation }, null, 2));
}
