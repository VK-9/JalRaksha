import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import test from "node:test";
import { computeAlerts } from "../src/lib/cluster.ts";
import { findRiskSegments } from "../src/lib/pipes.ts";
import type { AlertRecord, ComplaintRecord, RiskSegment } from "../src/lib/types.ts";

const dataDir = path.resolve(process.cwd(), "data");
const waterMains = JSON.parse(
  readFileSync(path.join(dataDir, "water_mains.geojson"), "utf-8")
);
const sewerLines = JSON.parse(
  readFileSync(path.join(dataDir, "sewer_lines.geojson"), "utf-8")
);

const NOW = new Date("2026-11-30T12:00:00.000Z");

function makeComplaint(
  overrides: Partial<ComplaintRecord> & { id: string }
): ComplaintRecord {
  return {
    created_at: new Date(NOW.getTime() - 2 * 60 * 60 * 1000).toISOString(),
    lat: 22.72,
    lng: 75.857,
    raw_text: "Water smells bad",
    lang: "en",
    issue_types: ["odour"],
    symptoms: [],
    severity: 1,
    illness_reported: false,
    parse_source: "fallback",
    is_synthetic: true,
    ...overrides,
  };
}

test("below threshold produces no alert", () => {
  const complaints = [
    makeComplaint({ id: "c1" }),
    makeComplaint({ id: "c2" }),
  ];
  const alerts = computeAlerts(complaints, NOW);
  assert.equal(alerts.length, 0);
});

test("exactly at threshold produces a watch alert for smell-only complaints", () => {
  const complaints = [
    makeComplaint({ id: "c1", lat: 22.72, lng: 75.857 }),
    makeComplaint({ id: "c2", lat: 22.7205, lng: 75.8572 }),
    makeComplaint({ id: "c3", lat: 22.7202, lng: 75.8575 }),
  ];
  const alerts = computeAlerts(complaints, NOW);
  assert.equal(alerts.length, 1);
  assert.equal(alerts[0].level, "watch");
  assert.equal(alerts[0].score, 3);
  assert.equal(alerts[0].complaint_ids.length, 3);
});

test("complaints outside cluster radius form separate clusters", () => {
  const clusterA = [
    makeComplaint({ id: "a1", lat: 22.716, lng: 75.854 }),
    makeComplaint({ id: "a2", lat: 22.7162, lng: 75.8542 }),
    makeComplaint({ id: "a3", lat: 22.7164, lng: 75.8541 }),
  ];
  // ~800 m away from cluster A
  const clusterB = [
    makeComplaint({ id: "b1", lat: 22.723, lng: 75.861 }),
    makeComplaint({ id: "b2", lat: 22.7231, lng: 75.8612 }),
    makeComplaint({ id: "b3", lat: 22.7229, lng: 75.8611 }),
  ];
  const alerts = computeAlerts([...clusterA, ...clusterB], NOW);
  assert.equal(alerts.length, 2);
});

test("complaints older than 48h window are ignored, exact boundary is included", () => {
  const exactBoundary = new Date(NOW.getTime() - 48 * 60 * 60 * 1000).toISOString();
  const tooOld = new Date(NOW.getTime() - (48 * 60 * 60 * 1000 + 1000)).toISOString();

  const complaints = [
    makeComplaint({ id: "c1", created_at: exactBoundary }),
    makeComplaint({ id: "c2", created_at: exactBoundary }),
    makeComplaint({ id: "c3", created_at: tooOld }),
  ];
  assert.equal(computeAlerts(complaints, NOW).length, 0);

  complaints.push(makeComplaint({ id: "c4", created_at: exactBoundary }));
  const alerts = computeAlerts(complaints, NOW);
  assert.equal(alerts.length, 1);
  assert.deepEqual(alerts[0].complaint_ids.sort(), ["c1", "c2", "c4"]);
});

test("illness complaints raise alert level compared to smell-only", () => {
  const smellOnly = [
    makeComplaint({ id: "s1" }),
    makeComplaint({ id: "s2" }),
    makeComplaint({ id: "s3" }),
  ];
  const illnessCluster = [
    makeComplaint({
      id: "i1",
      issue_types: ["odour", "illness"],
      symptoms: ["vomiting", "diarrhoea"],
      severity: 3,
      illness_reported: true,
    }),
    makeComplaint({
      id: "i2",
      issue_types: ["illness"],
      symptoms: ["diarrhoea"],
      severity: 3,
      illness_reported: true,
    }),
    makeComplaint({
      id: "i3",
      issue_types: ["illness"],
      symptoms: ["vomiting"],
      severity: 3,
      illness_reported: true,
    }),
  ];

  const smellAlerts = computeAlerts(smellOnly, NOW);
  const illnessAlerts = computeAlerts(illnessCluster, NOW);

  assert.equal(smellAlerts[0].level, "watch");
  assert.equal(illnessAlerts[0].level, "warning");
  assert.ok(illnessAlerts[0].score > smellAlerts[0].score);
  assert.match(illnessAlerts[0].reason, /mention/);
});

test("risk-segment proximity boost applies and raises warning to critical", () => {
  const riskSegments: RiskSegment[] = findRiskSegments(
    waterMains as Parameters<typeof findRiskSegments>[0],
    sewerLines as Parameters<typeof findRiskSegments>[1]
  );
  assert.ok(riskSegments.length >= 2, "Synthetic data should contain risk segments");

  // Place 3 illness complaints right beside WM-2 / SL-2 close-run (lat 22.7206, lng 75.8578)
  const complaints = [
    makeComplaint({
      id: "r1",
      lat: 22.7206,
      lng: 75.8578,
      issue_types: ["illness"],
      symptoms: ["diarrhoea"],
      severity: 3,
      illness_reported: true,
    }),
    makeComplaint({
      id: "r2",
      lat: 22.7206,
      lng: 75.8579,
      issue_types: ["illness"],
      symptoms: ["vomiting"],
      severity: 3,
      illness_reported: true,
    }),
    makeComplaint({
      id: "r3",
      lat: 22.7207,
      lng: 75.8577,
      issue_types: ["illness"],
      symptoms: ["diarrhoea"],
      severity: 3,
      illness_reported: true,
    }),
  ];

  const withoutPipes = computeAlerts(complaints, NOW, [], []);
  const withPipes = computeAlerts(complaints, NOW, [], riskSegments);

  // Base score: 3 * (3 * 1.5) = 13.5 (warning). Boosted: 13.5 * 1.5 = 20.25 (critical).
  assert.equal(withoutPipes[0].level, "warning");
  assert.equal(withoutPipes[0].near_risk_segment, false);
  assert.equal(withPipes[0].level, "critical");
  assert.equal(withPipes[0].near_risk_segment, true);
  assert.equal(withPipes[0].score, 20.25);
  assert.match(withPipes[0].reason, /sewer line/);
});

test("matches existing open alert to prevent duplicates on growing cluster", () => {
  const existing: AlertRecord[] = [
    {
      id: "alert-1",
      created_at: NOW.toISOString(),
      updated_at: NOW.toISOString(),
      centroid_lat: 22.72,
      centroid_lng: 75.857,
      radius_m: 300,
      complaint_ids: ["c1", "c2", "c3"],
      score: 3,
      level: "watch",
      reason: "3 reports",
      near_risk_segment: false,
      status: "open",
      window_start: NOW.toISOString(),
      window_end: NOW.toISOString(),
    },
  ];

  const complaints = [
    makeComplaint({ id: "c1" }),
    makeComplaint({ id: "c2" }),
    makeComplaint({ id: "c3" }),
    makeComplaint({ id: "c4" }),
  ];

  const alerts = computeAlerts(complaints, NOW, existing);
  assert.equal(alerts.length, 1);
  assert.equal(alerts[0].existingId, "alert-1");
  assert.equal(alerts[0].complaint_ids.length, 4);
});
