import { z } from "zod";
import { CONFIG } from "./config";

export const LANG_VALUES = ["en", "hi", "hinglish", "other"] as const;
export type Lang = (typeof LANG_VALUES)[number];

export const ISSUE_TYPE_VALUES = [
  "odour",
  "discolouration",
  "taste",
  "turbidity",
  "illness",
  "no_supply",
  "other",
] as const;
export type IssueType = (typeof ISSUE_TYPE_VALUES)[number];

export const PARSE_SOURCE_VALUES = ["gemini", "fallback"] as const;
export type ParseSource = (typeof PARSE_SOURCE_VALUES)[number];

export const ALERT_LEVEL_VALUES = ["watch", "warning", "critical"] as const;
export type AlertLevel = (typeof ALERT_LEVEL_VALUES)[number];

export const ALERT_STATUS_VALUES = ["open", "acknowledged", "resolved"] as const;
export type AlertStatus = (typeof ALERT_STATUS_VALUES)[number];

export type Severity = 1 | 2 | 3;

export const ParsedComplaintSchema = z.object({
  lang: z.enum(LANG_VALUES),
  issue_types: z.array(z.enum(ISSUE_TYPE_VALUES)),
  symptoms: z.array(z.string().trim().min(1).max(40)),
  severity: z.union([z.literal(1), z.literal(2), z.literal(3)]),
  illness_reported: z.boolean(),
});

export type ParsedComplaint = z.infer<typeof ParsedComplaintSchema>;

export interface ParseResult extends ParsedComplaint {
  parse_source: ParseSource;
}

export const CreateComplaintRequestSchema = z.object({
  text: z
    .string()
    .trim()
    .min(1, "Please describe the water problem.")
    .max(
      CONFIG.MAX_COMPLAINT_TEXT_LENGTH,
      `Description must be at most ${CONFIG.MAX_COMPLAINT_TEXT_LENGTH} characters.`
    ),
  lat: z.number().finite(),
  lng: z.number().finite(),
  illness: z.boolean().optional().default(false),
});

export type CreateComplaintRequest = z.infer<typeof CreateComplaintRequestSchema>;

export const PatchAlertRequestSchema = z.object({
  id: z.string().uuid(),
  status: z.enum(ALERT_STATUS_VALUES),
});

export const SimulateRequestSchema = z.object({
  lat: z.number().finite().optional(),
  lng: z.number().finite().optional(),
  count: z.number().int().min(3).max(15).optional(),
});

export const AuthRequestSchema = z.object({
  passcode: z.string().min(1).max(128),
});

export interface ComplaintRecord {
  id: string;
  created_at: string;
  lat: number;
  lng: number;
  raw_text: string;
  lang: Lang;
  issue_types: IssueType[];
  symptoms: string[];
  severity: Severity;
  illness_reported: boolean;
  parse_source: ParseSource;
  is_synthetic: boolean;
}

export interface AlertRecord {
  id: string;
  created_at: string;
  updated_at: string;
  centroid_lat: number;
  centroid_lng: number;
  radius_m: number;
  complaint_ids: string[];
  score: number;
  level: AlertLevel;
  reason: string;
  near_risk_segment: boolean;
  status: AlertStatus;
  window_start: string;
  window_end: string;
}

export interface ComputedAlert {
  existingId?: string;
  centroid_lat: number;
  centroid_lng: number;
  radius_m: number;
  complaint_ids: string[];
  score: number;
  level: AlertLevel;
  reason: string;
  near_risk_segment: boolean;
  window_start: string;
  window_end: string;
}

export interface RiskSegment {
  id: string;
  waterMainId: string;
  sewerLineId: string;
  minGapMeters: number;
  coordinates: [number, number][];
}
