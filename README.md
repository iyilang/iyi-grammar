# iyi-grammar

A TextMate grammar for [iyi](https://github.com/iyilang/iyi), a fork of Crystal
whose unit of compilation is the module.

## What it is

iyi shares Crystal's lexical core, so this grammar is derived from
[vscode-crystal-lang](https://github.com/crystal-lang-tools/vscode-crystal-lang)
(MIT), which is itself derived from VS Code's Ruby grammar. Every scope is
renamed to `.iyi` under `source.iyi`, and seven rules are added for the surface
iyi does not share with Crystal:

| construct | example | scope |
|---|---|---|
| export marker | `pub struct Widget` | `storage.modifier.pub.iyi` |
| trait | `pub trait Show` | `keyword.control.trait.iyi` |
| impl | `impl Show for Box(T) forall T` | `keyword.control.impl.iyi` |
| import | `import std/list` | `keyword.control.import.iyi` |
| module header | `module std/list` | `meta.module.declaration.iyi` |
| associated type | `type Elem = Int32` | `meta.associated-type.iyi` |

The keyword set is taken from the compiler's own `Iyi::Keyword` enum rather
than from reading samples, so it covers keywords no sample happens to use.

`module` and `import` matter most: iyi names modules by path, and Crystal's
grammar matches only constant-named modules, so those lines land unhighlighted
under the Crystal grammar rather than merely looking slightly wrong.

## Proving it

`bench/tokenize.mjs` runs the grammar over real iyi source and checks, per
construct, that the token lands in an iyi scope instead of falling through to
bare `source.iyi`. "It parsed" is not evidence: the Crystal grammar parses every
iyi file happily and silently drops these constructs on the floor.

```bash
bun install
bun bench/tokenize.mjs path/to/iyi/samples/iyi/*.iyi path/to/iyi/src/std/*.iyi
```

Last measured over 150 files and 1,230,465 tokens from the iyi repository's
samples and std. The check is load-bearing: with the seven added rules removed,
so that it is the Crystal baseline, it exits 1 and reports `pub`, `impl` and
`import` arriving as bare `source.iyi`. It also exits 1 when given no files, so
a run that reads nothing cannot report success.

## Status with GitHub Linguist

Submitted as
[github-linguist/linguist#8424](https://github.com/github-linguist/linguist/pull/8424),
open as of 2026-12-23. Linguist requires about 2000 files per extension indexed
in the last year, spread across distinct owners, and most `.iyi` files are still
the `iyilang` organisation's. The usage cannot be manufactured.

Until then, GitHub renders `.iyi` as Crystal through a `.gitattributes` line,
`*.iyi linguist-language=Crystal`, and this grammar is usable directly in any
TextMate-compatible editor.

## Licence

MIT. See [LICENSE](LICENSE), which carries the upstream copyright it derives
from alongside the iyi-specific additions.
