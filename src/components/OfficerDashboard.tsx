"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { AlertList } from "@/components/AlertList";
import { ComplaintFeed } from "@/components/ComplaintFeed";
import { SimInfoBadge } from "@/components/SimInfoBadge";
import { CONFIG, isInsideWardBbox } from "@/lib/config";
import type { PipeFeatureCollection } from "@/lib/pipes";
import type {
  AlertRecord,
  AlertStatus,
  ComplaintRecord,
  RiskSegment,
} from "@/lib/types";

const OfficerMap = dynamic(() => import("./OfficerMap"), {
  ssr: false,
  loading: () => (
    <div className="flex h-full w-full items-center justify-center rounded-xl border-[1.5px] border-ink bg-cream text-sm text-ink-muted">
      Loading ward map…
    </div>
  ),
});

type DesktopTab = "alerts" | "reports";
type MobileTab = "map" | "alerts" | "reports";

interface OfficerDashboardProps {
  wardPolygon: [number, number][];
  waterMains: PipeFeatureCollection;
  sewerLines: PipeFeatureCollection;
  riskSegments: RiskSegment[];
}

export function OfficerDashboard({
  wardPolygon,
  waterMains,
  sewerLines,
  riskSegments,
}: OfficerDashboardProps) {
  const router = useRouter();
  const [complaints, setComplaints] = useState<ComplaintRecord[]>([]);
  const [alerts, setAlerts] = useState<AlertRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [lastUpdated, setLastUpdated] = useState<string>("");
  const [actionBusy, setActionBusy] = useState(false);
  const [updatingAlertId, setUpdatingAlertId] = useState<string | null>(null);
  const [bannerError, setBannerError] = useState<string | null>(null);

  const [desktopTab, setDesktopTab] = useState<DesktopTab>("alerts");
  const [mobileTab, setMobileTab] = useState<MobileTab>("map");

  const [showWaterMains, setShowWaterMains] = useState(true);
  const [showSewerLines, setShowSewerLines] = useState(true);
  const [showRiskSegments, setShowRiskSegments] = useState(true);

  const [simulatePoint, setSimulatePoint] = useState<{
    lat: number;
    lng: number;
  }>({
    lat: CONFIG.DEFAULT_SIMULATE_POINT.lat,
    lng: CONFIG.DEFAULT_SIMULATE_POINT.lng,
  });

  const fetchDashboardData = useCallback(async () => {
    try {
      const [cRes, aRes] = await Promise.all([
        fetch("/api/complaints", { cache: "no-store" }),
        fetch("/api/alerts", { cache: "no-store" }),
      ]);

      if (cRes.status === 401 || aRes.status === 401) {
        router.push("/officer/login");
        return;
      }

      if (!cRes.ok || !aRes.ok) {
        setBannerError("Could not refresh dashboard data from server.");
        return;
      }

      const cJson = (await cRes.json()) as { complaints: ComplaintRecord[] };
      const aJson = (await aRes.json()) as { alerts: AlertRecord[] };

      setComplaints(cJson.complaints ?? []);
      setAlerts(aJson.alerts ?? []);
      setBannerError(null);
      setLastUpdated(
        new Date().toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
        })
      );
    } catch {
      setBannerError("Network error while polling dashboard.");
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    void fetchDashboardData();
    const timer = setInterval(() => {
      void fetchDashboardData();
    }, CONFIG.POLL_INTERVAL_MS);
    return () => clearInterval(timer);
  }, [fetchDashboardData]);

  const handleSelectSimulatePoint = (lat: number, lng: number) => {
    if (!isInsideWardBbox(lat, lng)) {
      setBannerError(`Click inside the dashed ${CONFIG.WARD_NAME} boundary.`);
      return;
    }
    setBannerError(null);
    setSimulatePoint({ lat, lng });
  };

  const handleSimulateOutbreak = async () => {
    setActionBusy(true);
    setBannerError(null);
    try {
      const res = await fetch("/api/simulate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          lat: simulatePoint.lat,
          lng: simulatePoint.lng,
          count: CONFIG.DEFAULT_SIMULATE_COUNT,
        }),
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as { error?: string };
        setBannerError(data.error ?? "Failed to simulate outbreak.");
        return;
      }
      await fetchDashboardData();
    } catch {
      setBannerError("Network error while simulating outbreak.");
    } finally {
      setActionBusy(false);
    }
  };

  const handleResetDemo = async () => {
    setActionBusy(true);
    setBannerError(null);
    try {
      const res = await fetch("/api/simulate", { method: "DELETE" });
      if (!res.ok) {
        setBannerError("Failed to reset synthetic demo data.");
        return;
      }
      await fetchDashboardData();
    } catch {
      setBannerError("Network error while resetting demo data.");
    } finally {
      setActionBusy(false);
    }
  };

  const handleUpdateAlertStatus = async (id: string, status: AlertStatus) => {
    setUpdatingAlertId(id);
    setBannerError(null);
    try {
      const res = await fetch("/api/alerts", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, status }),
      });
      if (!res.ok) {
        setBannerError("Failed to update alert status.");
        return;
      }
      await fetchDashboardData();
    } catch {
      setBannerError("Network error while updating alert.");
    } finally {
      setUpdatingAlertId(null);
    }
  };

  const handleLogout = async () => {
    await fetch("/api/auth", { method: "DELETE" });
    router.push("/officer/login");
    router.refresh();
  };

  const openAlertCount = alerts.filter((a) => a.status !== "resolved").length;

  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-canvas text-ink">
      {/* Officer Console Header: App Name left-aligned above Officer Console */}
      <header className="shrink-0 border-b border-ink/15 bg-surface">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-2 px-4 py-2.5">
          <div className="min-w-0 text-left">
            <h1 className="text-xl font-bold leading-tight text-ink">
              JalRaksha
            </h1>
            <p className="truncate text-xs font-semibold uppercase tracking-wide text-ink-muted">
              Officer Console · {CONFIG.WARD_NAME}
              {lastUpdated ? ` · Synced ${lastUpdated}` : ""}
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <Link
              href="/"
              className="inline-flex min-h-[40px] items-center rounded-lg border border-ink/40 bg-canvas px-3 py-1 text-sm font-medium text-ink hover:bg-cream"
            >
              Citizen
            </Link>
            <button
              type="button"
              onClick={() => void fetchDashboardData()}
              className="hidden min-h-[40px] cursor-pointer rounded-lg border border-ink/40 bg-surface px-3 py-1 text-sm font-medium text-ink hover:bg-cream sm:inline-flex sm:items-center"
            >
              Refresh
            </button>
            <button
              type="button"
              onClick={() => void handleLogout()}
              className="min-h-[40px] cursor-pointer rounded-lg border border-ink/40 bg-surface px-3 py-1 text-sm font-medium text-ink hover:bg-cream"
            >
              Lock
            </button>
          </div>
        </div>
      </header>

      {/* Demo Controls & Pipe Toggles Toolbar + Floating Info Icon */}
      <div className="shrink-0 border-b border-ink/15 bg-cream/70">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-4 py-2">
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={actionBusy}
              onClick={() => void handleSimulateOutbreak()}
              className="min-h-[42px] cursor-pointer rounded-xl border-[1.5px] border-ink bg-accent-orange px-3.5 py-1.5 text-sm font-bold text-ink hover:bg-[#e27628] disabled:opacity-50"
            >
              {actionBusy ? "Working…" : "Simulate outbreak"}
            </button>
            <button
              type="button"
              disabled={actionBusy}
              onClick={() => void handleResetDemo()}
              className="min-h-[42px] cursor-pointer rounded-xl border border-ink/60 bg-surface px-3.5 py-1.5 text-sm font-semibold text-ink hover:bg-accent-yellow disabled:opacity-50"
            >
              Reset demo
            </button>
          </div>

          <div className="flex items-center gap-4">
            <div className="hidden flex-wrap items-center gap-4 text-xs font-semibold md:flex">
              <label className="flex cursor-pointer items-center gap-1.5">
                <input
                  type="checkbox"
                  checked={showWaterMains}
                  onChange={(e) => setShowWaterMains(e.target.checked)}
                  className="h-4 w-4 accent-[#2563EB]"
                />
                <span className="inline-block h-2.5 w-4 rounded-xs bg-[#2563EB]" />
                <span>Water mains</span>
              </label>
              <label className="flex cursor-pointer items-center gap-1.5">
                <input
                  type="checkbox"
                  checked={showSewerLines}
                  onChange={(e) => setShowSewerLines(e.target.checked)}
                  className="h-4 w-4 accent-[#7C4A21]"
                />
                <span className="inline-block h-2.5 w-4 rounded-xs bg-[#7C4A21]" />
                <span>Sewer lines</span>
              </label>
              <label className="flex cursor-pointer items-center gap-1.5">
                <input
                  type="checkbox"
                  checked={showRiskSegments}
                  onChange={(e) => setShowRiskSegments(e.target.checked)}
                  className="h-4 w-4 accent-accent-crimson"
                />
                <span className="inline-block h-2.5 w-4 rounded-xs bg-accent-crimson" />
                <span>Risk ({riskSegments.length})</span>
              </label>
            </div>

            <SimInfoBadge />
          </div>
        </div>
      </div>

      {bannerError && (
        <div
          role="alert"
          className="shrink-0 border-b border-accent-crimson bg-[#fdf0ef] px-4 py-2 text-center text-sm font-medium text-accent-crimson"
        >
          {bannerError}
        </div>
      )}

      {/* Main 100dvh Workspace */}
      <main className="mx-auto flex min-h-0 w-full max-w-7xl flex-1 gap-3 overflow-hidden px-3 pt-3 pb-2 sm:px-4">
        {/* Map Pane */}
        <div
          className={`${
            mobileTab === "map" ? "flex" : "hidden"
          } min-h-0 flex-1 flex-col gap-2 lg:flex lg:w-7/12 xl:w-8/12`}
        >
          <div className="min-h-0 flex-1">
            <OfficerMap
              wardPolygon={wardPolygon}
              complaints={complaints}
              alerts={alerts}
              waterMains={waterMains}
              sewerLines={sewerLines}
              riskSegments={riskSegments}
              showWaterMains={showWaterMains}
              showSewerLines={showSewerLines}
              showRiskSegments={showRiskSegments}
              simulatePoint={simulatePoint}
              onSelectSimulatePoint={handleSelectSimulatePoint}
            />
          </div>
          <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 rounded-xl border border-ink/30 bg-surface px-3.5 py-2 text-xs text-ink">
            <span>
              <strong>Pins:</strong> [1] Low · [2] Visible · [!] Illness · [+]
              Outbreak target
            </span>
            <span className="text-ink-muted">Tap map to move target</span>
          </div>
        </div>

        {/* Right Panel */}
        <div
          className={`${
            mobileTab !== "map" ? "flex" : "hidden"
          } min-h-0 w-full flex-col overflow-hidden rounded-xl border-[1.5px] border-ink bg-surface lg:flex lg:w-5/12 xl:w-4/12`}
        >
          <div className="hidden shrink-0 border-b border-ink/25 bg-cream lg:grid lg:grid-cols-2">
            <button
              type="button"
              onClick={() => setDesktopTab("alerts")}
              className={`min-h-[44px] cursor-pointer text-sm font-bold tracking-wide transition-colors ${
                desktopTab === "alerts"
                  ? "bg-accent-yellow text-ink"
                  : "bg-cream text-ink-muted hover:text-ink"
              }`}
            >
              Alerts ({openAlertCount})
            </button>
            <button
              type="button"
              onClick={() => setDesktopTab("reports")}
              className={`min-h-[44px] cursor-pointer border-l border-ink/25 text-sm font-bold tracking-wide transition-colors ${
                desktopTab === "reports"
                  ? "bg-accent-yellow text-ink"
                  : "bg-cream text-ink-muted hover:text-ink"
              }`}
            >
              Reports ({complaints.length})
            </button>
          </div>

          <div className="min-h-0 flex-1 overflow-hidden">
            {loading ? (
              <div className="flex h-full items-center justify-center p-6 text-sm text-ink-muted">
                Loading alerts and reports…
              </div>
            ) : (
              <>
                <div
                  className={`h-full ${
                    mobileTab === "alerts" ? "block" : "hidden"
                  } ${desktopTab === "alerts" ? "lg:block" : "lg:hidden"}`}
                >
                  <AlertList
                    alerts={alerts}
                    complaints={complaints}
                    updatingId={updatingAlertId}
                    onUpdateStatus={handleUpdateAlertStatus}
                  />
                </div>
                <div
                  className={`h-full ${
                    mobileTab === "reports" ? "block" : "hidden"
                  } ${desktopTab === "reports" ? "lg:block" : "lg:hidden"}`}
                >
                  <ComplaintFeed complaints={complaints} />
                </div>
              </>
            )}
          </div>
        </div>
      </main>

      {/* Padded Mobile Bottom Nav */}
      <div className="shrink-0 bg-canvas px-4 pt-1 pb-3 lg:hidden">
        <nav
          aria-label="Officer dashboard views"
          className="grid grid-cols-3 overflow-hidden rounded-xl border-[1.5px] border-ink bg-surface text-sm font-bold"
        >
          <button
            type="button"
            onClick={() => setMobileTab("map")}
            className={`min-h-[46px] cursor-pointer py-2 ${
              mobileTab === "map"
                ? "bg-accent-orange text-ink"
                : "bg-surface text-ink-muted"
            }`}
          >
            Map
          </button>
          <button
            type="button"
            onClick={() => setMobileTab("alerts")}
            className={`min-h-[46px] cursor-pointer border-l border-ink/30 py-2 ${
              mobileTab === "alerts"
                ? "bg-accent-orange text-ink"
                : "bg-surface text-ink-muted"
            }`}
          >
            Alerts ({openAlertCount})
          </button>
          <button
            type="button"
            onClick={() => setMobileTab("reports")}
            className={`min-h-[46px] cursor-pointer border-l border-ink/30 py-2 ${
              mobileTab === "reports"
                ? "bg-accent-orange text-ink"
                : "bg-surface text-ink-muted"
            }`}
          >
            Reports ({complaints.length})
          </button>
        </nav>
      </div>
    </div>
  );
}
