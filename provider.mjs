import { examples, invoices, ledger, ledgers } from "./fixtures.mjs";
import { reconcile, RequestError, requireObject } from "./reconcile.mjs";

const maxBodyBytes = 128 * 1024;
export const providerPaths = ["/health", "/samples", "/reconcile"];

export async function readProviderJson(chunks, contentLength) {
  if (Number(contentLength) > maxBodyBytes) {
    throw new RequestError("The request exceeds 128 KiB.", 413);
  }

  const decoder = new TextDecoder();
  let text = "";
  let length = 0;
  for await (const chunk of chunks ?? []) {
    length += chunk.byteLength;
    if (length > maxBodyBytes) {
      throw new RequestError("The request exceeds 128 KiB.", 413);
    }
    text += decoder.decode(chunk, { stream: true });
  }
  text += decoder.decode();

  try {
    return JSON.parse(text);
  } catch {
    throw new RequestError("The request body must be valid JSON.", 400);
  }
}

function resolveDocument(reference, known, label) {
  if (typeof reference !== "string" || !reference.trim()) {
    throw new RequestError(label + " must be a reference or a JSON document serialized as a string.");
  }
  const value = reference.trim();
  if (known.has(value)) {
    return known.get(value);
  }
  if (!value.startsWith("{")) {
    throw new RequestError("Unknown " + label + " reference. Use a sample ID or send an inline JSON document.", 404);
  }
  try {
    return JSON.parse(value);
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

export function providerJson(content, status = 200, headers = {}) {
  return new Response(JSON.stringify(content), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      ...headers,
    },
  });
}

export async function providerRequest(method, url, readBody) {
  try {
    if (method === "GET" && url.pathname === "/health") {
      return providerJson({ status: "ok", intent: "INVOICE_LEDGER_RECONCILE_GENERAL" });
    }
    if (method === "GET" && url.pathname === "/samples") {
      return providerJson({ examples, ledger });
    }
    if (url.pathname !== "/reconcile") {
      return providerJson({ error: "This route does not exist." }, 404);
    }

    if (method === "POST") {
      return providerJson(handleInput(await readBody()));
    }
    if (method === "GET") {
      return providerJson(handleInput({
        invoice: url.searchParams.get("invoice"),
        ledger: url.searchParams.get("ledger"),
      }));
    }
    return providerJson({ error: "Use GET or POST." }, 405, { Allow: "GET, POST" });
  } catch (error) {
    if (error instanceof RequestError) {
      return providerJson({ error: error.message }, error.status);
    }
    console.error(error);
    return providerJson({ error: "The reconciliation could not be completed." }, 500);
  }
}
