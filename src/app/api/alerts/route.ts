import { NextResponse, type NextRequest } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase";
import {
  PatchAlertRequestSchema,
  type AlertLevel,
  type AlertRecord,
} from "@/lib/types";

const LEVEL_RANK: Record<AlertLevel, number> = {
  critical: 0,
  warning: 1,
  watch: 2,
};

export async function GET() {
  try {
    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from("alerts")
      .select("*")
      .order("updated_at", { ascending: false });

    if (error) {
      console.error("[JalRaksha] GET /api/alerts error:", error.message);
      return NextResponse.json(
        { error: "Failed to load alerts." },
        { status: 500 }
      );
    }

    const alerts = ((data ?? []) as AlertRecord[]).sort((a, b) => {
      // Open/acknowledged before resolved, then by level severity, then recency
      const aResolved = a.status === "resolved" ? 1 : 0;
      const bResolved = b.status === "resolved" ? 1 : 0;
      if (aResolved !== bResolved) return aResolved - bResolved;

      const rankDiff = LEVEL_RANK[a.level] - LEVEL_RANK[b.level];
      if (rankDiff !== 0) return rankDiff;

      return (
        new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime()
      );
    });

    return NextResponse.json({ alerts });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Unexpected error";
    console.error("[JalRaksha] GET /api/alerts error:", msg);
    return NextResponse.json(
      { error: "Failed to load alerts." },
      { status: 500 }
    );
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const body: unknown = await request.json();
    const validated = PatchAlertRequestSchema.safeParse(body);
    if (!validated.success) {
      return NextResponse.json(
        { error: "Invalid alert update request." },
        { status: 400 }
      );
    }

    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from("alerts")
      .update({
        status: validated.data.status,
        updated_at: new Date().toISOString(),
      })
      .eq("id", validated.data.id)
      .select()
      .single();

    if (error) {
      console.error("[JalRaksha] PATCH /api/alerts error:", error.message);
      return NextResponse.json(
        { error: "Failed to update alert status." },
        { status: 500 }
      );
    }

    return NextResponse.json({ alert: data });
  } catch {
    return NextResponse.json(
      { error: "Invalid request body." },
      { status: 400 }
    );
  }
}
