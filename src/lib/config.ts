export const CONFIG = {
  // Cluster + alert engine defaults (tunable policy constants)
  CLUSTER_RADIUS_M: 300,
  CLUSTER_WINDOW_HOURS: 48,
  MIN_REPORTS_FOR_ALERT: 3,
  WEIGHT_ILLNESS: 3,
  WEIGHT_VISIBLE: 2,
  WEIGHT_OTHER: 1,
  SEVERITY_MULTIPLIER: {
    1: 1.0,
    2: 1.25,
    3: 1.5,
  } as const,
  LEVEL_WARNING_SCORE: 8,
  LEVEL_CRITICAL_SCORE: 15,
  RISK_SEGMENT_DISTANCE_M: 100,
  RISK_SCORE_BOOST: 1.5,
  SEWER_WATER_MIN_GAP_M: 10,

  // Synthetic Demo Ward geography (~1 km x 1 km near central Indore)
  WARD_NAME: "Demo Ward",
  WARD_CENTER: {
    lat: Number(process.env.NEXT_PUBLIC_WARD_CENTER_LAT) || 22.7196,
    lng: Number(process.env.NEXT_PUBLIC_WARD_CENTER_LNG) || 75.8577,
  },
  WARD_BBOX: {
    minLat: 22.7151,
    maxLat: 22.7241,
    minLng: 75.8528,
    maxLng: 75.8626,
  },
  DEFAULT_SIMULATE_POINT: {
    lat: 22.7206,
    lng: 75.8578,
  },
  DEFAULT_SIMULATE_COUNT: 7,

  // Limits & timeouts
  MAX_COMPLAINT_TEXT_LENGTH: 500,
  COORD_DECIMALS: 3,
  GEMINI_TIMEOUT_MS: 12000,
  RATE_LIMIT_MAX_REQUESTS: 5,
  RATE_LIMIT_WINDOW_MS: 10 * 60 * 1000,
  DEDUPE_WINDOW_MS: 60 * 1000,
  POLL_INTERVAL_MS: 10_000,
  COMPLAINTS_LIST_LIMIT: 200,

  // Auth
  AUTH_COOKIE_NAME: "jr_officer_session",
  AUTH_SESSION_MAX_AGE_S: 60 * 60 * 12, // 12 hours

  // Mandatory UI disclosures (AGENTS.md Section 2 & 9)
  SIM_BADGE_TEXT:
    "Simulated data — illustrative ward modelled on the failure pattern",
  DISCLAIMER_TEXT:
    "Decision-support only. Confirm with lab testing and field inspection.",
  PRIVACY_NOTE_TEXT: "We do not collect your name or phone number.",
} as const;

export function roundCoord(value: number): number {
  const factor = 10 ** CONFIG.COORD_DECIMALS;
  return Math.round(value * factor) / factor;
}

export function isInsideWardBbox(lat: number, lng: number): boolean {
  const { minLat, maxLat, minLng, maxLng } = CONFIG.WARD_BBOX;
  return lat >= minLat && lat <= maxLat && lng >= minLng && lng <= maxLng;
}
