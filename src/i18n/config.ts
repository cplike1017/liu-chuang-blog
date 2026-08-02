export type Locale = 'zh-CN' | 'en';

export const localeInfo = {
  'zh-CN': {
    prefix: '',
    date: 'zh-CN',
    og: 'zh_CN',
    switchLabel: 'EN',
    switchAria: '切换到英文版',
  },
  en: {
    prefix: '/en',
    date: 'en-GB',
    og: 'en_US',
    switchLabel: '中文',
    switchAria: 'Switch to Chinese',
  },
} as const;

export const alternateLocale = (locale: Locale): Locale => locale === 'en' ? 'zh-CN' : 'en';

const withTrailingSlash = (pathname: string): string => {
  const clean = pathname.split(/[?#]/, 1)[0] || '/';
  return clean === '/' ? '/' : `/${clean.replace(/^\/+|\/+$/g, '')}/`;
};

export function pathWithoutLocale(pathname: string): string {
  const normalized = withTrailingSlash(pathname);
  if (normalized === '/en/') return '/';
  return normalized.startsWith('/en/') ? normalized.slice(3) : normalized;
}

export function pathForLocale(pathname: string, locale: Locale): string {
  const base = pathWithoutLocale(pathname);
  if (locale === 'zh-CN') return base;
  return base === '/' ? '/en/' : `/en${base}`;
}

const sharedNav = [
  { href: '/', key: 'home' },
  { href: '/research/', key: 'research' },
  { href: '/projects/', key: 'projects' },
  { href: '/blog/', key: 'blog' },
  { href: '/about/', key: 'about' },
] as const;

export const ui = {
  'zh-CN': {
    siteTitle: '刘闯｜多智能体决策与智能体工程',
    siteDescription: '刘闯的个人博客：多智能体强化学习、动态通信、智能体执行机制与大模型应用工程。',
    brand: '刘闯',
    brandLine: '研究与工程',
    brandAria: '刘闯个人博客首页',
    skip: '跳到正文',
    navigationAria: '主导航',
    mobileNavigationAria: '移动端导航',
    openMenu: '打开导航菜单',
    contact: '联系我',
    contactAria: '发送邮件给刘闯',
    mailContact: '邮件联系',
    location: '南京',
    footerIntro: '数学硕士在读，关注多智能体协同决策、智能体执行机制与大模型应用工程。',
    researchWork: '研究工作',
    technicalWriting: '技术文章',
    builtWith: '基于 Astro 构建',
    nav: sharedNav.map((item) => ({
      href: item.href,
      label: ({ home: '首页', research: '研究', projects: '项目', blog: '文章', about: '关于' } as const)[item.key],
    })),
  },
  en: {
    siteTitle: 'Liu Chuang | Multi-Agent Decision-Making and Agent Engineering',
    siteDescription: 'Liu Chuang’s blog on multi-agent reinforcement learning, dynamic communication, agent execution, and applied large-model engineering.',
    brand: 'Liu Chuang',
    brandLine: 'Research & Engineering',
    brandAria: 'Liu Chuang blog home',
    skip: 'Skip to content',
    navigationAria: 'Primary navigation',
    mobileNavigationAria: 'Mobile navigation',
    openMenu: 'Open navigation menu',
    contact: 'Contact',
    contactAria: 'Email Liu Chuang',
    mailContact: 'Email',
    location: 'Nanjing, China',
    footerIntro: 'Mathematics master’s student working on multi-agent decision-making, agent execution, and applied large-model engineering.',
    researchWork: 'Research',
    technicalWriting: 'Writing',
    builtWith: 'Built with Astro',
    nav: sharedNav.map((item) => ({
      href: item.href,
      label: ({ home: 'Home', research: 'Research', projects: 'Projects', blog: 'Writing', about: 'About' } as const)[item.key],
    })),
  },
} as const;
