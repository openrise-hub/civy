# Civy

**Where standout careers take shape.** Build, publish, and own your resume from a single source of truth.

Hosted version: [civy.live](https://civy.live)

## Overview

Civy is an open-source resume builder designed for people who care about how their work is presented. Edit with a real-time PDF preview, switch across multiple print-ready templates without reformatting your content, export clean ATS-friendly PDFs, and share a live web link that stays up to date whenever you edit your resume.

## Features

- **Real-time PDF preview**: Live side-by-side editing with `@react-pdf/renderer`, configurable typography, density, paper size (A4 / Letter), and accent colors.
- **11 built-in templates + custom presets**: Switch between Modern, Classic, Minimal, Professional, Creative, Executive, Academic, Dark, Teal, Compact, and Warm layouts without losing structure.
- **Shareable web links**: Publish resumes to custom vanity slugs with QR codes, print styles, Open Graph preview cards, and view/download analytics.
- **Portable import and export**: Import from PDF (including LinkedIn "Save to PDF"), YAML (Civy or RenderCV), JSON Resume, or CSV, and export PDF, Word (`.docx`), JSON Resume, Civy JSON/YAML, or full GDPR account archives.
- **Matching cover letters**: Draft and preview cover letters synced to your resume header, font, and accent color with PDF and `.docx` export.
- **Public link privacy and review mode**: Mask contact details, set optional passcodes or expiration dates, and share read-only reviewer feedback links.
- **Interactive sandbox (`/try`) and Developer API**: Try the full editor in-browser before signing up, or sync YAML resumes from Git/CLI via personal Bearer tokens (`/api/v1/resumes/:id/sync`).
- **9 languages with RTL support**: English, Spanish, French, German, Portuguese, Italian, Japanese, Chinese, and Arabic (RTL).
- **Version history and organization**: Restore previous snapshots, organize resumes into folders, and recover deleted resumes from trash.
- **Optional AI writing and ATS tools**: Bullet improvements, section rewrites, summary synthesis, skill suggestions, and ATS alignment using OpenRouter (bring your own key and model).

## Editions

Civy supports two runtime modes controlled by `NEXT_PUBLIC_CIVY_EDITION`:

- **`community`** (recommended for self-hosting): Removes SaaS workspace limits and hides billing prompts so you can run Civy freely on your own infrastructure.
- **`cloud`** (default): Enables subscription plans and workspace quotas used on hosted deployments such as [civy.live](https://civy.live).

## Tech Stack

- **Framework**: Next.js 16 (App Router, React 19, React Compiler), TypeScript
- **Styling & UI**: Tailwind CSS v4, `@base-ui/react`, Lucide icons
- **State & Validation**: Zustand, Zod v4
- **PDF & Parsing**: `@react-pdf/renderer`, `unpdf`, `yaml`, `qrcode`
- **Database & Auth**: Supabase (`@supabase/ssr`, `@supabase/supabase-js`)
- **Internationalization**: `next-intl` (9 locales)
- **Testing**: Vitest

## Self-Hosting & Local Development

### Prerequisites

- Node.js 22+
- A [Supabase](https://supabase.com) project (PostgreSQL database + Auth)

### Setup

1. Clone the repository and install dependencies:

```bash
git clone https://github.com/openrise-hub/civy.git
cd civy
npm install
```

2. Copy `.env.example` to `.env` and fill in your Supabase credentials:

```bash
cp .env.example .env
```

For self-hosting, set:

```env
NEXT_PUBLIC_CIVY_EDITION=community
NEXT_PUBLIC_APP_URL=http://localhost:3000
NEXT_PUBLIC_SITE_URL=http://localhost:3000
```

3. Apply the SQL migrations in `supabase/migrations/` to your Supabase project and add `${NEXT_PUBLIC_SITE_URL}/callback` to your Supabase Auth Redirect URLs.

4. Start the development server:

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### Docker Self-Hosting

```bash
cp .env.example .env
docker compose up --build -d
```

Docker builds run in `NEXT_PUBLIC_CIVY_EDITION=community` mode by default and expose Civy on port `3000`.

### Configuring AI Features (Optional)

AI endpoints use OpenRouter (`OPENROUTER_API_KEY` and optional `OPENROUTER_MODEL`, defaulting to `openrouter/free`).

Civy ships minimal baseline prompts for self-hosters in `src/lib/ai/prompts.ts`. You can override any or all prompts privately at runtime without modifying source files:

- Set `CIVY_PROMPTS_JSON` to a raw JSON object or base64-encoded JSON object mapping prompt keys (`improveTextSystem`, `improveTextUser`, `atsSystem`, `atsWithJdUser`, `atsGeneralUser`, `resumeSystem`, `improveSectionSystem`, `improveSectionUser`, `suggestSkillsSystem`, `suggestSkillsUser`, `improveSummarySystem`, `improveSummaryUser`) to custom templates.
- Or set individual environment variables such as `CIVY_PROMPT_ATS_SYSTEM` or `CIVY_PROMPT_IMPROVE_TEXT_USER`.

## Scripts

```bash
npm run dev        # Start local development server
npm run build      # Create production build
npm run start      # Start production server
npm run lint       # Run ESLint
npm run typecheck  # Run TypeScript type checks
npm test           # Run Vitest test suite
```

## License & Trademarks

- **Source code**: Licensed under the [GNU Affero General Public License v3.0 (AGPLv3)](LICENSE). If you run a modified version of Civy as a network service, AGPLv3 requires you to make the corresponding source code of your modifications available to your users.
- **Brand & trademarks**: The Civy name, `civy.live` domain, logos, and bespoke landing artwork are reserved and not covered by the AGPLv3 code license. See [TRADEMARK.md](TRADEMARK.md) for details.
