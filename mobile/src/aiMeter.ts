// Standalone AI usage metering, plan allowance checks, and quarterly PAYG quote estimator.
// Aligned with docs/product/PRICING.md — AI exhaustion NEVER locks manual inventory access.

export type PlanId = 'free' | 'byok' | 'pro' | 'payg' | 'familia';

export type MeterEventKind = 'ask' | 'extract' | 'tryon';

export type MeterEvent = {
  id: string;
  kind: MeterEventKind;
  /** ISO date YYYY-MM-DD */
  date: string;
  /** Pre-quoted cost in paise (0 for free/failed/deduped/included calls) */
  costPaise: number;
  status: 'succeeded' | 'failed' | 'deduped';
};

export type PlanLimits = {
  plan: PlanId;
  dailyAskCap: number | null; // null = BYOK / metered
  monthlyCapPaise: number | null; // user spending cap for PAYG
};

export const DEFAULT_PLAN_LIMITS: Record<PlanId, PlanLimits> = {
  free: { plan: 'free', dailyAskCap: 16, monthlyCapPaise: 0 },
  byok: { plan: 'byok', dailyAskCap: null, monthlyCapPaise: 0 },
  pro: { plan: 'pro', dailyAskCap: 120, monthlyCapPaise: 19900 },
  payg: { plan: 'payg', dailyAskCap: null, monthlyCapPaise: 50000 },
  familia: { plan: 'familia', dailyAskCap: 250, monthlyCapPaise: null },
};

export type UsageSummary = {
  asksToday: number;
  remainingAsksToday: number | null;
  quarterBillablePaise: number;
  discountedAnnualQuarterPaise: number;
  allowed: boolean;
  reason?: string;
};

export function summarizeUsage(
  events: MeterEvent[],
  plan: PlanId,
  todayIso: string,
  overrideCapPaise?: number | null,
  annualCommitment = false,
): UsageSummary {
  const limits = DEFAULT_PLAN_LIMITS[plan];
  const monthPrefix = todayIso.slice(0, 7);

  // Only succeeded operations count toward usage or billing.
  const succeeded = events.filter((e) => e.status === 'succeeded');
  const asksToday = succeeded.filter((e) => e.kind === 'ask' && e.date === todayIso).length;
  const quarterBillablePaise = succeeded.reduce((sum, e) => sum + Math.max(0, e.costPaise), 0);
  const monthPaise = succeeded
    .filter((e) => e.date.startsWith(monthPrefix))
    .reduce((sum, e) => sum + Math.max(0, e.costPaise), 0);

  const discountedAnnualQuarterPaise = Math.round(quarterBillablePaise * 0.8);
  const effectiveCap = overrideCapPaise !== undefined ? overrideCapPaise : limits.monthlyCapPaise;

  let remainingAsksToday: number | null = null;
  let allowed = true;
  let reason: string | undefined;

  if (limits.dailyAskCap !== null) {
    remainingAsksToday = Math.max(0, limits.dailyAskCap - asksToday);
    if (remainingAsksToday === 0) {
      allowed = false;
      reason = 'Daily AI allowance reached. Manual search, edits, and exports still work.';
    }
  }

  if (allowed && plan === 'payg' && effectiveCap !== null) {
    const accrued = annualCommitment ? Math.round(monthPaise * 0.8) : monthPaise;
    if (accrued >= effectiveCap) {
      allowed = false;
      reason = 'Spending cap reached. Raise your cap or continue using manual features for ₹0.';
    }
  }

  return {
    asksToday,
    remainingAsksToday,
    quarterBillablePaise,
    discountedAnnualQuarterPaise,
    allowed,
    reason,
  };
}
