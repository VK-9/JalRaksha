# JalRaksha — Impact Case

## The Problem (Documented)

When sewage infiltrates a municipal drinking-water supply, individual citizen complaints (bad smell, discoloured tap water, stomach illness) often arrive fragmented across phone calls and informal messages. Without spatial and temporal aggregation, early warning signs can go unacted upon for days.

In Bhagirathpura, Indore (Dec 2025 – Feb 2026):
- Over **1,400** residents reported diarrhoea symptoms in a locality of roughly **15,000** people ([AOL / news wire](https://www.aol.com/news/contaminated-water-kills-least-10-103505386.html)).
- A **judicial panel linked 24 of 36** reported deaths between 26 Dec 2025 and 25 Feb 2026 to sewage-contaminated water supply, noting delays in the tender for a new pipeline ([Deccan Chronicle](https://www.deccanchronicle.com/amp/nation/judicial-panel-links-24-indore-water-deaths-to-sewage-contamination-1983479)).
- Contamination was traced to a police-outpost toilet with no septic tank, where sewage pooled in a ditch above the Narmada drinking-water pipeline ([Deccan Chronicle](https://www.deccanchronicle.com/amp/nation/sewage-from-police-outpost-poisons-indore-water-officials-shunted-as-death-toll-rises-1927909)).
- Affected families reported that complaints were ignored for **~10 days** ([Free Press Journal](https://www.freepressjournal.in/indore/indore-horror-3-dead-100-ill-after-pipeline-leak-mixes-sewer-water-into-drinking-supply-families-say-complaints-ignored-for-10-days)).
- A Madhya Pradesh High Court judge observed that joint sewage and drinking-water pipelines are not new and have been seen across all major towns ([The Wire](https://m.thewire.in/article/government/mp-hc-asks-state-govt-how-did-water-contamination-in-indore-become-so-severe-to-result-in-deaths)).

---

## Who JalRaksha Serves

- **Primary operational users:** Municipal ward officers, water-supply engineers, and local public-health staff responsible for a single urban ward (typically ~10,000–100,000 residents).
- **Beneficiaries:** Residents served by piped municipal water supply who need a low-friction way to report water-quality problems in their own language without creating an account or sharing personal data.

---

## How It Helps

JalRaksha is designed to **help surface localized complaint clusters earlier** so ward staff can prioritize field inspections and lab water testing before a localised leak escalates unnoticed:

1. **Low-friction, multilingual intake:** Accepts plain Hindi, Hinglish, and English text without forcing citizens through rigid dropdowns or login screens.
2. **Automatic triage:** Extracts issue types, symptoms, and severity so illness-linked clusters immediately outrank isolated odour complaints.
3. **Explainable spatial alerts:** Groups nearby reports within a configurable radius and time window, and highlights proximity to known water/sewer cross-connection risk zones so officers know *why* an alert fired and *where* to send a sampling team first.

*Important framing:* JalRaksha is a **decision-support tool**, not a medical or laboratory diagnostic system. It cannot guarantee water safety or replace physical pipe replacement, chlorine residual checks, or laboratory microbiological testing.

---

## Current Limitations

- **Synthetic pipe data:** Municipal water-main and sewer-line GIS maps are not publicly available; the prototype uses a synthetic Demo Ward network to demonstrate the proximity-scoring mechanism.
- **Web-only intake:** Many residents rely on municipal helplines, WhatsApp, or voice calls rather than web forms.
- **No automated lab/sensor feed:** Alerts currently rely solely on citizen complaints and static pipe geometry, not real-time chlorine/turbidity sensors or clinic/lab feeds.
- **Governance & response:** Surfacing an alert earlier only improves outcomes if ward staff have clear SOPs, testing kits, and authority to shut valves or issue boil-water advisories.

---

## Realistic Path to a Pilot

1. **Single-ward municipal pilot:** Partner with one urban local body (ULB) ward office to overlay their internal water/sewer CAD or GIS maps onto the existing proximity engine.
2. **Integrate existing complaint channels:** Ingest transcripts or tickets from existing 311/helpline numbers and WhatsApp civic bots into the same `/api/complaints` parsing pipeline.
3. **Add lab-test confirmation loop:** Allow field inspectors to attach chlorine residual and E. coli lab-test results when acknowledging or resolving an alert, closing the loop between citizen signal and verified water quality.
