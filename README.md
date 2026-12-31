# ReceiptBalance

ReceiptBalance reconciles an invoice against the purchase order, goods receipts, quantities already allocated to earlier invoices, and the current ledger posting. It tells an accounts payable reviewer which line needs evidence and how much of the bill is unsupported.

In the included synthetic case, the invoice and posting both show $1,000. The warehouse received 64 cases and a prior invoice allocated 32. The next invoice bills 40 cases at $25 each. The evidence supports 32 of those cases and flags $200 for review. The 32-case control invoice clears.

[Live app](https://receiptbalance.whimsicalcornbread2.chatgpt.site) · [GitHub source](https://github.com/succinateworld-ux/receiptbalance) · [Miner manifest](https://receiptbalance.whimsicalcornbread2.chatgpt.site/miner.yaml)

![ReceiptBalance showing the $200 unsupported amount, the zero ledger difference, and the delivery evidence](docs/receiptbalance-reconciliation.jpg)

## Run it

Use Node.js 24 or later. The published Worker build uses esbuild as a development dependency.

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

## How it works

```mermaid
flowchart LR
    S["Invoice, purchase order, receipts and prior allocations"] --> API["ReceiptBalance reconciliation provider"]
    W["Browser workbench"] --> API
    API --> R["Supported amount, exceptions and source records"]
    R --> W
```

## Hackathon integration

- [Part 2 rules](https://anjoman.ai/dashboard/hackathon/season-2/part-2/rules) and [Mission 16](https://anjoman.ai/dashboard/hackathon/season-2/part-2/missions/business-commerce)
- [Live Intent schema](https://devnode.telegraphprotocol.com/engine/v1/intents/INVOICE_LEDGER_RECONCILE_GENERAL)
- [Miner YAML guide](https://anjoman.ai/docs/miners/yaml-config) and [registration](https://anjoman.ai/docs/miners/miner-registration)
- [Telegraph MCP setup](https://anjoman.ai/docs/using/mcp-server)

The public app serves the reconciliation API at `/reconcile` and its Anjoman manifest at `/miner.yaml`. The public release was verified without signing in using the $200 exception and the matched control. Anjoman registration, node approval, and a mission-related Sepolia MCP request and receipt are pending. The demo outline is in [DEMO.md](DEMO.md) and the event research is in [RECON.md](RECON.md). The entry text and remaining requirements are in [SUBMISSION.md](SUBMISSION.md).

## Build for hosting

For Sites, set the registered project ID in `.openai/hosting.json`, run `npm ci`, and run `npm run build:site` to bundle the Worker and site assets into `dist`.

## Interface assets

The built-in ImageGen tool created the original [receipt detective](public/receipt-detective.webp) for the cartoon interface. The hero and workbench use [Bricolage Grotesque](public/bricolage-OFL.txt) and [Manrope](public/manrope-OFL.txt) under their SIL Open Font Licenses.

<details>
<summary>Receipt detective image prompt</summary>

```text
Use case: illustration-story.
Asset type: original mascot for a playful Web3-style invoice reconciliation landing page, delivered as a transparent cutout.
Create one upbeat anthropomorphic paper receipt detective in a confident striding pose, looking toward the viewer. The mascot's body is a slightly curling cream receipt with a zigzag tear edge, a couple of short printed lines, and expressive ink eyes. One white-gloved hand holds a large purple magnifying glass up near its cheek. The other gestures toward a small tangerine shipping carton by its lilac high-top sneakers. The receipt and the carton should be recognizable in silhouette at thumbnail size.
Style: hand-inked editorial cartoon sticker, thick near-black aubergine contour, thinner interior marks, flat ivory, violet, tangerine and small acid-lime accents, with a few intentional halftone dots. Crisp shapes, an energetic diagonal pose, compact composition, and plenty of room around the outer contour. Show the full character and the shipping carton. Main character fills about 82% of a square frame.
Constraints: genuine transparent background, no lettering, no numbers, no brand logos, no watermark, no backdrop, no gradients or photorealistic textures.
```

</details>

### Earlier hero treatment

The layout takes inspiration from [Outcrowd’s Flashquad promo page](https://dribbble.com/shots/26869869-Promo-Landing-Page). The built-in image generator created the original [receiving still life](public/receiving-still-life.jpg). The Manrope typeface is distributed under its [SIL Open Font License](public/manrope-OFL.txt).

<details>
<summary>Artwork prompt</summary>

```text
Use case: product-mockup.
Asset type: original photoreal 3D still life for the right side of a premium dark invoice reconciliation website.
Subject: two large ivory paper audit documents and one shorter burnt-orange receipt, suspended in a compact tilted stack above a graphite packing desk. Distinctive perforated paper edges, subtle embossed line patterns, a little barcode-shaped geometry, tactile fibers, a graphite document clip and a brushed-metal corner catch the light. All the paper markings are abstract and unreadable.
Composition: landscape 3:2, strong close-up hero object centered slightly right, with the stack fully in frame. It should read instantly as shipping and accounting paperwork. Natural real materials and deliberate studio staging. The backdrop is deep near-black charcoal, with a soft moss-green cast to the upper left of the object, a burnt-orange side light to the lower right, and dark edges for blending into a website. Controlled shadows, minimal props, restrained grain.
Constraints: create only the original art, with no UI, no numbers, no words, no logos, no watermark, no device mockup and no borrowed graphics.
```

</details>
