# ReceiptBalance submission draft

[Live app](https://receiptbalance.whimsicalcornbread2.chatgpt.site) · [Public GitHub repository](https://github.com/succinateworld-ux/receiptbalance) · [Hosted miner YAML](https://receiptbalance.whimsicalcornbread2.chatgpt.site/miner.yaml)

Telegraph Season II Part 2 · Miners / Providers · Mission 16, Business & Commerce. [Mission brief](https://anjoman.ai/dashboard/hackathon/season-2/part-2/missions/business-commerce)

## Deadline to work against

Use **January 2, 2027 at 00:59 WAT** (January 1 at 23:59 UTC) as the submission cutoff. Telegraph's Part 2 overview and timeline now show January 10 at 23:59 UTC, which is January 11 at 00:59 WAT. The written rules still list the earlier cutoff. Aim to submit by **January 2 at 00:29 WAT** to leave 30 minutes of buffer. [Written rules](https://anjoman.ai/dashboard/hackathon/season-2/part-2/rules) · [Official timeline](https://anjoman.ai/dashboard/hackathon/season-2/part-2/timeline)

## Entry text

### Project name

ReceiptBalance

### One-line pitch

ReceiptBalance catches charges unsupported by deliveries, even when the invoice and ledger balance.

### Description

Accounts payable teams can post a matching invoice while a supplier bills units already allocated to an earlier invoice. ReceiptBalance checks each current invoice line against the approved purchase order, the goods received, earlier invoice allocations, and the ledger posting. In the synthetic demo, the warehouse received 64 cases and an earlier invoice used 32. The current invoice bills 40 cases at $25 each. ReceiptBalance flags the eight unsupported cases for human review and shows the purchase-order line and receiving documents behind the $200 finding.

### Telegraph integration

ReceiptBalance implements the `INVOICE_LEDGER_RECONCILE_GENERAL` provider contract. An agent can send the `invoice` and `ledger` strings and read the `reconciled`, `discrepancy`, and `explanation` fields. The same response includes line-level delivery evidence and ledger totals. The contribution is one reconciliation provider. [Intent schema](https://devnode.telegraphprotocol.com/engine/v1/intents/INVOICE_LEDGER_RECONCILE_GENERAL)

## Evidence from the local build

The working demo uses synthetic records and the actual reconciliation engine. The December 31 check passed all **11 automated tests** and **five Chrome rehearsals at 1440 × 930**. Each rehearsal ran the unsupported case and the valid control. [Result screenshot](docs/receiptbalance-reconciliation.jpg) · [Reproduction steps](README.md)

| Fixture | Invoiced | Posted | Supported | Unsupported |
| --- | ---: | ---: | ---: | ---: |
| `INV-021` · review required | $1,000 | $1,000 | $800 | $200 |
| `INV-022` · matched | $800 | $800 | $800 | $0 |

For `INV-021`, the ledger difference is $0. The opening demo calculation is 64 received minus 32 already invoiced, leaving 32 available. Eight of the 40 new cases lack delivery support. The evidence points to `PO-104-L1`, receiving reports `GR-118` and `GR-129`, and earlier invoice `INV-018`.

The app's in-window work began at `a2e3d7e` on December 23, 2026 with the event brief and demo script. The first provider implementation followed in `9c0ab5c` that same day. The cartoon interface used in the rehearsal is local commit `743887b`. The public GitHub history preserves development dates using GitHub no-reply author addresses. The engine, interface, and fixture records were built for this entry with AI assistance. Font and illustration credits are in the README.

## Before submission

| Requirement | Status |
| --- | --- |
| Hosted HTTPS endpoint and run instructions | The [public app](https://receiptbalance.whimsicalcornbread2.chatgpt.site) and [health endpoint](https://receiptbalance.whimsicalcornbread2.chatgpt.site/health) are live. Anonymous GET and POST checks returned the $200 exception and matched control. The [hosted miner YAML](https://receiptbalance.whimsicalcornbread2.chatgpt.site/miner.yaml) points to the public hostname. |
| Registered provider and service identity | Pending Anjoman registration. Record the reachable endpoint, service version, miner ID, registration status, license terms, serving limits, and measured availability. |
| Meaningful Telegraph MCP request and actual result | Pending. Through a supported MCP client on Sepolia, run a mission-related synthetic reconciliation. Record the client version, exact sanitized request, actual response, UTC time, network, and supported delivery or accounting reference. |
| 2–5 minute demo or accessible equivalent | Opening story and local proof are prepared. Record the network evidence once a verified testnet request exists. [Recording outline](DEMO.md) |
| Official entry and public links | The form requires Anjoman sign-in. Add entrant details, choose consent options, and verify every shared link before submitting. [Official form](https://anjoman.ai/dashboard/submit) |

Judges first apply the quality thresholds and then count distinct qualifying providers. Our focus is making this one contribution independently reproducible with a working endpoint, a clear control, and auditable Telegraph evidence. [Judging rules](https://anjoman.ai/dashboard/hackathon/season-2/part-2/rules)
