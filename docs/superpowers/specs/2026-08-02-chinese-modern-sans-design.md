# Chinese Modern Sans Typography Design

## Purpose

Replace the current Chinese SimSun/SimHei pairing with the approved modern sans-serif styling (option C). The change improves Chinese reading comfort while retaining the blog's existing bilingual separation and visual hierarchy.

## Scope

Only the Chinese font-family custom properties in `src/styles/global.css` change. Both Chinese body and display properties will use this ordered system-font stack:

```css
"PingFang SC", "Microsoft YaHei", "Noto Sans CJK SC", "Source Han Sans SC", sans-serif
```

The stack contains no bundled or downloaded font files. Each visitor's browser selects the first installed compatible font and falls back to a generic sans-serif font when necessary.

## Preserved Behavior

- Chinese pages (`html[lang='zh-CN']`) continue to resolve body and display fonts through the existing locale-aware CSS variables.
- Heading hierarchy remains clear through the current display-font assignment, weights, colors, and sizes; no heading spacing, color, or weight rules change.
- English pages (`html[lang='en']`) retain Times New Roman.
- Code remains on the existing monospace stack and KaTeX retains its own rendering behavior.
- Routing, localized content, language switches, figures, SEO metadata, and layout are outside this change.

## Verification

1. Update the source-contract test so it requires the four approved Chinese font names and no longer expects SimSun or SimHei.
2. Run the focused contract test red before the CSS change, then green after it.
3. Run the complete project test and production build.
4. Run the existing browser audit at desktop and mobile widths, verifying the Chinese stack on Chinese routes and Times New Roman on English routes.

## Acceptance Criteria

- `--font-zh-body` and `--font-zh-display` exactly start with the approved modern Chinese sans-serif stack and end in `sans-serif`.
- No SimSun, SimHei, Songti SC, or Noto Serif CJK SC remains in the Chinese font variables.
- English, code, and mathematical typography are unchanged.
- All automated checks pass with no changes outside the font variables and their direct validation expectations.
