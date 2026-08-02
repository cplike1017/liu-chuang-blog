# Bilingual Thesis Blog Integration Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Publish a complete Chinese/English Astro site, integrate the accepted Chapter 4 and Chapter 5 vector figures, publish the non-experimental AB-DyComm article, and replace the homepage graph with the approved hierarchical/adaptive-budget visual.

**Architecture:** Keep Chinese URLs unchanged and mirror every route under `/en/`. Route wrappers pass a locale into shared page/layout components; paired Markdown entries share slugs across `zh/` and `en/` content directories. Static contract tests build the site and verify route parity, language metadata, article pairing, vector assets, and removal of the old hero graph.

**Tech Stack:** Astro 7, TypeScript, Astro Content Collections, Markdown/KaTeX, Node's built-in test runner, inline SVG, CSS custom properties.

---

## File map

### Create

- `tests/site-contract.test.mjs` — generated-site and source pairing contracts.
- `src/i18n/config.ts` — locale type, route mapping, UI dictionary, date locale.
- `src/components/HeroCommunicationGraph.astro` — approved homepage SVG.
- `src/components/pages/HomePage.astro` — shared localized homepage.
- `src/components/pages/ResearchPage.astro` — shared localized research page.
- `src/components/pages/ProjectsPage.astro` — shared localized projects page.
- `src/components/pages/AboutPage.astro` — shared localized about page.
- `src/components/pages/NotFoundPage.astro` — shared localized 404 content.
- `src/components/pages/BlogIndexPage.astro` — language-filtered article index.
- `src/components/pages/BlogPostPage.astro` — localized article chrome.
- `src/pages/en/index.astro`, `research.astro`, `projects.astro`, `about.astro`, `404.astro` — English route wrappers.
- `src/pages/en/blog/index.astro`, `[...slug].astro` — English blog routes.
- `src/content/blog/zh/*.md` and `src/content/blog/en/*.md` — six paired posts per language.
- `public/images/research/hdycomm-mappo-framework.svg` — accepted Chapter 4 vector.
- `public/images/research/ab-dycomm-framework.svg` — accepted Chapter 5 vector.

### Modify

- `package.json` — add the contract-test script.
- `src/content.config.ts` — language and translation-key schema.
- `src/layouts/BaseLayout.astro` — locale metadata, alternates, localized chrome.
- `src/components/SiteHeader.astro`, `SiteFooter.astro` — locale-aware UI and switch.
- `src/styles/global.css` — language-specific font and emphasis variables.
- `src/pages/index.astro`, `research.astro`, `projects.astro`, `about.astro`, `404.astro` — Chinese wrappers.
- `src/pages/blog/index.astro`, `[...slug].astro` — Chinese content filters and slugs.

### Remove after replacement

- The five root-level Chinese Markdown files under `src/content/blog/` after their content is moved to `src/content/blog/zh/`.
- The old `.network-canvas`, `.visual-line`, and `.visual-node` homepage markup/CSS.
- The hand-built H-DyComm `.hierarchy-diagram` markup/CSS once the accepted Chapter 4 SVG is rendered.

## Task 1: Add failing bilingual site contracts

**Files:**
- Modify: `package.json`
- Create: `tests/site-contract.test.mjs`

- [ ] **Step 1: Add a build-backed test script**

Add to `package.json` scripts:

```json
"test": "npm run build && node --test tests/*.test.mjs"
```

- [ ] **Step 2: Write the route, article, asset, and language contracts**

Create `tests/site-contract.test.mjs` with these concrete expectations:

```js
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const root = dirname(fileURLToPath(new URL('../package.json', import.meta.url)));
const read = (...parts) => readFileSync(join(root, ...parts), 'utf8');
const exists = (...parts) => existsSync(join(root, ...parts));

const pagePairs = [
  ['dist/index.html', 'dist/en/index.html'],
  ['dist/research/index.html', 'dist/en/research/index.html'],
  ['dist/projects/index.html', 'dist/en/projects/index.html'],
  ['dist/blog/index.html', 'dist/en/blog/index.html'],
  ['dist/about/index.html', 'dist/en/about/index.html'],
];

const postSlugs = [
  'agent-state-recovery',
  'dynamic-communication',
  'llm-fast-path',
  'minimind-attention',
  'multimodal-model-architecture',
  'adaptive-budget-dynamic-communication',
];

test('every main page has Chinese and English output', () => {
  for (const [zh, en] of pagePairs) {
    assert.equal(exists(zh), true, zh);
    assert.equal(exists(en), true, en);
    assert.match(read(zh), /<html lang="zh-CN"/);
    assert.match(read(en), /<html lang="en"/);
  }
});

test('generated pages publish reciprocal language alternates', () => {
  for (const [zh, en] of pagePairs) {
    const zhHtml = read(zh);
    const enHtml = read(en);
    assert.match(zhHtml, /hreflang="en"/);
    assert.match(zhHtml, /hreflang="zh-CN"/);
    assert.match(enHtml, /hreflang="en"/);
    assert.match(enHtml, /hreflang="zh-CN"/);
  }
});

test('all blog posts are paired by slug', () => {
  const zh = readdirSync(join(root, 'src/content/blog/zh')).filter((name) => name.endsWith('.md')).sort();
  const en = readdirSync(join(root, 'src/content/blog/en')).filter((name) => name.endsWith('.md')).sort();
  assert.deepEqual(zh, en);
  assert.deepEqual(zh, postSlugs.map((slug) => `${slug}.md`).sort());
  for (const slug of postSlugs) {
    assert.equal(exists('dist', 'blog', slug, 'index.html'), true);
    assert.equal(exists('dist', 'en', 'blog', slug, 'index.html'), true);
  }
});

test('approved vector figures are used', () => {
  assert.equal(exists('public/images/research/hdycomm-mappo-framework.svg'), true);
  assert.equal(exists('public/images/research/ab-dycomm-framework.svg'), true);
  assert.match(read('dist/research/index.html'), /hdycomm-mappo-framework\.svg/);
  assert.match(read('dist/blog/adaptive-budget-dynamic-communication/index.html'), /ab-dycomm-framework\.svg/);
});

test('homepage uses the semantic hero component instead of crossing line elements', () => {
  const zh = read('dist/index.html');
  const en = read('dist/en/index.html');
  assert.match(zh, /hero-communication-graph/);
  assert.match(en, /hero-communication-graph/);
  assert.doesNotMatch(zh, /visual-line/);
  assert.doesNotMatch(en, /visual-line/);
});

test('known interface labels do not leak between versions', () => {
  const zh = read('dist/index.html');
  const en = read('dist/en/index.html').replaceAll('中文', '');
  assert.doesNotMatch(zh, /SELECTED RESEARCH|LATEST WRITING|ENGINEERING EVIDENCE/);
  assert.doesNotMatch(en, /首页|研究工作|技术文章|关于我|联系我/);
});
```

- [ ] **Step 3: Run the test and verify RED**

Run:

```powershell
npm test
```

Expected: the current Astro build succeeds, then tests fail because `/en/`, language content directories, accepted SVG assets, and the new hero component do not exist.

- [ ] **Step 4: Commit the failing contracts**

```powershell
git add package.json tests/site-contract.test.mjs
git commit -m "test: define bilingual site contracts"
```

## Task 2: Implement locale routing, metadata, and typography

**Files:**
- Create: `src/i18n/config.ts`
- Modify: `src/layouts/BaseLayout.astro`
- Modify: `src/components/SiteHeader.astro`
- Modify: `src/components/SiteFooter.astro`
- Modify: `src/styles/global.css`

- [ ] **Step 1: Add the focused source assertions before implementation**

Extend `tests/site-contract.test.mjs`:

```js
test('locale-aware chrome and font stacks are declared', () => {
  const layout = read('src/layouts/BaseLayout.astro');
  const css = read('src/styles/global.css');
  assert.match(layout, /hreflang/);
  assert.match(css, /Times New Roman/);
  assert.match(css, /SimSun/);
  assert.match(css, /SimHei/);
});
```

Run `node --test tests/site-contract.test.mjs` and verify it fails on the absent locale-aware declarations.

- [ ] **Step 2: Create typed locale configuration**

Create `src/i18n/config.ts` with this interface and route behavior:

```ts
export type Locale = 'zh-CN' | 'en';

export const localeInfo = {
  'zh-CN': { prefix: '', date: 'zh-CN', og: 'zh_CN', switchLabel: 'EN' },
  en: { prefix: '/en', date: 'en-GB', og: 'en_US', switchLabel: '中文' },
} as const;

const withSlash = (path: string) => path === '/' ? '/' : `/${path.replace(/^\/+|\/+$/g, '')}/`;

export function pathForLocale(pathname: string, locale: Locale): string {
  const base = pathname.replace(/^\/en(?=\/|$)/, '') || '/';
  const normalized = withSlash(base);
  return locale === 'en' ? (normalized === '/' ? '/en/' : `/en${normalized}`) : normalized;
}

export const ui = {
  'zh-CN': {
    brand: '刘闯', brandLine: '研究与工程', skip: '跳到正文',
    nav: ['首页', '研究', '项目', '文章', '关于'], contact: '联系我',
    footerIntro: '数学硕士在读，关注多智能体协同决策、智能体执行机制与大模型应用工程。',
  },
  en: {
    brand: 'Liu Chuang', brandLine: 'Research & Engineering', skip: 'Skip to content',
    nav: ['Home', 'Research', 'Projects', 'Writing', 'About'], contact: 'Contact',
    footerIntro: 'Mathematics master’s student working on multi-agent decision-making, agent execution, and applied large-model engineering.',
  },
} as const;
```

Expand the dictionary with the exact header/footer/accessibility strings used by the existing components; do not leave hard-coded Chinese in shared chrome.

- [ ] **Step 3: Localize `BaseLayout` and metadata**

Add `locale`, `alternatePath`, localized defaults, and localized children:

```astro
---
import type { Locale } from '../i18n/config';
import { localeInfo, pathForLocale, ui } from '../i18n/config';

interface Props {
  locale?: Locale;
  alternatePath?: string;
  title?: string;
  description?: string;
  image?: string;
  noindex?: boolean;
}

const locale = Astro.props.locale ?? 'zh-CN';
const currentPath = pathForLocale(Astro.url.pathname, locale);
const alternateLocale: Locale = locale === 'en' ? 'zh-CN' : 'en';
const alternatePath = Astro.props.alternatePath ?? pathForLocale(currentPath, alternateLocale);
const canonical = Astro.site ? new URL(currentPath, Astro.site) : new URL(currentPath, Astro.url);
const alternate = Astro.site ? new URL(alternatePath, Astro.site) : new URL(alternatePath, Astro.url);
---

<html lang={locale}>
  <head>
    <link rel="alternate" hreflang={locale} href={canonical} />
    <link rel="alternate" hreflang={alternateLocale} href={alternate} />
    <link rel="alternate" hreflang="x-default" href={locale === 'zh-CN' ? canonical : alternate} />
  </head>
  <body data-locale={locale}>
    <a class="skip-link" href="#main-content">{ui[locale].skip}</a>
    <SiteHeader locale={locale} alternatePath={alternatePath} />
    <main id="main-content"><slot /></main>
    <SiteFooter locale={locale} />
  </body>
</html>
```

Preserve the existing canonical, Open Graph, Twitter, favicon, theme, and no-index fields while localizing their values.

- [ ] **Step 4: Localize header/footer and add a route-aware language link**

Pass `locale` and `alternatePath`; use localized link labels and localized `/en/` hrefs. Keep the language switch visible in the desktop header and mobile navigation. Use a real anchor:

```astro
<a class="language-switch" href={alternatePath} hreflang={alternateLocale} lang={alternateLocale}>
  {localeInfo[locale].switchLabel}
</a>
```

- [ ] **Step 5: Add language font variables and emphasis rules**

In `src/styles/global.css`:

```css
:root {
  --font-zh-body: "SimSun", "宋体", "Songti SC", "Noto Serif CJK SC", serif;
  --font-zh-display: "SimHei", "黑体", "Microsoft YaHei", "Noto Sans CJK SC", sans-serif;
  --font-en: "Times New Roman", Times, serif;
}

html[lang='zh-CN'] body { font-family: var(--font-zh-body); }
html[lang='zh-CN'] :is(h1, h2, h3, h4, nav, button, .button, .eyebrow) { font-family: var(--font-zh-display); }
html[lang='en'] body,
html[lang='en'] :is(h1, h2, h3, h4, nav, button, .button, .eyebrow) { font-family: var(--font-en); }

.prose strong { color: var(--dark-red); font-weight: 800; }
.prose mark { padding-inline: .18em; background: var(--cream); color: var(--navy); font-weight: 700; }
```

Keep KaTeX and code font stacks unchanged.

- [ ] **Step 6: Run checks and commit**

Run `npm run check` and `node --test tests/site-contract.test.mjs`. The full contract suite may still fail because English page routes are introduced in later tasks, but the focused locale declaration test must pass.

```powershell
git add src/i18n src/layouts/BaseLayout.astro src/components/SiteHeader.astro src/components/SiteFooter.astro src/styles/global.css tests/site-contract.test.mjs
git commit -m "feat: add locale-aware site chrome"
```

## Task 3: Build the shared bilingual homepage and approved hero SVG

**Files:**
- Create: `src/components/HeroCommunicationGraph.astro`
- Create: `src/components/pages/HomePage.astro`
- Modify: `src/pages/index.astro`
- Create: `src/pages/en/index.astro`

- [ ] **Step 1: Add homepage-specific failing assertions**

Add to the contract test:

```js
test('homepages expose localized method counts and paired switch targets', () => {
  const zh = read('dist/index.html');
  const en = read('dist/en/index.html');
  assert.match(zh, />3<\/strong>/);
  assert.match(en, />3<\/strong>/);
  assert.match(zh, /href="\/en\/"/);
  assert.match(en, /href="\/"/);
});
```

Run `npm test`; verify the English homepage and semantic hero assertions fail.

- [ ] **Step 2: Create `HeroCommunicationGraph.astro`**

Use the approved A direction with a stable `viewBox="0 0 280 390"`. The component must contain:

```astro
<div class="hero-communication-graph" aria-hidden="true">
  <svg viewBox="0 0 280 390" focusable="false">
    <g class="type-cluster type-cluster--a">
      <rect x="38" y="75" width="86" height="150" rx="8" />
      <circle cx="65" cy="122" r="16" /><circle cx="101" cy="121" r="16" />
      <circle cx="67" cy="183" r="16" /><circle cx="100" cy="181" r="16" />
    </g>
    <g class="type-cluster type-cluster--b">
      <rect x="156" y="75" width="86" height="150" rx="8" />
      <circle cx="183" cy="122" r="16" /><circle cx="218" cy="121" r="16" />
      <circle cx="184" cy="183" r="16" /><circle cx="218" cy="181" r="16" />
    </g>
    <path class="edge edge--stable" d="M103 149C133 126 150 126 178 149" />
    <g class="edge-group edge-group--dynamic">
      <path d="M68 129L96 172" /><path d="M94 122L69 176" />
      <path d="M186 128L216 171" /><path d="M214 124L188 176" />
    </g>
    <g class="budget-meter">
      <rect x="61" y="240" width="158" height="22" rx="11" />
      <rect class="budget-meter__fill" x="63" y="242" width="83" height="18" rx="9" />
      <text x="140" y="255">adaptive budget · kₜ = 2 / 4</text>
    </g>
    <text class="graph-equation" x="140" y="316">Gₜ = Gⁱⁿᵗᵉʳ ∪ Gₜⁱⁿᵗʳᵃ</text>
  </svg>
</div>
```

Use spaced blue/orange-red edges with arrow markers; do not draw intersecting diagonal red lines. Reproduce the accepted companion geometry from `C:/Users/15837/Documents/Codex/2026-07-15/zhe/.superpowers/brainstorm/blog-redesign-20260801/content/hero-visual-directions.html`, option A. Add only a subtle opacity/flow animation and disable it under reduced motion.

- [ ] **Step 3: Extract the homepage into `HomePage.astro`**

Move the existing homepage markup/styles into a shared component that accepts `locale: Locale`. Define complete Chinese and English copy objects in its frontmatter. Localize all currently English eyebrow labels on the Chinese page, including selected research, engineering evidence, and latest writing.

Update the method summary and metric from two methods to three:

- Chinese method line: `DyComm-SAC / H-DyComm-MAPPO / AB-DyComm`.
- English method line: the same canonical method names with English explanatory copy.

Add a third research note linking to `/blog/adaptive-budget-dynamic-communication/` or its `/en/` counterpart.

- [ ] **Step 4: Replace route files with locale wrappers**

```astro
---
import HomePage from '../components/pages/HomePage.astro';
---
<HomePage locale="zh-CN" />
```

and:

```astro
---
import HomePage from '../../components/pages/HomePage.astro';
---
<HomePage locale="en" />
```

- [ ] **Step 5: Run homepage contracts and commit**

Run `npm test`. Homepage-specific tests must pass; failures for unfinished English routes/articles remain expected.

```powershell
git add src/components/HeroCommunicationGraph.astro src/components/pages/HomePage.astro src/pages/index.astro src/pages/en/index.astro tests/site-contract.test.mjs
git commit -m "feat: add bilingual homepage and research visual"
```

## Task 4: Replace the Chapter 4 diagram and localize the research page

**Files:**
- Create: `public/images/research/hdycomm-mappo-framework.svg`
- Create: `src/components/pages/ResearchPage.astro`
- Modify: `src/pages/research.astro`
- Create: `src/pages/en/research.astro`

- [ ] **Step 1: Strengthen the failing research contract**

```js
test('research pages use the accepted Chapter 4 figure with localized captions', () => {
  const zh = read('dist/research/index.html');
  const en = read('dist/en/research/index.html');
  assert.match(zh, /H-DyComm-MAPPO 的总体框架/);
  assert.match(en, /Overall H-DyComm-MAPPO framework/);
  assert.doesNotMatch(zh, /hierarchy-diagram/);
  assert.doesNotMatch(en, /hierarchy-diagram/);
});
```

Run `npm test` and verify it fails because the English route and accepted asset are absent.

- [ ] **Step 2: Copy the accepted vector asset without editing it**

```powershell
Copy-Item -LiteralPath 'D:\CodeSource\NJUST\img\chap4\hdycomm_mappo_framework.svg' -Destination 'public\images\research\hdycomm-mappo-framework.svg'
```

Verify the copy hash matches the thesis source:

```powershell
Get-FileHash 'D:\CodeSource\NJUST\img\chap4\hdycomm_mappo_framework.svg'
Get-FileHash 'public\images\research\hdycomm-mappo-framework.svg'
```

Expected: identical SHA-256 values.

- [ ] **Step 3: Extract and fully localize the research page**

Create `ResearchPage.astro` with shared markup/styles and complete Chinese/English copy. Replace only the hand-built H-DyComm hierarchy sketch with:

```astro
<figure class="framework-figure framework-figure--wide">
  <a class="figure-link" href="/images/research/hdycomm-mappo-framework.svg" target="_blank" rel="noreferrer">
    <img
      src="/images/research/hdycomm-mappo-framework.svg"
      alt={copy.hdycommFrameworkAlt}
      width="1920"
      height="1080"
      loading="lazy"
    />
  </a>
  <figcaption>{copy.hdycommFrameworkCaption}</figcaption>
</figure>
```

Keep the SMAC curves and evidence adjacent to the H-DyComm method. Translate all page prose, table/callout text, captions, labels, and accessibility strings. Canonical method names and formulas remain unchanged.

- [ ] **Step 4: Add Chinese and English route wrappers**

Use the same wrapper pattern as Task 3 for `/research/` and `/en/research/`.

- [ ] **Step 5: Run checks and commit**

Run `npm run check` and `npm test`. Research-specific tests must pass.

```powershell
git add public/images/research/hdycomm-mappo-framework.svg src/components/pages/ResearchPage.astro src/pages/research.astro src/pages/en/research.astro tests/site-contract.test.mjs
git commit -m "feat: publish bilingual Chapter 4 research figure"
```

## Task 5: Localize projects, about, and error pages

**Files:**
- Create: `src/components/pages/ProjectsPage.astro`
- Create: `src/components/pages/AboutPage.astro`
- Create: `src/components/pages/NotFoundPage.astro`
- Modify: `src/pages/projects.astro`, `about.astro`, `404.astro`
- Create: `src/pages/en/projects.astro`, `about.astro`, `404.astro`

- [ ] **Step 1: Add failing route/content assertions**

Extend `pagePairs` with the generated `/en/404/` page if Astro outputs it as a directory route. Add explicit checks that English projects/about output does not contain known Chinese interface phrases and that Chinese eyebrow labels are localized.

Run `npm test` and verify the new routes fail.

- [ ] **Step 2: Extract shared page components**

For each current page, preserve its structure, project facts, links, quantitative values, icons, and responsive styles. Replace hard-coded prose with complete Chinese/English copy selected by `locale`.

Translate descriptive prose faithfully. Do not translate repository names, product names, file names, metrics, code identifiers, model names, or URLs. Do not invent new metrics or claims.

- [ ] **Step 3: Add six wrappers and localized 404 navigation**

Each wrapper passes only its locale. The localized 404 component links back to `/` or `/en/` and uses the matching header/footer language.

- [ ] **Step 4: Run checks and commit**

Run `npm run check` and `npm test`; projects/about route contracts must pass.

```powershell
git add src/components/pages/ProjectsPage.astro src/components/pages/AboutPage.astro src/components/pages/NotFoundPage.astro src/pages/projects.astro src/pages/about.astro src/pages/404.astro src/pages/en/projects.astro src/pages/en/about.astro src/pages/en/404.astro tests/site-contract.test.mjs
git commit -m "feat: localize projects about and error pages"
```

## Task 6: Pair and translate the five historical articles

**Files:**
- Modify: `src/content.config.ts`
- Create: `src/components/pages/BlogIndexPage.astro`
- Create: `src/components/pages/BlogPostPage.astro`
- Modify: `src/pages/blog/index.astro`, `src/pages/blog/[...slug].astro`
- Create: `src/pages/en/blog/index.astro`, `src/pages/en/blog/[...slug].astro`
- Move: five current posts to `src/content/blog/zh/`
- Create: five complete translations under `src/content/blog/en/`

- [ ] **Step 1: Add frontmatter and route failures to the contract**

For each paired file, assert the Chinese frontmatter contains `lang: zh-CN`, the English frontmatter contains `lang: en`, and both contain the same `translationKey`.

Run `npm test`; verify it fails because language directories and paired routes are absent.

- [ ] **Step 2: Extend the content schema**

Add:

```ts
lang: z.enum(['zh-CN', 'en']),
translationKey: z.string(),
```

Keep all existing metadata fields.

- [ ] **Step 3: Move the Chinese articles and add explicit metadata**

Move without rewriting their substantive content:

- `agent-state-recovery.md`
- `dynamic-communication.md`
- `llm-fast-path.md`
- `minimind-attention.md`
- `multimodal-model-architecture.md`

Add `lang: zh-CN` and `translationKey: <slug>` to each. Keep current public slugs and published dates.

- [ ] **Step 4: Write complete English translations**

Use these exact titles:

- `Why Agents Need State Recovery: Engineering Four Execution Paths`
- `From Full Connectivity to Dynamic Top-k: How Multi-Agent Communication Graphs Learn`
- `Rule-Based Fast Paths and LLM Fallbacks: Call Boundaries in Development Logs`
- `Two Attention Extensions in MiniMind: Structure, Parameter Counts, and Boundaries`
- `From Tokens to Generation: Multimodal Model Architectures and PyTorch Implementations`

Translate every heading, paragraph, list item, blockquote, table label, image alternative text, and explanatory code comment. Preserve equations, code, paths, API names, metric values, and canonical model/method names. Set English reading times in `N min` form and localized English descriptions/tags.

- [ ] **Step 5: Implement language-filtered blog components and routes**

Filter by `post.data.lang`, sort by published date, and derive the public slug by removing the language directory prefix. Use `BlogIndexPage.astro` and `BlogPostPage.astro` for shared localized markup.

Both dynamic routes must use `getStaticPaths()` with only their language entries. Example:

```ts
const publicSlug = (id: string) => id.split('/').slice(1).join('/');
const posts = await getCollection('blog', ({ data }) => data.lang === 'en');
return posts.map((post) => ({ params: { slug: publicSlug(post.id) }, props: { post } }));
```

Use localized date formats, back links, tag labels, article sidebars, and alternate URLs.

- [ ] **Step 6: Run checks and commit**

Run `npm run check` and `npm test`. The historical article pairing tests must pass; only the not-yet-created AB-DyComm pair may fail if its assertion is already active.

```powershell
git add src/content.config.ts src/content/blog src/components/pages/BlogIndexPage.astro src/components/pages/BlogPostPage.astro src/pages/blog src/pages/en/blog tests/site-contract.test.mjs
git commit -m "feat: publish bilingual historical articles"
```

## Task 7: Publish the bilingual AB-DyComm article and Chapter 5 vector

**Files:**
- Create: `public/images/research/ab-dycomm-framework.svg`
- Create: `src/content/blog/zh/adaptive-budget-dynamic-communication.md`
- Create: `src/content/blog/en/adaptive-budget-dynamic-communication.md`

- [ ] **Step 1: Add the evidence-boundary regression test**

```js
test('AB-DyComm articles exclude the thesis experiment section', () => {
  const zh = read('src/content/blog/zh/adaptive-budget-dynamic-communication.md');
  const en = read('src/content/blog/en/adaptive-budget-dynamic-communication.md');
  assert.doesNotMatch(zh, /实验设计|结果占位|待执行|主结果/);
  assert.doesNotMatch(en, /experiment protocol|pending result|empirical result|main result/i);
  assert.match(zh, /覆盖缺口/);
  assert.match(en, /coverage deficit/i);
});
```

Run the focused test and verify RED because the article files do not exist.

- [ ] **Step 2: Copy and hash-check the accepted Chapter 5 vector**

```powershell
Copy-Item -LiteralPath 'D:\CodeSource\NJUST\img\chap5\abdycomm_framework.svg' -Destination 'public\images\research\ab-dycomm-framework.svg'
Get-FileHash 'D:\CodeSource\NJUST\img\chap5\abdycomm_framework.svg'
Get-FileHash 'public\images\research\ab-dycomm-framework.svg'
```

Expected: identical SHA-256 values.

- [ ] **Step 3: Write the Chinese article**

Use this metadata:

```yaml
title: "从固定 Top-k 到自适应预算：AB-DyComm 如何按累计关系质量选择通信边"
description: "拆解 AB-DyComm 的累计质量预算、覆盖缺口、硬图直通估计、方法性质与复杂度边界。"
published: 2026-08-01
tags: ["MARL", "AB-DyComm", "Dynamic Graph", "Adaptive Budget"]
featured: true
readingTime: "10 分钟"
lang: zh-CN
translationKey: adaptive-budget-dynamic-communication
```

Write the nine sections listed in the approved design. Include the authoritative SVG near the overall-framework section. State that the straight-through estimator is biased and that full-pair scoring remains quadratic. End with method/evidence boundaries, not experiments.

- [ ] **Step 4: Write the complete English counterpart**

Use the title `From Fixed Top-k to Adaptive Budgets: AB-DyComm via Cumulative Relation Mass`. Translate all prose, headings, captions, alternative text, and callouts. Preserve formulas and canonical terms. Use `readingTime: "10 min"`, `lang: en`, and the same translation key/date.

- [ ] **Step 5: Run the focused and full tests, then commit**

Run:

```powershell
node --test tests/site-contract.test.mjs
npm run check
npm test
```

Expected: article pairing, evidence-boundary, asset, and generated-route tests pass.

```powershell
git add public/images/research/ab-dycomm-framework.svg src/content/blog/zh/adaptive-budget-dynamic-communication.md src/content/blog/en/adaptive-budget-dynamic-communication.md tests/site-contract.test.mjs
git commit -m "feat: publish bilingual AB-DyComm article"
```

## Task 8: Complete language integrity, SEO, and responsive polish

**Files:**
- Modify: locale/page/component/style files touched by Tasks 2–7
- Modify: `tests/site-contract.test.mjs`
- Modify: `README.md`

- [ ] **Step 1: Add final generated-page integrity assertions**

Check the home, research, projects, blog index, about, one historical post, and AB-DyComm post in both languages for:

- correct `<html lang>`;
- reciprocal canonical/alternate links;
- current-page language switch;
- localized page titles/descriptions/dates;
- expected font declarations;
- absence of known opposite-language UI labels;
- no references to the old hero lines or hierarchy diagram.

Run `npm test` and verify any incomplete surfaces fail before polishing them.

- [ ] **Step 2: Audit every user-visible string**

Search Astro/Markdown files for old English eyebrow labels on Chinese pages and Chinese interface text on English pages. Approve only canonical technical names and the language-switch label. Correct accessibility labels, captions, metadata, footer, mobile menu, and 404 text.

- [ ] **Step 3: Verify responsive and emphasis behavior**

Ensure:

- the language control remains visible in desktop and mobile navigation;
- Times New Roman governs all English prose/headings/UI except code/math;
- Chinese prose/headings use the approved Song/Hei split;
- dark red, navy, cream, and mist emphasis remains selective;
- both wide framework SVGs remain legible, zoomable, and do not force horizontal page overflow;
- the hero graph remains clear at desktop, tablet, and phone widths;
- reduced-motion disables the edge animation.

- [ ] **Step 4: Update the README**

Document the `/en/` mirror, paired article directories, language metadata, font fallback policy, and test/build commands. Write the README in Chinese because it is repository documentation for the current owner; technical paths/commands remain literal.

- [ ] **Step 5: Run complete static verification and commit**

```powershell
npm test
npm run check
npm run build
git diff --check
git status --short
```

Expected: all commands exit 0; tests report zero failures; the only status changes are the planned files before commit.

```powershell
git add README.md package.json tests src public
git commit -m "feat: complete bilingual thesis blog integration"
```

## Task 9: Browser-rendered acceptance

**Files:**
- No production file changes unless visual inspection reveals a specific defect.
- Generated screenshots: ignored local QA directory only.

- [ ] **Step 1: Start the built preview**

```powershell
npm run preview -- --host 127.0.0.1
```

- [ ] **Step 2: Inspect required routes at 1440×1000 and 390×844**

Routes:

- `/` and `/en/`
- `/research/` and `/en/research/`
- `/blog/` and `/en/blog/`
- `/blog/dynamic-communication/` and `/en/blog/dynamic-communication/`
- `/blog/adaptive-budget-dynamic-communication/` and `/en/blog/adaptive-budget-dynamic-communication/`
- `/projects/`, `/en/projects/`, `/about/`, `/en/about/`

Capture screenshots of both homepages, both research pages, and both AB-DyComm articles at desktop and mobile widths.

- [ ] **Step 3: Exercise language switching**

From each inspected page, activate the language link and confirm it lands on the paired route with the same content identity/slug. Verify the browser document language and the visible navigation/content language change together.

- [ ] **Step 4: Inspect the two vector figures and hero graph**

Confirm:

- no clipped text or page overflow;
- full-size figure links open the SVG;
- Chapter 4/5 captions match the current language;
- the hero has no ambiguous strike-through crossings;
- the budget meter and group distinction remain legible on mobile;
- keyboard focus is visible and reduced-motion behavior is respected.

- [ ] **Step 5: Fix any observed defect with a failing contract or reproducible browser check, then re-run all gates**

For every defect, first add a focused failing assertion or record an exact screenshot/viewport reproduction. Apply the minimal correction and rerun:

```powershell
npm test
npm run check
npm run build
git diff --check
```

Commit only if a correction was required:

```powershell
git add --update
git commit -m "fix: resolve bilingual browser acceptance issues"
```

## Task 10: Final specification and repository audit

**Files:**
- Read-only audit of the completed branch.

- [ ] **Step 1: Re-read the approved design and check every requirement**

Compare `docs/superpowers/specs/2026-08-01-bilingual-thesis-blog-design.md` section by section against the final diff and rendered pages.

- [ ] **Step 2: Verify commit and worktree state**

```powershell
git log --oneline --decorate -12
git status --short --branch
git diff main...HEAD --stat
git diff main...HEAD --check
```

- [ ] **Step 3: Run fresh final evidence commands**

```powershell
npm test
npm run check
npm run build
```

Report exact pass/fail counts and build page count. Do not claim completion from earlier outputs or agent reports.

- [ ] **Step 4: Hand off the isolated branch**

Provide the branch/worktree location, commit list, screenshots, verification evidence, and any remaining limitations. Do not push, merge, or deploy without the user's explicit instruction.
