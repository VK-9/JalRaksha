import assert from "node:assert/strict";
import test from "node:test";
import { parseFallback } from "../src/lib/fallbackParser.ts";

test("parses English smell and discolouration complaint", () => {
  const res = parseFallback(
    "The tap water smells like sewage and looks yellow today."
  );
  assert.equal(res.lang, "en");
  assert.equal(res.parse_source, "fallback");
  assert.ok(res.issue_types.includes("odour"));
  assert.ok(res.issue_types.includes("discolouration"));
  assert.equal(res.illness_reported, false);
  assert.equal(res.severity, 2);
});

test("parses Devanagari Hindi illness complaint", () => {
  const res = parseFallback(
    "कल से पानी में बदबू आ रही है और बच्चे को उल्टी और दस्त हो रहे हैं।"
  );
  assert.equal(res.lang, "hi");
  assert.equal(res.parse_source, "fallback");
  assert.ok(res.issue_types.includes("odour"));
  assert.ok(res.issue_types.includes("illness"));
  assert.ok(res.symptoms.includes("vomiting"));
  assert.ok(res.symptoms.includes("diarrhoea"));
  assert.equal(res.illness_reported, true);
  assert.equal(res.severity, 3);
});

test("parses Hinglish complaint with illness and taste", () => {
  const res = parseFallback(
    "Subah ke paani mein kadwa taste tha aur ghar mein sabko bukhar aur loose motion ho raha hai."
  );
  assert.equal(res.lang, "hinglish");
  assert.equal(res.parse_source, "fallback");
  assert.ok(res.issue_types.includes("taste"));
  assert.ok(res.issue_types.includes("illness"));
  assert.ok(res.symptoms.includes("fever"));
  assert.ok(res.symptoms.includes("diarrhoea"));
  assert.equal(res.illness_reported, true);
  assert.equal(res.severity, 3);
});

test("respects illness checkbox hint even when text only mentions odour", () => {
  const res = parseFallback("Paani mein badbu hai", true);
  assert.equal(res.illness_reported, true);
  assert.equal(res.severity, 3);
  assert.ok(res.issue_types.includes("illness"));
});
