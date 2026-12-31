// Bundles src/ into the single userscript that Violentmonkey/Tampermonkey install.
import { readFile } from "node:fs/promises";
import * as esbuild from "esbuild";

const OUTFILE = "ZTE Advanced Router Panel.user.js";
const HOSTS = ["192.168.192.1", "192.168.0.1", "192.168.1.1", "192.168.8.1", "192.168.254.1"];

const { version: semver } = JSON.parse(await readFile("package.json", "utf8"));
const version = `2026-v${semver.replace(/\.0$/, "")}`;
// Embedded, so it also shows without internet access.
const icon = Buffer.from((await readFile("img/icon.svg", "utf8")).replace(/>\s+</g, "><").trim()).toString("base64");

const banner = `// ==UserScript==
// @name         ZTE Advanced Router Panel
// @namespace    Cerix
// @version      ${version}
// @description  ZTE signal monitor: eNodeB, signal history, BTS scan, band lock, cell lock, bridge mode, DNS, NR CA, SMS, traffic stats, device info
// @author       Cerix
// @icon         data:image/svg+xml;base64,${icon}
${HOSTS.map((h) => `// @match        http://${h}/*`).join("\n")}
// @grant        none
// @run-at       document-idle
// @noframes
// ==/UserScript==

// GENERATED FILE - do not edit. Sources are in src/, build with "npm run build".
`;

const options = {
  entryPoints: ["src/main.js"],
  outfile: OUTFILE,
  bundle: true,
  format: "iife",
  target: "es2020",
  charset: "utf8",
  legalComments: "none",
  loader: { ".css": "text" },
  define: { __VERSION__: JSON.stringify(version) },
  banner: { js: banner },
  logLevel: "info",
};

if (process.argv.includes("--watch")) {
  const ctx = await esbuild.context(options);
  await ctx.watch();
} else {
  await esbuild.build(options);
}
