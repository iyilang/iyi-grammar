// Tokenize every .iyi file given on the command line with this grammar.
//
// A grammar that loads is not a grammar that highlights. The check that
// matters is per-construct: iyi's own surface (`pub`, `trait`, `impl`,
// `import`, a module header named by path) must land in an iyi scope, not
// fall through to plain source. Crystal's grammar answers `source.iyi`
// for all of it, so "it parsed" proves nothing on its own.
import * as vsctm from "vscode-textmate";
import * as oniguruma from "vscode-oniguruma";
import { readFileSync } from "fs";
import { dirname, join } from "path";
import { fileURLToPath } from "url";

const here = dirname(fileURLToPath(import.meta.url));
const wasmBin = readFileSync(join(here, "../node_modules/vscode-oniguruma/release/onig.wasm")).buffer;

const onigLib = oniguruma.loadWASM(wasmBin).then(() => ({
  createOnigScanner: (s) => new oniguruma.OnigScanner(s),
  createOnigString: (s) => new oniguruma.OnigString(s),
}));

const registry = new vsctm.Registry({
  onigLib,
  loadGrammar: async () =>
    vsctm.parseRawGrammar(
      readFileSync(join(here, "../syntaxes/iyi.tmLanguage.json"), "utf8"),
      "iyi.tmLanguage.json",
    ),
});

const grammar = await registry.loadGrammar("source.iyi");
if (!grammar) {
  console.error("FAIL: the grammar did not load");
  process.exit(1);
}

// What a token must NOT be: `source.iyi` alone means no rule claimed it.
const unscoped = (scopes) => scopes.length === 1 && scopes[0] === "source.iyi";

const files = process.argv.slice(2);
if (files.length === 0) {
  console.error("FAIL: no files given, so this run would pass without reading anything");
  process.exit(1);
}

let status = 0;
const seen = new Map(); // construct -> scope it actually received
const want = [
  ["pub", /^pub$/, "storage.modifier.pub.iyi"],
  ["trait", /^trait$/, "keyword.control"],
  ["impl", /^impl$/, "keyword.control"],
  ["import", /^import$/, "keyword.control.import.iyi"],
  ["forall", /^forall$/, "keyword.control.pseudo-method.iyi"],
];

let tokens = 0;
let unscopedWords = 0;
for (const file of files) {
  const text = readFileSync(file, "utf8");
  let rules = vsctm.INITIAL;
  for (const line of text.split("\n")) {
    const r = grammar.tokenizeLine(line, rules);
    rules = r.ruleStack;
    for (const t of r.tokens) {
      const word = line.slice(t.startIndex, t.endIndex);
      tokens++;
      if (unscoped(t.scopes) && /\w/.test(word) && /^\s*\S/.test(word)) unscopedWords++;
      for (const [name, re, scope] of want) {
        if (re.test(word.trim()) && !seen.has(name)) {
          const hit = t.scopes.find((s) => s.startsWith(scope));
          seen.set(name, { scope: hit ?? t.scopes.join(" "), ok: Boolean(hit), file });
        }
      }
    }
  }
}

console.log(`  tokenized ${tokens} tokens across ${files.length} files`);
for (const [name, , scope] of want) {
  const got = seen.get(name);
  if (!got) {
    console.log(`  MISS   ${name.padEnd(8)} never appeared in the samples, so it is unproven`);
    status = 1;
  } else if (!got.ok) {
    console.log(`  FAIL   ${name.padEnd(8)} wanted ${scope}, got ${got.scope}`);
    status = 1;
  } else {
    console.log(`  ok     ${name.padEnd(8)} ${got.scope}`);
  }
}
console.log(`  unscoped word tokens: ${unscopedWords}`);
process.exit(status);
