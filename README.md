# 刘闯的个人博客

基于 Astro 构建的静态个人博客，内容聚焦多智能体强化学习、动态通信、AI Agent 执行机制与大模型应用工程。

## 页面

- `/`：中文首页；`/en/`：英文首页
- `/research/` 与 `/en/research/`：DyComm-SAC、H-DyComm-MAPPO 与 AB-DyComm 的方法、证据和边界
- `/projects/` 与 `/en/projects/`：Relation Agent、FPAITrade、文档/PPT、QMIX 与 MiniMind 项目
- `/blog/` 与 `/en/blog/`：中英文 Markdown 技术文章
- `/about/` 与 `/en/about/`：教育背景、工作方式与联系方式

中文路径保持原有形式，英文镜像统一增加 `/en/` 前缀。页面右上角及移动菜单中的语言链接会跳转到当前页面的对应译文，而不是返回语言首页。

## 双语内容

文章按语言成对存放：

- 中文：`src/content/blog/zh/<slug>.md`
- 英文：`src/content/blog/en/<slug>.md`

每一对文章使用相同文件名、发布日期和 `translationKey`。中文 frontmatter 声明 `lang: zh-CN`，英文声明 `lang: en`；缺少任一译文会导致站点合同测试失败。界面和正文按页面语言完整分离，方法名、模型名、代码标识符与数学符号保留规范写法。

字体采用系统回退，不提交专有字体文件：中文正文优先使用宋体类字体，标题与界面优先使用黑体类字体；英文正文、标题与界面优先使用 Times New Roman；代码与 KaTeX 数学公式保持各自字体。

## 本地开发

```bash
npm install
npm run dev
```

质量检查与生产构建：

```bash
npm test
npm run check
npm run build
```

`npm test` 会先执行生产构建，再使用 Node 内置测试运行器检查双语路由、canonical/`hreflang`、文章配对、语言隔离和论文 SVG 资源。为避免 Astro 内容缓存临时文件竞争，请顺序运行检查与构建，不要在同一工作树中并发执行 `npm run check` 和 `npm run build`。

## 技术栈

- Astro 7
- Astro Content Collections
- Lucide Astro
- Astro Sitemap
- Vercel 静态部署

## 内容说明

公开数字来自简历、论文与源码静态审计。站点不包含个人照片，也不使用待核验的占位性能指标。AB-DyComm 文章只发布方法、性质与复杂度边界，不包含第五章实验设计、结果占位或经验效果声明。
