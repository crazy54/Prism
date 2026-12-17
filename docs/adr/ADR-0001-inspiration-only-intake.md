# ADR-0001: Inspiration-only intake for new web elements

- Status: Accepted (user-approved, binding)
- Date: 2026-12-17
- Scope: web catalog (`Prism.html`), all galleries that receive new tiles
- Related: `docs/sop-element-intake.md` (how a batch is authored, gated and closed)

## Context

Prism wants to widen its element coverage by looking at the public UI element collection on uiverse.io. That collection is many independent contributors' work, each piece with its own author, its own licensing situation and its own look. Prism, by contrast, is one design language (Refraction, in Prism Night and Prism Day), one token set, one motion vocabulary and one voice, and it ships offline as a single file that people copy facets out of. Importing contributor code would mean answering a licensing and attribution question per element, and would put a dozen unrelated visual styles inside a catalog whose value is that it looks like one thing.

## Decision

Prism uses the collection as a source of ideas only. Each selected idea is re-implemented from scratch in Prism's own tokens, motion and voice.

1. No uiverse CSS or markup is copied, pasted, minified, translated or "tidied up" into Prism. Authors work from a one-line description of the idea (what it does, what it is for), not from the source.
2. No author names or handles appear in ids, titles, class names, keyframe names, descriptions, tags, credits, comments or commit messages. The site name is not used in ids, titles or class names either.
3. Selection filter: an idea is taken only if (a) Prism has nothing equivalent already, and (b) it fits the Refraction design language. Ideas that need off-palette colour, a foreign typeface, bitmap or remote assets, or motion that breaks Prism's rules are rejected, not adapted.
4. Distinctness test: each new element must not be a recognisable clone of its inspiration. A reviewer places the Prism element beside the original and fails it if the two read as the same design (same silhouette, same motion path, same colour story). Re-skinning is not enough; the structure, geometry or interaction must differ.

## Alternatives considered

- Copy with attribution: rejected. Per-author licences differ, attribution clutters an offline copy-paste catalog, and the look would fragment.
- Copy and restyle with tokens: rejected. It still derives from the author's markup and CSS, so it keeps the licensing question and tends to fail the distinctness test.
- Do not look at the collection: rejected. It is a cheap, useful survey of what builders expect from a component library.

## Consequences

- Positive: no third-party licence or attribution obligations enter the catalog; the catalog stays visually coherent; Prism's existing guarantees (offline, token-only, reduced-motion safe) apply to every new tile unchanged.
- Cost: every element is authored, not imported, so intake is slower and each tile needs a side-by-side review.
- Risk: an author could drift into near-copying, or a reviewer could miss it. Provenance is not stored in the catalog (no author data is allowed there), so the gate below is the only control.
- The research gap table may name the inspiration idea in working notes outside the repo; it must not be committed with author names.

## Enforcement (review gate)

1. Intake record: each candidate carries a short idea description written by the researcher, with no source markup or CSS attached and no author names.
2. Author brief contains only that description plus the gallery spec. Authors do not paste from the source site.
3. Review gate before close, by someone other than the author: (a) text scan of the batch (ids, names, descriptions, class and keyframe names, CSS comments) for author names, handles, the site name and URLs; (b) side-by-side distinctness check per element, recorded as pass/fail in the batch notes; (c) the technical gates in the SOP. Any fail blocks the batch close; the element is reworked or dropped.
4. A later discovery of a copied element is handled by removing it from the catalog and the island in the next close.
