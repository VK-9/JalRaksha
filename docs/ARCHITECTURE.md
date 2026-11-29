# JalRaksha — Architecture

## System Data Flow

```mermaid
flowchart LR
    Citizen["Citizen Mobile UI (/)"] -->|"POST /api/complaints\n(text, pin, illness)"| API["Next.js Route Handlers"]
    API -->|"Validate bbox + rate limit\nRound coords to 3 dp"| Parse{"Gemini Structured Output\n(@google/genai, 6s timeout)"}
    Parse -->|"Success + zod valid"| Store["Supabase Postgres\n(Service-role key, RLS ON)"]
    Parse -->|"Error / timeout / no key"| Fallback["Keyword Fallback Parser\n(EN / HI / Hinglish)"]
    Fallback --> Store
    Store --> Engine["Pure Cluster Engine\n(src/lib/cluster.ts + turf)"]
    Pipes["Simulated Pipe GeoJSON\n(src/lib/pipes.ts)"] --> Engine
    Engine -->|"Upsert open alerts"| Store
    Officer["Officer Dashboard (/officer)"] -->|"Passcode cookie (HMAC)\n10s polling + PATCH/Simulate"| API
    API -->|"GET/PATCH"| Store
```

---

## Key Design Decisions

### 1. Server-Side-Only Database Access + Strict RLS
- All reads and writes to Supabase happen exclusively inside Next.js server route handlers using `SUPABASE_SERVICE_ROLE_KEY`.
- Row Level Security (`RLS`) is enabled on both `complaints` and `alerts` with **no anon/public policies**. Even if a public anon key were exposed, it cannot read or write any rows.
- Citizen privacy: no names, phone numbers, or addresses are collected. Submitted coordinates are rounded to 3 decimal places (~100 m) before storage.

### 2. Rule-Based Spatio-Temporal Cluster Engine (Not Black-Box ML)
- Implemented as a pure, I/O-free function `computeAlerts(complaints, now, existingAlerts, riskSegments)` in `src/lib/cluster.ts`.
- **Explainable:** Every alert generates a factual `reason` string built directly from complaint counts, time span, reported symptoms, and nearest risk-segment distance.
- **Tunable:** Every threshold is centralized in `src/lib/config.ts` as policy configuration rather than scattered magic numbers.
- **No training data required:** Municipal wards do not have labelled historical outbreak datasets; deterministic rules work on day one and can be unit-tested (`tests/cluster.test.ts`).

### 3. Resilient Parsing (Gemini + Deterministic Fallback)
- `src/lib/gemini.ts` uses `@google/genai` with `responseMimeType: "application/json"` and `responseJsonSchema`, validates the response with `zod`, treats citizen text strictly as untrusted data (prompt-injection hardened), and enforces a 6-second timeout.
- On any API error, timeout, invalid output, or missing `GEMINI_API_KEY`, it seamlessly falls back to `src/lib/fallbackParser.ts`, which covers English, Devanagari Hindi, and Hinglish keywords.

### 4. Stateless Passcode Gate & Privacy-Safe Public Status
- `POST /api/auth` checks the submitted passcode using constant-time SHA-256 comparison (`src/lib/auth.ts`) and sets an `httpOnly`, `sameSite=lax` cookie containing an HMAC-SHA256 signed session token.
- `src/middleware.ts` verifies the cookie in the Edge runtime using Web Crypto API, redirecting unauthenticated `/officer` visits to `/officer/login` and returning `401` on officer-only APIs (`GET /api/complaints`, `/api/alerts`, `/api/simulate`).
- `GET /api/ward-status` is a public read-only summary endpoint that returns **only** aggregated 48-hour counts, distress level, and anonymised 3-dp coordinates with issue category (never raw text or PII).

### 5. Multi-Ward Auto-Routing & Data Isolation (Production Scale-Out)
The hackathon prototype runs on a single illustrative **Demo Ward** so judges can test the complete loop immediately. Scaling to a full city with dozens of wards requires no architectural rewrite:
1. **Automatic ward detection (no ward number required from citizens):** On `POST /api/complaints`, the server runs a point-in-polygon check (`@turf/booleanPointInPolygon`) against the city's official Ward GeoJSON polygons and stamps `ward_id` (e.g., `ward_14`) on each complaint and generated alert.
2. **Ward-scoped officer sessions:** Officer authentication binds `{ officerId, wardId, role }` inside the signed `httpOnly` session token / JWT.
3. **Strict server & database isolation:** Every officer route filters strictly by `WHERE ward_id = session.wardId` (never trusting a client-supplied `ward_id`), backed by Postgres Row Level Security (`ward_id = auth.jwt() ->> 'ward_id'`) so Ward 12's officer can never read or modify Ward 16's data. Only a separate `city_supervisor` role receives cross-ward rollups.

---

## Clustering & Alert Policy Parameters (`src/lib/config.ts`)

| Constant | Default | Purpose |
|---|---|---|
| `CLUSTER_RADIUS_M` | `300` | Maximum haversine distance (m) for single-linkage grouping |
| `CLUSTER_WINDOW_HOURS` | `48` | Rolling time window (hours) of complaints considered |
| `MIN_REPORTS_FOR_ALERT` | `3` | Minimum complaints required to raise an alert |
| `WEIGHT_ILLNESS` | `3` | Highest base weight if complaint reports illness |
| `WEIGHT_VISIBLE` | `2` | Base weight for discolouration / turbidity |
| `WEIGHT_OTHER` | `1` | Base weight for odour / taste / other |
| `SEVERITY_MULTIPLIER` | `{ 1: 1.0, 2: 1.25, 3: 1.5 }` | Multiplier applied to a complaint's highest applicable weight |
| `LEVEL_WARNING_SCORE` | `8` | Score threshold for `warning` alert |
| `LEVEL_CRITICAL_SCORE` | `15` | Score threshold for `critical` alert |
| `SEWER_WATER_MIN_GAP_M` | `10` | Distance (m) within which a sewer line near a water main is flagged as a risk segment |
| `RISK_SEGMENT_DISTANCE_M` | `100` | Distance (m) from cluster centroid to a risk segment to trigger boost |
| `RISK_SCORE_BOOST` | `1.5` | Score multiplier when a cluster sits near a flagged risk segment |
