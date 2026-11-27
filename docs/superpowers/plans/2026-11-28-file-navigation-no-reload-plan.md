# GitHub 文件点击无刷新 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Prevent ordinary file-tree clicks from causing a full GitHub page reload while preserving GitHub SPA navigation and browser modifier-click behavior.

**Architecture:** Keep file rows as real anchors. Add a small page-navigation bridge in `src/page.ts` that temporarily creates a light-DOM anchor and clicks it. `src/sidebar.ts` intercepts only unmodified primary clicks, saves the current view, and delegates through the bridge; GitHub remains responsible for rendering the destination page.

**Tech Stack:** TypeScript, DOM events, Vitest/jsdom, Vite userscript build.

**Spec:** `docs/superpowers/specs/2026-11-28-file-navigation-no-reload-design.md`

## Global Constraints

- Do not add dependencies.
- Do not call an undocumented `window.Turbo` API.
- Do not replace GitHub page content from the userscript.
- Preserve modified-click and middle-click browser behavior.
- Regenerate `dist/opsgittrees.user.js` after source changes.

## Review Focus

- A GitHub SPA delegate must receive a light-DOM anchor target rather than the Shadow DOM host.
- Ctrl/Cmd/Shift/Alt and middle-clicks must not be converted into same-tab navigation.
- The bridge anchor must be removed even when the synthetic click handler throws.
- Submodule parent-directory links must use the same behavior as file links.
- GitHub SPA lifecycle events must continue to drive current-file highlighting after the delegated navigation.

---

### Task 1: Add the navigation bridge and sidebar click policy

**Files:**
- Modify: `src/page.ts` — add the light-DOM navigation bridge.
- Modify: `src/sidebar.ts:162-166` — intercept only ordinary primary clicks and delegate file/submodule links.
- Test: `tests/navigation.test.ts` — add a regression test for light-DOM delegation and a modifier-click guard.

**Interfaces:**
- Produces: `relayPageNavigation(href: string): void` exported from `src/page.ts` and used by `src/sidebar.ts`.

- [ ] **Step 1: Write the failing tests**

Add tests that install a document click listener acting as GitHub's SPA delegate. Assert that a plain file click reaches the listener with an anchor whose root is the document, the delegate can prevent default, the original shadow anchor does not navigate, and the temporary anchor is gone. Dispatch a modified click and assert that no bridge anchor reaches the delegate.

- [ ] **Step 2: Run the navigation tests to verify failure**

Run: `pnpm vitest run tests/navigation.test.ts`
Expected: FAIL because the current file click does not create a light-DOM anchor and the modified-click guard does not exist.

- [ ] **Step 3: Implement the minimal bridge and click policy**

Export `relayPageNavigation(href)` from `src/page.ts`. It creates a temporary light-DOM anchor with the supplied href, appends it to `document.body`, invokes its click, and removes it in `finally`. In `src/sidebar.ts`, call `capture()` and `changed()` for every file-row click, but only call `preventDefault()` and the bridge for button `0` with no Ctrl, Meta, Shift, or Alt modifier. Apply the policy to both blob links and submodule parent-directory links.

- [ ] **Step 4: Run the navigation tests to verify the fix**

Run: `pnpm vitest run tests/navigation.test.ts`
Expected: PASS for all navigation tests, including the new regression cases.

- [ ] **Step 5: Commit**

```bash
git add src/page.ts src/sidebar.ts tests/navigation.test.ts docs/superpowers/specs/2026-11-28-file-navigation-no-reload-design.md docs/superpowers/plans/2026-11-28-file-navigation-no-reload-plan.md
git commit -m "fix: delegate file navigation outside shadow dom"
```

### Task 2: Verify the shipped userscript

**Files:**
- Modify: `dist/opsgittrees.user.js` — generated output only.

- [ ] **Step 1: Run the full verification suite**

Run: `pnpm test && pnpm typecheck && pnpm build && git diff --check`
Expected: all Vitest tests pass, TypeScript exits successfully, Vite emits `dist/opsgittrees.user.js`, and `git diff --check` has no output.

- [ ] **Step 2: Commit the regenerated artifact if it is not included**

Use the repository's selective commit workflow for any generated bundle changes. Do not manually edit the bundle.
