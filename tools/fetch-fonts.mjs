#!/usr/bin/env node
/**
 * Rebuild the self-hosted font files under assets/fonts/.
 *
 * Usage: node tools/fetch-fonts.mjs
 * Requires Node 18+ (global fetch). The current fonts are already checked in;
 * run this only after editing text in index.html so the Chinese serif subset
 * picks up any new characters. Characters not covered by the subset fall back
 * to the local serif stack, so missing glyphs never break the page.
 */

import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const FONT_DIR = path.join(ROOT, "assets", "fonts");
const CSS_DIR = path.join(ROOT, "assets", "css");
const LICENSE_DIR = path.join(FONT_DIR, "licenses");
const UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 " +
  "(KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

async function fetchOk(url, options = {}) {
  const response = await fetch(url, {
    headers: { "User-Agent": UA, ...(options.headers || {}) },
    ...options,
  });
  if (!response.ok) {
    throw new Error(`HTTP ${response.status} for ${url}`);
  }
  return response;
}

function parseFaces(css) {
  return Array.from(css.matchAll(/@font-face\s*\{([^}]+)\}/g)).map((match) => {
    const block = match[1];
    const read = (name) => {
      const found = block.match(new RegExp(`${name}:\\s*([^;]+);`));
      return found ? found[1].trim() : "";
    };
    const src = block.match(/url\(([^)]+)\)/);
    return {
      family: read("font-family").replace(/^['"]|['"]$/g, ""),
      style: read("font-style") || "normal",
      weight: read("font-weight") || "400",
      src: src ? src[1] : "",
      unicodeRange: read("unicode-range"),
    };
  });
}

async function saveBinary(url, destination) {
  const response = await fetchOk(url);
  const buffer = Buffer.from(await response.arrayBuffer());
  await fs.writeFile(destination, buffer);
  return buffer.length;
}

async function fetchLatinFont({ family, query, choose, prefix, output }) {
  const url = `https://fonts.googleapis.com/css2?family=${query}&display=swap`;
  const css = await (await fetchOk(url)).text();
  const faces = parseFaces(css).filter(
    (face) => face.unicodeRange.includes("U+0000-00FF") && choose(face)
  );

  if (!faces.length) {
    throw new Error(`No latin face found for ${family}`);
  }

  for (const face of faces) {
    const slug = `${prefix}-${face.weight.replace(/\s+/g, "-")}-${face.style}.woff2`;
    const bytes = await saveBinary(face.src, path.join(FONT_DIR, slug));
    output.push(
      `@font-face {\n` +
        `  font-family: "${family}";\n` +
        `  font-style: ${face.style};\n` +
        `  font-weight: ${face.weight};\n` +
        `  font-display: swap;\n` +
        `  src: url("../fonts/${slug}") format("woff2");\n` +
        `  unicode-range: ${face.unicodeRange};\n` +
        `}\n`
    );
    console.log(`  ✓ ${slug} (${(bytes / 1024).toFixed(1)} KB)`);
  }
}

async function fetchNotoSerif(text, output) {
  const unique = Array.from(new Set(Array.from(text))).filter(
    (char) => char.codePointAt(0) > 0x7f && !/\s/.test(char)
  );
  const chunkSize = 90;
  const chunks = [];
  for (let index = 0; index < unique.length; index += chunkSize) {
    chunks.push(unique.slice(index, index + chunkSize));
  }
  console.log(`  · ${unique.length} non-ASCII glyphs in ${chunks.length} subset(s)`);

  let index = 0;
  for (const chunk of chunks) {
    index += 1;
    const url =
      "https://fonts.googleapis.com/css2?family=Noto+Serif+SC:wght@400..900&text=" +
      encodeURIComponent(chunk.join("")) +
      "&display=swap";
    const css = await (await fetchOk(url)).text();
    const faces = parseFaces(css);
    if (faces.length !== 1) {
      throw new Error(`Expected one Noto Serif SC face for chunk ${index}, got ${faces.length}`);
    }
    const face = faces[0];
    const slug = `noto-serif-sc-zh-${String(index).padStart(2, "0")}.woff2`;
    const bytes = await saveBinary(face.src, path.join(FONT_DIR, slug));
    output.push(
      `@font-face {\n` +
        `  font-family: "Noto Serif SC";\n` +
        `  font-style: normal;\n` +
        `  font-weight: 400 900;\n` +
        `  font-display: swap;\n` +
        `  src: url("../fonts/${slug}") format("woff2");\n` +
        `  unicode-range: ${face.unicodeRange};\n` +
        `}\n`
    );
    console.log(`  ✓ ${slug} (${(bytes / 1024).toFixed(1)} KB)`);
  }
}

async function fetchLicenses() {
  const fonts = {
    "instrument-serif": "instrumentserif",
    manrope: "manrope",
    "ibm-plex-mono": "ibmplexmono",
    "noto-serif-sc": "notoserifsc",
  };
  for (const [name, repoDir] of Object.entries(fonts)) {
    const url = `https://cdn.jsdelivr.net/gh/google/fonts@main/ofl/${repoDir}/OFL.txt`;
    try {
      const response = await fetchOk(url);
      const text = await response.text();
      await fs.writeFile(path.join(LICENSE_DIR, `${name}-OFL.txt`), text, "utf8");
      console.log(`  ✓ license: ${name}`);
    } catch (error) {
      console.warn(`  ! could not fetch license for ${name}: ${error.message}`);
    }
  }
}

async function main() {
  await fs.mkdir(FONT_DIR, { recursive: true });
  await fs.mkdir(CSS_DIR, { recursive: true });
  await fs.mkdir(LICENSE_DIR, { recursive: true });

  const output = [
    "/* Generated by tools/fetch-fonts.mjs — do not edit by hand. */\n",
    "/* Instrument Serif, Manrope, IBM Plex Mono and Noto Serif SC are licensed under the SIL Open Font License 1.1. */\n",
  ];

  console.log("Instrument Serif (latin)");
  await fetchLatinFont({
    family: "Instrument Serif",
    query: "Instrument+Serif:ital@0;1",
    choose: () => true,
    prefix: "instrument-serif",
    output,
  });

  console.log("Manrope (latin, variable)");
  await fetchLatinFont({
    family: "Manrope",
    query: "Manrope:wght@400..700",
    choose: () => true,
    prefix: "manrope",
    output,
  });

  console.log("IBM Plex Mono (latin)");
  await fetchLatinFont({
    family: "IBM Plex Mono",
    query: "IBM+Plex+Mono:wght@400;500",
    choose: () => true,
    prefix: "ibm-plex-mono",
    output,
  });

  console.log("Noto Serif SC (subset used by index.html + 404.html)");
  const indexHtml = await fs.readFile(path.join(ROOT, "index.html"), "utf8");
  const missingHtml = await fs.readFile(path.join(ROOT, "404.html"), "utf8");
  await fetchNotoSerif(indexHtml + "\n" + missingHtml, output);

  await fs.writeFile(path.join(CSS_DIR, "fonts.css"), output.join("\n"), "utf8");
  console.log("Wrote assets/css/fonts.css");

  console.log("Licenses");
  await fetchLicenses();

  console.log("Done.");
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
