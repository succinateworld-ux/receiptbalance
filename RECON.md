# Telegraph Season II Part 2

**December 31 update.** The official Part 2 timeline and overview now list January 10, 2027 at 23:59 UTC (January 11 at 00:59 WAT). The written rules still specify January 1 at 23:59 UTC (January 2 at 00:59 WAT). Plan against the earlier cutoff. The December 23 figures below preserve the original project planning context. [Timeline](https://anjoman.ai/dashboard/hackathon/season-2/part-2/timeline) · [Written rules](https://anjoman.ai/dashboard/hackathon/season-2/part-2/rules)

Researched on December 23, 2026. Times below use West Africa Time (WAT) unless labeled otherwise.

| Item | Verified event detail |
| --- | --- |
| Discovery | HackList's indexed X feed reported the PWR challenge. PWR restricts entry to a fixed list of jurisdictions. HackList's own site listed Telegraph Part 2, which the organizer confirms is online and open for contributions. |
| Build and submission window | December 17, 2026 at 01:00 through January 2, 2027 at 00:59. At 16:29 on December 23, about 6 days 15 hours had elapsed and about 9 days 8 hours remained. |
| Prize allocation | $3,000 in this round. Miners / Providers six awards of $250. Evaluator Adapters three awards of $250. Evaluation Pool Material three awards of $200. The rules also list one separate $150 award. Separate GitHub bounties have their own terms. |
| Entry | Individuals and teams can participate. New work or a substantive improvement made in Part 2 qualifies. Reuse is permitted with rights and attribution. Check personal and payout eligibility in the entrant's account before accepting terms. |
| Judge process | Independent technical review, then ranking by the number of distinct qualified contributions. Reviewers use unseen inputs. Provisional results follow the deadline, with a 72-hour appeal after notice. A public judge roster and exact result date were not found in the organizer pages. |
| Miner scoring | Tested quality 35, reliability 20, capability and outcomes 15, meaningful consumption 10, economics 10, integration and documentation 10. A minimum of 70/100 overall and 24/35 on tested quality applies. |
| Required evidence | Register through Anjoman, link the mission, version, canonical Intent, endpoint, network, inputs, limitations, real results, uptime/capacity, cost, and reproduction instructions. Supply a 2–5 minute demo or accessible equivalent. Include a real, mission-related Telegraph MCP request with client/version, testnet result and accounting or delivery evidence. Use safe records. |
| Demo emphasis | Read the organizer's references to "valuable volume", "unseen representative inputs", and "a real objective in your mission". Show a correct result anyone can reproduce on a fresh example. |

[HackList](https://hacklist.io/hackathon/ff01aff9-33e8-4db4-b59d-2d3329c54074) · [HackList X profile](https://x.com/HackListHQ) · [PWR eligibility](https://pwr.build/challenge/rules) · [Telegraph rules](https://anjoman.ai/dashboard/hackathon/season-2/part-2/rules) · [Timeline](https://anjoman.ai/dashboard/hackathon/season-2/part-2/timeline) · [Mission 16](https://anjoman.ai/dashboard/hackathon/season-2/part-2/missions/business-commerce)

## Research

- **Winners.** Season I's Oathcast Weather served one narrow, machine-callable Intent. ProofPact attached settlement decisions to delivery evidence. ReceiptBalance follows that pattern with a precise answer and verifiable source records. [Organizer winner write-ups](https://hackathon.telegraphprotocol.com/winners)
- **Funding.** Lio raised a $30 million Series A for procurement and Hyphenate raised a $45 million Series A for finance operations. The entry targets one exception in that wider workflow and gives the operator an auditable amount to review. [Lio funding announcement](https://www.lio.ai/newsroom/lio-technologies-raises-30m-series-a-to-bring-agentic-ai-to-enterprise-procurement) · [Hyphenate funding announcement](https://hyphenate.ai/knowledge-hub/hyphenate-series-a-fundraise)
- **Current sponsor capability.** Telegraph V2 routes on typed request parameters and parses the result into the canonical Intent shape. The December 23 public catalog showed 22 miners for `INVOICE_LEDGER_RECONCILE_GENERAL`. Schema version 4 takes two strings, `invoice` and `ledger`, and returns a reconciliation Boolean, a currency discrepancy, and an explanation. The real testnet MCP request is an event deliverable. [V2 changes](https://anjoman.ai/docs/whats-new-v2) · [Public schema](https://devnode.telegraphprotocol.com/engine/v1/intents/INVOICE_LEDGER_RECONCILE_GENERAL) · [MCP setup](https://anjoman.ai/docs/using/mcp-server)
- **Standards and changes.** Telegraph documents proposing narrowly scoped Intents but already has an exact fit for this service. Use its existing schema and follow UBL 2.4's distinct invoice, order and receipt roles in the data model. The project uses a compact JSON input inspired by those roles. [Telegraph Intent governance](https://anjoman.ai/docs/using/intents) · [UBL 2.4](https://docs.oasis-open.org/ubl/UBL-2.4.html)

## Selection

Submit ReceiptBalance as a Miner / Provider for Mission 16, Business & Commerce. It checks an invoice against eligible received quantities after applying earlier posted invoice allocations and shows the portion awaiting evidence. A ledger-only control can miss this exception when the current invoice and ledger entry agree.

Tally already offers strong deterministic three-way matching and Mission 16 has active entrants. Focus the first version on cumulative receipt allocation tied to purchase-order lines and historical invoices, with a held amount a reviewer can calculate separately. One strong provider is a starting point in a field ranked on distinct qualified contributions. Only count separate capabilities that prove independent value. [Mission discussion](https://github.com/telegraphprotocol/bounties/issues/266) · [Tally](https://github.com/nftkingiii/tally)

The runner-up concept is a procurement quote comparator. It needs dated prices, shipping terms and exchange-rate sources before it demonstrates equally reliable evidence. The runner-up event is Stellar Full Orbit at $10,000 across ten places, with a shorter window for an on-chain deliverable. [Full Orbit](https://www.risein.com/programs/stellar-hacks-full-orbit)

Use a fresh in-window repo, original code and authored synthetic records. Contest documents reviewed do not set a restriction on using AI-assisted development. The authenticated submission flow has not been verified in the entrant's account.

## Working dates

| WAT | Gate |
| --- | --- |
| Dec 23 | Write the demo and verify a local one-request skeleton. The skill's quarter-window target already passed at about 01:00 on December 21. |
| Dec 24–27 | Prove quality on new inputs and get the provider and MCP testnet paths working. |
| Dec 28–29 | Record a replay, verify off-host availability, and finish the write-up and demo. |
| Dec 31 | Target the completed entry, with a buffer before January 2 at 00:59. |

Registration, publication and funded requests depend on the entrant's account and authorization.
