/**
 * Verifies every expression shown in the animated hero typesets without error.
 *
 * Directive V3.1 section 3 requires the mathematics to be correct. A parser cannot
 * judge whether an equation is physically right, but it does catch malformed LaTeX,
 * unsupported commands and unbalanced delimiters, which is the failure mode that
 * would otherwise reach the page as a red error glyph. Correctness of the physics is
 * reviewed by hand; this guards the typesetting.
 *
 *   node scripts/check-math.mjs
 */
import { readFileSync } from "node:fs";
import katex from "katex";

const src = readFileSync(new URL("../lib/mathContent.ts", import.meta.url), "utf8");

/** Every String.raw`…` literal, which is how the expressions are written. */
const expressions = [...src.matchAll(/String\.raw`([\s\S]*?)`/g)].map((m) => m[1]);

/** The constant and readout rows, assembled exactly as the component assembles them. */
const constants = [...src.matchAll(/\{\s*symbol:\s*"((?:[^"\\]|\\.)*)",\s*value:\s*"((?:[^"\\]|\\.)*)"(?:,\s*unit:\s*"((?:[^"\\]|\\.)*)")?/g)]
  .map(([, symbol, value, unit]) => {
    const unesc = (s) => s.replace(/\\\\/g, "\\");
    return `${unesc(symbol)} = ${unesc(value)}${unit ? `\\;\\mathrm{${unesc(unit)}}` : ""}`;
  });

const readouts = [...src.matchAll(/\{\s*label:\s*"((?:[^"\\]|\\.)*)",\s*value:\s*(-?[\d.]+),\s*decimals:\s*(\d+),\s*unit:\s*"((?:[^"\\]|\\.)*)"/g)]
  .map(([, label, value, decimals, unit]) => {
    const unesc = (s) => s.replace(/\\\\/g, "\\");
    const v = Number(value).toFixed(Number(decimals));
    return `${unesc(label)} = ${v}${unit ? `\\;\\mathrm{${unesc(unit)}}` : ""}`;
  });

const all = [
  ...expressions.map((tex) => ["expression", tex]),
  ...constants.map((tex) => ["constant", tex]),
  ...readouts.map((tex) => ["readout", tex]),
];

let failed = 0;
for (const [kind, tex] of all) {
  try {
    // strict throws on anything KaTeX would otherwise render as an error glyph.
    const html = katex.renderToString(tex, { throwOnError: true, strict: "error" });
    if (html.includes("katex-error")) {
      console.error(`FAIL  ${kind}: ${tex}`);
      failed++;
    }
  } catch (err) {
    console.error(`FAIL  ${kind}: ${tex}\n      ${err.message}`);
    failed++;
  }
}

const counts = all.reduce((acc, [k]) => ({ ...acc, [k]: (acc[k] ?? 0) + 1 }), {});
console.log(
  `\nChecked ${all.length} items ` +
    `(${counts.expression ?? 0} expressions, ${counts.constant ?? 0} constants, ${counts.readout ?? 0} readouts)`,
);
if (failed) {
  console.error(`${failed} failed to typeset.`);
  process.exit(1);
}
console.log("All typeset cleanly.");
