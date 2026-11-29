import { NextResponse, type NextRequest } from "next/server";
import { syncAlertsFromDatabase } from "@/lib/alertSync";
import { CONFIG, isInsideWardBbox, roundCoord } from "@/lib/config";
import { parseComplaint } from "@/lib/gemini";
import { checkSubmissionRateLimit } from "@/lib/rateLimit";
import { getSupabaseAdmin } from "@/lib/supabase";
import { CreateComplaintRequestSchema } from "@/lib/types";

// Gemini parsing runs inline; give the function room beyond the 6-12 s model call.
export const maxDuration = 30;

function getClientIp(request: NextRequest): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    return forwarded.split(",")[0].trim();
  }
  return request.headers.get("x-real-ip") ?? "unknown";
}

export async function POST(request: NextRequest) {
  try {
    const body: unknown = await request.json();
    const validated = CreateComplaintRequestSchema.safeParse(body);
    if (!validated.success) {
      return NextResponse.json(
        { error: validated.error.issues[0]?.message ?? "Invalid complaint." },
        { status: 400 }
      );
    }

    const { text, lat, lng, illness } = validated.data;

    if (!isInsideWardBbox(lat, lng)) {
      return NextResponse.json(
        {
          error: `Please place the pin inside ${CONFIG.WARD_NAME}.`,
        },
        { status: 400 }
      );
    }

    const roundedLat = roundCoord(lat);
    const roundedLng = roundCoord(lng);
    const ip = getClientIp(request);

    const rateCheck = checkSubmissionRateLimit(ip, roundedLat, roundedLng, text);
    if (!rateCheck.allowed) {
      const message =
        rateCheck.reason === "duplicate"
          ? "This report was already received from this area a moment ago."
          : "Too many reports submitted recently. Please wait a few minutes.";
      return NextResponse.json({ error: message }, { status: 429 });
    }

    const parsed = await parseComplaint(text, illness);

    const supabase = getSupabaseAdmin();
    const { error: insertError } = await supabase.from("complaints").insert({
      lat: roundedLat,
      lng: roundedLng,
      raw_text: text,
      lang: parsed.lang,
      issue_types: parsed.issue_types,
      symptoms: parsed.symptoms,
      severity: parsed.severity,
      illness_reported: parsed.illness_reported,
      parse_source: parsed.parse_source,
      is_synthetic: false,
    });

    if (insertError) {
      console.error("[JalRaksha] Complaint insert error:", insertError.message);
      return NextResponse.json(
        { error: "Unable to save report right now. Please try again." },
        { status: 500 }
      );
    }

    await syncAlertsFromDatabase();

    return NextResponse.json({ ok: true }, { status: 201 });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Unexpected error";
    console.error("[JalRaksha] POST /api/complaints error:", msg);
    return NextResponse.json(
      { error: "Unable to process report right now." },
      { status: 500 }
    );
  }
}

export async function GET() {
  try {
    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from("complaints")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(CONFIG.COMPLAINTS_LIST_LIMIT);

    if (error) {
      console.error("[JalRaksha] GET /api/complaints error:", error.message);
      return NextResponse.json(
        { error: "Failed to load complaints." },
        { status: 500 }
      );
    }

    return NextResponse.json({ complaints: data ?? [] });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Unexpected error";
    console.error("[JalRaksha] GET /api/complaints error:", msg);
    return NextResponse.json(
      { error: "Failed to load complaints." },
      { status: 500 }
    );
  }
}
