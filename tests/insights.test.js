import test from "node:test";
import assert from "node:assert/strict";
import { summarize, median, percentile, activityInfo, followUpDay, outlook, repliesFast, timeAgo, MIN_FOLLOW_UP_DAY, WINDOW_DAYS } from "../src/insights.js";
import { jobs, seedTracker } from "../src/data.js";

const byId = (id) => jobs.find((j) => j.id === id);
const records = (n, appliedDaysAgo, firstUpdateAfterDays) =>
  Array.from({ length: n }, () => ({ appliedDaysAgo, firstUpdateAfterDays }));

test("counts every eligible applicant, not only those who heard back", () => {
  const s = summarize(byId("northline").history);
  assert.equal(s.count, 84);
  assert.equal(s.updated, 60);
  assert.equal(s.rate, 71);
  assert.deepEqual(s.buckets, [8, 22, 18, 12]);
});

test("hides every number below the minimum sample", () => {
  const s = summarize(byId("kitebridge").history);
  assert.equal(s.count, 8);
  assert.equal(s.sufficient, false);
  assert.equal(s.rate, null);
  assert.equal(s.median, null);
  assert.equal(s.replyBy, null);
  assert.equal(s.buckets, null);
});

test("leaves out applications too new to have had the full window", () => {
  assert.equal(summarize([]).count, 0);
  assert.equal(summarize(records(20, 20, 2)).count, 0);
});

test("uses the 21-day window and the 90-day history limit", () => {
  const history = [...records(10, 21, 21), ...records(10, 90, 22), ...records(1, 91, 1)];
  const s = summarize(history);
  assert.equal(s.count, 20);
  assert.equal(s.rate, 50);
  assert.equal(s.median, 21);
});

test("zero updates gives 0% and no median", () => {
  const s = summarize(records(20, 35, null));
  assert.equal(s.rate, 0);
  assert.equal(s.median, null);
});

test("median and percentile", () => {
  assert.equal(median([2, 1, 3]), 2);
  assert.equal(median([3, 1]), 2);
  assert.equal(median([]), null);
  assert.equal(percentile([1, 2, 3, 4, 5, 6, 7, 8, 9, 10], 0.9), 9);
  assert.equal(percentile([], 0.9), null);
});

test("activity labels are about the employer, not the application", () => {
  assert.equal(activityInfo(7).kind, "recent");
  assert.equal(activityInfo(8).kind, "neutral");
  assert.equal(activityInfo(31).kind, "stale");
  assert.equal(activityInfo(null).kind, "unknown");
});

test("follow-up day follows the employer's own reply time, with a floor", () => {
  const fast = summarize(byId("tidewater").history);
  assert.ok(fast.replyBy < MIN_FOLLOW_UP_DAY);
  assert.equal(followUpDay(fast), MIN_FOLLOW_UP_DAY);

  const slow = summarize(byId("northline").history);
  assert.equal(followUpDay(slow), slow.replyBy);

  assert.equal(followUpDay(summarize(byId("kitebridge").history)), WINDOW_DAYS);
});

test("outlook for a single application", () => {
  const job = byId("northline");
  const s = summarize(job.history);
  const due = followUpDay(s);
  assert.equal(outlook(job, s, { status: "applied", daysAgo: due - 1 }).kind, "waiting");
  assert.equal(outlook(job, s, { status: "applied", daysAgo: due }).kind, "follow-up");
  assert.equal(outlook(job, s, { status: "applied", daysAgo: 60, followedUp: true }).kind, "followed");
  assert.equal(outlook(job, s, { status: "interviewing", daysAgo: 60 }).kind, "heard");

  const afterDeadline = byId("fablepoint");
  const fs = summarize(afterDeadline.history);
  assert.equal(outlook(afterDeadline, fs, { status: "applied", daysAgo: 60 }).kind, "after-deadline");
});

test("no demo application is older than its job posting", () => {
  for (const [id, entry] of Object.entries(seedTracker)) {
    assert.ok(entry.daysAgo <= byId(id).postedDaysAgo, `${id}: applied ${entry.daysAgo}d ago but posted ${byId(id).postedDaysAgo}d ago`);
  }
});

test("'fast' means most of ALL applicants heard back within 2 weeks", () => {
  // Harborview replies within ~3 weeks to the few it answers, but only 10% hear back by day 14.
  const harborview = summarize(byId("harborview").history);
  assert.ok(harborview.within2Weeks < 50);
  assert.equal(repliesFast(harborview), false);

  // A made-up employer that answers 5 of 40 people on day 1 is quick but not responsive.
  const quickButRare = summarize([...records(5, 40, 1), ...records(35, 40, null)]);
  assert.equal(quickButRare.replyBy, 1);
  assert.equal(repliesFast(quickButRare), false);

  assert.equal(repliesFast(summarize(byId("tidewater").history)), true);
  assert.equal(repliesFast(summarize(byId("kitebridge").history)), false);
});

test("outlook reports the employer's real reply day separately from the follow-up day", () => {
  const job = byId("tidewater");
  const s = summarize(job.history);
  const o = outlook(job, s, { status: "applied", daysAgo: 16 });
  assert.equal(o.replyBy, s.replyBy);
  assert.equal(o.due, MIN_FOLLOW_UP_DAY);
  assert.ok(o.replyBy < o.due);
});

test("posted labels", () => {
  assert.equal(timeAgo(4), "4d ago");
  assert.equal(timeAgo(12), "1wk ago");
  assert.equal(timeAgo(30), "1mo ago");
  assert.equal(timeAgo(125), "4mo ago");
});
