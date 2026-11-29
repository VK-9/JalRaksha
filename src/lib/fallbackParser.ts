import type { IssueType, Lang, ParseResult, Severity } from "./types";

const DEVANAGARI_RE = /[\u0900-\u097F]/;

const HINGLISH_MARKERS = [
  /\bpaani\b/i,
  /\bpani\b/i,
  /\bbadbu\b/i,
  /\bbadboo\b/i,
  /\bpeela\b/i,
  /\bpila\b/i,
  /\bganda\b/i,
  /\bgandi\b/i,
  /\bulti\b/i,
  /\bdast\b/i,
  /\bbukhar\b/i,
  /\bsubah\b/i,
  /\bghar\b/i,
  /\bmein\b/i,
  /\bhai\b/i,
  /\bhain\b/i,
  /\bkadwa\b/i,
  /\bkadva\b/i,
  /\bbacche\b/i,
  /\bpet\b/i,
  /\bnahi\b/i,
  /\bnaali\b/i,
  /\bmitti\b/i,
];

const ENGLISH_MARKERS = [
  /\bwater\b/i,
  /\bsmell/i,
  /\bodour\b/i,
  /\bodor\b/i,
  /\byellow\b/i,
  /\bbrown/i,
  /\bdirty\b/i,
  /\btaste/i,
  /\bvomit/i,
  /\bdiarrh/i,
  /\bfever\b/i,
  /\bsick\b/i,
  /\bill\b/i,
  /\bsupply\b/i,
  /\btap\b/i,
  /\bsewage\b/i,
  /\bcloudy\b/i,
  /\bmuddy\b/i,
];

const ISSUE_PATTERNS: Record<Exclude<IssueType, "other">, RegExp[]> = {
  odour: [
    /\bsmell\w*/i,
    /\bodou?r\w*/i,
    /\bstink\w*/i,
    /\bfoul\b/i,
    /\bsewage\b/i,
    /\bsewer\b/i,
    /\bgutter\b/i,
    /\bbadbu\w*/i,
    /\bbadboo\w*/i,
    /\bgandh\b/i,
    /बदबू/,
    /गंध/,
    /नाली/,
  ],
  discolouration: [
    /\bcolou?r\w*/i,
    /\bdiscolou?r\w*/i,
    /\byellow\w*/i,
    /\bbrown\w*/i,
    /\bblack\w*/i,
    /\bdirty\b/i,
    /\bpeela\b/i,
    /\bpila\b/i,
    /\bkala\b/i,
    /\bkaala\b/i,
    /\bgand[ai]\b/i,
    /पीला/,
    /काला/,
    /गंद[ाी]/,
    /रंग/,
  ],
  turbidity: [
    /\bmuddy\b/i,
    /\bcloudy\b/i,
    /\bturbid\w*/i,
    /\bparticles?\b/i,
    /\bsediment\b/i,
    /\bmitti\b/i,
    /\bkachra\b/i,
    /\bmatmaila\b/i,
    /मटमैला/,
    /मिट्टी/,
    /कचरा/,
  ],
  taste: [
    /\btaste\w*/i,
    /\bbitter\b/i,
    /\bmetallic\b/i,
    /\bsour\b/i,
    /\bkadw[ai]\b/i,
    /\bkadv[ai]\b/i,
    /\bkhara\b/i,
    /कड़वा/,
    /स्वाद/,
  ],
  illness: [
    /\bvomit\w*/i,
    /\bulti\b/i,
    /उल्टी/,
    /\bdiarrh(o)?ea\b/i,
    /\bdast\b/i,
    /दस्त/,
    /\bloose\s+motion\w*/i,
    /\bbimar\b/i,
    /\bbeemar\b/i,
    /बीमार/,
    /\bfever\b/i,
    /\bbukhar\b/i,
    /बुखार/,
    /\bstomach\s*(ache|pain|upset)\b/i,
    /\bpet\s*(dard|kharab)\b/i,
    /पेट\s*(दर्द|खराब)/,
    /\bsick\b/i,
    /\bill(ness)?\b/i,
  ],
  no_supply: [
    /\bno\s+(water|supply)\b/i,
    /\bpa?ani\s+nahi\b/i,
    /पानी\s+नहीं/,
  ],
};

const SYMPTOM_PATTERNS: Array<{ name: string; patterns: RegExp[] }> = [
  {
    name: "diarrhoea",
    patterns: [/\bdiarrh(o)?ea\b/i, /\bloose\s+motion\w*/i, /\bdast\b/i, /दस्त/],
  },
  {
    name: "vomiting",
    patterns: [/\bvomit\w*/i, /\bulti\b/i, /उल्टी/, /\bnausea\b/i],
  },
  {
    name: "fever",
    patterns: [/\bfever\b/i, /\bbukhar\b/i, /बुखार/],
  },
  {
    name: "stomach_pain",
    patterns: [
      /\bstomach\s*(ache|pain|upset)\b/i,
      /\bpet\s*(dard|kharab)\b/i,
      /पेट\s*(दर्द|खराब)/,
    ],
  },
];

function detectLanguage(text: string): Lang {
  if (DEVANAGARI_RE.test(text)) {
    return "hi";
  }
  const hinglishHits = HINGLISH_MARKERS.filter((re) => re.test(text)).length;
  if (hinglishHits >= 1) {
    return "hinglish";
  }
  const englishHits = ENGLISH_MARKERS.filter((re) => re.test(text)).length;
  if (englishHits >= 1) {
    return "en";
  }
  return "other";
}

export function parseFallback(
  rawText: string,
  illnessHint = false
): ParseResult {
  const text = rawText.trim();
  const lang = detectLanguage(text);

  const issueSet = new Set<IssueType>();
  for (const [issue, patterns] of Object.entries(ISSUE_PATTERNS) as Array<
    [Exclude<IssueType, "other">, RegExp[]]
  >) {
    if (patterns.some((re) => re.test(text))) {
      issueSet.add(issue);
    }
  }

  const symptoms: string[] = [];
  for (const entry of SYMPTOM_PATTERNS) {
    if (entry.patterns.some((re) => re.test(text))) {
      symptoms.push(entry.name);
    }
  }

  const illnessReported =
    illnessHint || issueSet.has("illness") || symptoms.length > 0;
  if (illnessReported) {
    issueSet.add("illness");
  }

  if (issueSet.size === 0) {
    issueSet.add("other");
  }

  let severity: Severity = 1;
  if (illnessReported) {
    severity = 3;
  } else if (issueSet.has("discolouration") || issueSet.has("turbidity")) {
    severity = 2;
  }

  return {
    lang,
    issue_types: Array.from(issueSet),
    symptoms,
    severity,
    illness_reported: illnessReported,
    parse_source: "fallback",
  };
}
