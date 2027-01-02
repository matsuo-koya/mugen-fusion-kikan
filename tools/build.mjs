import { build } from "esbuild";
import { copyFileSync, mkdirSync, writeFileSync } from "node:fs";
import { samples } from "../web/audio.js";

const dir = process.argv[2] === "dist" ? "dist" : "docs";
mkdirSync(dir + "/audio/gtr", { recursive: true });
await build({ entryPoints: ["web/main.js"], bundle: true, format: "esm", minify: dir === "docs",
  outfile: dir + "/app.js", target: "es2022", logLevel: "warning" });
copyFileSync("web/index.html", dir + "/index.html");
for (const path of [...Object.values(samples), "gtr/CREDITS.txt", "LICENSE-Uzu.txt", "UZU-SOURCES.json"]) {
  copyFileSync("audio/" + path, dir + "/audio/" + path);
}
if (dir === "docs") writeFileSync("docs/.nojekyll", "");
