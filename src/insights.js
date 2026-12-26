// Pure functions behind Recruiting Pulse. No DOM access, so they can be unit tested.

// An application counts toward an employer's history only once it has had
// WINDOW_DAYS to receive an update, and only if it is newer than HISTORY_DAYS.
export const WINDOW_DAYS = 21;
export const HISTORY_DAYS = 90;

// Below this many eligible applications we hide every number.
export const MIN_SAMPLE = 20;

// Never suggest a follow-up sooner than this, even for very fast employers.
export const MIN_FOLLOW_UP_DAY = 14;

export const BUCKETS = [
  { label: "0–3 days", from: 0, to: 3 },
  { label: "4–7 days", from: 4, to: 7 },
  { label: "8–14 days", from: 8, to: 14 },
  { label: "15–21 days", from: 15, to: 21 },
];

export function median(values) {
  if (!values.length) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

// Nearest-rank percentile: the smallest value with at least p of the data at or below it.
export function percentile(values, p) {
  if (!values.length) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const rank = Math.max(1, Math.ceil(p * sorted.length));
  return sorted[rank - 1];
}

/**
 * Summarise an employer's past applications.
 * history: [{ appliedDaysAgo, firstUpdateAfterDays | null }]
 */
export function summarize(history) {
  const cohort = history.filter(
    (r) => r.appliedDaysAgo >= WINDOW_DAYS && r.appliedDaysAgo <= HISTORY_DAYS
  );
  const updateTimes = cohort
    .map((r) => r.firstUpdateAfterDays)
    .filter((t) => Number.isFinite(t) && t >= 0 && t <= WINDOW_DAYS);

  const count = cohort.length;
  const sufficient = count >= MIN_SAMPLE;
  if (!sufficient) {
    return { count, sufficient, updated: null, rate: null, within2Weeks: null, median: null, replyBy: null, buckets: null };
  }

  return {
    count,
    sufficient,
    updated: updateTimes.length,
    rate: Math.round((updateTimes.length / count) * 100),
    // Share of ALL eligible applicants (not just those who heard back) with a reply by day 14.
    within2Weeks: Math.round((updateTimes.filter((t) => t <= 14).length / count) * 100),
    median: median(updateTimes),
    // Day by which 90% of this employer's updates had arrived.
    replyBy: percentile(updateTimes, 0.9),
    buckets: BUCKETS.map((b) => updateTimes.filter((t) => t >= b.from && t <= b.to).length),
  };
}

// "Most applicants hear back within 2 weeks". Judged on every applicant, so an employer
// that replies quickly to only a few people doesn't count as fast.
export function repliesFast(summary) {
  return summary.sufficient && summary.within2Weeks >= 50;
}

export function timeAgo(days) {
  if (days < 7) return `${days}d ago`;
  if (days < 30) return `${Math.floor(days / 7)}wk ago`;
  return `${Math.floor(days / 30)}mo ago`;
}

// How recently the employer did anything recruiting-related on the platform.
export function activityInfo(daysAgo) {
  if (daysAgo === null || daysAgo === undefined) {
    return { kind: "unknown", label: "No activity data", detail: "This employer has no recorded recruiting activity yet." };
  }
  if (daysAgo <= 7) {
    const when = daysAgo === 0 ? "today" : `${daysAgo} ${daysAgo === 1 ? "day" : "days"} ago`;
    return { kind: "recent", label: "Active this week", detail: `Last reviewed applications ${when}.` };
  }
  if (daysAgo <= 30) {
    return { kind: "neutral", label: "Active this month", detail: `Last reviewed applications ${daysAgo} days ago.` };
  }
  return { kind: "stale", label: "No recent activity", detail: `No recruiting activity in ${daysAgo} days.` };
}

// The day after applying when a polite follow-up starts to make sense.
export function followUpDay(summary) {
  if (!summary.sufficient || summary.replyBy === null) return WINDOW_DAYS;
  return Math.max(MIN_FOLLOW_UP_DAY, summary.replyBy);
}

const HEARD_BACK = new Set(["interviewing", "hired", "declined"]);

/**
 * What a student should expect for one application.
 * job: { process, deadlineInDays }   application: { status, daysAgo, followedUp }
 */
export function outlook(job, summary, application) {
  const day = application.daysAgo;
  const due = followUpDay(summary);
  const basis = summary.sufficient ? "employer" : "default";
  // replyBy is what the employer actually does; due can be later because of the 14-day floor.
  const replyBy = summary.replyBy;

  if (HEARD_BACK.has(application.status)) return { kind: "heard", day, due, replyBy, basis };
  if (application.followedUp) return { kind: "followed", day, due, replyBy, basis };
  if (job.process === "After deadline" && job.deadlineInDays > 0) {
    return { kind: "after-deadline", day, due, replyBy, basis };
  }
  if (day < due) return { kind: "waiting", day, due, replyBy, basis };
  return { kind: "follow-up", day, due, replyBy, basis };
}
