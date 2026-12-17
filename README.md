# Urban Air Quality Assistant

**A CPCB-compliant urban air quality monitoring, analysis, and grounded AI assistant platform for India.**

Participating in **Winter of Code Social (WOCS) 2026** — [https://woc.codesocial.tech](https://woc.codesocial.tech)

---

## Why This Project Matters

Urban air pollution is a daily public health challenge across Indian cities, yet raw environmental data is often fragmented, full of jargon, and disconnected from practical everyday decisions.

The Urban Air Quality Assistant bridges that gap by:

- **Using India's Official Standard**: Computes AQI deterministically using the **Central Pollution Control Board (CPCB) National Air Quality Index (NAQI)** methodology—never averaging raw pollutant concentrations or letting an LLM invent numbers.
- **Showing Full Context & Provenance**: Displays dominant pollutants, sub-indices, units, averaging periods, observation timestamps, data freshness, and explicit insufficient-data states.
- **Connecting Weather to Dispersion**: Models boundary-layer thermal inversion risk and wind dispersion potential alongside pollutant readings without claiming unsupported causation.
- **Providing Grounded Guidance**: Pairs an interactive AI assistant (OpenAI or an offline rule-based fallback engine) with server-verified station snapshots, while keeping recommendations cautious and non-medical.

---

## Core Features

- **Live Dashboard (`/dashboard`)**: CPCB National AQI score, 0–500 scale bar, dominant pollutant, PM2.5/PM10 highlights, WHO 2021 reference toggle, audience-specific non-medical guidance, and weather dispersion analysis.
- **Location Intelligence (`/locations`)**: Station directory with grid and India map views, optional browser geolocation proximity (Haversine distance), multi-city comparison matrix, and RFC 4180 CSV export.
- **Historical Trends (`/history`)**: 24h, 7d, 30d, and 90d AQI trajectories, individual pollutant curves against NAAQS limits, multi-city trend comparisons, share links, and CSV export.
- **Grounded AI Assistant (`/assistant`)**: Conversational Q&A anchored in server-retrieved CPCB measurements, 24h trends, weather context, and multi-city comparisons, with an inspectable grounding context drawer.
- **CPCB Methodology Reference (`/methodology`)**: Interactive breakdown of CPCB pollutant breakpoints, averaging periods, and health category definitions.

---

## Tech Stack

- **Framework**: Next.js 15 (App Router), React 19, TypeScript (strict mode)
- **Styling & UI**: Tailwind CSS, Radix UI primitives, Lucide icons, Recharts
- **Backend & Validation**: Next.js Route Handlers (`/api/health`, `/api/v1/*`), Zod
- **Database & ORM**: PostgreSQL 16 (via Docker Compose) & Prisma ORM _(schema and seed ready; runtime services currently use in-memory caching and provider adapters)_
- **External Providers (Optional)**: `data.gov.in` (CPCB), OpenAQ v3, OpenWeatherMap, OpenAI (`gpt-4o-mini`) — all backed by deterministic mock/rule-based fallbacks for local development
- **Testing & Tooling**: Vitest, React Testing Library, Playwright, ESLint, Prettier, pnpm

---

## Prerequisites

- **Node.js** `>= 20.0.0` (`.nvmrc` specifies `v22.20.0`)
- **pnpm** `>= 9.0.0`
- **Git**
- **Docker** _(optional)_ — only needed if you want to run a local PostgreSQL instance with `docker-compose.yml`

---

## Step-by-Step Local Setup

The app runs out of the box in local development mode using deterministic mock CPCB/weather providers and the rule-based AI fallback—no paid API keys or database are required to get started.

1. **Fork and clone the repository**

   ```bash
   git clone https://github.com/<your-username>/Urban-Air-Quality-Assistant.git
   cd Urban-Air-Quality-Assistant
   ```

2. **Install dependencies**

   ```bash
   pnpm install
   ```

3. **Set up environment variables**

   ```bash
   cp .env.example .env
   ```

   _(On Windows PowerShell: `Copy-Item .env.example .env`)_

   You can leave all API keys empty (`""`) for local development; the app will automatically fall back to mock environmental data and the rule-based assistant.

4. **Start the development server**

   ```bash
   pnpm dev
   ```

5. **Open the application**

   Visit [http://localhost:3000](http://localhost:3000) in your browser.

### Optional: Local PostgreSQL Setup (Prisma + Docker)

If you are working on database-related tasks:

1. Start PostgreSQL with Docker:
   ```bash
   docker compose up -d
   ```
2. `DATABASE_URL` in `.env.example` is pre-configured to match the local container settings in `docker-compose.yml`.
3. Generate the Prisma client, push the schema, and seed sample stations:
   ```bash
   pnpm db:generate
   pnpm db:push
   pnpm db:seed
   ```

### Verification Commands

Run these before opening a pull request:

```bash
pnpm typecheck      # TypeScript strict check (tsc --noEmit)
pnpm lint           # ESLint check (next lint)
pnpm format:check   # Prettier formatting check
pnpm vitest run     # Run unit and integration tests once
pnpm build          # Verify production Next.js build
```

Other scripts defined in `package.json`:

```bash
pnpm test           # Run Vitest in watch mode
pnpm test:ui        # Open Vitest UI
pnpm test:coverage  # Run tests with coverage report
pnpm test:e2e       # Run Playwright end-to-end tests
pnpm format         # Auto-format files with Prettier
pnpm db:studio      # Open Prisma Studio
pnpm audit          # Check dependency advisories
```

---

## Environment Variables

Defined and validated in `src/lib/env.ts` (see `.env.example` for template values):

| Variable              | Required | Default / Fallback                         | Description                                                              |
| --------------------- | -------- | ------------------------------------------ | ------------------------------------------------------------------------ |
| `NODE_ENV`            | No       | `development`                              | `development` \| `test` \| `production`                                  |
| `DATABASE_URL`        | No       | Local Postgres default in `src/lib/env.ts` | PostgreSQL connection string for Prisma                                  |
| `NEXT_PUBLIC_APP_URL` | No       | `http://localhost:3000`                    | Public base URL of the app                                               |
| `DATA_GOV_IN_API_KEY` | No       | Falls back to `MockAirQualityProvider`     | CPCB air quality API key from `data.gov.in`                              |
| `OPENAQ_API_KEY`      | No       | Falls back to `MockAirQualityProvider`     | OpenAQ v3 API key (used if `DATA_GOV_IN_API_KEY` is unset)               |
| `OPENWEATHER_API_KEY` | No       | Falls back to `MockWeatherProvider`        | OpenWeatherMap API key                                                   |
| `AI_PROVIDER`         | No       | `openai`                                   | `openai` \| `anthropic` _(OpenAI is currently wired in `ai.factory.ts`)_ |
| `OPENAI_API_KEY`      | No       | Falls back to `RuleBasedAiProvider`        | OpenAI API key for `gpt-4o-mini`                                         |
| `ANTHROPIC_API_KEY`   | No       | Optional in schema                         | Reserved for Anthropic provider support                                  |

---

## Folder Structure

```text
Urban-Air-Quality-Assistant/
├── docs/                       # PRD, architecture, AQI methodology, threat model, phase reports
├── prisma/                     # Prisma schema (schema.prisma) and seed script (seed.ts)
├── public/                     # Static icons and image assets
├── src/
│   ├── app/                    # Next.js App Router pages, layouts, and API route handlers
│   │   ├── (dashboard)/        # Dashboard, locations, history, assistant, methodology pages
│   │   └── api/                # /api/health and /api/v1/* REST endpoints
│   ├── components/             # UI primitives (Radix/Tailwind) and feature view components
│   ├── features/               # Domain logic (CPCB AQI engine, breakpoints, validation), schemas, types
│   ├── lib/                    # Env validation, constants, formatters, geo helpers, rate limiter
│   └── server/                 # Server services, in-memory cache, and data/weather/AI providers
├── tests/                      # Unit and integration tests (Vitest + React Testing Library)
├── .env.example                # Environment variable template (dummy values only)
├── AGENTS.md                   # Engineering, domain, security, and testing invariants
├── CONTRIBUTING.md             # Contributor workflow and WOCS 2026 guidelines
├── CODE_OF_CONDUCT.md          # Community standards
├── docker-compose.yml          # Local PostgreSQL 16 container setup
└── package.json                # Dependencies and npm/pnpm scripts
```

---

## Contributing & Winter of Code Social (WOCS) 2026

New contributors are warmly welcome—even if this is your first open-source contribution!

### Where to Start

1. Read [`CONTRIBUTING.md`](./CONTRIBUTING.md) and [`AGENTS.md`](./AGENTS.md) to understand project rules, domain invariants (CPCB AQI accuracy, grounded AI, no fabricated data), and PR expectations.
2. Browse the technical docs in [`docs/`](./docs/), especially [`docs/AQI_METHODOLOGY.md`](./docs/AQI_METHODOLOGY.md), [`docs/ARCHITECTURE.md`](./docs/ARCHITECTURE.md), and [`docs/THREAT_MODEL.md`](./docs/THREAT_MODEL.md).
3. Explore beginner-friendly modules:
   - Domain rules & tests: `src/features/air-quality/domain/` and `tests/unit/domain/`
   - Formatters & geo helpers: `src/lib/` and `tests/unit/lib/`
   - UI components: `src/components/`
   - Server providers & services: `src/server/`
4. Find open issues on GitHub: [Issues](https://github.com/harshiverse/Urban-Air-Quality-Assistant/issues) — look for the **`wocs`** label along with **`level 1`**, **`level 2`**, or **`level 3`**.
5. Register for WOCS 2026 at [https://woc.codesocial.tech](https://woc.codesocial.tech), comment on an issue to claim it, and wait to be assigned before starting work.

---

## License

Licensed under the [MIT License](./LICENSE).
