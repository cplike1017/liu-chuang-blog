# Bilingual Thesis Blog Integration Design

## 1. Goal and scope

The site will publish a complete Chinese and English experience, replace the simplified Chapter 4 research diagram with the accepted thesis figure, publish the non-experimental part of Chapter 5 as a new article, and replace the homepage's ambiguous communication graph with the approved hierarchical/adaptive-budget visual.

The Chinese site keeps its current public URLs. The English mirror uses the `/en/` prefix. Every current page and every current article receives an English counterpart. The Chapter 5 article is published in both languages.

Chapter 5's experiment section is explicitly out of scope. The article must not include experiment protocols, placeholder tables or figures, pending numerical results, or claims of empirical effectiveness.

## 2. Language architecture

### 2.1 Public routes

- Chinese: `/`, `/research/`, `/projects/`, `/blog/`, `/blog/<slug>/`, `/about/`.
- English: `/en/`, `/en/research/`, `/en/projects/`, `/en/blog/`, `/en/blog/<slug>/`, `/en/about/`.
- The language control links to the translation of the current page. It is a real anchor and remains usable without client-side JavaScript.
- Existing Chinese URLs remain unchanged. No redirect is required for them.

### 2.2 Shared rendering

Large pages become locale-aware shared page components. Small route files select `zh-CN` or `en`, so markup, responsive behavior, and research visuals are maintained once rather than copied into two independent page trees.

Shared UI strings live in a typed locale module. Header, footer, skip link, metadata defaults, dates, buttons, accessibility labels, article chrome, and error-page text all come from the selected locale.

### 2.3 Article pairing

Blog content is stored under language subdirectories with identical slugs:

- `src/content/blog/zh/<slug>.md`
- `src/content/blog/en/<slug>.md`

Frontmatter includes an explicit language and translation key. Chinese routes only load Chinese entries; English routes only load English entries. A post's alternate-language URL is derived from its shared slug/translation key.

The five current posts and the new AB-DyComm post must each exist in both languages. English articles are full translations, not summaries.

### 2.4 SEO and document semantics

`BaseLayout` receives the locale and alternate URL. It sets:

- the correct `<html lang>` value;
- localized title, description, Open Graph locale, and accessible labels;
- canonical URL for the current language;
- `rel="alternate"` links for `zh-CN`, `en`, and `x-default`.

The sitemap/build must expose both route trees. A missing translation is a build/test failure rather than a silent fallback that mixes languages.

## 3. Language and typography rules

### 3.1 No mixed interface language

Navigation, eyebrow labels, headings, summaries, calls to action, accessibility labels, metadata, date formatting, footer text, and article prose use one language per page.

Canonical research names and technical tokens remain unchanged where translation would be incorrect, including DyComm-SAC, H-DyComm-MAPPO, AB-DyComm, MAPPO, SAC, Top-k, GAT, GRU, mathematical notation, code identifiers, and library/model names.

### 3.2 Font stacks

Chinese pages:

- body and long-form prose: `SimSun`, `宋体`, `Songti SC`, `Noto Serif CJK SC`, serif;
- headings, navigation, buttons, labels, and compact UI: `SimHei`, `黑体`, `Microsoft YaHei`, `Noto Sans CJK SC`, sans-serif.

English pages:

- body, headings, navigation, buttons, and article prose: `Times New Roman`, Times, serif;
- code and mathematical rendering keep their existing mono/KaTeX fonts.

No proprietary font file is committed. The CSS requests the named system fonts first and uses compatible fallbacks when a visitor does not have them installed.

### 3.3 Emphasis system

- Navy communicates structure and headings.
- Dark red bold text marks conclusions, constraints, and high-value numbers.
- Cream backgrounds mark definitions and low-intensity callouts.
- Mist blue marks secondary labels, graph annotations, and supporting metadata.
- Entire paragraphs are not colored or bolded. Emphasis remains selective so hierarchy does not become noise.

## 4. Homepage visual and research narrative

### 4.1 Approved hero direction

The current absolutely positioned nodes and crossing lines are replaced by an inline, semantic SVG component. The approved direction combines:

- two type clusters;
- stable cross-type communication;
- dynamic within-type edges;
- a compact adaptive-budget indicator;
- the relation `G_t = G^inter ∪ G_t^intra`.

Edges use clear direction and spacing, so red accents cannot be read as a strike-through or error mark. The SVG has a stable `viewBox`, descriptive accessible text, and responsive sizing. Any subtle edge pulse is disabled under `prefers-reduced-motion`.

### 4.2 Homepage content integration

The research summary is updated from two to three method lines: DyComm-SAC, H-DyComm-MAPPO, and AB-DyComm. The latest-writing feed automatically includes the new Chapter 5 article by publication date. Chinese and English homepages use fully localized copy.

## 5. Research figures

The accepted thesis assets remain authoritative:

- Chapter 4: `D:/CodeSource/NJUST/img/chap4/hdycomm_mappo_framework.svg`.
- Chapter 5: `D:/CodeSource/NJUST/img/chap5/abdycomm_framework.svg`.

They are copied into `public/images/research/` with stable web names. The research page's hand-built H-DyComm hierarchy sketch is replaced by the Chapter 4 vector figure in a full-width, zoomable `<figure>`. Existing SMAC evidence remains immediately associated with H-DyComm-MAPPO.

The Chapter 5 vector figure appears in the new AB-DyComm article. Dense landscape figures are not squeezed into narrow columns; links open the original SVG in a new tab for detailed inspection. Captions and alternative text are localized.

## 6. Chapter 5 article

The new article explains only the material before the thesis experiment section:

1. Fixed Top-k's dynamic-member/fixed-budget limitation.
2. Effective candidate sets and maximum/minimum indegree bounds.
3. Receiver-wise normalized relation scores.
4. Descending cumulative mass and the shortest-prefix budget rule.
5. Coverage deficit when the maximum indegree prevents reaching the threshold.
6. Hard graph construction and the biased straight-through gradient estimator.
7. Temporal smoothing, SAC integration, and variable-indegree batching.
8. Minimal-cardinality, subgraph, threshold-monotonicity, distribution-concentration, fixed-Top-k degeneration, and conditional permutation-equivariance properties.
9. Complexity and evidence boundaries: full-pair scoring remains quadratic; active-edge aggregation is not evidence of lower real bandwidth, latency, or energy.

The article does not state or imply that AB-DyComm has completed empirical validation. It does not reproduce the thesis experiment-plan section.

## 7. Components and data flow

The implementation introduces focused units:

- locale configuration and route helpers;
- localized UI dictionaries;
- locale-aware `BaseLayout`, `SiteHeader`, and `SiteFooter`;
- shared locale-aware page components with small Chinese/English route wrappers;
- language-filtered blog indexes and article routes;
- the `HierarchicalCommunicationGraph` SVG component;
- paired Chinese/English Markdown articles.

Request flow:

1. The static route chooses a locale.
2. The route passes the locale to the shared page/layout component.
3. The layout resolves UI strings, typography variables, metadata, canonical URL, and alternate URL.
4. Blog routes filter the content collection by language and preserve the shared slug.
5. The language switch maps the current route to its paired static route.

No runtime translation service, cookie dependency, or hydration-only language state is introduced.

## 8. Failure behavior and accessibility

- A missing article counterpart fails the contract test/build rather than showing content from the wrong language.
- Unknown Chinese and English routes receive localized 404 pages and links back to the matching homepage.
- Language links expose meaningful accessible names and keep visible focus styles.
- Research figures have localized alternative text and captions; links state that they open the full figure.
- The hero SVG is decorative when adjacent copy conveys the same meaning, but its accessible description remains available when used as standalone content.
- Mobile layouts preserve a visible language switch inside the navigation menu.

## 9. Verification

Implementation follows test-first checkpoints. Contract tests first fail on the absent route pairs/assets and then verify:

- every expected Chinese route has an English route;
- article counts, slugs, language metadata, and translation keys match;
- generated pages have the correct `lang`, canonical, and `hreflang` values;
- English pages do not leak known Chinese UI labels and Chinese pages do not leak known English UI labels, excluding approved technical names and the language-switch label;
- Chapter 4 and Chapter 5 pages reference the accepted SVG assets;
- the homepage uses the semantic SVG component and no longer emits the old positioned line elements.

Final gates:

- contract tests;
- `npm run check`;
- `npm run build`;
- local browser inspection of Chinese/English home, research, blog index, one historical article, and the new Chapter 5 article at desktop and mobile widths;
- screenshots confirming typography, language switching, figure legibility, and hero-graph geometry.

## 10. Execution strategy

After the implementation plan is approved, Terra subagents execute bounded tasks sequentially under non-overlapping file ownership. Every task receives a specification-compliance review followed by a code-quality review. The primary agent independently checks the diff and runs the final verification suite; agent completion reports are not accepted as proof by themselves.
