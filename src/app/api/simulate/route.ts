import { NextResponse, type NextRequest } from "next/server";
import seedComplaints from "../../../../data/seed_complaints.json";
import { syncAlertsFromDatabase } from "@/lib/alertSync";
import { CONFIG, isInsideWardBbox, roundCoord } from "@/lib/config";
import { parseFallback } from "@/lib/fallbackParser";
import { getSupabaseAdmin } from "@/lib/supabase";
import { SimulateRequestSchema } from "@/lib/types";

interface SeedItem {
  text: string;
  illness: boolean;
}

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

export async function POST(request: NextRequest) {
  try {
    let rawBody: unknown = {};
    try {
      rawBody = await request.json();
    } catch {
      rawBody = {};
    }

    const validated = SimulateRequestSchema.safeParse(rawBody);
    if (!validated.success) {
      return NextResponse.json(
        { error: "Invalid simulation parameters." },
        { status: 400 }
      );
    }

    const centerLat = validated.data.lat ?? CONFIG.DEFAULT_SIMULATE_POINT.lat;
    const centerLng = validated.data.lng ?? CONFIG.DEFAULT_SIMULATE_POINT.lng;
    const count = validated.data.count ?? CONFIG.DEFAULT_SIMULATE_COUNT;

    if (!isInsideWardBbox(centerLat, centerLng)) {
      return NextResponse.json(
        { error: `Simulation point must be inside ${CONFIG.WARD_NAME}.` },
        { status: 400 }
      );
    }

    const seeds = seedComplaints as SeedItem[];
    // Shuffle a copy so each simulated outbreak has a realistic mix of severe + mild complaints
    const shuffled = [...seeds].sort(() => Math.random() - 0.5);
    const chosen = shuffled.slice(0, count);

    // Guarantee at least 3 illness reports in a burst so the demo reliably triggers a warning/critical alert
    const illnessSeeds = seeds.filter((s) => s.illness);
    let illnessCount = chosen.filter((s) => s.illness).length;
    for (let i = 0; i < chosen.length && illnessCount < 3; i++) {
      if (!chosen[i].illness && illnessSeeds[illnessCount]) {
        chosen[i] = illnessSeeds[illnessCount];
        illnessCount++;
      }
    }

    const nowMs = Date.now();
    const { minLat, maxLat, minLng, maxLng } = CONFIG.WARD_BBOX;

    const rows = chosen.map((item, idx) => {
      // Spread within ~120 m of chosen point
      const jitterLat = (Math.random() - 0.5) * 0.002;
      const jitterLng = (Math.random() - 0.5) * 0.002;
      const lat = roundCoord(clamp(centerLat + jitterLat, minLat, maxLat));
      const lng = roundCoord(clamp(centerLng + jitterLng, minLng, maxLng));

      // Spread timestamps across the last 5 hours
      const minutesAgo = Math.round(10 + idx * 35 + Math.random() * 20);
      const createdAt = new Date(nowMs - minutesAgo * 60 * 1000).toISOString();

      const parsed = parseFallback(item.text, item.illness);

      return {
        created_at: createdAt,
        lat,
        lng,
        raw_text: item.text,
        lang: parsed.lang,
        issue_types: parsed.issue_types,
        symptoms: parsed.symptoms,
        severity: parsed.severity,
        illness_reported: parsed.illness_reported,
        parse_source: parsed.parse_source,
        is_synthetic: true,
      };
    });

    const supabase = getSupabaseAdmin();
    const { error } = await supabase.from("complaints").insert(rows);
    if (error) {
      console.error("[JalRaksha] Simulate insert error:", error.message);
      return NextResponse.json(
        { error: "Failed to insert simulated complaints." },
        { status: 500 }
      );
    }

    await syncAlertsFromDatabase();

    return NextResponse.json({ ok: true, inserted: rows.length }, { status: 201 });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Unexpected error";
    console.error("[JalRaksha] POST /api/simulate error:", msg);
    return NextResponse.json(
      { error: "Failed to simulate outbreak." },
      { status: 500 }
    );
  }
}

export async function DELETE() {
  try {
    const supabase = getSupabaseAdmin();
    const { error } = await supabase
      .from("complaints")
      .delete()
      .eq("is_synthetic", true);

    if (error) {
      console.error("[JalRaksha] Reset synthetic error:", error.message);
      return NextResponse.json(
        { error: "Failed to reset demo data." },
        { status: 500 }
      );
    }

    await syncAlertsFromDatabase();

    return NextResponse.json({ ok: true });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Unexpected error";
    console.error("[JalRaksha] DELETE /api/simulate error:", msg);
    return NextResponse.json(
      { error: "Failed to reset demo data." },
      { status: 500 }
    );
  }
}
