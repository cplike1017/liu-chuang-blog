import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const root = dirname(fileURLToPath(new URL('../package.json', import.meta.url)));
const read = (...parts) => readFileSync(join(root, ...parts), 'utf8');
const exists = (...parts) => existsSync(join(root, ...parts));
const siteUrl = 'https://liu-chuang-blog.vercel.app';

const pagePairs = [
  ['dist/index.html', 'dist/en/index.html', '/', '/en/'],
  ['dist/research/index.html', 'dist/en/research/index.html', '/research/', '/en/research/'],
  ['dist/projects/index.html', 'dist/en/projects/index.html', '/projects/', '/en/projects/'],
  ['dist/blog/index.html', 'dist/en/blog/index.html', '/blog/', '/en/blog/'],
  ['dist/about/index.html', 'dist/en/about/index.html', '/about/', '/en/about/'],
];

const postSlugs = [
  'agent-state-recovery',
  'dynamic-communication',
  'llm-fast-path',
  'minimind-attention',
  'multimodal-model-architecture',
  'adaptive-budget-dynamic-communication',
];

function readOutput(path) {
  assert.equal(exists(path), true, `Expected generated page: ${path}`);
  return read(path);
}

function assertIncludes(html, text, page) {
  assert.equal(html.includes(text), true, `Expected ${page} to contain ${text}`);
}

function assertExcludes(html, text, page) {
  assert.equal(html.includes(text), false, `Expected ${page} not to contain ${text}`);
}

function assertAlternate(html, hreflang, href, page) {
  const alternateLinks = html.match(/<link\b[^>]*>/g) ?? [];
  const found = alternateLinks.some(
    (link) => link.includes('rel="alternate"')
      && link.includes(`hreflang="${hreflang}"`)
      && link.includes(`href="${href}"`),
  );
  assert.equal(found, true, `Expected ${page} alternate ${hreflang} to use ${href}`);
}

function assertCanonical(html, href, page) {
  const links = html.match(/<link\b[^>]*>/g) ?? [];
  const found = links.some(
    (link) => link.includes('rel="canonical"') && link.includes(`href="${href}"`),
  );
  assert.equal(found, true, `Expected ${page} canonical to use ${href}`);
}

function assertLanguageSwitch(html, href, label, page) {
  const anchors = html.match(/<a\b[^>]*class="[^"]*language-switch[^"]*"[^>]*>.*?<\/a>/gs) ?? [];
  const found = anchors.some((anchor) => anchor.includes(`href="${href}"`) && anchor.includes(`>${label}</a>`));
  assert.equal(found, true, `Expected ${page} language switch to use ${href} and label ${label}`);
}

function readPostFilenames(locale) {
  const directory = join(root, 'src', 'content', 'blog', locale);
  assert.equal(exists('src', 'content', 'blog', locale), true, `Expected ${locale} blog content directory`);
  return readdirSync(directory)
    .filter((name) => name.endsWith('.md'))
    .sort();
}

test('every main page has Chinese and English output', () => {
  for (const [zh, en] of pagePairs) {
    assertIncludes(readOutput(zh), '<html lang="zh-CN"', zh);
    assertIncludes(readOutput(en), '<html lang="en"', en);
  }
});

test('generated pages publish reciprocal language alternates', () => {
  for (const [zh, en, zhPath, enPath] of pagePairs) {
    const zhHtml = readOutput(zh);
    const enHtml = readOutput(en);
    const zhHref = new URL(zhPath, siteUrl).href;
    const enHref = new URL(enPath, siteUrl).href;

    assertAlternate(zhHtml, 'zh-CN', zhHref, zh);
    assertAlternate(zhHtml, 'en', enHref, zh);
    assertAlternate(enHtml, 'zh-CN', zhHref, en);
    assertAlternate(enHtml, 'en', enHref, en);
  }
});

test('all blog posts are paired by slug and generate both routes', () => {
  const expectedFilenames = postSlugs.map((slug) => `${slug}.md`).sort();
  const zh = readPostFilenames('zh');
  const en = readPostFilenames('en');

  assert.deepEqual(zh, expectedFilenames);
  assert.deepEqual(en, expectedFilenames);

  for (const slug of postSlugs) {
    assert.equal(exists('dist', 'blog', slug, 'index.html'), true, `Expected Chinese post route: ${slug}`);
    assert.equal(exists('dist', 'en', 'blog', slug, 'index.html'), true, `Expected English post route: ${slug}`);
  }
});

test('approved vector figures exist and are used by Chinese research and new article output', () => {
  assert.equal(
    exists('public', 'images', 'research', 'hdycomm-mappo-framework.svg'),
    true,
    'Expected Chapter 4 vector asset',
  );
  assert.equal(
    exists('public', 'images', 'research', 'ab-dycomm-framework.svg'),
    true,
    'Expected Chapter 5 vector asset',
  );
  assertIncludes(
    readOutput('dist/research/index.html'),
    'hdycomm-mappo-framework.svg',
    'dist/research/index.html',
  );
  assertIncludes(
    readOutput('dist/blog/adaptive-budget-dynamic-communication/index.html'),
    'ab-dycomm-framework.svg',
    'dist/blog/adaptive-budget-dynamic-communication/index.html',
  );
});

test('homepage uses the semantic hero component instead of crossing line elements', () => {
  const zh = readOutput('dist/index.html');

  assertIncludes(zh, 'hero-communication-graph', 'dist/index.html');
  assertExcludes(zh, 'visual-line', 'dist/index.html');

  const en = readOutput('dist/en/index.html');
  assertIncludes(en, 'hero-communication-graph', 'dist/en/index.html');
  assertExcludes(en, 'visual-line', 'dist/en/index.html');
});

test('known interface labels do not leak between versions', () => {
  const zh = readOutput('dist/index.html');

  for (const label of ['SELECTED RESEARCH', 'LATEST WRITING', 'ENGINEERING EVIDENCE']) {
    assertExcludes(zh, label, 'dist/index.html');
  }

  const en = readOutput('dist/en/index.html').replaceAll('中文', '');
  for (const label of ['首页', '研究工作', '技术文章', '关于我', '联系我']) {
    assertExcludes(en, label, 'dist/en/index.html');
  }
});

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

test('homepages expose three method lines and paired switch targets', () => {
  const zh = readOutput('dist/index.html');
  const en = readOutput('dist/en/index.html');

  assertIncludes(zh, '>3</strong>', 'dist/index.html');
  assertIncludes(en, '>3</strong>', 'dist/en/index.html');
  assertIncludes(zh, 'href="/en/"', 'dist/index.html');
  assertIncludes(en, 'href="/"', 'dist/en/index.html');
});

test('research pages use the accepted Chapter 4 figure with localized captions', () => {
  const zh = readOutput('dist/research/index.html');
  const en = readOutput('dist/en/research/index.html');

  assertIncludes(zh, 'H-DyComm-MAPPO 的总体框架', 'dist/research/index.html');
  assertIncludes(en, 'Overall H-DyComm-MAPPO framework', 'dist/en/research/index.html');
  assertExcludes(zh, 'hierarchy-diagram', 'dist/research/index.html');
  assertExcludes(en, 'hierarchy-diagram', 'dist/en/research/index.html');
});

test('projects and about pages keep their interface language isolated', () => {
  const zhProjects = readOutput('dist/projects/index.html');
  const zhAbout = readOutput('dist/about/index.html');
  const enProjects = readOutput('dist/en/projects/index.html').replaceAll('中文', '');
  const enAbout = readOutput('dist/en/about/index.html').replaceAll('中文', '');

  assertExcludes(zhProjects, 'PROJECTS & SYSTEMS', 'dist/projects/index.html');
  assertExcludes(zhAbout, '>ABOUT<', 'dist/about/index.html');
  assert.doesNotMatch(enProjects, /[\u4e00-\u9fff]/);
  assert.doesNotMatch(enAbout, /[\u4e00-\u9fff]/);
});

test('paired article frontmatter declares locale and a shared translation key', () => {
  for (const slug of postSlugs) {
    assert.equal(exists('src', 'content', 'blog', 'zh', `${slug}.md`), true, `Expected Chinese source for ${slug}`);
    assert.equal(exists('src', 'content', 'blog', 'en', `${slug}.md`), true, `Expected English source for ${slug}`);
    const zh = read('src', 'content', 'blog', 'zh', `${slug}.md`);
    const en = read('src', 'content', 'blog', 'en', `${slug}.md`);

    assertIncludes(zh, 'lang: zh-CN', `zh/${slug}.md`);
    assertIncludes(en, 'lang: en', `en/${slug}.md`);
    assertIncludes(zh, `translationKey: ${slug}`, `zh/${slug}.md`);
    assertIncludes(en, `translationKey: ${slug}`, `en/${slug}.md`);
  }
});

test('AB-DyComm articles exclude the thesis experiment section', () => {
  const zh = read('src', 'content', 'blog', 'zh', 'adaptive-budget-dynamic-communication.md');
  const en = read('src', 'content', 'blog', 'en', 'adaptive-budget-dynamic-communication.md');

  assert.doesNotMatch(zh, /实验设计|结果占位|待执行|主结果/);
  assert.doesNotMatch(en, /experiment protocol|pending result|empirical result|main result/i);
  assert.match(zh, /覆盖缺口/);
  assert.match(en, /coverage deficit/i);
});

test('representative page pairs keep canonical, alternates, switches, dates, and language isolated', () => {
  const integrityPairs = [
    ...pagePairs,
    [
      'dist/blog/dynamic-communication/index.html',
      'dist/en/blog/dynamic-communication/index.html',
      '/blog/dynamic-communication/',
      '/en/blog/dynamic-communication/',
    ],
    [
      'dist/blog/adaptive-budget-dynamic-communication/index.html',
      'dist/en/blog/adaptive-budget-dynamic-communication/index.html',
      '/blog/adaptive-budget-dynamic-communication/',
      '/en/blog/adaptive-budget-dynamic-communication/',
    ],
  ];

  for (const [zh, en, zhPath, enPath] of integrityPairs) {
    const zhHtml = readOutput(zh);
    const enHtml = readOutput(en);
    const zhHref = new URL(zhPath, siteUrl).href;
    const enHref = new URL(enPath, siteUrl).href;

    assertIncludes(zhHtml, '<html lang="zh-CN"', zh);
    assertIncludes(enHtml, '<html lang="en"', en);
    assertCanonical(zhHtml, zhHref, zh);
    assertCanonical(enHtml, enHref, en);
    assertAlternate(zhHtml, 'zh-CN', zhHref, zh);
    assertAlternate(zhHtml, 'en', enHref, zh);
    assertAlternate(enHtml, 'zh-CN', zhHref, en);
    assertAlternate(enHtml, 'en', enHref, en);
    assertLanguageSwitch(zhHtml, enPath, 'EN', zh);
    assertLanguageSwitch(enHtml, zhPath, '中文', en);
    assert.doesNotMatch(enHtml.replaceAll('中文', ''), /[\u4e00-\u9fff]/, `Unexpected Chinese text in ${en}`);
  }

  const zhHistorical = readOutput('dist/blog/dynamic-communication/index.html');
  const enHistorical = readOutput('dist/en/blog/dynamic-communication/index.html');
  const zhAb = readOutput('dist/blog/adaptive-budget-dynamic-communication/index.html');
  const enAb = readOutput('dist/en/blog/adaptive-budget-dynamic-communication/index.html');

  assertIncludes(zhHistorical, '2026年7月20日', 'Chinese historical article date');
  assertIncludes(enHistorical, '20 July 2026', 'English historical article date');
  assertIncludes(zhAb, '2026年8月1日', 'Chinese AB-DyComm date');
  assertIncludes(enAb, '1 August 2026', 'English AB-DyComm date');
  assertExcludes(zhHistorical, 'Back to writing', 'Chinese historical article');
  assertExcludes(zhAb, 'ABOUT THIS BLOG', 'Chinese AB-DyComm article');

  for (const output of [
    'dist/index.html',
    'dist/en/index.html',
    'dist/research/index.html',
    'dist/en/research/index.html',
  ]) {
    const html = readOutput(output);
    assertExcludes(html, 'visual-line', output);
    assertExcludes(html, 'hierarchy-diagram', output);
  }
});

test('wide article figures and both language controls declare responsive accessible behavior', () => {
  const css = read('src', 'styles', 'global.css');
  const header = read('src', 'components', 'SiteHeader.astro');
  const hero = read('src', 'components', 'HeroCommunicationGraph.astro');
  const zhArticle = read('src', 'content', 'blog', 'zh', 'adaptive-budget-dynamic-communication.md');
  const enArticle = read('src', 'content', 'blog', 'en', 'adaptive-budget-dynamic-communication.md');

  assert.match(css, /\.prose figure\s*\{/);
  assert.match(css, /\.prose figcaption\s*\{/);
  assert.match(css, /\.prose\s*\{[\s\S]*?min-width:\s*0;/);
  assert.match(css, /\.prose > \.katex-display\s*\{[\s\S]*?overflow-x:\s*auto;/);
  assert.match(css, /@media \(prefers-reduced-motion: reduce\)/);
  assert.match(hero, /@media \(prefers-reduced-motion: reduce\)[\s\S]*?animation:\s*none\s*!important;/);
  assert.equal(
    header.match(/aria-label=\{localeInfo\[locale\]\.switchAria\}/g)?.length,
    2,
    'Expected both desktop and mobile language controls to have localized accessible names',
  );
  assertIncludes(zhArticle, 'target="_blank"', 'Chinese AB-DyComm source');
  assertIncludes(enArticle, 'target="_blank"', 'English AB-DyComm source');
});
