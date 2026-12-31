# ReceiptBalance demo

## 0:00–0:13 · Amina's invoice

Amina handles accounts payable for a small distributor. This $1,000 supplier invoice matches the ledger exactly. Is there delivery evidence for everything it bills?

Show the synthetic invoice and its $1,000 ledger posting side by side.

## 0:13–0:28 · The before

The order covers 100 cases of cartons. The warehouse received 64 across two deliveries. An earlier invoice already used 32 of those delivered cases. Amina needs to check how many remain before she clears the current invoice for review.

Show the purchase order, both receipts and the prior invoice reference.

## 0:28–0:43 · Run the check

Amina runs ReceiptBalance on the current invoice and ledger reference. The provider matches records by purchase-order line and applies the previous allocation before checking the new invoice.

Show one click and the canonical request fields, `invoice` and `ledger`.

## 0:43–1:11 · The exception

Show the $200 hold. Forty cases were billed and 32 had supporting delivery evidence. The result traces the gap to the current invoice line, the two receiving records and the earlier invoice. The ledger difference stays at $0. Run the control invoice for 32 cases to show a valid partial shipment clears.

## 1:11–1:30 · Close

Amina can send the exact line and amount back for review. Show the replay command and the response fields that an agent can read.

## Submission recording

| Time | What to show |
| --- | --- |
| 0:00–0:15 | Introduce Amina and the $1,000 invoice with a $1,000 ledger posting. Start on the live workbench. |
| 0:15–0:55 | Click **Run invoice demo**. Let the $200 amount settle, then point to the $0 ledger difference and the remaining 32 of 40 billed cases. Show the source IDs. |
| 0:55–1:25 | Run the valid partial invoice. Then open **Edit test documents** and change one synthetic prior allocation to show a reviewer can reproduce a different result. |
| 1:25–2:05 | Show an actual supported-client Telegraph MCP request on Sepolia. Show its request, result, client version, and sanitized delivery or accounting reference. Record this segment after it can be verified. |
| 2:05–2:25 | Close with the reusable provider contract, reproduction command, and the limitation that the caller supplies the ledger snapshot. |

Use the pre-seeded local data for the invoice walkthrough. Keep the local engine output and the verified testnet interaction labeled on screen. [Submission draft](SUBMISSION.md)
