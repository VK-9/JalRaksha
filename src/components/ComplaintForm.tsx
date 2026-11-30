"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import type { WardStatusResponse } from "@/app/api/ward-status/route";
import { OnboardingIllustration } from "@/components/OnboardingIllustration";
import { SimInfoBadge } from "@/components/SimInfoBadge";
import { CONFIG, isInsideWardBbox } from "@/lib/config";
import {
  CITIZEN_STRINGS,
  DEMO_SECTORS,
  type DemoSector,
  type IssueChip,
  type UiLang,
} from "@/lib/i18n";

const CitizenMap = dynamic(() => import("./CitizenMap"), {
  ssr: false,
  loading: () => (
    <div className="flex h-full w-full items-center justify-center rounded-xl border-[1.5px] border-ink bg-cream font-mono text-sm text-ink-muted">
      Loading map…
    </div>
  ),
});

const WardStatusMap = dynamic(() => import("./WardStatusMap"), {
  ssr: false,
  loading: () => (
    <div className="flex h-full w-full items-center justify-center rounded-xl border-[1.5px] border-ink bg-cream font-mono text-sm text-ink-muted">
      Loading ward map…
    </div>
  ),
});

type Step = "onboarding" | "map" | "details" | "done" | "status";

interface ComplaintFormProps {
  wardPolygon: [number, number][];
}

function distressBadgeStyle(level: WardStatusResponse["distressLevel"]) {
  if (level === "critical") return "bg-accent-crimson text-white";
  if (level === "warning") return "bg-accent-orange text-ink";
  if (level === "watch") return "bg-accent-yellow text-ink";
  return "bg-surface text-ink";
}

function StepCheckIcon() {
  return (
    <span
      aria-hidden="true"
      className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-ink text-white"
    >
      <svg
        viewBox="0 0 16 16"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="h-3.5 w-3.5"
      >
        <path d="M3.5 8.5L6.5 11.5L12.5 4.5" />
      </svg>
    </span>
  );
}

export function ComplaintForm({ wardPolygon }: ComplaintFormProps) {
  const [uiLang, setUiLang] = useState<UiLang>("hi");
  const [step, setStep] = useState<Step>("onboarding");

  const [selectedChipIds, setSelectedChipIds] = useState<string[]>([]);
  const [text, setText] = useState("");
  const [lat, setLat] = useState<number>(CONFIG.WARD_CENTER.lat);
  const [lng, setLng] = useState<number>(CONFIG.WARD_CENTER.lng);
  const [sectorQuery, setSectorQuery] = useState("");
  const [showSectorDropdown, setShowSectorDropdown] = useState(false);
  const [illness, setIllness] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [wardStatus, setWardStatus] = useState<WardStatusResponse | null>(null);
  const [statusLoading, setStatusLoading] = useState(false);
  const [statusError, setStatusError] = useState<string | null>(null);

  const t = CITIZEN_STRINGS[uiLang];

  const loadWardStatus = useCallback(async () => {
    setStatusLoading(true);
    setStatusError(null);
    try {
      const res = await fetch("/api/ward-status", { cache: "no-store" });
      if (!res.ok) {
        setStatusError(t.statusError);
        return;
      }
      const data = (await res.json()) as WardStatusResponse;
      setWardStatus(data);
    } catch {
      setStatusError(t.statusError);
    } finally {
      setStatusLoading(false);
    }
  }, [t.statusError]);

  useEffect(() => {
    if (step === "status") {
      void loadWardStatus();
    }
  }, [step, loadWardStatus]);

  const filteredSectors = DEMO_SECTORS.filter((s) => {
    const q = sectorQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      s.nameEn.toLowerCase().includes(q) || s.nameHi.toLowerCase().includes(q)
    );
  });

  const handleSelectSector = (sector: DemoSector) => {
    setLat(sector.lat);
    setLng(sector.lng);
    setSectorQuery(uiLang === "hi" ? sector.nameHi : sector.nameEn);
    setShowSectorDropdown(false);
    setError(null);
  };

  const handleToggleChip = (chip: IssueChip) => {
    setError(null);
    setSelectedChipIds((prev) => {
      const exists = prev.includes(chip.id);
      const next = exists
        ? prev.filter((id) => id !== chip.id)
        : [...prev, chip.id];
      if (!exists && chip.impliesIllness) {
        setIllness(true);
      }
      return next;
    });
  };

  const handlePickLocation = (pickedLat: number, pickedLng: number) => {
    setError(null);
    if (!isInsideWardBbox(pickedLat, pickedLng)) {
      setError(t.outsideWardError);
      return;
    }
    setLat(pickedLat);
    setLng(pickedLng);
    setShowSectorDropdown(false);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    const chipPhrases = t.quickChips
      .filter((c) => selectedChipIds.includes(c.id))
      .map((c) => c.phrase);
    const typed = text.trim();
    const combinedText = [...chipPhrases, ...(typed ? [typed] : [])]
      .join(". ")
      .slice(0, CONFIG.MAX_COMPLAINT_TEXT_LENGTH);

    if (!combinedText) {
      setError(t.emptyTextError);
      return;
    }
    if (!isInsideWardBbox(lat, lng)) {
      setError(t.outsideWardError);
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/complaints", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text: combinedText,
          lat,
          lng,
          illness,
        }),
      });

      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        error?: string;
      };

      if (!res.ok || !data.ok) {
        setError(data.error ?? t.submitErrorFallback);
        return;
      }

      setText("");
      setSelectedChipIds([]);
      setIllness(false);
      setStep("done");
    } catch {
      setError(t.networkError);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-canvas text-ink">
      {/* Clean Top Header */}
      <header className="shrink-0 border-b border-ink/15 bg-canvas">
        <div className="mx-auto flex max-w-md items-center justify-between gap-2 px-4 py-3">
          <h1 className="text-xl font-bold tracking-tight text-ink">
            JalRaksha
          </h1>

          <div className="flex shrink-0 items-center gap-2.5">
            {/* Rounded हिंदी | EN segmented pill (Hindi default) */}
            <div
              role="group"
              aria-label="Language switch"
              className="inline-flex overflow-hidden rounded-lg border border-ink/40 bg-surface text-sm font-semibold"
            >
              <button
                type="button"
                onClick={() => setUiLang("hi")}
                className={`min-h-[38px] cursor-pointer px-3 py-1 transition-colors ${
                  uiLang === "hi"
                    ? "bg-accent-yellow text-ink"
                    : "bg-surface text-ink-muted hover:text-ink"
                }`}
              >
                हिंदी
              </button>
              <button
                type="button"
                onClick={() => setUiLang("en")}
                className={`min-h-[38px] cursor-pointer border-l border-ink/25 px-3 py-1 transition-colors ${
                  uiLang === "en"
                    ? "bg-accent-yellow text-ink"
                    : "bg-surface text-ink-muted hover:text-ink"
                }`}
              >
                EN
              </button>
            </div>

            <Link
              href="/officer"
              className="inline-flex min-h-[38px] items-center rounded-lg border border-ink/40 bg-surface px-3.5 py-1 text-sm font-medium text-ink transition-colors hover:bg-cream"
            >
              {t.officerLink}
            </Link>
          </div>
        </div>
      </header>

      {/* Main single-viewport container (strictly fits in 100dvh, zero scroll) */}
      <main className="relative mx-auto flex min-h-0 w-full max-w-md flex-1 flex-col overflow-hidden px-4 pt-3 pb-4">
        {/* Floating info icon right below the Officer button */}
        <div className="absolute top-3 right-4 z-30">
          <SimInfoBadge
            simText={t.simBadgeText}
            disclaimerText={t.disclaimer}
          />
        </div>

        {/* STEP 0: OPEN-CANVAS VISUAL ONBOARDING */}
        {step === "onboarding" && (
          <section className="flex min-h-0 flex-1 flex-col justify-between">
            {/* Squarish map illustration + bold headline */}
            <div className="flex min-h-0 flex-1 flex-col items-center justify-center text-center">
              <OnboardingIllustration />

              <h2 className="mt-1.5 text-2xl font-extrabold leading-tight tracking-tight text-ink sm:text-[30px]">
                {t.heroTitleLine1}
                <br />
                {t.heroTitleLine2}
              </h2>

              <p className="mt-1.5 max-w-xs text-xs leading-snug text-ink-muted sm:text-sm">
                {t.heroSubtitle}
              </p>

              {/* 1 column, 3 rows — identical width & height with number + check */}
              <div className="mt-3 grid w-full grid-cols-1 gap-1.5 sm:gap-2">
                <div className="flex min-h-[42px] w-full items-center justify-between gap-3 rounded-xl border border-ink/70 bg-surface px-3.5 py-1.5 sm:min-h-[46px]">
                  <div className="flex items-center gap-3">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-cream text-xs font-bold text-ink sm:h-7 sm:w-7 sm:text-sm">
                      1
                    </span>
                    <span className="text-left text-sm font-medium text-ink">
                      {t.pill1}
                    </span>
                  </div>
                  <StepCheckIcon />
                </div>

                <div className="flex min-h-[42px] w-full items-center justify-between gap-3 rounded-xl border border-ink/70 bg-surface px-3.5 py-1.5 sm:min-h-[46px]">
                  <div className="flex items-center gap-3">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-cream text-xs font-bold text-ink sm:h-7 sm:w-7 sm:text-sm">
                      2
                    </span>
                    <span className="text-left text-sm font-medium text-ink">
                      {t.pill2}
                    </span>
                  </div>
                  <StepCheckIcon />
                </div>

                <div className="flex min-h-[42px] w-full items-center justify-between gap-3 rounded-xl border border-ink/80 bg-accent-yellow px-3.5 py-1.5 sm:min-h-[46px]">
                  <div className="flex items-center gap-3">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-surface/65 text-xs font-bold text-ink sm:h-7 sm:w-7 sm:text-sm">
                      3
                    </span>
                    <span className="text-left text-sm font-semibold text-ink">
                      {t.pill3}
                    </span>
                  </div>
                  <StepCheckIcon />
                </div>
              </div>
            </div>

            {/* Clean privacy line (no mobile icon) + Start CTA + Distress link */}
            <div className="mt-2 shrink-0">
              <div className="mb-2 rounded-xl bg-cream px-4 py-2 text-center text-xs font-medium text-ink-muted sm:text-sm">
                {t.privacyNote}
              </div>

              <button
                type="button"
                onClick={() => {
                  setError(null);
                  setStep("map");
                }}
                className="min-h-[46px] w-full cursor-pointer rounded-xl border-[1.5px] border-ink bg-accent-orange px-4 py-2.5 text-base font-bold text-ink transition-colors hover:bg-[#e27628] sm:min-h-[48px]"
              >
                {t.startButton}
              </button>

              <button
                type="button"
                onClick={() => setStep("status")}
                className="mt-1.5 min-h-[36px] w-full cursor-pointer text-sm font-semibold text-ink underline underline-offset-4 hover:text-accent-orange"
              >
                {t.checkDistressLink}
              </button>
            </div>
          </section>
        )}

        {/* STEP 1: MAP PIN PICKER WITH SECTOR SEARCH */}
        {step === "map" && (
          <section className="flex min-h-0 flex-1 flex-col gap-3">
            <div className="shrink-0 pr-12">
              <p className="text-xs font-semibold uppercase tracking-wide text-ink-muted">
                {t.mapStepLabel}
              </p>
              <div className="mt-0.5 flex flex-wrap items-center gap-2">
                <h2 className="text-xl font-bold text-ink">{t.mapTitle}</h2>
                <span className="rounded-lg border border-ink/60 bg-accent-yellow px-2.5 py-0.5 text-xs font-bold text-ink">
                  {t.areaPinnedBadge}
                </span>
              </div>
            </div>

            {/* Synthetic Sector Search Input */}
            <div className="relative shrink-0">
              <input
                type="search"
                value={sectorQuery}
                onFocus={() => setShowSectorDropdown(true)}
                onChange={(e) => {
                  setSectorQuery(e.target.value);
                  setShowSectorDropdown(true);
                }}
                placeholder={t.searchPlaceholder}
                className="min-h-[46px] w-full rounded-xl border-[1.5px] border-ink bg-surface px-3.5 py-2 text-base text-ink placeholder:text-ink-muted/80 focus:outline-2 focus:outline-offset-1 focus:outline-ink"
              />

              {showSectorDropdown && (
                <div className="absolute right-0 left-0 z-50 mt-1.5 max-h-48 overflow-y-auto rounded-xl border-[1.5px] border-ink bg-surface shadow-md">
                  {filteredSectors.length === 0 ? (
                    <div className="px-3.5 py-2.5 text-sm text-ink-muted">
                      {t.noSectorMatch}
                    </div>
                  ) : (
                    filteredSectors.map((sector) => (
                      <button
                        key={sector.id}
                        type="button"
                        onClick={() => handleSelectSector(sector)}
                        className="flex min-h-[44px] w-full cursor-pointer items-center justify-between border-b border-ink/15 px-3.5 py-2 text-left text-sm font-medium text-ink last:border-b-0 hover:bg-accent-yellow"
                      >
                        <span>
                          {uiLang === "hi" ? sector.nameHi : sector.nameEn}
                        </span>
                        <span className="text-xs text-ink-muted">↵</span>
                      </button>
                    ))
                  )}
                </div>
              )}
            </div>

            <div
              className="relative min-h-0 flex-1"
              onClick={() => setShowSectorDropdown(false)}
            >
              <CitizenMap
                lat={lat}
                lng={lng}
                wardPolygon={wardPolygon}
                onPickLocation={handlePickLocation}
              />
            </div>

            {error && (
              <div
                role="alert"
                className="shrink-0 rounded-xl border-[1.5px] border-accent-crimson bg-[#fdf0ef] px-3.5 py-2 text-sm font-medium text-accent-crimson"
              >
                {error}
              </div>
            )}

            <div className="flex shrink-0 gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => {
                  setError(null);
                  setShowSectorDropdown(false);
                  setStep("onboarding");
                }}
                className="min-h-[48px] cursor-pointer rounded-xl border-[1.5px] border-ink bg-surface px-4 py-2.5 text-sm font-semibold text-ink hover:bg-cream"
              >
                {t.backButton}
              </button>
              <button
                type="button"
                onClick={() => {
                  setError(null);
                  setShowSectorDropdown(false);
                  setStep("details");
                }}
                className="min-h-[48px] flex-1 cursor-pointer rounded-xl border-[1.5px] border-ink bg-accent-orange px-4 py-2.5 text-base font-bold text-ink hover:bg-[#e27628]"
              >
                {t.nextButton}
              </button>
            </div>
          </section>
        )}

        {/* STEP 2: ONE-TAP ISSUE CHIPS + TEXT + SUBMIT */}
        {step === "details" && (
          <form
            onSubmit={handleSubmit}
            noValidate
            className="flex min-h-0 flex-1 flex-col gap-3"
          >
            <div className="shrink-0 pr-12">
              <p className="text-xs font-semibold uppercase tracking-wide text-ink-muted">
                {t.detailsStepLabel}
              </p>
              <h2 className="mt-0.5 text-xl font-bold text-ink">
                {t.detailsTitle}
              </h2>
            </div>

            <div
              role="group"
              aria-label="Quick issue selection"
              className="grid shrink-0 grid-cols-2 gap-2.5"
            >
              {t.quickChips.map((chip) => {
                const active = selectedChipIds.includes(chip.id);
                return (
                  <button
                    key={chip.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => handleToggleChip(chip)}
                    className={`min-h-[48px] cursor-pointer rounded-xl border-[1.5px] border-ink px-3.5 py-2 text-left text-sm font-semibold transition-colors ${
                      active
                        ? "bg-accent-yellow text-ink"
                        : "bg-surface text-ink hover:bg-cream"
                    }`}
                  >
                    {active ? "✓ " : "+ "}
                    {chip.label}
                  </button>
                );
              })}
            </div>

            <textarea
              id="complaint-text"
              name="text"
              maxLength={CONFIG.MAX_COMPLAINT_TEXT_LENGTH}
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder={t.textareaPlaceholder}
              className="min-h-[100px] w-full flex-1 resize-none rounded-xl border-[1.5px] border-ink bg-surface p-3.5 text-base text-ink placeholder:text-ink-muted/80 focus:outline-2 focus:outline-offset-1 focus:outline-ink"
            />

            <label
              htmlFor="illness-checkbox"
              className="flex min-h-[50px] shrink-0 cursor-pointer items-center gap-3 rounded-xl border-[1.5px] border-ink bg-cream px-3.5 py-2.5"
            >
              <input
                id="illness-checkbox"
                type="checkbox"
                checked={illness}
                onChange={(e) => setIllness(e.target.checked)}
                className="h-5 w-5 shrink-0 accent-accent-orange"
              />
              <span className="text-sm font-semibold leading-snug text-ink">
                {t.illnessLabel}
              </span>
            </label>

            {error && (
              <div
                role="alert"
                className="shrink-0 rounded-xl border-[1.5px] border-accent-crimson bg-[#fdf0ef] px-3.5 py-2 text-sm font-medium text-accent-crimson"
              >
                {error}
              </div>
            )}

            <div className="flex shrink-0 gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => {
                  setError(null);
                  setStep("map");
                }}
                className="min-h-[48px] cursor-pointer rounded-xl border-[1.5px] border-ink bg-surface px-4 py-2.5 text-sm font-semibold text-ink hover:bg-cream"
              >
                {t.backButton}
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="min-h-[48px] flex-1 cursor-pointer rounded-xl border-[1.5px] border-ink bg-accent-orange px-4 py-2.5 text-base font-bold text-ink hover:bg-[#e27628] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {submitting ? t.submittingButton : t.submitButton}
              </button>
            </div>
          </form>
        )}

        {/* STEP 3: REPORT RECEIVED (2 CTAs) */}
        {step === "done" && (
          <section
            aria-live="polite"
            className="flex min-h-0 flex-1 flex-col justify-between pt-4"
          >
            <div className="rounded-xl border-[1.5px] border-ink bg-surface p-5">
              <div className="inline-block rounded-lg border border-ink bg-accent-yellow px-3 py-1 text-xs font-bold uppercase tracking-wide text-ink">
                {t.receivedBadge}
              </div>
              <h2 className="mt-4 text-2xl font-bold text-ink">
                {t.receivedTitle}
              </h2>
              <p className="mt-2.5 text-base leading-relaxed text-ink">
                {t.receivedBody}
              </p>
              <p className="mt-4 rounded-xl bg-cream p-3.5 text-sm leading-relaxed text-ink">
                {t.medicalReminder}
              </p>
            </div>

            <div className="flex flex-col gap-2.5">
              <button
                type="button"
                onClick={() => setStep("status")}
                className="min-h-[48px] w-full cursor-pointer rounded-xl border-[1.5px] border-ink bg-accent-yellow px-4 py-3 text-base font-bold text-ink hover:bg-[#f2d35a]"
              >
                {t.checkDistressButton}
              </button>
              <button
                type="button"
                onClick={() => {
                  setError(null);
                  setStep("onboarding");
                }}
                className="min-h-[48px] w-full cursor-pointer rounded-xl border-[1.5px] border-ink bg-accent-orange px-4 py-3 text-base font-bold text-ink hover:bg-[#e27628]"
              >
                {t.submitAnotherButton}
              </button>
            </div>
          </section>
        )}

        {/* STEP 4: WARD WATER DISTRESS LEVEL */}
        {step === "status" && (
          <section className="flex min-h-0 flex-1 flex-col gap-3">
            <div className="shrink-0 pr-12">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-xl font-bold text-ink">{t.statusTitle}</h2>
                {wardStatus && (
                  <span
                    className={`rounded-lg border border-ink px-2.5 py-0.5 text-xs font-bold ${distressBadgeStyle(
                      wardStatus.distressLevel
                    )}`}
                  >
                    {t.distressLabels[wardStatus.distressLevel]}
                  </span>
                )}
              </div>
              {wardStatus && (
                <p className="mt-1 text-sm font-medium text-ink-muted">
                  {t.totalReportsLabel(wardStatus.windowHours)}:{" "}
                  <strong className="text-ink">
                    {wardStatus.totalReports}
                  </strong>
                </p>
              )}
            </div>

            {statusLoading ? (
              <div className="flex flex-1 items-center justify-center rounded-xl border-[1.5px] border-ink bg-surface p-6 text-sm text-ink-muted">
                {t.statusLoading}
              </div>
            ) : statusError || !wardStatus ? (
              <div className="flex flex-1 items-center justify-center rounded-xl border-[1.5px] border-ink bg-surface p-6 text-sm font-medium text-accent-crimson">
                {statusError ?? t.statusError}
              </div>
            ) : (
              <>
                <div className="grid shrink-0 grid-cols-2 gap-2 text-sm">
                  <div className="flex items-center justify-between rounded-xl border border-ink/70 bg-surface px-3.5 py-2.5">
                    <span className="font-medium text-ink">
                      {t.breakdownLabels.odour}
                    </span>
                    <span className="font-bold text-ink">
                      {wardStatus.breakdown.odour}
                    </span>
                  </div>
                  <div className="flex items-center justify-between rounded-xl border border-ink/70 bg-surface px-3.5 py-2.5">
                    <span className="font-medium text-ink">
                      {t.breakdownLabels.discolouration}
                    </span>
                    <span className="font-bold text-ink">
                      {wardStatus.breakdown.discolouration}
                    </span>
                  </div>
                  <div className="flex items-center justify-between rounded-xl border border-ink/70 bg-surface px-3.5 py-2.5">
                    <span className="font-medium text-ink">
                      {t.breakdownLabels.taste}
                    </span>
                    <span className="font-bold text-ink">
                      {wardStatus.breakdown.taste}
                    </span>
                  </div>
                  <div className="flex items-center justify-between rounded-xl border border-accent-crimson bg-[#fdf0ef] px-3.5 py-2.5">
                    <span className="font-medium text-accent-crimson">
                      {t.breakdownLabels.illness}
                    </span>
                    <span className="font-bold text-accent-crimson">
                      {wardStatus.breakdown.illness}
                    </span>
                  </div>
                </div>

                <div className="min-h-0 flex-1">
                  <WardStatusMap
                    wardPolygon={wardPolygon}
                    pins={wardStatus.pins}
                  />
                </div>
              </>
            )}

            <div className="flex shrink-0 gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => setStep("onboarding")}
                className="min-h-[48px] cursor-pointer rounded-xl border-[1.5px] border-ink bg-surface px-4 py-2.5 text-sm font-semibold text-ink hover:bg-cream"
              >
                {t.backButton}
              </button>
              <button
                type="button"
                onClick={() => {
                  setError(null);
                  setStep("map");
                }}
                className="min-h-[48px] flex-1 cursor-pointer rounded-xl border-[1.5px] border-ink bg-accent-orange px-4 py-2.5 text-base font-bold text-ink hover:bg-[#e27628]"
              >
                {t.reportNowButton}
              </button>
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
