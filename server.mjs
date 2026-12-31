import { readFile } from "node:fs/promises";
import { createServer } from "node:http";
import { staticFiles } from "./static-files.mjs";
import { providerJson, providerPaths, providerRequest, readProviderJson } from "./provider.mjs";

export { handleInput } from "./provider.mjs";

async function writeResponse(response, reply) {
  response.writeHead(reply.status, Object.fromEntries(reply.headers));
  response.end(await reply.text());
}

export function createApplication() {
  return createServer({ requestTimeout: 15_000, headersTimeout: 10_000 }, async (request, response) => {
    try {
      const url = new URL(request.url, "http://localhost");
      if (providerPaths.includes(url.pathname)) {
        const reply = await providerRequest(request.method, url, () => readProviderJson(
          request.iterator({ destroyOnReturn: false }),
          request.headers["content-length"],
        ));
        if (reply.status === 413) {
          request.resume();
        }
        await writeResponse(response, reply);
        return;
      }

      const staticFile = staticFiles.get(url.pathname);
      if (request.method === "GET" && staticFile) {
        const content = await readFile(new URL("./public/" + staticFile.file, import.meta.url));
        response.writeHead(200, { "Content-Type": staticFile.type, "X-Content-Type-Options": "nosniff" });
        response.end(content);
        return;
      }

      await writeResponse(response, providerJson({ error: "This route does not exist." }, 404));
    } catch (error) {
      console.error(error);
      await writeResponse(response, providerJson({ error: "The reconciliation could not be completed." }, 500));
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
