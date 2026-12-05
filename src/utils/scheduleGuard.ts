export const SCHEDULED_IST_WEEKDAYS: ReadonlySet<string> = new Set(['Mon', 'Wed', 'Fri']);

export type ScheduleDecisionReason = 'scheduled-day' | 'force-dispatch' | 'off-day';

export interface ScheduleDecision {
  shouldRun: boolean;
  istWeekday: string;
  reason: ScheduleDecisionReason;
}

const istWeekdayFormatter = new Intl.DateTimeFormat('en-US', {
  timeZone: 'Asia/Kolkata',
  weekday: 'short'
});

/**
 * Resolves the short English weekday name (e.g. 'Mon', 'Tue') in Asia/Kolkata (IST).
 */
export function getIstWeekday(date: Date = new Date()): string {
  return istWeekdayFormatter.format(date);
}

/**
 * Determines whether the radar pipeline should execute on the given timestamp in IST.
 * Runs only on Mon, Wed, Fri IST unless overridden by force-dispatch.
 */
export function shouldExecuteRadarRun(
  now: Date = new Date(),
  options: {
    isForceDispatch?: boolean;
    scheduledDays?: ReadonlySet<string>;
  } = {}
): ScheduleDecision {
  const istWeekday = getIstWeekday(now);
  if (options.isForceDispatch) {
    return { shouldRun: true, istWeekday, reason: 'force-dispatch' };
  }

  const scheduledDays = options.scheduledDays ?? SCHEDULED_IST_WEEKDAYS;
  if (scheduledDays.has(istWeekday)) {
    return { shouldRun: true, istWeekday, reason: 'scheduled-day' };
  }

  return { shouldRun: false, istWeekday, reason: 'off-day' };
}
