# Chinese Modern Sans Typography Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the Chinese SimSun/SimHei typography with the approved modern system sans-serif stack without changing English, code, mathematical, routing, or layout behavior.

**Architecture:** The site already selects font CSS custom properties by document language. Keep that architecture intact: strengthen its source contract first, then replace only the two Chinese property values in `global.css`. Verification checks the source declaration, the complete Astro build/test gates, and computed CSS variables in both language routes.

**Tech Stack:** Astro 7, CSS custom properties, Node.js built-in test runner, `@astrojs/check`, local browser audit.

---

## File structure

| File | Responsibility |
| --- | --- |
| `src/styles/global.css` | Defines the locale-aware CSS font custom properties used by the page body and headings. |
| `tests/site-contract.test.mjs` | Locks the exact approved Chinese declarations and English Times New Roman preservation. |
| `docs/superpowers/plans/2026-08-02-chinese-modern-sans-typography.md` | Records the implementation and acceptance sequence. |

### Task 1: Lock and implement the approved Chinese stack

**Files:**
- Modify: `tests/site-contract.test.mjs:156-164`
- Modify: `src/styles/global.css:13-14`

- [ ] **Step 1: Replace the permissive font-name assertions with an exact failing contract**

  Replace the body of `test('locale-aware chrome and font stacks are declared', ...)` with:

  ```js
  test('locale-aware chrome and font stacks are declared', () => {
    const layout = read('src/layouts/BaseLayout.astro');
    const css = read('src/styles/global.css');
    const approvedChineseStack = '"PingFang SC", "Microsoft YaHei", "Noto Sans CJK SC", "Source Han Sans SC", sans-serif';

    assertIncludes(layout, 'hreflang', 'src/layouts/BaseLayout.astro');
    assertIncludes(css, 'Times New Roman', 'src/styles/global.css');

    for (const variable of ['--font-zh-body', '--font-zh-display']) {
      const declaration = css.match(new RegExp(`${variable}:\\s*([^;]+);`))?.[1];
      assert.equal(declaration, approvedChineseStack, `Expected ${variable} to use the approved Chinese font stack`);
    }

    for (const retiredFont of ['SimSun', 'SimHei', 'Songti SC', 'Noto Serif CJK SC']) {
      assertExcludes(css, retiredFont, 'src/styles/global.css');
    }
  });
  ```

- [ ] **Step 2: Run the focused contract to verify the red state**

  Run:

  ```powershell
  node --test --test-name-pattern "locale-aware chrome and font stacks are declared" tests/site-contract.test.mjs
  ```

  Expected: one failure stating that `--font-zh-body` is still the old SimSun stack; all non-matching tests are skipped.

- [ ] **Step 3: Apply the minimal CSS implementation**

  Replace only these declarations in `src/styles/global.css`:

  ```css
  --font-zh-body: "PingFang SC", "Microsoft YaHei", "Noto Sans CJK SC", "Source Han Sans SC", sans-serif;
  --font-zh-display: "PingFang SC", "Microsoft YaHei", "Noto Sans CJK SC", "Source Han Sans SC", sans-serif;
  ```

  Do not alter `--font-en`, `--font-mono`, KaTeX selectors, language selectors, weights, colors, sizes, or layout rules.

- [ ] **Step 4: Run the focused contract to verify the green state**

  Run:

  ```powershell
  node --test --test-name-pattern "locale-aware chrome and font stacks are declared" tests/site-contract.test.mjs
  ```

  Expected: one passing test and all non-matching tests skipped.

- [ ] **Step 5: Commit the smallest complete implementation**

  Run:

  ```powershell
  git add -- src/styles/global.css tests/site-contract.test.mjs
  git commit -m "style: modernize Chinese font stack"
  ```

### Task 2: Verify production build behavior and browser font isolation

**Files:**
- Modify: none
- Test: `tests/site-contract.test.mjs`

- [ ] **Step 1: Run all repository quality gates**

  Run:

  ```powershell
  npm test
  npm run check
  npm run build
  git diff --check
  ```

  Expected: `npm test` passes all contract tests after building 24 pages, `npm run check` reports zero errors/warnings/hints, `npm run build` succeeds, and the whitespace check produces no output.

- [ ] **Step 2: Start a local preview and inspect both computed locale variables**

  Start the generated site with `npm run preview -- --host 127.0.0.1`, wait for the listening URL, then open `/` and `/en/` at both 1440px and 390px viewport widths. For each route, evaluate:

  ```js
  ({
    lang: document.documentElement.lang,
    fontSans: getComputedStyle(document.documentElement).getPropertyValue('--font-sans').trim(),
    fontDisplay: getComputedStyle(document.documentElement).getPropertyValue('--font-display').trim(),
    fontZhBody: getComputedStyle(document.documentElement).getPropertyValue('--font-zh-body').trim(),
    fontZhDisplay: getComputedStyle(document.documentElement).getPropertyValue('--font-zh-display').trim(),
    bodyFont: getComputedStyle(document.body).fontFamily,
    overflow: document.documentElement.scrollWidth > window.innerWidth,
  })
  ```

  Expected on `/`: `lang` is `zh-CN`, `fontSans` and `fontDisplay` resolve through the approved Chinese stack, and `overflow` is `false`. Expected on `/en/`: `lang` is `en`, `fontSans` and `fontDisplay` resolve through Times New Roman, and `overflow` is `false`.

- [ ] **Step 3: Stop the local preview and record the final repository state**

  Stop only the preview process that was started for this task. Then run:

  ```powershell
  git status --short
  git log -2 --oneline
  ```

  Expected: a clean working tree and the font implementation commit directly above the plan commit.

