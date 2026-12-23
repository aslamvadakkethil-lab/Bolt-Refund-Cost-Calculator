export interface ChargingBandsConfig {
  t1: number; // Not used below (%)
  t2: number; // Band 2 up to (%)
  t3: number; // Band 3 up to (%)
  c2: number; // Charge in band 2 (%)
  c3: number; // Charge in band 3 (%)
  c4: number; // Charge above band 3 (%)
  day: number; // Daily: full day once this much of a day has passed (%)
}

export const DEFAULT_BANDS: ChargingBandsConfig = {
  t1: 10,
  t2: 20,
  t3: 45,
  c2: 25,
  c3: 50,
  c4: 100,
  day: 25,
};

export function round2(x: number): number {
  return Math.round((x + Number.EPSILON) * 100) / 100;
}

export function formatEur(x: number): string {
  return new Intl.NumberFormat("de-DE", {
    style: "currency",
    currency: "EUR",
  }).format(x);
}

export function formatPct(x: number): string {
  return `${Math.round(x * 10) / 10}%`;
}

export function formatDuration(ms: number): string {
  const m = Math.round(ms / 60000);
  const d = Math.floor(m / 1440);
  const h = Math.floor((m % 1440) / 60);
  const mm = m % 60;
  return `${d ? `${d} d ` : ""}${h} h ${mm} min`;
}

export function parseNumber(value: string): number | null {
  if (value.trim() === "") return null;
  const parsed = parseFloat(value);
  return Number.isFinite(parsed) ? parsed : null;
}

export function parseDateTime(value: string): Date | null {
  if (!value) return null;
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? null : d;
}

export interface BandResult {
  index: number;
  charge: number;
  label: string;
}

export function getBand(u: number, c: ChargingBandsConfig): BandResult {
  if (u < c.t1) return { index: 0, charge: 0, label: "Not used" };
  if (u <= c.t2) return { index: 1, charge: c.c2, label: `${c.t1} to ${c.t2}%` };
  if (u <= c.t3) return { index: 2, charge: c.c3, label: `above ${c.t2} to ${c.t3}%` };
  return { index: 3, charge: c.c4, label: `above ${c.t3}%` };
}

export function getBandRows(c: ChargingBandsConfig) {
  return [
    { label: `Below ${c.t1}%`, result: "0% (counts as not used)" },
    { label: `${c.t1} to ${c.t2}%`, result: `${c.c2}% charged` },
    { label: `above ${c.t2} to ${c.t3}%`, result: `${c.c3}% charged` },
    { label: `above ${c.t3}%`, result: `${c.c4}% charged` },
  ];
}

export interface DailyInput {
  paid: number | null;
  bookedDays: number | null;
  start: Date | null;
  end: Date | null;
  km: number | null;
  kmPerDay: number | null;
}

export type DailyResult =
  | { status: "incomplete"; message: string }
  | { status: "error"; message: string }
  | {
      status: "ok";
      daysCharged: number;
      bookedDays: number;
      chargePct: number;
      chargeAmount: number;
      refundAmount: number;
      usedMs: number;
      timeDays: number;
      kmCeil: number;
      perDay: number;
      kmDays: number;
      allowKm: number;
      driver: "time" | "kilometres";
      useDays: number;
      fullDays: number;
      fracPct: number;
      partialLabel: string;
      warnings: string[];
    };

export function calculateDailyRefund(
  input: DailyInput,
  c: ChargingBandsConfig
): DailyResult {
  const { paid, bookedDays, start, end, km, kmPerDay } = input;
  if (
    paid === null ||
    !start ||
    !end ||
    km === null ||
    bookedDays === null ||
    bookedDays <= 0 ||
    kmPerDay === null ||
    kmPerDay <= 0
  ) {
    return {
      status: "incomplete",
      message: "Fill in amount, booked days, start, end and kilometres.",
    };
  }
  if (end <= start) {
    return { status: "error", message: "End must be after the start." };
  }

  const usedMs = end.getTime() - start.getTime();
  const bookedMs = bookedDays * 86400000;
  const days = Math.max(1, Math.ceil(bookedDays - 1e-9));
  const allowKm = days * kmPerDay;

  const timeDays = usedMs / 86400000;
  const kmCeil = Math.ceil(km);
  const kmDays = kmCeil / kmPerDay;
  const useDays = Math.max(timeDays, kmDays);
  const driver: "time" | "kilometres" = timeDays >= kmDays ? "time" : "kilometres";

  const fullDays = Math.floor(useDays + 1e-9);
  const frac = Math.max(0, useDays - fullDays);
  const fracPct = frac * 100;

  let partial: number;
  let partialLabel: string;
  if (fracPct >= c.day) {
    partial = 1;
    partialLabel = `passed ${c.day}% of a day, so a full day`;
  } else {
    const pb = getBand(fracPct, c);
    partial = pb.charge / 100;
    partialLabel =
      pb.index === 0 ? `under ${c.t1}%, not charged` : `${pb.charge}% of a day`;
  }

  const daysCharged = Math.min(days, fullDays + partial);
  const chargePct = (daysCharged / days) * 100;
  const chargeAmount = round2((paid * chargePct) / 100);
  const refundAmount = round2(paid - chargeAmount);

  const warnings: string[] = [];
  if (usedMs > bookedMs) {
    warnings.push(
      "The trip is longer than the booked time. Possible overtime charges are not included."
    );
  }
  if (kmDays > days) {
    warnings.push(
      "Kilometres exceed the allowance. Extra-km charges are not included."
    );
  }

  return {
    status: "ok",
    daysCharged,
    bookedDays: days,
    chargePct,
    chargeAmount,
    refundAmount,
    usedMs,
    timeDays,
    kmCeil,
    perDay: kmPerDay,
    kmDays,
    allowKm,
    driver,
    useDays,
    fullDays,
    fracPct,
    partialLabel,
    warnings,
  };
}

export interface PackageInput {
  paid: number | null;
  duration: number | null;
  unit: "h" | "d";
  start: Date | null;
  end: Date | null;
  km: number | null;
  kmInPackage: number | null;
}

export type PackageResult =
  | { status: "incomplete"; message: string }
  | { status: "error"; message: string }
  | {
      status: "ok";
      usagePct: number;
      chargePct: number;
      chargeAmount: number;
      refundAmount: number;
      usedMs: number;
      bookedMs: number;
      timePct: number;
      kmCeil: number;
      allowKm: number;
      kmPct: number;
      driver: "time" | "kilometres";
      bandIndex: number;
      warnings: string[];
    };

export function calculatePackageRefund(
  input: PackageInput,
  c: ChargingBandsConfig
): PackageResult {
  const { paid, duration, unit, start, end, km, kmInPackage } = input;
  if (paid === null || !start || !end || km === null || !duration || duration <= 0) {
    return {
      status: "incomplete",
      message: "Fill in amount, package time, start, end and kilometres.",
    };
  }
  if (end <= start) {
    return { status: "error", message: "End must be after the start." };
  }
  if (!kmInPackage || kmInPackage <= 0) {
    return {
      status: "incomplete",
      message: "Enter the kilometres included in the package.",
    };
  }

  const usedMs = end.getTime() - start.getTime();
  const bookedMs = duration * (unit === "d" ? 86400000 : 3600000);
  const timePct = (usedMs / bookedMs) * 100;
  const kmCeil = Math.ceil(km);
  const kmPct = (kmCeil / kmInPackage) * 100;
  const usagePct = Math.max(timePct, kmPct);
  const driver: "time" | "kilometres" = timePct >= kmPct ? "time" : "kilometres";

  const band = getBand(usagePct, c);
  const chargePct = band.charge;
  const chargeAmount = round2((paid * chargePct) / 100);
  const refundAmount = round2(paid - chargeAmount);

  const warnings: string[] = [];
  if (usedMs > bookedMs) {
    warnings.push(
      "The trip is longer than the booked time. Possible overtime charges are not included."
    );
  }
  if (kmPct > 100) {
    warnings.push(
      "Kilometres exceed the allowance. Extra-km charges are not included."
    );
  }

  return {
    status: "ok",
    usagePct,
    chargePct,
    chargeAmount,
    refundAmount,
    usedMs,
    bookedMs,
    timePct,
    kmCeil,
    allowKm: kmInPackage,
    kmPct,
    driver,
    bandIndex: band.index,
    warnings,
  };
}

interface BestTimeResult {
  cost: number;
  d: number;
  h: number;
  m: number;
}

function bestTime(
  m: number,
  rm: number | null,
  rh: number | null,
  rd: number | null
): BestTimeResult {
  let best: BestTimeResult = { cost: Infinity, d: 0, h: 0, m: 0 };
  const dMax = Math.ceil(m / 1440);
  for (let d = 0; d <= dMax; d++) {
    if (d > 0 && rd === null) break;
    const rem = Math.max(0, m - d * 1440);
    const hMax = Math.ceil(rem / 60);
    for (let h = 0; h <= hMax; h++) {
      if (h > 0 && rh === null) break;
      const mins = Math.max(0, rem - h * 60);
      if (mins > 0 && rm === null) continue;
      const cost = d * (rd || 0) + h * (rh || 0) + mins * (rm || 0);
      if (cost < best.cost - 1e-9) {
        best = { cost, d, h, m: mins };
      }
    }
  }
  return best;
}

export interface PaygInput {
  start: Date | null;
  end: Date | null;
  km: number | null;
  paid: number | null;
  rateMin: number | null;
  rateHour: number | null;
  rateDay: number | null;
  rateKm: number | null;
}

export type PaygResult =
  | { status: "incomplete"; message: string }
  | { status: "error"; message: string }
  | {
      status: "ok";
      total: number;
      paid: number | null;
      diff: number | null;
      usedMs: number;
      billedMinutes: number;
      bestTimeCost: number;
      bestTimeParts: string[];
      kmCeil: number;
      rateKm: number;
      kmCost: number;
      alternatives: { label: string; cost: number }[];
      warnings: string[];
    };

export function calculatePaygBestPrice(input: PaygInput): PaygResult {
  const { start, end, km, paid, rateMin, rateHour, rateDay, rateKm } = input;
  if (
    !start ||
    !end ||
    km === null ||
    rateKm === null ||
    (rateMin === null && rateHour === null && rateDay === null)
  ) {
    return {
      status: "incomplete",
      message: "Fill in start, end, km, the km rate and at least one time rate.",
    };
  }
  if (end <= start) {
    return { status: "error", message: "End must be after the start." };
  }

  const usedMs = end.getTime() - start.getTime();
  const billedMinutes = Math.ceil(usedMs / 60000 - 1e-9);
  const bt = bestTime(billedMinutes, rateMin, rateHour, rateDay);
  if (!Number.isFinite(bt.cost)) {
    return {
      status: "error",
      message: "These rates cannot cover the trip duration.",
    };
  }

  const kmCeil = Math.ceil(km);
  const kmCost = kmCeil * rateKm;
  const total = round2(bt.cost + kmCost);
  const bestTimeParts: string[] = [];
  if (bt.d) bestTimeParts.push(`${bt.d} × 24 h`);
  if (bt.h) bestTimeParts.push(`${bt.h} × hour`);
  if (bt.m) bestTimeParts.push(`${bt.m} × minute`);

  const alternatives: { label: string; cost: number }[] = [];
  if (rateMin !== null) {
    alternatives.push({ label: "Minutes only", cost: round2(billedMinutes * rateMin) });
  }
  if (rateHour !== null) {
    alternatives.push({
      label: "Hours only (rounded up)",
      cost: round2(Math.ceil(billedMinutes / 60) * rateHour),
    });
  }
  if (rateDay !== null) {
    alternatives.push({
      label: "24 h blocks only (rounded up)",
      cost: round2(Math.ceil(billedMinutes / 1440) * rateDay),
    });
  }

  const warnings: string[] = [];
  if (paid !== null && paid < total) {
    warnings.push("The user was charged less than the cheapest price.");
  }

  return {
    status: "ok",
    total,
    paid,
    diff: paid !== null ? round2(paid - total) : null,
    usedMs,
    billedMinutes,
    bestTimeCost: round2(bt.cost),
    bestTimeParts,
    kmCeil,
    rateKm,
    kmCost: round2(kmCost),
    alternatives,
    warnings,
  };
}
