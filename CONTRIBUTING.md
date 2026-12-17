# Contributing to Urban Air Quality Assistant

Thank you for your interest in contributing to **Urban Air Quality Assistant**, especially as part of **Winter of Code Social (WOCS) 2026**! Whether this is your first open-source pull request or your fiftieth, this guide will walk you through every step.

---

## 1. Winter of Code Social (WOCS) 2026 Overview

### Registration

Before claiming issues or opening pull requests for WOCS 2026, make sure you are officially registered on the WOCS portal:

- **WOCS Website**: [https://woc.codesocial.tech](https://woc.codesocial.tech)

### Difficulty Labels & Points

Issues participating in WOCS 2026 carry the `wocs` label and one difficulty label:

| Label     | Difficulty   | Points | Typical Scope                                                                                    |
| --------- | ------------ | ------ | ------------------------------------------------------------------------------------------------ |
| `level 1` | Beginner     | **2**  | Documentation fixes, small UI/accessibility bugs, unit tests, minor formatting/validation tweaks |
| `level 2` | Intermediate | **5**  | Bug fixes across domain/API/UI layers, provider edge cases, chart/component improvements         |
| `level 3` | Advanced     | **11** | Multi-layer features, database/provider integrations, security hardening, end-to-end test suites |

### Claiming an Issue

1. Browse open issues labeled `wocs` in [GitHub Issues](https://github.com/harshiverse/Urban-Air-Quality-Assistant/issues).
2. Read the issue description, expected outcome, and relevant files carefully.
3. **Comment on the issue** asking to be assigned (for example: _"Hi, I'm a WOCS 2026 contributor and would like to work on this issue. Can I be assigned?"_).
4. **Wait to be assigned** by a maintainer before starting work or opening a PR. This avoids duplicate effort and ensures fair assignment.
5. Work on **one claimed issue at a time** unless a maintainer approves otherwise.

---

## 2. Local Setup & Dependencies

### Prerequisites

- **Node.js** `>= 20.0.0` (`.nvmrc` specifies `v22.20.0`)
- **pnpm** `>= 9.0.0` (this repo uses `pnpm` and `pnpm-lock.yaml` — please do not use `npm` or `yarn` or commit `package-lock.json` / `yarn.lock`)
- **Git**
- **Docker** _(optional)_ — only needed if you work on PostgreSQL/Prisma tasks (`docker-compose.yml`)

### Setup Steps

1. Install dependencies:
   ```bash
   pnpm install
   ```
2. Copy `.env.example` to `.env`:
   ```bash
   cp .env.example .env
   ```
   _(On Windows PowerShell: `Copy-Item .env.example .env`)_
3. Start the dev server:
   ```bash
   pnpm dev
   ```
4. Open [http://localhost:3000](http://localhost:3000).

> **Note:** You do **not** need paid API keys or a running PostgreSQL instance for most tasks. When API keys are omitted, the app uses `MockAirQualityProvider`, `MockWeatherProvider`, and `RuleBasedAiProvider` with in-memory caching.

### Adding Dependencies

- **Do not add new packages** for small utilities that can be written cleanly with existing dependencies or standard TypeScript/Web APIs.
- If an issue genuinely requires a new dependency, explain why in the issue comments first and wait for maintainer approval.

---

## 3. Beginner Git & Pull Request Workflow

If you are new to Git and GitHub, follow these steps:

### Step 1: Fork the Repository

Click the **Fork** button at the top right of [https://github.com/harshiverse/Urban-Air-Quality-Assistant](https://github.com/harshiverse/Urban-Air-Quality-Assistant) to create your own copy under your GitHub account.

### Step 2: Clone Your Fork Locally

```bash
git clone https://github.com/<your-github-username>/Urban-Air-Quality-Assistant.git
cd Urban-Air-Quality-Assistant
```

Add the original repository as `upstream` so you can keep your fork up to date:

```bash
git remote add upstream https://github.com/harshiverse/Urban-Air-Quality-Assistant.git
```

### Step 3: Sync `main` and Create a Branch

Never commit directly to `main`. Create a descriptive branch for your issue:

```bash
git checkout main
git pull upstream main
git checkout -b fix/issue-12-short-description
```

Suggested branch prefixes: `fix/`, `feat/`, `test/`, `docs/`, `chore/`.

### Step 4: Make Your Changes & Test Locally

Keep your changes focused on the assigned issue. Run all verification checks before committing:

```bash
pnpm typecheck
pnpm lint
pnpm format:check
pnpm vitest run
pnpm build
```

### Step 5: Commit Your Changes

Write clear, concise commit messages (this repository uses Conventional Commit prefixes such as `feat(scope): ...`, `fix(scope): ...`, `docs: ...`, `test: ...`):

```bash
git status
git add <changed-files>
git commit -m "fix(aqi): handle fractional breakpoint boundaries"
```

> **Never commit `.env`, API keys, tokens, or personal data.**

### Step 6: Push & Open a Pull Request

```bash
git push -u origin fix/issue-12-short-description
```

Then open GitHub, click **Compare & pull request** against `harshiverse/Urban-Air-Quality-Assistant:main`, fill out the entire `.github/PULL_REQUEST_TEMPLATE.md` checklist, and reference the issue (for example, `Closes #12`).

---

## 4. Code Style & Conventions

This repository enforces strict TypeScript, ESLint, and Prettier rules:

- **TypeScript (`tsconfig.json`)**:
  - `strict: true`, `noUnusedLocals: true`, `noUnusedParameters: true`, `noUncheckedIndexedAccess: true`
  - Avoid `any` (`@typescript-eslint/no-explicit-any` warns); prefer explicit types and Zod runtime validation at API/provider boundaries.
  - Use `import type` for type-only imports (`@typescript-eslint/consistent-type-imports`).
- **ESLint (`eslint.config.mjs`)**:
  - Extends `next/core-web-vitals`, `next/typescript`, and `prettier`.
  - Avoid `console.log` (`no-console` warns; only `console.warn` and `console.error` are allowed when appropriate).
  - Prefix intentionally unused variables/arguments with `_`.
- **Prettier (`prettier.config.mjs`)**:
  - Single quotes (`'`), semicolons (`;`), 2-space indentation, `printWidth: 100`, ES5 trailing commas, LF line endings, and `prettier-plugin-tailwindcss` class sorting.
  - Run `pnpm format` to auto-format your changes.
- **Architecture Layering (`docs/ARCHITECTURE.md`)**:
  - `src/features/*/domain/` — Pure, framework-agnostic domain rules (CPCB AQI engine, breakpoints, unit conversions, data validation).
  - `src/server/` — Server-side services, caches, and provider adapters (`air-quality`, `weather`, `ai`).
  - `src/app/api/` — Next.js Route Handlers with Zod request validation and rate limiting.
  - `src/components/` & `src/app/(dashboard)/` — Accessible React UI components (no direct DB calls, no secrets, no duplicated domain calculations).

---

## 5. Project Rules & Domain Invariants

Please read [`AGENTS.md`](./AGENTS.md) before writing code. Key non-negotiable rules include:

1. **CPCB National AQI Accuracy**: Use the documented CPCB sub-index methodology and highest-valid-sub-index rule. Never average pollutant concentrations to derive overall AQI, and always enforce data sufficiency rules.
2. **Honest Data & Provenance**: Keep concentration, sub-index, overall AQI, forecast, and estimated values distinct. Never label cached, stale, historical, mock, or unavailable data as live observations.
3. **AI Safety & Grounding**: Deterministic TypeScript code owns AQI math—not the LLM. The browser must never submit authoritative AQI numbers to the assistant API, and responses must never offer medical diagnoses or unsupported causal claims.
4. **Security & Privacy**: Never expose server secrets with `NEXT_PUBLIC_`, never fetch arbitrary user-supplied URLs (SSRF), render untrusted text safely, and validate all inputs with Zod.
5. **Accessibility**: Use semantic HTML, keyboard navigation, visible focus states, and text labels alongside AQI colors (never rely on color alone).

---

## 6. AI Usage Policy

AI coding assistants (such as Copilot, ChatGPT, Claude, or Gemini) **are allowed**, subject to strict expectations:

1. **You must understand every line you submit.** Be prepared to explain how your code works during PR review.
2. **You must test your changes yourself.** Run `pnpm typecheck`, `pnpm lint`, `pnpm vitest run`, and `pnpm build`, and verify the behavior manually in the browser for UI changes.
3. **Disclose AI use in your PR.** Complete the AI-use section of the pull request template honestly, stating which tool you used and how you reviewed/verified the output.
4. **Unreviewed AI-generated PRs will be rejected.** PRs containing hallucinated APIs, unverified claims, unrelated churn, broken tests, or code the author cannot explain will be closed without points.

---

## 7. PR Review Expectations

A maintainer will review your PR for:

- **Scope**: Solves the assigned issue cleanly without unrelated file changes.
- **Correctness & Edge Cases**: Handles missing, invalid, or boundary inputs properly.
- **Tests**: Includes unit/integration tests for bug fixes or new behavior (`tests/`).
- **Checks Passing**: `typecheck`, `lint`, `format:check`, `vitest run`, and `build` all pass.
- **Documentation**: Updated if behavior, setup, or environment variables changed.

If changes are requested, push follow-up commits to the same branch and reply to review comments once addressed. Welcome to WOCS 2026!
