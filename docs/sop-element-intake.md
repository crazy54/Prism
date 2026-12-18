# SOP: element intake (inspiration-only batches into the web catalog)

Binding rules are in `docs/adr/ADR-0001-inspiration-only-intake.md`. Steps below were checked against the scripts in `catalog/`.
"Verified" = read in source. "Unverified" = not run; check before relying on it.

## 1. Intake
1. Candidate = one-line idea, target gallery, proposed Prism name. No source markup, CSS, author names or URLs in the record.
2. Selection filter: not already in Prism (search the gallery and `search_effects`) AND fits Refraction.
3. Pick a gallery that `_splice.mjs` supports: `ai charts fx lab objects input text shapes`. `maps notify arch callouts obsidian menus` have NO anchor in `_splice.mjs` (they were added with `_scaffold.mjs` as whole galleries); adding one means adding an `ANCHORS` entry first (needs the integration owner's OK). `spectrums` is a different tool (`_merge_spectrum.mjs`, theme packs) and is out of scope.
4. Reserve one unused class prefix per batch and gallery (examples in use: n3d ncx2 nfx2 nffx nlab2 nai2 nobj2 nin2 ntx2 nsh2). Prove it is free: `grep -c '\.<prefix>-' Prism.html` and `grep -c '@keyframes <prefix>' Prism.html` must both print 0. Nothing checks this for you.

## 2. Author
Write one fragment: `catalog/drafts/<gallery>-<batch>.html` (the splice path is relative to `catalog/`).
Shape (from `catalog/drafts/_SPEC.md`, verified against `drafts/fx.html`): one `<style id="<prefix>-styles">` block at the top, then `<h3 class="sec">` + `<div class="gallery">` sections of tiles, optional single trailing IIFE `<script>`. Tile markup differs by gallery; copy the exact per-gallery block in `_SPEC.md` (fx/text/shapes copy via `data-snip`, charts/input/objects via `copyViz(this)`, lab via `cpy(this)`, ai uses `.panel` with `.ptitle/.pbody`).
- Every tile carries `is-new`. Every tile has a unique `.nm`: the extractor derives the id as `<gallery>-<slug(name)>` (slug = lowercase, non-alnum to `-`, 60 chars) unless the tile has `data-fx-id` (fx). Two names that slug the same collide.
- Ids must be kebab-case, validated by `ID_RE` in `prism-mcp-server/utils/validate.js` (`/^[a-z0-9]+(?:-[a-z0-9]+)*$/`).
- No author names, handles, site name or URLs in ids, names, descriptions, classes, keyframes or CSS comments (ADR rule).
- Build every fragment from the gallery's own `:root` tokens. `_SPEC.md` still lists the old palette (`#ff9900` accent); the live templates carry the Refraction Night defaults and the shell injects the active theme after them (verified in `pg-input`). `--rf-*` fallbacks exist in `pg-input maps menus notify arch callouts obsidian charts` only; `ai fx lab objects shapes text` have the base tokens (`--bg --panel --panel2 --card --line --ink --muted --dim --accent --info --pos --warn --neg --crit` plus `-rgb`, `--r-*`, `--dur`, `--ease`) but no `--rf-*`, so check the template (`grep -n -- '--rf-' `) before using one.

## 3. Constraints a tile must meet
Verified in code (`validate.js`, `css.js`, `_check_ds.mjs`):
- Balanced braces in CSS (the only hard CSS error in `validateCss`); tokens a facet references must be local or in `GLOBAL_TOKENS` (warning otherwise).
- Offline: no `@import`, `@font-face`, `http(s)://`, and no external or `data:` `url()` (`url(#frag)` is fine). Inline SVG and CSS only; no images, fonts, CDNs.
- No raw brand hex. `_check_ds.mjs` flags chromatic `#rrggbb` (r, g, b not all equal); `#fff`, `#000` and greys pass.
- A `@media (prefers-reduced-motion: reduce)` block covering every namespaced class that animates.
Prism rules to apply in review (from the project's grading standards; not machine-checked):
- Text colour: words in `--ink` (secondary `--muted`; `--accent` only where the theme is Day). Semantic colours (`--info --pos --warn --neg --crit`) go on glyphs, bars, fills and borders, with an ink word beside them.
- Contrast: under 3:1 is a MUST-fix, 3 to 4.5 is SHOULD, 4.5:1 is the target. Check in Night and Day.
- Focus is never colour-only (outline, ring or pointer as well). Selection is never background-tint-only.
- Animate `transform` and `opacity` only (the existing catalog also animates box-shadow and filter; do not add new ones without a reason). Every tile must read at a frozen frame and never sit blank at rest.
- Honour `prefers-reduced-motion` (damp or steady, never rely on motion for meaning).
- Not applicable here: ASCII/7-bit rules (terminal only).
Important: `_check_ds.mjs` only inspects facets that carry a `spectrum` field. It does NOT check any non-spectrum tile, so passing it proves nothing about this batch. The batch-level checks above must be run by the reviewer (grep the fragment; or `validateFacet` on each extracted effect, see step 6).

## 4. Splice (Verified: `_splice.mjs`)
`node catalog/_splice.mjs drafts/<gallery>-<batch>.html <anchorMode>`
- Writes `../Prism.html` relative to the script. It does NOT honour `PRISM_HTML`; stage by running a copied script (section 4b).
- Escapes any raw `</script>` in the draft; aborts unless the anchor matches exactly once; aborts if the file grows by more than draft size +/- 200 bytes. Prints `Spliced <file> at anchor "<mode>" (+N bytes).`
- Inserts at the end of the gallery, before the wrap-closing `</div>`. A new section inside an existing gallery is supported (the draft's `<h3 class="sec">` is the section header); there is no separate sectionLabel step.
- Idempotency: no explicit guard. A second run should abort with `Anchor matched 0 times` because the insert separates the anchor lines (derived, not run). Do not rely on it; one splice per fragment.
- `catalog/additions/{fx,lab,ai,charts}.json` ({gallery, sectionLabel, containerClass, css, tiles}) are records of earlier batches. In this repo only `_merge_spectrum.mjs` consumes that shape, and only for `gallery: "spectrums"`. Do not use it for this work.

## 4b. Staging on a copy (Verified by reading; scripts resolve `../Prism.html`, `manifest.json` and `../prism-mcp-server` from their own folder)
```
S=/tmp/uv-stage; command rm -rf $S; mkdir -p $S
command cp -f Prism.html $S/Prism.html; command cp -Rf catalog $S/catalog
ln -s "$PWD/prism-mcp-server" $S/prism-mcp-server
export PRISM_HTML=$S/Prism.html     # then run every command in sections 4 and 5 as `node $S/catalog/<script>`
```
The copied scripts then splice, extract, embed, smoke and gate entirely inside `$S`; the repo is untouched. Promote only when green: confirm the repo `Prism.html` still has the sha256 recorded before staging, then copy `$S/Prism.html`, `$S/catalog/manifest.json` and `$S/catalog/index.json` over the repo files.

## 5. Regenerate (run from the repo root, after the splice)
1. `node catalog/extract-from-prism.mjs` (honours `PRISM_HTML`; needs Chrome via `_chrome.mjs`, `PRISM_CHROME` overrides; debug port 9366). Writes `catalog/manifest.json` and `catalog/index.json`; prints per-gallery counts; fails if a gallery navigation silently repeats the previous one.
2. `node catalog/_embed-catalog.mjs` (honours `PRISM_HTML`). Prints `Embedded catalog island: <N> effects, ...`. It refuses (exit 1, "Refusing to embed") if the island has more effects than `manifest.json`.
   RISK, unverified: the committed `manifest.json` has 2,668 effects, the island has 2,714. The island was historically kept in sync by `aaa-prism-ds/tools/island-sync.mjs`, which is not in this repo or on this machine. Before any splice, run steps 1 to 2 on the UNMODIFIED copy; if the extractor returns fewer than 2,714, stop and tell the lead. `PRISM_ALLOW_SHRINK=1` would delete facets; do not use it.
3. `node catalog/_smoke.mjs` (does NOT honour `PRISM_HTML`). Prints `OK island: galleries=15 effects=<N>`. Baseline today is `FAIL: shell script #1: Invalid or unexpected token` and `1/2` parsed, exit 1 (the README says `2/3`; it has drifted). Pass = same message and counts as the unmodified file, and `effects` = old + N.
4. `node catalog/_check_ds.mjs` (honours `PRISM_HTML`). Prints per-family lines and `GATE PASS`; it must still pass (no regression to theme packs), but see section 3.
5. `_validate_system.mjs` is for generated theme-pack systems (`profile.mjs` or `--json`). Skip it for this work.
6. Tile-level gate (recommended; not an existing script): load the island, take the new effects (match your prefix) and run `validateFacet` from `prism-mcp-server/utils/validate.js` on each (id, name, gallery, description, html, css), plus the regex checks of section 3.
7. `node catalog/_find_broken.mjs <gallery>` (honours `PRISM_HTML`): flags broken, empty or unstyled `is-new` tiles. Expect zero for the batch's tiles.

## 6. NEW marking (Verified)
Web NEW = the `is-new` class on the `.tile` or `.panel`. The extractor sets `isNew` and the tag `new` from it. There is no `since` field for web (that is terminal and deck only). Problem: 1,996 of 2,714 effects are already `is-new`, so NEW does not distinguish this batch. Lead to decide: demote older `is-new`, or add a batch marker.

## 7. Screenshots
- `node catalog/_shoot.mjs <gallery>`: full-page PNG of `is-new` and `is-fixed` tiles to `catalog/shots/<page>.png`. Hard-wired to `../Prism.html` and the default theme; no theme flag, no `PRISM_HTML`; debug port 9355. Because of section 6 it shoots every `is-new` tile in the gallery, not only the batch.
- Night/Day: `node catalog/_shell-shot.mjs prism-dark <gallery> 1440 <H>` and `prism-light`. Seeds `localStorage.prismTheme`; output `catalog/shots/shell-<theme>-<page>.png`. Viewport shot only, so pass a tall `<H>`. Unverified for the prism themes.
- Suggested: patch `_shoot.mjs` to accept a theme and a prefix filter. Reviewers judge at full resolution and check contrast numerically.

## 8. Tests (Verified in source)
- `cd prism-mcp-server && npm test` (`node --test "test/*.test.js"`). Only real-catalog assertion: `server.test.js:95` (`effectCount > 1000`, `galleryCount >= 12`). All other tests use fixtures. No count update needed.
- `cd prism-term && npm test` (`node --test --test-timeout=120000 "test/*.test.js"`). `test/site.test.js` reads the real `Prism.html`; counts are computed from the island, not hard-coded. Known baseline failure: `site.test.js:448` (the site build test; prism-deck engine mismatch). Any other failure is a regression.
- Hand-maintained counts that go stale: `README.md` (badge "web facets 2,714", the Web row "2,714 ... in 15 galleries"), `website/index.html` fallbacks (2,668; `data-web-stat` hooks are rewritten by `website/build.mjs`, which also rewrites `website/assets/galleries.json` and `showcase.json`).

## 9. Close
- Reviewer (not the author) runs: ADR review gate (text scan + side-by-side distinctness, recorded per element), Night and Day shots, section 3 checks, both test suites. Close publishes the whole island, so list every id that goes live (diff island ids before and after) and confirm no non-batch id changed.
- One commit per package; do not commit `catalog/shots/` or temp copies.
