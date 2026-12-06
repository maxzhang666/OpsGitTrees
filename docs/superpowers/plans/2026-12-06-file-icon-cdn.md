# File Icon CDN Implementation Plan

**Status:** CDN loading and same-repository libraries are implemented. Resource commit `ad94b47e2fd6c16c2d5efe4d1ec89c327102f139` and library release `c703e7a889ec7ca1821a2d98d1abe99707b59f0c` are pushed. Real Chrome 158 / ScriptCat 1.5.2 library references and the main userscript's native JSON loading, failure fallback and verified GM-cache restoration are accepted. Temporary consumer and installer assets are removed. Main userscript release: 0.1.5. No application push or community publication is claimed.

> **For agentic workers:** Use superpowers:executing-plans. Work inline on the current branch; no branch, automatic implementation commit or push.

**Goal:** Remove theme payloads from the userscript while preserving navigation through built-in icon fallback.

**Architecture:** Keep synchronous `fileIcon` rendering. A single-flight loader validates pinned theme text from GM cache or an anonymous CDN request, then installs it in memory. Sidebar callbacks repaint icons only if still selected and alive.

**Tech Stack:** Existing TypeScript, GM APIs, Web Crypto SHA-256, Vitest and Vite; no new dependencies.

**Spec:** `docs/superpowers/specs/2026-12-06-file-icon-cdn-design.md` (approved).

## Global Constraints

- Keep `minify: false`, both theme coverages and all existing navigation/settings contracts.
- Default icons remain synchronous and offline; failure does not change saved selection.
- Single CDN, fixed published commit, exact SHA-256 and UTF-8 byte length; no remote code or automatic retry.
- Theme cache is separate from repository/auth caches and retains only one version per theme.
- Resource/library publication was separately approved; application releases may be committed only on explicit request and are not pushed automatically.
- Verification follows the harness's final-edit-only rule rather than per-step test reruns.

## Review Focus

- Late load after switching themes must not repaint or change selection.
- Storage denial must not hide usable downloaded artwork or block navigation.
- Cache from an older version or modified SVG must not enter the DOM.
- New index, collapsed sidebar and destroyed sidebar must not use stale rows.
- Publishing and rebuilding must not produce a mutable or unavailable resource reference.

## Task 1: Publish and pin resources

**Files:** `src/file-icon-themes/{material,atom}.json`, `sources.json`, `SOURCES.md`, `LICENSES.txt`; new `src/file-icon-themes/manifest.json`; new `scripts/pin-file-icons.mjs`; `vite.config.ts`.

- [x] Validate resource digests, counts and all association references; selectively commit only the five resource files and push current main without force.
- [x] Pin a manifest containing full resource commit, bytes and SHA-256 per theme. Pinning compares local files to that commit; Vite refuses local payload/manifest mismatch.
- [x] Request both real CDN URLs and verify exact bytes and digests before integration claims.

## Task 2: Load data and repaint safely

**Files:** `src/file-icons.ts`, `src/sidebar.ts`, `src/zh-CN.ts`, `tests/gm.ts`, `tests/file-icons.test.ts`, `tests/navigation.test.ts`; new `tests/file-icon-loading.test.ts`.

**Interfaces:** `loadFileIconTheme(theme: FileIconTheme): Promise<boolean>`; existing `fileIcon(entry, theme, expanded): SVGElement` remains synchronous.

- [x] Replace JSON imports with manifest import and optional in-memory themes. Coalesce in-flight loads; verify raw UTF-8 content before JSON parse, accept only 2xx exact-URL anonymous responses, use a 15-second timeout, catch failures to false.
- [x] Cache envelope `{ sha256, text }` at `ogt:icons:v1:<theme>`; verify cache before use, ignore broken cache and try one download, tolerate cache writes failing.
- [x] Fall back synchronously for unloaded themes. Repaint selected visible icons after readiness without tree reconstruction; ignore callbacks after selection generation changes or destruction. Support initial and remote selections.
- [x] Add bilingual settings status for loading/fallback and explicit retry guidance; preserve selection.
- [x] Adapt existing artwork and navigation tests to preload verified fixtures. Extend the GM test transport for text while retaining JSON behavior.
- [x] Test default no-network, pending fallback, exact selected request, request coalescing, offline cache, stale/corrupt cache, invalid network payload/status/redirect/timeout, storage errors, explicit retry, theme switching race, replaced index, collapse and destruction.

## Task 3: Build and browser verification

**Files:** `dist/opsgittrees.user.js`, README and existing icon-related sections in architecture, interaction, requirements, technology; no unrelated cleanup.

- [x] Run `pnpm exec vitest run tests/file-icons.test.ts tests/file-icon-loading.test.ts tests/navigation.test.ts tests/storage.test.ts`; inspect structured report if parser output fails.
- [x] Run `pnpm typecheck`, `pnpm build`, `node --check dist/opsgittrees.user.js`; verify metadata, grants, license text, excluded payloads and exact production byte counts.
- [x] In a browser use production modules, real CDN text and controlled GM transport at the boundary to exercise pending, success, cache and failure. Do not claim this is a real ScriptCat reinstall.
- [x] Synchronize user-facing CDN/privacy/fallback descriptions, verify changed document links, remove throwaway QA files and stop temporary services.

## Task 4: Same-repository script-library artifacts

**Files:** new `scripts/build-file-icon-libraries.mjs`, new `tests/file-icon-libraries.test.ts`, `package.json`, generated `dist/file-icon-themes/`, usage in `docs/file-icon-library.md` and existing architecture/technology sections.

**Interface:** classic scripts extend `var OpsGitTreesIconThemes`; `material` and `atom` each expose `{ sourceRevision, dataSha256, data }`. Data exactly matches the corresponding canonical JSON. No remote imports, DOM, GM APIs or network code.

- [x] Generate one JS file per theme, a complete license copy and a library manifest with artifact byte lengths and SHA-384 integrity values. Verify canonical resource lengths and SHA-256 before any output writes.
- [x] Append generation to `pnpm build`; leave the main userscript's JSON loading path and `@require` metadata unchanged.
- [x] Exercise each artifact, both load orders and a strict userscript-like wrapper with Node VM; verify exact data, complete notices, integrity and deterministic non-destructive regeneration in an isolated output directory.
- [x] Run the scoped library tests, typecheck and full build; check generated JS syntax and unchanged main bundle fingerprint. Document local API and publication status without inventing a community ID or unpublished CDN URL.

## Task 5: Native main-userscript acceptance

- [x] Install the actual production artifact through ScriptCat's ordinary installer with human approval; verify the original UUID is enabled and includes the CDN permission. Preserve the earlier failed sctl receipt separately.
- [x] Observe real initial request failures retaining built-in defaults, selected theme and a complete usable index; explicitly retry both themes and inspect the resulting 14px artwork. No GM mock, payload injection or source change is used.
- [x] Reload with Atom selected; verify the saved choice, expanded directory and complete index. Observe a valid real GM cache hit with matching byte length and SHA-256 before the download branch.
- [x] Restore default icons and incidental settings, restore and reload-check the official update URL, stop the loopback installer and delete its temporary file. Record the observed environment, slow-network failures and successful native results in the existing technology document.
