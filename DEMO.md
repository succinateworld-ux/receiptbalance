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

## Official video cut, 2:15–2:30

Extend with a verified Telegraph MCP testnet request and its accounting or delivery evidence, then show how a reviewer can modify a synthetic input and reproduce a different result. Keep the local replay and live proof clearly labeled. Record this section once the testnet interaction exists. Voice-over can be recorded from this outline.
