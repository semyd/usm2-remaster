import { build } from "esbuild";
import { readFile, writeFile } from "node:fs/promises";

const result = await build({
  entryPoints: ["src/engine.js"],
  bundle: true,
  format: "iife",
  platform: "browser",
  target: "es2020",
  banner: { js: "// Generated from src/engine.js by npm run build. Edit the source modules." },
  write: false
});
const code = result.outputFiles[0].text;
if (process.argv.includes("--check")) {
  if (code !== await readFile("engine.js", "utf8")) {
    throw new Error("engine.js is out of date. Run npm run build.");
  }
} else {
  await writeFile("engine.js", code);
}
