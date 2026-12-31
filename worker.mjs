import { providerPaths, providerRequest, readProviderJson } from "./provider.mjs";

export function createWorker(assets, manifestTemplate) {
  return {
    async fetch(request) {
      const url = new URL(request.url);
      if (providerPaths.includes(url.pathname)) {
        return providerRequest(request.method, url, () => readProviderJson(
          request.body,
          request.headers.get("content-length"),
        ));
      }

      if (request.method === "GET" || request.method === "HEAD") {
        const head = request.method === "HEAD";
        if (url.pathname === "/miner.yaml") {
          return new Response(head ? null : manifestTemplate.replace("https://example.invalid", url.origin), {
            headers: { "Content-Type": "application/yaml; charset=utf-8", "Cache-Control": "no-store" },
          });
        }
        const pathname = url.pathname === "/index.html" ? "/" : url.pathname;
        const asset = assets[pathname];
        if (asset) {
          const bytes = head ? null : Uint8Array.from(atob(asset.data), (character) => character.charCodeAt(0));
          return new Response(bytes, {
            headers: {
              "Content-Type": asset.type,
              "X-Content-Type-Options": "nosniff",
              "Cache-Control": pathname === "/" ? "no-store" : "public, max-age=300",
            },
          });
        }
      }

      return new Response("This route does not exist.", { status: 404 });
    },
  };
}
