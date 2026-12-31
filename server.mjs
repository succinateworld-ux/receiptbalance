import { readFile } from "node:fs/promises";
import { createServer } from "node:http";
import { examples, invoices, ledger, ledgers } from "./fixtures.mjs";
import { reconcile, RequestError, requireObject } from "./reconcile.mjs";

const maxBody = 128 * 1024;
const staticFiles = new Map([
  ["/", { file: "index.html", type: "text/html; charset=utf-8" }],
  ["/app.mjs", { file: "app.mjs", type: "text/javascript; charset=utf-8" }],
  ["/styles.css", { file: "styles.css", type: "text/css; charset=utf-8" }],
  ["/motion.css", { file: "motion.css", type: "text/css; charset=utf-8" }],
  ["/motion.mjs", { file: "motion.mjs", type: "text/javascript; charset=utf-8" }],
  ["/manrope-latin.woff2", { file: "manrope-latin.woff2", type: "font/woff2" }],
  ["/bricolage-latin.woff2", { file: "bricolage-latin.woff2", type: "font/woff2" }],
  ["/receipt-detective.webp", { file: "receipt-detective.webp", type: "image/webp" }],
  ["/receiving-still-life.jpg", { file: "receiving-still-life.jpg", type: "image/jpeg" }],
]);

function writeJson(response, status, content) {
  response.writeHead(status, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" });
  response.end(JSON.stringify(content));
}

async function jsonBody(request) {
  if (Number(request.headers["content-length"]) > maxBody) {
    request.resume();
    throw new RequestError("The request exceeds 128 KiB.", 413);
  }

  const chunks = [];
  let bytes = 0;
  for await (const chunk of request.iterator({ destroyOnReturn: false })) {
    bytes += chunk.length;
    if (bytes > maxBody) {
      request.resume();
      throw new RequestError("The request exceeds 128 KiB.", 413);
    }
    chunks.push(chunk);
  }

  try {
    return JSON.parse(Buffer.concat(chunks).toString("utf8"));
  } catch {
    throw new RequestError("The request body must be valid JSON.", 400);
  }
}

function resolveDocument(reference, known, label) {
  if (typeof reference !== "string" || !reference.trim()) {
    throw new RequestError(label + " must be a reference or a JSON document serialized as a string.");
  }
  if (known.has(reference.trim())) {
    return known.get(reference.trim());
  }
  if (!reference.trimStart().startsWith("{")) {
    throw new RequestError("Unknown " + label + " reference. Use a sample ID or send an inline JSON document.", 404);
  }
  try {
    return JSON.parse(reference);
  } catch {
    throw new RequestError(label + " contains invalid JSON.");
  }
}

export function handleInput(input) {
  requireObject(input, "request");
  return reconcile(
    resolveDocument(input.invoice, invoices, "invoice"),
    resolveDocument(input.ledger, ledgers, "ledger"),
  );
}

export function createApplication() {
  return createServer({ requestTimeout: 15_000, headersTimeout: 10_000 }, async (request, response) => {
    try {
      const url = new URL(request.url, "http://localhost");

      if (request.method === "GET") {
        if (url.pathname === "/health") {
          writeJson(response, 200, { status: "ok", intent: "INVOICE_LEDGER_RECONCILE_GENERAL" });
          return;
        }
        if (url.pathname === "/samples") {
          writeJson(response, 200, { examples, ledger });
          return;
        }
        const staticFile = staticFiles.get(url.pathname);
        if (staticFile) {
          const content = await readFile(new URL("./public/" + staticFile.file, import.meta.url));
          response.writeHead(200, { "Content-Type": staticFile.type, "X-Content-Type-Options": "nosniff" });
          response.end(content);
          return;
        }
      }

      if (url.pathname === "/reconcile") {
        if (request.method === "POST") {
          writeJson(response, 200, handleInput(await jsonBody(request)));
          return;
        }
        if (request.method === "GET") {
          writeJson(response, 200, handleInput({ invoice: url.searchParams.get("invoice"), ledger: url.searchParams.get("ledger") }));
          return;
        }
        response.setHeader("Allow", "GET, POST");
        writeJson(response, 405, { error: "Use GET or POST." });
        return;
      }

      writeJson(response, 404, { error: "This route does not exist." });
    } catch (error) {
      if (error instanceof RequestError) {
        writeJson(response, error.status, { error: error.message });
        return;
      }
      console.error(error);
      writeJson(response, 500, { error: "The reconciliation could not be completed." });
    }
  });
}

if (import.meta.main) {
  const host = process.env.HOST ?? "127.0.0.1";
  const port = Number(process.env.PORT ?? "4316");
  createApplication().listen(port, host, () => {
    console.log("ReceiptBalance is listening at http://" + host + ":" + port);
  });
}
