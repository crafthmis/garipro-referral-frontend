# GariPro Referral Frontend — Coding Instructions

Imported from the amerxi standards (`amerxi/.github/copilot-instructions.md`), with the Phaser and town-board parts removed and the data layer changed to the real backend. The theme, tokens and component patterns are the same, with no departure.

## Project overview

Web app for the GariPro instructor-referral platform. It talks to `garipro-referral-backend` (port 3610) over HTTP with JWT auth and the `{ success, data, error, message }` envelope. Roles: `student`, `instructor`, `content_creator`, `admin`.

| Layer | Technology |
|---|---|
| Framework | Next.js 16 (App Router, webpack dev), React 19 |
| Language | TypeScript (strict) |
| Styling | CSS Modules + CSS variables (`src/styles`), Tailwind only through the existing config |
| Icons | `lucide-react` |
| Toasts | `react-toastify` |
| Dev server | `npm run dev` → http://localhost:3611 |
| API base | `NEXT_PUBLIC_API_URL` (`.env.local`, gitignored) |

## Non-negotiable rules

1. **No `any`.** Use an interface, `unknown` with a type guard, or a union.
2. **CSS Modules only.** No inline static styles and no bare Tailwind in JSX. Runtime-computed values (`style={{ color: scoreColor }}`) are allowed.
3. **Every `console` call carries a `[ModuleName]` tag**, e.g. `console.error('[SchoolService] Failed to load:', error)`.
4. **Never introduce a raw hex or rgba value** that is not in the colour system below. Add a CSS variable first, then use `var()`.
5. **Menus and pages are driven by the user's permissions** (`hasPermission`), not by hard-coded role checks.
6. **No secrets in the repo.** `.env.local` is ignored.

## Service file rules (`src/api/`)

- Export **pure functions only**. No classes, no default export.
- **Never import one service file from another.** Compose at the hook or page level. The shared HTTP helpers (`http.ts`, `tokenService.ts`) are the only shared imports.
- One file per domain (`schoolService.ts`, `instructorService.ts` …). Private helpers go at the bottom, prefixed `_`.
- Network calls are async and return the unwrapped `data`. **Failures throw `ApiError`** (or an `Http*Error`); each domain has an `*Errors.ts` that classifies them into messages. This replaces the amerxi "never throw" rule, which belonged to localStorage services.
- Types for a domain live in `src/types/<domain>.ts` and match the backend's JSON exactly (snake_case keys). When the backend shape and the types disagree, the backend wins.

## File and folder conventions

```
src/
  api/          one file per domain, plus __tests__/*.node.test.mjs
  app/          Next.js pages and layouts only (no hooks or logic)
  components/   UI by domain; common/ for generic parts (Card, Dialog, Form, DataTable …)
  contexts/     React context providers (Auth, Theme, Loading, Toast)
  config/       siteConfig.ts (role homes, public paths)
  hooks/        globally reused hooks
  styles/       tokens, globals.css, toast.css only
  types/        TypeScript types per domain
  utils/        pure functions with no React dependency
```

Component folder: `ComponentName/index.tsx` (public surface), `ComponentName.module.css` (same name), optional `ComponentName.types.ts`, `hooks/useComponentName.ts`, `components/SubPart.tsx` + `.module.css`.

**Import order:** React / Next.js, third-party, internal `@/` absolute, internal relative, `import type`, the CSS module last.

## Naming

| Item | Convention | Example |
|---|---|---|
| Component / folder | PascalCase | `ApplicationsQueue` |
| Hook file | camelCase with `use` | `useApplications.ts` |
| Service file | camelCase + `Service` | `schoolService.ts` |
| CSS module class | camelCase | `styles.titleSection` |
| Interface | PascalCase, no `I` prefix | `School` |
| Boolean | `is` / `has` / `can` | `isLoading`, `canSubmit` |
| Callback prop | `on` prefix | `onSave` |
| Event handler | `handle` prefix | `handleSave` |

## Component structure order

1. `'use client'` if needed. 2. Imports. 3. Interfaces and types. 4. Small local sub-components. 5. The default-exported component: hooks, derived state and memos, effects, `handle*` handlers, render.

ESLint restricts raw `<button>` and `<table>`; use the `common` Form and DataTable components.

## Commands

```powershell
npm run dev          # http://localhost:3611
npm run build
npm run lint         # eslint src/**/*.{ts,tsx}
npm run lint:css     # stylelint src/**/*.module.css
npm run test:api     # node tests for src/api
npx tsc --noEmit
```

## Dashboard colour system

All dashboard components share one fixed set of tokens. **Never introduce a raw hex or rgba value that is not listed.** If a new colour is truly needed, add a `--dash-*` or `--bg-*` variable to `src/styles` first and reference it with `var()`. Primary colour is emerald (`#065f46` emerald-800).

### Page backgrounds (CSS variables)

| Variable | Used by | Description |
|---|---|---|
| `--bg-dashboard` | role dashboards | Dual radial emerald glow, the rich dark green background |
| `--bg-instructor` | list pages | 270° side-sweep linear glow, subtle |
| `--bg-student` | result pages | Single radial glow, lighter |

Never copy-paste the raw gradient; reference the variable.

### Surfaces and borders

| Token | Hex | Tailwind |
|---|---|---|
| Card background (`--color-surface`) | `#1e293b` | slate-800 |
| Card border and divider (`--color-surface-border`) | `#334155` | slate-700 |
| Primary action background | `#065f46` | emerald-800 |
| Primary action hover | `#047857` | emerald-700 |
| Primary action border | `#059669` | emerald-600 |

Gradient primitives inside cards: `rgba(16, 185, 129, …)` emerald-500, `rgba(5, 150, 105, …)` emerald-600, `rgba(6, 78, 59, …)` emerald-900, `rgba(15, 23, 42, …)` slate-900, `rgba(30, 41, 59, …)` slate-800. Cards use a multi-layer `background:` with a per-card radial gradient on top and `var(--color-surface)` as the solid fallback at the end.

### Text

| Token | Hex | Tailwind |
|---|---|---|
| Body (light) | `#f1f5f9` | slate-100 |
| Body (muted) | `#e2e8f0` | slate-200 |
| Subtle | `#94a3b8` | slate-400 |
| Dimmed | `#64748b` | slate-500 |
| Disabled / placeholder | `#475569` | slate-600 |
| Emerald (action) | `#6ee7b7` | emerald-300 |
| Emerald (positive) | `#34d399` | emerald-400 |

### Card left-border accent

Every stat card, action tile and deadline row uses a **3px solid left border** from this set only:

| Variant | Solid hex | rgba (opacity 0.7) |
|---|---|---|
| green | `#34d399` | `rgba(34, 197, 94, 0.7)` |
| blue | `#60a5fa` | `rgba(59, 130, 246, 0.7)` |
| yellow | `#fbbf24` | `rgba(251, 191, 36, 0.7)` |
| purple | `#a78bfa` | `rgba(168, 85, 247, 0.7)` |
| red | `#f87171` | `rgba(239, 68, 68, 0.7)` |
| indigo | none | `rgba(99, 102, 241, 0.7)` |
| deadline ok | `#4ade80` | none |

Stat cards and action tiles use the rgba form with a matching tinted background gradient. Badge and deadline rows use the solid hex. Never mix the two forms for one semantic variant.

### Badge palette

```css
.badge-green  { background: rgba(52, 211, 153, 0.15); color: #34d399; border: 1px solid rgba(52, 211, 153, 0.25); }
.badge-blue   { background: rgba(96, 165, 250, 0.15); color: #60a5fa; border: 1px solid rgba(96, 165, 250, 0.25); }
.badge-yellow { background: rgba(251, 191, 36, 0.15);  color: #fbbf24; border: 1px solid rgba(251, 191, 36, 0.25); }
.badge-purple { background: rgba(167, 139, 250, 0.15); color: #a78bfa; border: 1px solid rgba(167, 139, 250, 0.25); }
.badge-red    { background: rgba(248, 113, 113, 0.15); color: #f87171; border: 1px solid rgba(248, 113, 113, 0.25); }
```
