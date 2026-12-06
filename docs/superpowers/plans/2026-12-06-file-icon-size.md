# File icon resource size optimization

> **For agentic workers:** Use superpowers:executing-plans. Work inline; no commits or pushes.

**Goal:** Reduce the self-contained userscript without removing either theme, any active association, or changing visible icons.

**Spec:** User-approved SVG optimization and resource/map deduplication; `docs/superpowers/specs/2026-12-06-file-icon-themes-design.md` remains the behavioral contract.

**Architecture:** Add pinned SVGO as a generation-only dependency. Optimize validated SVGs, retain theme-scoped fragment IDs, merge identical artwork, and remove redundant light overrides. Keep readable named associations and existing runtime lookup; no binary/encoded data or decompression layer.

**Constraints:** Keep `minify: false`, full licenses, pinned sources, 24px rows/14px icons, both light/open variants, matching precedence, and all effective associations. No CDN, runtime dependencies, eval, or fallback-only replacement of large icons. A 2 MiB package is a measurement target, not permission to change coverage.

## Tasks

- [ ] Pin SVGO and optimize the existing generator's validated resources; verify optimized output remains self-contained before writing it.
- [ ] Deduplicate canonical optimized SVGs and rewrite associations; retain source-to-runtime aliases in sources.json and omit only light overrides identical to their base association.
- [ ] Preserve runtime IDs/lookup compatibility and extend the existing icon regression file only for uncertain fragment-reference and override edges.
- [ ] Regenerate resources, sources and production bundle; record source-data and shipped-byte measurements separately.
- [ ] After the final edit, run the icon and navigation tests, `pnpm typecheck`, `pnpm build`; compare before/after association coverage and rasterized icons at actual display sizes in a task-owned browser page.

## Review focus

- SVG masks, gradients, transforms, system text and light artwork must survive optimization.
- Fragment IDs from different icons must not collide when inlined.
- Deduplication must not lose default/expanded/light or parent-scoped mappings.
- JavaScript remains unminified and readable; third-party notices stay in the production banner.
