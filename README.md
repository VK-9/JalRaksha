# JalRaksha (जल रक्षा)

**Ward-level water-contamination early-warning prototype for municipal ward officers.**  
*BUILD 2036 Hackathon · Frontier: Digital Infrastructure*

JalRaksha turns scattered citizen complaints (bad smell, discoloured tap water, bitter taste, or stomach illness) in **Hindi, Hinglish, or English** into structured, explainable spatial alerts for municipal ward staff — helping surface localized contamination clusters earlier for field inspection and lab testing.

> **Decision-support only.** JalRaksha flags *possible* water-quality risk for human follow-up. It never diagnoses illness or certifies water as safe or unsafe. Confirm with lab testing and field inspection.

---

## Live Demo & Walkthrough

- **Production URL:** https://jalraksha-indol.vercel.app/
- **Citizen Portal (`/`):** Public, mobile-first (`100dvh`, zero-scroll), defaults to **हिंदी** with one-tap toggle to **EN**. No login or personal data required.
- **Officer Console (`/officer`):** https://jalraksha-indol.vercel.app/officer — passcode-gated ward dashboard *(the demo passcode is shown directly in the passcode input placeholder for judges)*.
- **Demo Video (2 min narrated walkthrough):**

https://github.com/user-attachments/assets/36705bb9-14fa-420b-a13d-cd7b8db97179

### 2-Minute Demo Flow
1. **Report as a Citizen (`/`):** Tap `शिकायत दर्ज करें →` (or toggle to `EN`), pick an area on the live OpenStreetMap ward map (or search a sector), tap quick issue chips or type a Hinglish/Hindi note (e.g., *"Paani mein badbu hai aur bacche ko ulti ho rahi hai"*), and submit.
2. **Check Public Ward Status:** Tap **Check Water Distress Level** to view anonymised 48-hour counts, issue breakdown, and ward distress level (zero PII or raw text exposed).
3. **Triage as a Ward Officer (`/officer`):** Sign in with the demo passcode, view the incoming citizen report on the map and feed, and click **`Simulate outbreak`** to trigger a realistic burst of synthetic complaints near a simulated sewer/water cross-connection zone.
4. **Inspect & Act:** Open **`Why this fired`** on the resulting `CRITICAL` / `WARNING` alert to inspect the plain-language explanation (report count, symptoms, time window, nearby pipe proximity), then click **Acknowledge** → **Mark Resolved**, and **Reset demo** to clear synthetic items.

---

## Why We Built This (Documented Problem)

When sewage infiltrates a drinking-water main, early citizen complaints often go fragmented and unacted upon until an outbreak is already severe. In **Bhagirathpura, Indore (Dec 2025 – Feb 2026)**:

- Over **1,400** people reported diarrhoea symptoms in a locality of roughly **15,000** residents ([AOL / news wire](https://www.aol.com/news/contaminated-water-kills-least-10-103505386.html)).
- Reported death tolls varied across news accounts; a **judicial panel linked 24 of 36** reported deaths between 26 Dec 2025 and 25 Feb 2026 to sewage-contaminated supply, citing delays in the tender for a new pipeline ([Deccan Chronicle](https://www.deccanchronicle.com/amp/nation/judicial-panel-links-24-indore-water-deaths-to-sewage-contamination-1983479)).
- Investigators traced the contamination to a police-outpost toilet with no septic tank, where sewage pooled in a ditch above the Narmada drinking-water pipeline ([Deccan Chronicle](https://www.deccanchronicle.com/amp/nation/sewage-from-police-outpost-poisons-indore-water-officials-shunted-as-death-toll-rises-1927909)).
- Affected families stated that complaints were ignored for **~10 days** ([Free Press Journal](https://www.freepressjournal.in/indore/indore-horror-3-dead-100-ill-after-pipeline-leak-mixes-sewer-water-into-drinking-supply-families-say-complaints-ignored-for-10-days)).
- A Madhya Pradesh High Court judge noted that joint sewage and drinking-water pipelines are not new and have been observed across all major towns ([The Wire](https://m.thewire.in/article/government/mp-hc-asks-state-govt-how-did-water-contamination-in-indore-become-so-severe-to-result-in-deaths)).

**Core insight:** Replacing underground pipelines takes months of tenders and civil work, but **detecting and triaging citizen complaint clusters** can be fixed immediately with lightweight digital infrastructure.

---

## How It Works

```mermaid
flowchart LR
    Citizen["Citizen Mobile App (/)\nHindi / English / Hinglish"] -->|"POST /api/complaints"| API["Next.js Route Handlers"]
    API -->|"Structured JSON (6s timeout)"| Gemini["Google Gemini\n(@google/genai)"]
    API -->|"Automatic fallback"| Fallback["Keyword Parser\n(EN / HI / Hinglish)"]
    Gemini --> DB["Supabase Postgres\n(Service Role + RLS ON)"]
    Fallback --> DB
    DB --> Cluster["Pure Cluster Engine\n(src/lib/cluster.ts + turf)"]
    Pipes["Simulated Pipe Proximity\n(src/lib/pipes.ts)"] --> Cluster
    Cluster -->|"Upsert explainable alerts"| DB
    Officer["Officer Console (/officer)\nPasscode + 10s Poll"] --> API
```

### Engineering Highlights
- **Privacy by design:** Zero names, phone numbers, or home addresses collected. Coordinates are rounded to 3 decimal places (~100 m) before storage.
- **Zero-trust database access:** All Supabase reads/writes happen server-side via the service-role key; Row Level Security (RLS) is enabled on every table with **no anon policies**.
- **AI with deterministic resilience:** Google Gemini (`@google/genai` JSON Schema structured output + `zod` validation + prompt-injection hardening) parses multilingual citizen text; any timeout, error, or missing key transparently falls back to a tested Hindi/Hinglish/English keyword parser.
- **Explainable, tunable cluster engine:** Pure, I/O-free single-linkage clustering (`@turf/turf`) with all policy weights and thresholds centralized in [`src/lib/config.ts`](src/lib/config.ts) and verified by 11 unit tests.
- **Accessible for everyday citizens:** Hindi-first onboarding, custom line-art ward map illustration, large one-tap issue chips, zero-scroll `100dvh` mobile layout, and high-contrast typography.

---

## What Is Real vs Simulated

| Component | Status | Details |
|---|---|---|
| Citizen intake, Gemini + fallback parsing, Supabase storage, clustering & officer triage | **Real** | Live Next.js App Router APIs, `@google/genai`, Supabase Postgres (RLS enabled), `@turf/turf` engine |
| Base map tiles | **Real** | Live OpenStreetMap tiles via Leaflet |
| Ward boundary (`data/ward.geojson`) | **Simulated** | Fictional ~1 km × 1 km **"Demo Ward"** near central Indore (not real Bhagirathpura streets) |
| Water mains & sewer lines (`data/water_mains.geojson`, `data/sewer_lines.geojson`) | **Simulated** | Synthetic pipe grid with 3 intentional close-run segments (~5–7 m gap) to demonstrate cross-connection proximity scoring; municipal utility GIS maps are not public |
| Outbreak burst (`Simulate outbreak`) | **Simulated** | Inserts synthetic complaints (`is_synthetic = true`) from `data/seed_complaints.json` containing zero personal data |

Every screen includes an always-accessible **`i`** disclosure badge detailing the simulated data and non-medical decision-support notice.

---

## Tech Stack

- **Framework:** Next.js 15 (App Router) + TypeScript (`strict: true`) + Tailwind CSS
- **Maps & Geo:** Leaflet, `react-leaflet`, OpenStreetMap tiles, `@turf/turf`
- **AI & Validation:** `@google/genai` (structured JSON output) + `zod` + deterministic fallback parser
- **Database:** Supabase Postgres (`@supabase/supabase-js`, server-side only, RLS enabled)
- **Testing:** Node.js built-in test runner (`node --test tests/*.test.ts`) — zero extra test dependencies

---

## Running Locally

### 1. Install dependencies
```bash
npm install
```

### 2. Configure environment variables
Copy `.env.example` to `.env.local`:
```bash
cp .env.example .env.local
```

| Variable | Required | Scope | Description |
|---|---|---|---|
| `SUPABASE_URL` | Yes | Server only | Supabase project URL |
| `SUPABASE_SERVICE_ROLE_KEY` | Yes | Server only | Supabase service-role key (never `NEXT_PUBLIC_`) |
| `OFFICER_PASSCODE` | Yes | Server only | Demo passcode for `/officer` |
| `GEMINI_API_KEY` | Optional | Server only | Google AI Studio API key (omitting it exercises fallback mode) |
| `GEMINI_MODEL` | Optional | Server only | Flash-class model from Google AI Studio (e.g. `gemini-3.8-flash`) |
| `NEXT_PUBLIC_WARD_CENTER_LAT` | Optional | Public | Default map centre latitude (`22.7196`) |
| `NEXT_PUBLIC_WARD_CENTER_LNG` | Optional | Public | Default map centre longitude (`75.8577`) |

### 3. Initialize database
Run [`supabase/schema.sql`](supabase/schema.sql) in the Supabase SQL Editor and confirm RLS is enabled on `complaints` and `alerts`.

### 4. Verify & run
```bash
npm test          # 11 unit tests (cluster engine + fallback parser)
npm run typecheck # Strict TypeScript check
npm run lint      # ESLint check
npm run dev       # http://localhost:3000
```

---

## Limitations & Next Steps

- **Current limits:** Uses synthetic pipe geometry (real municipal pipe GIS is internal), web-only intake, and citizen reports without automated chlorine/E. coli lab feeds.
- **Pilot path:** Overlay one urban local body's real ward & utility GIS polygons (auto-routing citizens via `@turf/booleanPointInPolygon` with ward-scoped RLS officer isolation), connect existing municipal helpline/WhatsApp channels, and attach field lab-test results when resolving alerts.

## Additional Documentation
- [Architecture, Policy Config & Multi-Ward Isolation](docs/ARCHITECTURE.md)
- [Impact Case, Limitations & Pilot Path](docs/IMPACT.md)
