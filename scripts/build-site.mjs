import { copyFile, mkdir, readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";
import { staticFiles } from "../static-files.mjs";

const root = new URL("../", import.meta.url);
const manifestPath = new URL(".openai/hosting.json", root);
const manifest = JSON.parse(await readFile(manifestPath, "utf8"));
if (!manifest.project_id || manifest.static) {
  throw new Error("A server-backed Sites hosting manifest is required.");
}

const assets = Object.fromEntries(await Promise.all([...staticFiles].map(async ([pathname, asset]) => {
  const data = await readFile(new URL("public/" + asset.file, root));
  return [pathname, { data: data.toString("base64"), type: asset.type }];
})));
const template = await readFile(new URL("miner.example.yaml", root), "utf8");

await mkdir(new URL("dist/server/", root), { recursive: true });
await mkdir(new URL("dist/.openai/", root), { recursive: true });
await build({
  stdin: {
    contents: 'import { createWorker } from "./worker.mjs";\n' +
      "export default createWorker(" + JSON.stringify(assets) + ", " + JSON.stringify(template) + ");",
    resolveDir: fileURLToPath(root),
    sourcefile: "sites-entry.mjs",
  },
  bundle: true,
  format: "esm",
  platform: "neutral",
  target: "es2022",
  outfile: fileURLToPath(new URL("dist/server/index.js", root)),
});
await copyFile(manifestPath, new URL("dist/.openai/hosting.json", root));
console.log("Built the ReceiptBalance application and API for Sites.");
