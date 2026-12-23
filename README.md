# ReceiptBalance

ReceiptBalance reconciles an invoice against the purchase order, goods receipts, quantities already allocated to earlier invoices, and the current ledger posting. It tells an accounts payable reviewer which line needs evidence and how much of the bill is unsupported.

In the included synthetic case, the invoice and posting both show $1,000. The warehouse received 64 cases and a prior invoice allocated 32. The next invoice bills 40 cases at $25 each. The evidence supports 32 of those cases and flags $200 for review. The 32-case control invoice clears.

## Run it

Use Node.js 24 or later. The app has no package dependencies.

```powershell
npm.cmd start
```

Open http://127.0.0.1:4316 and run the reconciliation. The test documents can be edited in the form. The browser calls the same provider endpoint used by the miner template.

```powershell
npm.cmd test
npm.cmd run replay
Invoke-RestMethod 'http://127.0.0.1:4316/reconcile?invoice=INV-021&ledger=WH-AP-DEC'
```

## Provider contract

The canonical Telegraph Intent is `INVOICE_LEDGER_RECONCILE_GENERAL`. The request has two strings, `invoice` and `ledger`. Send the sample identifiers or serialize both documents as JSON strings. For new or longer input, POST the two strings in a JSON object to `/reconcile`. GET with the same query keys is available for short references and Telegraph's manifest.

`GET /samples` exposes the complete authored synthetic fixtures. An invoice has a currency, declared amount, purchase-order ID and lines keyed by order line. The ledger document supplies the order, receipts, earlier invoice allocations to the same order lines, and current posting records. Each receipt and previous invoice ID must occur once in its list. Use USD, EUR or NGN, whole-unit quantities, integer currency minor units, and order tax rates in basis points. Clear currency and document associations are required.

The response exposes `reconciled`, `discrepancy` and `explanation`. A reconciliation passes when invoice, purchase order, delivery and prior allocation, and the ledger posting all agree. The numeric discrepancy is the unsupported invoice amount when that amount is positive, otherwise the signed invoice-minus-posting difference. The response also includes both values individually, along with source document IDs and exceptions.

The service checks the completeness and arithmetic of the supplied records. Its result relies on the caller to provide a complete and authorized ledger snapshot for the order, including earlier allocations. It uses line tax rounding and one posting per invoice. Multi-PO invoices, credits, fees, currency conversion, and automatic payment execution are outside this release. The public sample IDs are synthetic. Use synthetic or appropriately authorized input in the testnet and in recordings.

## Hackathon integration

- [Part 2 rules](https://anjoman.ai/dashboard/hackathon/season-2/part-2/rules) and [Mission 16](https://anjoman.ai/dashboard/hackathon/season-2/part-2/missions/business-commerce)
- [Live Intent schema](https://devnode.telegraphprotocol.com/engine/v1/intents/INVOICE_LEDGER_RECONCILE_GENERAL)
- [Miner YAML guide](https://anjoman.ai/docs/miners/yaml-config) and [registration](https://anjoman.ai/docs/miners/miner-registration)
- [Telegraph MCP setup](https://anjoman.ai/docs/using/mcp-server)

The sample manifest needs a reachable HTTPS provider URL before Telegraph registration. The local replay tests the request and response contract against synthetic evidence. Hosted availability, node approval and a mission-related Sepolia MCP request and receipt are pending. The demo outline is in [DEMO.md](DEMO.md) and the event research is in [RECON.md](RECON.md).
