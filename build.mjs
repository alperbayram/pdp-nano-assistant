import { build, context } from "esbuild";
import { mkdirSync } from "node:fs";

const watch = process.argv.includes("--watch");

mkdirSync("public", { recursive: true });

/** @type {import('esbuild').BuildOptions} */
const options = {
  entryPoints: ["src/main.js"],
  outfile: "public/pdp-assistant.js",
  bundle: true,
  minify: !watch,
  format: "iife",
  target: ["chrome120"],
  legalComments: "none",
  logLevel: "info",
  // The bundle is pasted into an arbitrary page; keep it self-contained and global-safe.
  banner: { js: "/* PDP Nano Assistant — local Gemini Nano. No cloud calls for answers. */" },
};

if (watch) {
  const ctx = await context(options);
  await ctx.watch();
  console.log("watching…");
} else {
  await build(options);
  console.log("built -> public/pdp-assistant.js");
}
