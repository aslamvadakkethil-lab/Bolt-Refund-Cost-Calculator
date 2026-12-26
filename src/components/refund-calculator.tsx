"use client";

import * as React from "react";
import {
  AlertTriangle,
  ChevronDown,
  Info,
  Moon,
  RotateCcw,
  Sun,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  calculateDailyRefund,
  calculatePackageRefund,
  calculatePaygBestPrice,
  type ChargingBandsConfig,
  DEFAULT_BANDS,
  formatDuration,
  formatEur,
  formatPct,
  getBandRows,
  parseDateTime,
  parseNumber,
} from "@/lib/calculator";
import { cn } from "@/lib/utils";

function SteeringWheelIcon() {
  return (
    <svg
      viewBox="0 0 48 48"
      role="img"
      aria-label="Steering wheel icon"
      className="size-12 shrink-0 rounded-[14px] shadow-sm"
    >
      <rect width="48" height="48" rx="14" fill="#2ed47a" />
      <circle
        cx="24"
        cy="24"
        r="12.5"
        fill="none"
        stroke="#0b0f0d"
        strokeWidth="3.8"
      />
      <circle cx="24" cy="24" r="3.8" fill="#0b0f0d" />
      <path
        d="M11.5 24h8.5M28 24h8.5M24 28v8.5"
        stroke="#0b0f0d"
        strokeWidth="3.8"
        strokeLinecap="round"
      />
    </svg>
  );
}

function MetricBox({
  label,
  value,
  highlight = false,
}: {
  label: string;
  value: string;
  highlight?: boolean;
}) {
  return (
    <div
      className={cn(
        "rounded-2xl border p-5 shadow-[0_1px_2px_rgba(0,0,0,0.03)] transition-all",
        highlight
          ? "border-emerald-500/35 bg-emerald-500/[0.08] dark:border-emerald-400/30 dark:bg-emerald-400/[0.1]"
          : "border-border bg-card"
      )}
    >
      <p className="text-[13px] font-medium text-muted-foreground">{label}</p>
      <p
        className={cn(
          "mt-1.5 text-[26px] font-semibold tracking-[-0.025em] tabular-nums leading-tight sm:text-[30px]",
          highlight && "text-emerald-700 dark:text-emerald-400"
        )}
      >
        {value}
      </p>
    </div>
  );
}

function Notice({
  children,
  variant = "warn",
}: {
  children: React.ReactNode;
  variant?: "warn" | "error";
}) {
  const isError = variant === "error";
  return (
    <div
      className={cn(
        "flex items-start gap-2.5 rounded-2xl border px-4 py-3 text-[13px] leading-relaxed",
        isError
          ? "border-destructive/25 bg-destructive/10 text-destructive"
          : "border-amber-500/25 bg-amber-500/[0.08] text-amber-900 dark:text-amber-300"
      )}
    >
      {isError ? (
        <AlertTriangle className="mt-0.5 size-4 shrink-0" />
      ) : (
        <Info className="mt-0.5 size-4 shrink-0" />
      )}
      <span>{children}</span>
    </div>
  );
}

const inputClass =
  "h-11 rounded-xl border-border bg-background/60 px-3.5 text-[15px] tabular-nums shadow-none transition-colors focus-visible:bg-card focus-visible:ring-2 focus-visible:ring-emerald-500/35";

const labelClass = "text-[13px] font-medium text-muted-foreground";

const cardClass =
  "rounded-2xl border-border bg-card shadow-[0_2px_12px_rgba(0,0,0,0.04)] dark:shadow-none";

export function RefundCalculator() {
  const [theme, setTheme] = React.useState<"system" | "light" | "dark">(
    "system"
  );

  React.useEffect(() => {
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const apply = () => {
      const isDark =
        theme === "dark" || (theme === "system" && media.matches);
      document.documentElement.classList.toggle("dark", isDark);
    };
    apply();
    media.addEventListener("change", apply);
    return () => media.removeEventListener("change", apply);
  }, [theme]);

  const toggleTheme = () => {
    setTheme((prev) => {
      if (prev === "system") {
        return window.matchMedia("(prefers-color-scheme: dark)").matches
          ? "light"
          : "dark";
      }
      return prev === "dark" ? "light" : "dark";
    });
  };

  // Daily rental state
  const [dPaid, setDPaid] = React.useState("");
  const [dDays, setDDays] = React.useState("1");
  const [dStart, setDStart] = React.useState("");
  const [dEnd, setDEnd] = React.useState("");
  const [dKm, setDKm] = React.useState("");
  const [dKmDay, setDKmDay] = React.useState("300");

  // Package state
  const [pPaid, setPPaid] = React.useState("");
  const [pDur, setPDur] = React.useState("");
  const [pUnit, setPUnit] = React.useState<"h" | "d">("h");
  const [pStart, setPStart] = React.useState("");
  const [pEnd, setPEnd] = React.useState("");
  const [pKm, setPKm] = React.useState("");
  const [pKmPkg, setPKmPkg] = React.useState("");

  // PAYG state
  const [gStart, setGStart] = React.useState("");
  const [gEnd, setGEnd] = React.useState("");
  const [gKm, setGKm] = React.useState("");
  const [gPaid, setGPaid] = React.useState("");
  const [gMin, setGMin] = React.useState("");
  const [gHour, setGHour] = React.useState("");
  const [gDay, setGDay] = React.useState("");
  const [gKmRate, setGKmRate] = React.useState("");

  // Charging bands state
  const [bandsOpen, setBandsOpen] = React.useState(false);
  const [bands, setBands] = React.useState<ChargingBandsConfig>(DEFAULT_BANDS);

  const updateBand = (key: keyof ChargingBandsConfig, value: string) => {
    const parsed = parseNumber(value);
    setBands((prev) => ({ ...prev, [key]: parsed ?? 0 }));
  };

  const resetDaily = () => {
    setDPaid("");
    setDDays("1");
    setDStart("");
    setDEnd("");
    setDKm("");
    setDKmDay("300");
  };

  const resetPackage = () => {
    setPPaid("");
    setPDur("");
    setPUnit("h");
    setPStart("");
    setPEnd("");
    setPKm("");
    setPKmPkg("");
  };

  const resetPayg = () => {
    setGStart("");
    setGEnd("");
    setGKm("");
    setGPaid("");
    setGMin("");
    setGHour("");
    setGDay("");
    setGKmRate("");
  };

  const dailyResult = calculateDailyRefund(
    {
      paid: parseNumber(dPaid),
      bookedDays: parseNumber(dDays),
      start: parseDateTime(dStart),
      end: parseDateTime(dEnd),
      km: parseNumber(dKm),
      kmPerDay: parseNumber(dKmDay),
    },
    bands
  );

  const packageResult = calculatePackageRefund(
    {
      paid: parseNumber(pPaid),
      duration: parseNumber(pDur),
      unit: pUnit,
      start: parseDateTime(pStart),
      end: parseDateTime(pEnd),
      km: parseNumber(pKm),
      kmInPackage: parseNumber(pKmPkg),
    },
    bands
  );

  const paygResult = calculatePaygBestPrice({
    start: parseDateTime(gStart),
    end: parseDateTime(gEnd),
    km: parseNumber(gKm),
    paid: parseNumber(gPaid),
    rateMin: parseNumber(gMin),
    rateHour: parseNumber(gHour),
    rateDay: parseNumber(gDay),
    rateKm: parseNumber(gKmRate),
  });

  const bandRows = getBandRows(bands);

  return (
    <main className="mx-auto w-full max-w-[820px] px-4 py-8 sm:px-6 sm:py-14">
      <header className="mb-8 flex items-start justify-between gap-4">
        <div className="flex items-center gap-4">
          <SteeringWheelIcon />
          <div>
            <h1 className="text-[24px] font-semibold tracking-[-0.03em] leading-tight sm:text-[28px]">
              Bolt Driver BER
            </h1>
            <p className="mt-0.5 text-[15px] text-muted-foreground">
              Refund &amp; Cost Calculator · Numbers only, decision stays with
              the agent.
            </p>
          </div>
        </div>
        <Button
          variant="outline"
          size="icon"
          onClick={toggleTheme}
          aria-label="Toggle color theme"
          className="size-10 shrink-0 rounded-full border-border bg-card shadow-xs hover:bg-secondary"
        >
          <Sun className="hidden size-4 dark:block" />
          <Moon className="block size-4 dark:hidden" />
        </Button>
      </header>

      <Tabs defaultValue="daily" className="space-y-6">
        <TabsList className="grid h-auto w-full grid-cols-3 rounded-full bg-secondary/80 p-1">
          <TabsTrigger
            value="daily"
            className="rounded-full py-2 text-[14px] font-medium transition-all data-[state=active]:bg-card data-[state=active]:text-foreground data-[state=active]:shadow-xs"
          >
            Daily rental
          </TabsTrigger>
          <TabsTrigger
            value="pkg"
            className="rounded-full py-2 text-[14px] font-medium transition-all data-[state=active]:bg-card data-[state=active]:text-foreground data-[state=active]:shadow-xs"
          >
            Package
          </TabsTrigger>
          <TabsTrigger
            value="payg"
            className="rounded-full py-2 text-[14px] font-medium transition-all data-[state=active]:bg-card data-[state=active]:text-foreground data-[state=active]:shadow-xs"
          >
            PAYG best price
          </TabsTrigger>
        </TabsList>

        {/* DAILY RENTAL */}
        <TabsContent value="daily" className="space-y-5">
          <Card className={cardClass}>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4">
              <CardTitle className="text-[17px] font-semibold tracking-[-0.015em]">
                Daily rental order
              </CardTitle>
              <Button
                variant="ghost"
                size="sm"
                onClick={resetDaily}
                className="h-8 rounded-full px-3 text-xs text-muted-foreground hover:text-foreground"
              >
                <RotateCcw className="mr-1.5 size-3.5" />
                Reset
              </Button>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <div className="space-y-1.5">
                  <Label htmlFor="d-paid" className={labelClass}>
                    Amount paid (EUR)
                  </Label>
                  <Input
                    id="d-paid"
                    type="number"
                    step="0.01"
                    min="0"
                    placeholder="59.00"
                    className={inputClass}
                    value={dPaid}
                    onChange={(e) => setDPaid(e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="d-days" className={labelClass}>
                    Booked days
                  </Label>
                  <Input
                    id="d-days"
                    type="number"
                    min="1"
                    step="1"
                    className={inputClass}
                    value={dDays}
                    onChange={(e) => setDDays(e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="d-start" className={labelClass}>
                    Start (date and time)
                  </Label>
                  <Input
                    id="d-start"
                    type="datetime-local"
                    className={inputClass}
                    value={dStart}
                    onChange={(e) => setDStart(e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="d-end" className={labelClass}>
                    End (date and time)
                  </Label>
                  <Input
                    id="d-end"
                    type="datetime-local"
                    className={inputClass}
                    value={dEnd}
                    onChange={(e) => setDEnd(e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="d-km" className={labelClass}>
                    Kilometres driven
                  </Label>
                  <Input
                    id="d-km"
                    type="number"
                    min="0"
                    step="1"
                    placeholder="42"
                    className={inputClass}
                    value={dKm}
                    onChange={(e) => setDKm(e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="d-kmday" className={labelClass}>
                    Km allowed per day
                  </Label>
                  <Input
                    id="d-kmday"
                    type="number"
                    min="1"
                    className={inputClass}
                    value={dKmDay}
                    onChange={(e) => setDKmDay(e.target.value)}
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          {dailyResult.status !== "ok" ? (
            <Notice variant={dailyResult.status === "error" ? "error" : "warn"}>
              {dailyResult.message}
            </Notice>
          ) : (
            <div className="space-y-5">
              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
                <MetricBox
                  label="Days charged"
                  value={`${Math.round(dailyResult.daysCharged * 100) / 100} of ${dailyResult.bookedDays}`}
                />
                <MetricBox
                  label="Charge"
                  value={`${formatPct(dailyResult.chargePct)} · ${formatEur(dailyResult.chargeAmount)}`}
                />
                <MetricBox
                  label="Refund amount"
                  value={formatEur(dailyResult.refundAmount)}
                  highlight={dailyResult.refundAmount > 0}
                />
              </div>

              <Card className={cardClass}>
                <CardContent className="p-0">
                  <div className="overflow-x-auto">
                    <table className="w-full text-[14px]">
                      <tbody>
                        <tr className="border-b border-border/70">
                          <td className="px-5 py-3 text-muted-foreground">
                            Time used
                          </td>
                          <td className="px-5 py-3 text-right font-medium tabular-nums">
                            {formatDuration(dailyResult.usedMs)} ={" "}
                            {Math.round(dailyResult.timeDays * 100) / 100}{" "}
                            day(s)
                          </td>
                        </tr>
                        <tr className="border-b border-border/70">
                          <td className="px-5 py-3 text-muted-foreground">
                            Km used
                          </td>
                          <td className="px-5 py-3 text-right font-medium tabular-nums">
                            {dailyResult.kmCeil} km at {dailyResult.perDay}{" "}
                            km/day ={" "}
                            {Math.round(dailyResult.kmDays * 100) / 100} day(s)
                            (allowance {dailyResult.allowKm} km)
                          </td>
                        </tr>
                        <tr className="border-b border-border/70">
                          <td className="px-5 py-3 text-muted-foreground">
                            Deciding factor
                          </td>
                          <td className="px-5 py-3 text-right font-medium tabular-nums">
                            {dailyResult.driver}:{" "}
                            {Math.round(dailyResult.useDays * 100) / 100} day(s)
                          </td>
                        </tr>
                        <tr className="border-b border-border/70">
                          <td className="px-5 py-3 text-muted-foreground">
                            Full days
                          </td>
                          <td className="px-5 py-3 text-right font-medium tabular-nums">
                            {dailyResult.fullDays}
                          </td>
                        </tr>
                        <tr className="border-b border-border/70">
                          <td className="px-5 py-3 text-muted-foreground">
                            Part of the next day
                          </td>
                          <td className="px-5 py-3 text-right font-medium tabular-nums">
                            {formatPct(dailyResult.fracPct)}:{" "}
                            {dailyResult.partialLabel}
                          </td>
                        </tr>
                        <tr className="bg-emerald-500/[0.08] font-semibold">
                          <td className="px-5 py-3.5">Days charged</td>
                          <td className="px-5 py-3.5 text-right tabular-nums">
                            {Math.round(dailyResult.daysCharged * 100) / 100} of{" "}
                            {dailyResult.bookedDays} booked
                          </td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </CardContent>
              </Card>

              <Notice>
                Each full day used is charged in full. The last part-day follows
                the bands: under {bands.t1}% free, up to {bands.t2}% pays{" "}
                {bands.c2}%, up to {bands.day}% pays {bands.c3}%, and from{" "}
                {bands.day}% a full day.
              </Notice>

              {dailyResult.warnings.map((w) => (
                <Notice key={w}>{w}</Notice>
              ))}
            </div>
          )}
        </TabsContent>

        {/* PACKAGE */}
        <TabsContent value="pkg" className="space-y-5">
          <Card className={cardClass}>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4">
              <CardTitle className="text-[17px] font-semibold tracking-[-0.015em]">
                Package order
              </CardTitle>
              <Button
                variant="ghost"
                size="sm"
                onClick={resetPackage}
                className="h-8 rounded-full px-3 text-xs text-muted-foreground hover:text-foreground"
              >
                <RotateCcw className="mr-1.5 size-3.5" />
                Reset
              </Button>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <div className="space-y-1.5">
                  <Label htmlFor="p-paid" className={labelClass}>
                    Amount paid (EUR)
                  </Label>
                  <Input
                    id="p-paid"
                    type="number"
                    step="0.01"
                    min="0"
                    placeholder="29.00"
                    className={inputClass}
                    value={pPaid}
                    onChange={(e) => setPPaid(e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="p-dur" className={labelClass}>
                    Package time
                  </Label>
                  <div className="flex gap-2">
                    <Input
                      id="p-dur"
                      type="number"
                      min="0.5"
                      step="0.5"
                      placeholder="6"
                      className={inputClass}
                      value={pDur}
                      onChange={(e) => setPDur(e.target.value)}
                    />
                    <Select
                      value={pUnit}
                      onValueChange={(v) => setPUnit(v as "h" | "d")}
                    >
                      <SelectTrigger className="h-11 w-28 shrink-0 rounded-xl border-border bg-background/60 text-[15px]">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="h">hours</SelectItem>
                        <SelectItem value="d">days</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="p-start" className={labelClass}>
                    Start (date and time)
                  </Label>
                  <Input
                    id="p-start"
                    type="datetime-local"
                    className={inputClass}
                    value={pStart}
                    onChange={(e) => setPStart(e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="p-end" className={labelClass}>
                    End (date and time)
                  </Label>
                  <Input
                    id="p-end"
                    type="datetime-local"
                    className={inputClass}
                    value={pEnd}
                    onChange={(e) => setPEnd(e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="p-km" className={labelClass}>
                    Kilometres driven
                  </Label>
                  <Input
                    id="p-km"
                    type="number"
                    min="0"
                    step="1"
                    placeholder="15"
                    className={inputClass}
                    value={pKm}
                    onChange={(e) => setPKm(e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="p-kmpkg" className={labelClass}>
                    Kilometres in package
                  </Label>
                  <Input
                    id="p-kmpkg"
                    type="number"
                    min="1"
                    placeholder="100"
                    className={inputClass}
                    value={pKmPkg}
                    onChange={(e) => setPKmPkg(e.target.value)}
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          {packageResult.status !== "ok" ? (
            <Notice
              variant={packageResult.status === "error" ? "error" : "warn"}
            >
              {packageResult.message}
            </Notice>
          ) : (
            <div className="space-y-5">
              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
                <MetricBox
                  label="Consumed"
                  value={formatPct(packageResult.usagePct)}
                />
                <MetricBox
                  label="Charge"
                  value={`${formatPct(packageResult.chargePct)} · ${formatEur(packageResult.chargeAmount)}`}
                />
                <MetricBox
                  label="Refund amount"
                  value={formatEur(packageResult.refundAmount)}
                  highlight={packageResult.refundAmount > 0}
                />
              </div>

              <Card className={cardClass}>
                <CardContent className="p-0">
                  <div className="overflow-x-auto">
                    <table className="w-full text-[14px]">
                      <tbody>
                        <tr className="border-b border-border/70">
                          <td className="px-5 py-3 text-muted-foreground">
                            Time used
                          </td>
                          <td className="px-5 py-3 text-right font-medium tabular-nums">
                            {formatDuration(packageResult.usedMs)} of{" "}
                            {formatDuration(packageResult.bookedMs)} ={" "}
                            {formatPct(packageResult.timePct)}
                          </td>
                        </tr>
                        <tr className="border-b border-border/70">
                          <td className="px-5 py-3 text-muted-foreground">
                            Km used
                          </td>
                          <td className="px-5 py-3 text-right font-medium tabular-nums">
                            {packageResult.kmCeil} of {packageResult.allowKm} ={" "}
                            {formatPct(packageResult.kmPct)}
                          </td>
                        </tr>
                        <tr>
                          <td className="px-5 py-3 text-muted-foreground">
                            Deciding factor
                          </td>
                          <td className="px-5 py-3 text-right font-medium tabular-nums">
                            {packageResult.driver} (
                            {formatPct(packageResult.usagePct)})
                          </td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </CardContent>
              </Card>

              <Card className={cardClass}>
                <CardHeader className="pb-2">
                  <CardTitle className="text-[16px] font-semibold tracking-[-0.015em]">
                    Band that applies
                  </CardTitle>
                </CardHeader>
                <CardContent className="p-0">
                  <div className="overflow-x-auto">
                    <table className="w-full text-[14px]">
                      <thead>
                        <tr className="border-b border-border/70 text-left text-[13px] text-muted-foreground">
                          <th className="px-5 py-2.5 font-medium">
                            Consumption
                          </th>
                          <th className="px-5 py-2.5 text-right font-medium">
                            Result
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        {bandRows.map((row, idx) => (
                          <tr
                            key={row.label}
                            className={cn(
                              "border-b border-border/70 last:border-b-0",
                              idx === packageResult.bandIndex &&
                                "bg-emerald-500/[0.08] font-semibold"
                            )}
                          >
                            <td className="px-5 py-3">{row.label}</td>
                            <td className="px-5 py-3 text-right tabular-nums">
                              {row.result}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </CardContent>
              </Card>

              {packageResult.warnings.map((w) => (
                <Notice key={w}>{w}</Notice>
              ))}
            </div>
          )}
        </TabsContent>

        {/* PAYG BEST PRICE */}
        <TabsContent value="payg" className="space-y-5">
          <Card className={cardClass}>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4">
              <CardTitle className="text-[17px] font-semibold tracking-[-0.015em]">
                Trip
              </CardTitle>
              <Button
                variant="ghost"
                size="sm"
                onClick={resetPayg}
                className="h-8 rounded-full px-3 text-xs text-muted-foreground hover:text-foreground"
              >
                <RotateCcw className="mr-1.5 size-3.5" />
                Reset
              </Button>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div className="space-y-1.5">
                  <Label htmlFor="g-start" className={labelClass}>
                    Start
                  </Label>
                  <Input
                    id="g-start"
                    type="datetime-local"
                    className={inputClass}
                    value={gStart}
                    onChange={(e) => setGStart(e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="g-end" className={labelClass}>
                    End
                  </Label>
                  <Input
                    id="g-end"
                    type="datetime-local"
                    className={inputClass}
                    value={gEnd}
                    onChange={(e) => setGEnd(e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="g-km" className={labelClass}>
                    Kilometres driven
                  </Label>
                  <Input
                    id="g-km"
                    type="number"
                    min="0"
                    step="1"
                    placeholder="18"
                    className={inputClass}
                    value={gKm}
                    onChange={(e) => setGKm(e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="g-paid" className={labelClass}>
                    Charged so far (EUR)
                  </Label>
                  <Input
                    id="g-paid"
                    type="number"
                    step="0.01"
                    min="0"
                    placeholder="Optional"
                    className={inputClass}
                    value={gPaid}
                    onChange={(e) => setGPaid(e.target.value)}
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className={cardClass}>
            <CardHeader className="pb-4">
              <CardTitle className="text-[17px] font-semibold tracking-[-0.015em]">
                Rates for this model and season (EUR)
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div className="space-y-1.5">
                  <Label htmlFor="g-min" className={labelClass}>
                    Per minute
                  </Label>
                  <Input
                    id="g-min"
                    type="number"
                    step="0.001"
                    min="0"
                    placeholder="0.19"
                    className={inputClass}
                    value={gMin}
                    onChange={(e) => setGMin(e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="g-hour" className={labelClass}>
                    Per hour
                  </Label>
                  <Input
                    id="g-hour"
                    type="number"
                    step="0.01"
                    min="0"
                    placeholder="7.99"
                    className={inputClass}
                    value={gHour}
                    onChange={(e) => setGHour(e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="g-day" className={labelClass}>
                    Per 24 hours
                  </Label>
                  <Input
                    id="g-day"
                    type="number"
                    step="0.01"
                    min="0"
                    placeholder="39.99"
                    className={inputClass}
                    value={gDay}
                    onChange={(e) => setGDay(e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="g-kmrate" className={labelClass}>
                    Per km
                  </Label>
                  <Input
                    id="g-kmrate"
                    type="number"
                    step="0.001"
                    min="0"
                    placeholder="0.25"
                    className={inputClass}
                    value={gKmRate}
                    onChange={(e) => setGKmRate(e.target.value)}
                  />
                </div>
              </div>
              <p className="text-[13px] text-muted-foreground">
                Leave a rate empty if that option does not exist for this model.
              </p>
            </CardContent>
          </Card>

          {paygResult.status !== "ok" ? (
            <Notice variant={paygResult.status === "error" ? "error" : "warn"}>
              {paygResult.message}
            </Notice>
          ) : (
            <div className="space-y-5">
              <div
                className={cn(
                  "grid grid-cols-1 gap-3.5",
                  paygResult.paid !== null ? "sm:grid-cols-3" : "sm:grid-cols-1"
                )}
              >
                <MetricBox
                  label="Cheapest total"
                  value={formatEur(paygResult.total)}
                  highlight
                />
                {paygResult.paid !== null && paygResult.diff !== null && (
                  <>
                    <MetricBox
                      label="Already charged"
                      value={formatEur(paygResult.paid)}
                    />
                    <MetricBox
                      label={paygResult.diff >= 0 ? "Refund" : "Still owed"}
                      value={formatEur(Math.abs(paygResult.diff))}
                      highlight={paygResult.diff > 0}
                    />
                  </>
                )}
              </div>

              <Card className={cardClass}>
                <CardContent className="p-0">
                  <div className="overflow-x-auto">
                    <table className="w-full text-[14px]">
                      <tbody>
                        <tr className="border-b border-border/70">
                          <td className="px-5 py-3 text-muted-foreground">
                            Trip duration
                          </td>
                          <td className="px-5 py-3 text-right font-medium tabular-nums">
                            {formatDuration(paygResult.usedMs)} (
                            {paygResult.billedMinutes} min billed)
                          </td>
                        </tr>
                        <tr className="border-b border-border/70">
                          <td className="px-5 py-3 text-muted-foreground">
                            Best time price
                          </td>
                          <td className="px-5 py-3 text-right font-medium tabular-nums">
                            {formatEur(paygResult.bestTimeCost)} using{" "}
                            {paygResult.bestTimeParts.join(" + ") || "nothing"}
                          </td>
                        </tr>
                        <tr>
                          <td className="px-5 py-3 text-muted-foreground">
                            Distance price
                          </td>
                          <td className="px-5 py-3 text-right font-medium tabular-nums">
                            {paygResult.kmCeil} km ×{" "}
                            {formatEur(paygResult.rateKm)} ={" "}
                            {formatEur(paygResult.kmCost)}
                          </td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </CardContent>
              </Card>

              <Card className={cardClass}>
                <CardHeader className="pb-2">
                  <CardTitle className="text-[16px] font-semibold tracking-[-0.015em]">
                    Compared with single options (time part)
                  </CardTitle>
                </CardHeader>
                <CardContent className="p-0">
                  <div className="overflow-x-auto">
                    <table className="w-full text-[14px]">
                      <tbody>
                        {paygResult.alternatives.map((alt) => (
                          <tr
                            key={alt.label}
                            className="border-b border-border/70"
                          >
                            <td className="px-5 py-3 text-muted-foreground">
                              {alt.label}
                            </td>
                            <td className="px-5 py-3 text-right font-medium tabular-nums">
                              {formatEur(alt.cost)}
                            </td>
                          </tr>
                        ))}
                        <tr className="bg-emerald-500/[0.08] font-semibold">
                          <td className="px-5 py-3.5">Best combination</td>
                          <td className="px-5 py-3.5 text-right tabular-nums">
                            {formatEur(paygResult.bestTimeCost)}
                          </td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </CardContent>
              </Card>

              {paygResult.warnings.map((w) => (
                <Notice key={w}>{w}</Notice>
              ))}
            </div>
          )}
        </TabsContent>
      </Tabs>

      {/* CHARGING BANDS SETTINGS */}
      <Collapsible
        open={bandsOpen}
        onOpenChange={setBandsOpen}
        className="mt-6"
      >
        <Card className={cardClass}>
          <CollapsibleTrigger className="flex w-full items-center justify-between px-6 py-4 text-left text-[15px] font-semibold tracking-[-0.01em]">
            <span>Charging bands (edit if policy changes)</span>
            <ChevronDown
              className={cn(
                "size-4 text-muted-foreground transition-transform duration-200",
                bandsOpen && "rotate-180"
              )}
            />
          </CollapsibleTrigger>
          <CollapsibleContent>
            <CardContent className="space-y-4 border-t border-border/70 pt-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-[13px] text-muted-foreground">
                  Consumption is the higher of time used and km used, as a share
                  of the booking.
                </p>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setBands(DEFAULT_BANDS)}
                  className="h-8 rounded-full px-3 text-xs text-muted-foreground hover:text-foreground"
                >
                  <RotateCcw className="mr-1.5 size-3" />
                  Reset defaults
                </Button>
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <div className="space-y-1.5">
                  <Label htmlFor="s-t1" className={labelClass}>
                    Not used below (%)
                  </Label>
                  <Input
                    id="s-t1"
                    type="number"
                    className={inputClass}
                    value={bands.t1}
                    onChange={(e) => updateBand("t1", e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="s-t2" className={labelClass}>
                    Band 2 up to (%)
                  </Label>
                  <Input
                    id="s-t2"
                    type="number"
                    className={inputClass}
                    value={bands.t2}
                    onChange={(e) => updateBand("t2", e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="s-t3" className={labelClass}>
                    Band 3 up to (%)
                  </Label>
                  <Input
                    id="s-t3"
                    type="number"
                    className={inputClass}
                    value={bands.t3}
                    onChange={(e) => updateBand("t3", e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="s-c2" className={labelClass}>
                    Charge in band 2 (%)
                  </Label>
                  <Input
                    id="s-c2"
                    type="number"
                    className={inputClass}
                    value={bands.c2}
                    onChange={(e) => updateBand("c2", e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="s-c3" className={labelClass}>
                    Charge in band 3 (%)
                  </Label>
                  <Input
                    id="s-c3"
                    type="number"
                    className={inputClass}
                    value={bands.c3}
                    onChange={(e) => updateBand("c3", e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="s-c4" className={labelClass}>
                    Charge above band 3 (%)
                  </Label>
                  <Input
                    id="s-c4"
                    type="number"
                    className={inputClass}
                    value={bands.c4}
                    onChange={(e) => updateBand("c4", e.target.value)}
                  />
                </div>
                <div className="space-y-1.5 sm:col-span-2 lg:col-span-3">
                  <Label htmlFor="s-day" className={labelClass}>
                    Daily: full day once this much of a day has passed (%)
                  </Label>
                  <Input
                    id="s-day"
                    type="number"
                    value={bands.day}
                    onChange={(e) => updateBand("day", e.target.value)}
                    className={cn(inputClass, "sm:max-w-xs")}
                  />
                </div>
              </div>
            </CardContent>
          </CollapsibleContent>
        </Card>
      </Collapsible>

      <footer className="mt-8 text-center text-[12px] text-muted-foreground">
        Estimate for agents, not a binding invoice. Fuel, parking, fines and
        penalties are not included.
      </footer>
    </main>
  );
}
