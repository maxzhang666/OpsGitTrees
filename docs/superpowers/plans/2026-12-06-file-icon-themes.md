# File Icon Themes Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan. Checkboxes track deliverables, not separate approval gates.

**Goal:** Ship the approved built-in Material Icon Theme and Atom Material Icons alongside the existing default icons.

**Architecture:** Keep theme assets as generated, pinned JSON; resolve names and compound extensions locally and render only the visible rows. Extend the existing Settings and GM synchronization path rather than introducing a second settings store.

**Tech Stack:** TypeScript, native SVG/DOM, Vite userscript build, Vitest/jsdom, ScriptCat.

**Spec:** `docs/superpowers/specs/2026-12-06-file-icon-themes-design.md` (approved).

## Global Constraints

- Theme IDs: `default`, `material`, `atom`; default and invalid stored values resolve to `default`.
- Ship both selected upstream themes; do not silently drop Atom or replace upstream artwork with invented icons.
- No runtime network resources, extension code, fonts, or repository-content reads for icons.
- Preserve 24px rows, 14px icon boxes, arrows, navigation, selection, accessibility, search, expansion, and scroll.
- Symlinks and submodules retain the existing semantic link icon.
- Persist just the changed setting through existing merge/lock/notification behavior.
- Work on the current branch; no commit, push, package publishing, or unrelated cleanup.
- After all edits, run targeted tests, typecheck, build, then inspect the actual sidebar. Do not run a whole test suite.

## Review Focus

1. `package.json` must override `.json`; immediate-parent associations precede unscoped associations as in VS Code, and compound suffixes use the longest match within each scope; dotfiles and uppercase names remain deterministic.
2. Folder and file maps must not cross; expanded-folder icons and light-theme overrides must remain usable.
3. Switching locally or via a GM notification must preserve query, expansion, anchor, focus and scroll without directory HTTP.
4. Missing or invalid settings must not choose a new theme for existing users; unrelated remote settings must not overwrite a local choice.
5. Generated SVGs must be self-contained, and the distributable must retain upstream licenses without breaking userscript metadata.

## Task 1: Pin and generate theme data

**Owner:** theme-resources worker.

**Files:** create `scripts/generate-file-icons.mjs`, `src/file-icon-themes/{material,atom}.json`, `src/file-icon-themes/SOURCES.md`, and source license files under `src/file-icon-themes/`.

**Consumes:** Material Icon Theme v5.41.0; Atom Material Icons commit `329cfa9d91f25e7f2a9e06d5d7e82e3712228b0e`, including its pinned iconGenerator submodule when needed.

**Produces:** each JSON has `icons: Record<string,string>` (complete self-contained SVG strings), `file`, `folder`, optional `folderExpanded`, `fileNames`, `fileExtensions`, `folderNames`, `folderNamesExpanded` maps, and optional `light` with map/default overrides referring to the same `icons` dictionary. Map keys are lowercase. Do not include leading dots in extension keys.

- [x] Confirm exact asset licenses and pin all upstream inputs, not just extension metadata.
- [x] Generate the complete active filename/extension/folder mappings and only referenced SVGs; omit extension runtime, previews and unused alternate packs.
- [x] Preserve real upstream artwork, light overrides, open folders, and license notices; document source versions and counts.
- [x] Provide deterministic regeneration; reject unsupported/non-self-contained resources rather than emitting broken SVGs.

## Task 2: Integrate settings and sidebar

**Owner:** settings-sidebar worker.

**Files:** modify `src/types.ts`, `src/storage.ts`, `src/main.ts`, `src/sidebar.ts`, `src/style.css`, `src/zh-CN.ts`, `tests/storage.test.ts`, `tests/navigation.test.ts`.

**Consumes:** parent-owned `fileIcon(entry: TreeEntry, theme: FileIconTheme, expanded?: boolean): SVGElement` from `src/file-icons.ts`.

**Produces:** exported `FileIconTheme = 'default' | 'material' | 'atom'` in `src/types.ts`; required `Settings.iconTheme`.

- [x] Add default/validation, immediate changed-field submission, and existing GM observer handling for `iconTheme`.
- [x] Add a translated “File icon theme” select after language: Default icons / Material Icon Theme / Atom Material Icons.
- [x] Use `fileIcon` for rows; locally and remotely changing themes repaints the current window without rebuilding the index or resetting views.
- [x] Preserve existing control styling, fixed icon size, semantic labels, focus and visible-row notifications.
- [x] Cover stored legacy/invalid values, concurrent setting merges, local switch with filtering/scroll, remote change and reload in existing consumer tests.

## Task 3: Match and render themes

**Owner:** parent.

**Files:** create `src/file-icons.ts`, `tests/file-icons.test.ts`; modify `vite.config.ts` for bundled third-party notices.

- [x] Resolve symlink/submodule first, then theme-specific folder or file maps; exact filename precedes longest compound extension, then theme default, then Lucide.
- [x] Use only bundled SVG data; cache parsed static templates, clone per visible row, and display upstream light/dark variants through the existing host theme.
- [x] Test real upstream output for filename priority, common extensions, compound suffixes, uppercase/dotfiles, folders, generic fallback and semantic leaves for both themes.
- [x] Keep full upstream MIT notices in the distributed userscript, preserving its opening metadata block and existing notices.

## Task 4: Verify and document delivered behavior

**Owner:** parent.

**Files:** update `README.md`, `docs/roadmap.md`, `docs/interaction.md`, `docs/architecture.md`, `docs/requirements.md`, and this plan as applicable; regenerate `dist/opsgittrees.user.js`.

- [x] Complete implementation and all known fixes before checks.
- [x] Run `pnpm exec vitest run tests/file-icons.test.ts tests/storage.test.ts tests/navigation.test.ts`, `pnpm typecheck`, `pnpm build`.
- [x] Record resource counts and actual production-package increase separately from maintained source size.
- [x] Attempt the paired sctl installation, then use ScriptCat's ordinary human-confirmed installer when its 2 MiB source cap rejects the full package. Inspect two GitHub tabs: both themes, refresh persistence, cross-tab change, search/scroll preservation and light/dark appearance. Do not bypass human installation approval.
- [x] Run one scoped review after integration; address findings and repeat only affected checks after fixes.
- [x] Update existing product descriptions without adding README documentation navigation. Report any real environment limitation instead of calling unperformed checks passed.
