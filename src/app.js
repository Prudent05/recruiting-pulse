import { jobs, seedTracker, student } from "./data.js";
import { summarize, activityInfo, outlook, followUpDay, repliesFast, timeAgo, BUCKETS, MIN_SAMPLE, WINDOW_DAYS, HISTORY_DAYS } from "./insights.js";

const STORAGE_KEY = "recruiting-pulse-v3";
const DAY = 86_400_000;
const $ = (id) => document.getElementById(id);

// ---------- dates ----------

function today() {
  const d = new Date();
  d.setHours(12, 0, 0, 0);
  return d;
}
const isoDaysFromToday = (n) => new Date(today().getTime() + n * DAY).toISOString().slice(0, 10);
const daysSince = (iso) => Math.round((today() - new Date(iso + "T12:00:00")) / DAY);
const formatDate = (iso, withYear = false) =>
  new Date(iso + "T12:00:00").toLocaleDateString("en-US", { month: "short", day: "numeric", ...(withYear && { year: "numeric" }) });
const shortDate = (iso) => new Date(iso + "T12:00:00").toLocaleDateString("en-US", { month: "2-digit", day: "2-digit", year: "2-digit" });

// ---------- state ----------
// tracker: { [jobId]: { status, date, followedUpOn?, draft? } }

function freshState() {
  const tracker = {};
  for (const [id, entry] of Object.entries(seedTracker)) {
    tracker[id] = { status: entry.status, date: isoDaysFromToday(-entry.daysAgo) };
  }
  return { tracker };
}

function loadState() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (saved && typeof saved.tracker === "object") return saved;
  } catch {
    // fall through to a fresh demo
  }
  return freshState();
}

let state = loadState();

function save() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // private browsing: the demo still works, it just won't survive a reload
  }
}

// Cache each employer's summary; the history never changes while the page is open.
const summaries = new Map(jobs.map((job) => [job.id, summarize(job.history)]));

function outlookFor(job) {
  const entry = state.tracker[job.id];
  if (!entry || entry.status === "saved") return null;
  return outlook(job, summaries.get(job.id), {
    status: entry.status,
    daysAgo: daysSince(entry.date),
    followedUp: Boolean(entry.followedUpOn),
  });
}

// ---------- small helpers ----------

function esc(value) {
  return String(value ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
}

const possessive = (name) => (name.endsWith("s") ? `${name}'` : `${name}'s`);
const plural = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;
const logo = (job, size = "") => `<span class="company-logo ${size}" style="background:${job.color}" aria-hidden="true">${esc(job.initials)}</span>`;
const findJob = (id) => jobs.find((j) => j.id === id);

const icon = {
  bookmark: '<svg viewBox="0 0 24 24"><path d="M7 4h10v16l-5-3.5L7 20z"/></svg>',
  pin: '<svg viewBox="0 0 24 24"><path d="M12 21s-6-5.5-6-11a6 6 0 0 1 12 0c0 5.5-6 11-6 11z"/><circle cx="12" cy="10" r="2"/></svg>',
  money: '<svg viewBox="0 0 24 24"><rect x="3" y="6" width="18" height="12" rx="1.5"/><circle cx="12" cy="12" r="2.5"/></svg>',
  case: '<svg viewBox="0 0 24 24"><rect x="4" y="7" width="16" height="12" rx="1.5"/><path d="M9 7V5h6v2"/></svg>',
  id: '<svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="14" rx="1.5"/><circle cx="9" cy="11" r="2"/><path d="M6 16c.5-1.5 1.5-2 3-2s2.5.5 3 2M14 10h4M14 13h3"/></svg>',
  pulse: '<svg viewBox="0 0 24 24"><path d="M3 12h4l2.5-6 5 12 2.5-6h4"/></svg>',
  clock: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/></svg>',
  search: '<svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="6.5"/><path d="m16 16 4 4"/></svg>',
  chat: '<svg viewBox="0 0 24 24"><path d="M5 5h14v10H10l-4 4v-4H5z"/></svg>',
  check: '<svg viewBox="0 0 24 24"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>',
};

let toastTimer;
function toast(message) {
  clearTimeout(toastTimer);
  $("toast").textContent = message;
  $("toast").hidden = false;
  toastTimer = setTimeout(() => ($("toast").hidden = true), 3200);
}

// ---------- routing ----------
// #/jobs?job=northline&q=data&chip=fast     #/tracker?status=applied&only=followup

function route() {
  const [path, query = ""] = location.hash.replace(/^#/, "").split("?");
  return { page: path === "/tracker" ? "tracker" : "jobs", params: new URLSearchParams(query) };
}

function go(page, params = {}) {
  const query = new URLSearchParams(Object.entries(params).filter(([, v]) => v)).toString();
  location.hash = `#/${page}${query ? "?" + query : ""}`;
}

function render() {
  const { page, params } = route();
  document.querySelectorAll("[data-tab]").forEach((tab) => tab.classList.toggle("is-active", tab.dataset.tab === page));
  document.title = `${page === "tracker" ? "Job Tracker" : "Jobs"} | Recruiting Pulse prototype`;

  const dueCount = jobs.filter((job) => outlookFor(job)?.kind === "follow-up").length;
  $("nav-badge").hidden = dueCount === 0;
  $("nav-badge").textContent = dueCount;

  $("main").innerHTML = page === "tracker" ? trackerPage(params) : jobsPage(params);
  $("main").dataset.page = page;
}

// ---------- jobs page ----------

const CHIPS = [
  { id: "fast", label: "Most applicants hear back within 2 weeks", isNew: true, test: (job) => repliesFast(summaries.get(job.id)) },
  { id: "remote", label: "Remote", test: (job) => job.mode === "Remote" },
  { id: "visa", label: "Open to US visa sponsorship", test: (job) => job.workAuth.startsWith("Open") },
];

function filteredJobs(params) {
  const q = (params.get("q") || "").toLowerCase();
  const chip = CHIPS.find((c) => c.id === params.get("chip"));
  return jobs.filter((job) => {
    const text = `${job.role} ${job.company} ${job.location} ${job.industry}`.toLowerCase();
    return text.includes(q) && (!chip || chip.test(job));
  });
}

function jobsPage(params) {
  const list = filteredJobs(params);
  const selected = findJob(params.get("job")) && list.some((j) => j.id === params.get("job")) ? findJob(params.get("job")) : list[0];

  const chips = CHIPS.map((chip) => {
    const on = params.get("chip") === chip.id;
    return `<button type="button" class="chip ${on ? "is-on" : ""}" data-chip="${chip.id}" aria-pressed="${on}">
      ${chip.isNew ? icon.pulse : ""}${esc(chip.label)}${chip.isNew ? '<span class="pill-new">New</span>' : ""}</button>`;
  }).join("");

  return `
    <div class="search-row">
      <label class="search-box">${icon.search}<span class="sr-only">Search jobs</span>
        <input id="job-search" type="search" placeholder="Describe a job you want" value="${esc(params.get("q") || "")}">
      </label>
    </div>
    <div class="chip-row" role="group" aria-label="Shortcuts">${chips}</div>
    <div class="jobs-layout">
      <section class="job-list" aria-label="Job results">
        <p class="result-count">${plural(list.length, "result")}</p>
        ${list.length ? list.map((job) => jobCard(job, job === selected)).join("") : '<p class="empty">No jobs match. Try clearing the search or shortcut.</p>'}
      </section>
      <article class="job-detail" aria-live="polite">${selected ? jobDetail(selected) : ""}</article>
    </div>`;
}

function cardSignal(job) {
  const s = summaries.get(job.id);
  const activity = activityInfo(job.activityDaysAgo);
  if (activity.kind === "stale") return `<span class="signal stale">${icon.pulse}No recent activity</span>`;
  if (!s.sufficient) return `<span class="signal muted">${icon.pulse}Not enough reply history yet</span>`;
  return `<span class="signal">${icon.pulse}${s.rate}% heard back within 3 weeks</span>`;
}

function jobCard(job, isSelected) {
  const saved = Boolean(state.tracker[job.id]);
  return `
    <div class="job-card ${isSelected ? "is-selected" : ""}">
      <button type="button" class="job-card-main" data-open-job="${job.id}" aria-current="${isSelected}">
        ${logo(job)}
        <span class="job-card-text">
          <span class="job-card-company">${esc(job.company)}</span>
          <span class="job-card-title">${esc(job.role)}</span>
          <span class="job-card-meta">${esc(job.pay)} · Internship · ${esc(job.dates)}</span>
          <span class="job-card-meta subtle">${esc(job.mode === "Remote" ? "Remote" : job.location)} ∙ ${timeAgo(job.postedDaysAgo)}</span>
          ${cardSignal(job)}
        </span>
      </button>
      <button type="button" class="icon-button save-toggle ${saved ? "is-saved" : ""}" data-save="${job.id}"
        aria-label="${saved ? "In your tracker" : "Save " + esc(job.role)}" aria-pressed="${saved}">${icon.bookmark}</button>
    </div>`;
}

function jobDetail(job) {
  const entry = state.tracker[job.id];
  const deadline = isoDaysFromToday(job.deadlineInDays);
  const deadlineText = job.deadlineInDays > 0 ? `Apply by ${formatDate(deadline, true)}` : `Applications closed ${formatDate(deadline)}`;
  const applied = entry && entry.status !== "saved";
  const statusLabel = { applied: "Applied", interviewing: "Interviewing", hired: "Hired", declined: "Declined" }[entry?.status];

  return `
    <header class="detail-head">
      <div class="detail-company">${logo(job, "lg")}<div><strong>${esc(job.company)}</strong><span>${esc(job.industry)}</span></div></div>
      <h2>${esc(job.role)}</h2>
      <p class="detail-dates">Posted ${timeAgo(job.postedDaysAgo)} ∙ ${deadlineText}</p>
      <div class="detail-actions">
        <button type="button" class="btn btn-outline ${entry ? "is-saved" : ""}" data-save="${job.id}">${icon.bookmark}${entry ? "Saved" : "Save"}</button>
        ${applied
          ? `<span class="status-pill status-${entry.status}">${statusLabel} ${formatDate(entry.date)}</span>`
          : job.deadlineInDays > 0
            ? `<button type="button" class="btn btn-dark" data-apply="${job.id}">Apply</button>`
            : ""}
      </div>
    </header>

    <section class="detail-section">
      <h3>At a glance</h3>
      <ul class="glance">
        <li>${icon.money}<span><strong>${esc(job.pay)}</strong></span></li>
        <li>${icon.pin}<span><strong>${esc(job.mode)}</strong> ∙ ${esc(job.location)}</span></li>
        <li>${icon.case}<span><strong>Internship</strong> ∙ ${esc(job.dates)}</span></li>
        <li>${icon.id}<span>${esc(job.workAuth)}</span></li>
      </ul>
    </section>

    ${pulseSection(job)}

    <section class="detail-section">
      <h3>Job description</h3>
      <p>${esc(job.summary)}</p>
      <ul class="bullets">${job.duties.map((d) => `<li>${esc(d)}</li>`).join("")}</ul>
    </section>

    <section class="detail-section">
      <h3>What they're looking for</h3>
      <ul class="tags">${job.looking.map((l) => `<li>${esc(l)}</li>`).join("")}</ul>
    </section>

    <section class="detail-section recruiter">
      <h3>Ask ${esc(job.recruiter.name.split(" ")[0])}</h3>
      <p class="subtle">Message the hiring team to ask questions about the role or the hiring timeline.</p>
      <div class="recruiter-row">
        <span class="avatar sm">${esc(job.recruiter.name.split(" ").map((n) => n[0]).join(""))}</span>
        <div><strong>${esc(job.recruiter.name)}</strong><span>${esc(job.recruiter.title)}, ${esc(job.company)}</span></div>
        <button type="button" class="btn btn-outline" data-message="${job.id}">Message</button>
      </div>
    </section>`;
}

// ---------- Recruiting Pulse ----------

function pulseSection(job) {
  const s = summaries.get(job.id);
  const activity = activityInfo(job.activityDaysAgo);
  const mine = outlookFor(job);

  const stats = s.sufficient
    ? `<div class="pulse-stats">
        <div class="stat">
          <span class="stat-value">${s.rate}%</span>
          <span class="stat-label">heard back within 3 weeks</span>
          <span class="meter" role="img" aria-label="${s.rate} percent"><span style="width:${s.rate}%"></span></span>
          <span class="stat-note">${s.updated} of ${s.count} past applicants</span>
        </div>
        <div class="stat">
          <span class="stat-value">${s.median} days</span>
          <span class="stat-label">typical first reply</span>
          <span class="stat-note">Median, among applicants who heard back</span>
        </div>
        <div class="stat">
          <span class="stat-value">Day ${s.replyBy}</span>
          <span class="stat-label">90% of replies by then</span>
          <span class="stat-note">${followUpDay(s) > s.replyBy ? `Follow-up suggested from day ${followUpDay(s)}` : "Follow-up suggested from then"}</span>
        </div>
      </div>
      ${histogram(s)}`
    : `<div class="pulse-empty">
        <strong>Not enough history to show reply rates</strong>
        <p>${s.count ? `Only ${s.count} past applications are available; Recruiting Pulse needs at least ${MIN_SAMPLE}.` : "This employer is new to hiring here."}
        That doesn't mean they're slow to reply.</p>
      </div>`;

  return `
    <section class="detail-section pulse" aria-labelledby="pulse-title">
      <div class="pulse-head">
        <span class="pulse-icon">${icon.pulse}</span>
        <div>
          <h3 id="pulse-title">Recruiting Pulse <span class="pill-new">New</span></h3>
          <p class="subtle">How ${esc(job.company)} has responded to past applicants</p>
        </div>
      </div>
      ${mine ? myOutlook(job, mine) : ""}
      <div class="pulse-facts">
        <span class="fact ${activity.kind}"><span class="dot"></span>${esc(activity.label)}<span class="subtle"> · ${esc(activity.detail)}</span></span>
        <span class="fact">${icon.clock}Review style: <strong>${esc(job.process)}</strong></span>
      </div>
      ${stats}
      <p class="pulse-foot">Based on applications from the last ${HISTORY_DAYS} days. Past replies don't guarantee one for you.
        <button type="button" class="link-button" data-method="${job.id}">How this is calculated</button></p>
    </section>`;
}

function histogram(s) {
  const max = Math.max(1, ...s.buckets);
  const bars = s.buckets.map((n, i) => `
      <div class="bar">
        <span class="bar-track"><span class="bar-fill" style="height:${Math.round((n / max) * 100)}%"></span></span>
        <span class="bar-count">${n}</span>
        <span class="bar-label">${BUCKETS[i].label}</span>
      </div>`).join("");
  return `<figure class="histogram" aria-label="When past applicants got their first reply">
      <figcaption>When the first reply arrived</figcaption>
      <div class="bars">${bars}</div>
    </figure>`;
}

// One sentence explaining the follow-up day, shared by the posting, the Tracker and the dialog
// so every screen quotes the same numbers.
function timingSentence(job, o) {
  if (o.basis !== "employer") {
    return `There isn't enough reply history for ${job.company} yet, so we suggest waiting until day ${o.due}.`;
  }
  const replies = `90% of ${possessive(job.company)} replies arrive by day ${o.replyBy}.`;
  return o.due > o.replyBy ? `${replies} We still suggest waiting until day ${o.due} before following up.` : replies;
}

function outlookCopy(job, o) {
  const name = job.recruiter.name.split(" ")[0];
  const sentence = timingSentence(job, o);
  switch (o.kind) {
    case "heard":
      return { tone: "good", title: "You heard back", text: "This application has an update from the employer." };
    case "followed": {
      const on = state.tracker[job.id].followedUpOn;
      return { tone: "neutral", title: `You followed up on ${formatDate(on)}`, text: "Give them about a week to reply before following up again." };
    }
    case "after-deadline":
      return { tone: "neutral", title: "Reviews start after the deadline", text: `${job.company} looks at applications after ${formatDate(isoDaysFromToday(job.deadlineInDays))}. Silence before then is normal.` };
    case "waiting":
      return { tone: "neutral", title: `Day ${o.day} · follow up from day ${o.due}`, text: `You're still inside the usual window. ${sentence}` };
    case "follow-up": {
      const title = o.basis === "employer" && o.day > o.replyBy ? `Day ${o.day}: past the usual reply time` : `Day ${o.day}: time to follow up`;
      return { tone: "alert", title, text: `${sentence} A short note to ${name} is reasonable.`, action: true };
    }
  }
}

function myOutlook(job, o) {
  const copy = outlookCopy(job, o);
  return `
    <div class="my-outlook ${copy.tone}">
      <div>
        <strong>${esc(copy.title)}</strong>
        <p>${esc(copy.text)}</p>
      </div>
      ${copy.action ? `<button type="button" class="btn btn-dark" data-follow="${job.id}">${icon.chat}Follow up</button>` : ""}
    </div>`;
}

// ---------- tracker page ----------

const TABS = [
  { id: "", label: "All" },
  { id: "saved", label: "Saved" },
  { id: "applied", label: "Applied" },
  { id: "interviewing", label: "Interviewing" },
  { id: "hired", label: "Hired" },
  { id: "declined", label: "Declined" },
];

function trackerPage(params) {
  const status = params.get("status") || "";
  const onlyDue = params.get("only") === "followup";
  const q = (params.get("q") || "").toLowerCase();

  const entries = jobs
    .filter((job) => state.tracker[job.id])
    .map((job) => ({ job, entry: state.tracker[job.id], outlook: outlookFor(job) }));
  const due = entries.filter((e) => e.outlook?.kind === "follow-up");

  const rows = entries
    .filter((e) => !status || e.entry.status === status)
    .filter((e) => !onlyDue || e.outlook?.kind === "follow-up")
    .filter((e) => `${e.job.company} ${e.job.role}`.toLowerCase().includes(q))
    .sort((a, b) => b.entry.date.localeCompare(a.entry.date));

  const tabs = TABS.map((t) => `<a href="#/tracker${t.id ? "?status=" + t.id : ""}" class="${status === t.id ? "is-active" : ""}">${t.label}</a>`).join("");

  const callout = due.length
    ? `<div class="tracker-callout">
        <span class="pulse-icon">${icon.pulse}</span>
        <div>
          <strong>${plural(due.length, "application")} ${due.length === 1 ? "is" : "are"} past the employer's usual reply time</strong>
          <p>Based on how each employer has replied to past applicants. A short follow-up is reasonable for these.</p>
        </div>
        <button type="button" class="chip ${onlyDue ? "is-on" : ""}" data-only-due aria-pressed="${onlyDue}">${onlyDue ? "Show all" : "Show only these"}</button>
      </div>`
    : "";

  const body = rows.length
    ? rows.map(trackerRow).join("")
    : `<tr><td colspan="6" class="empty">No jobs in this category yet</td></tr>`;

  return `
    <div class="tracker">
      <h2 class="page-title">Tracker</h2>
      <p class="subtle">${entries.length} total</p>
      <div class="tracker-tools">
        <label class="search-box small">${icon.search}<span class="sr-only">Search tracker</span>
          <input id="tracker-search" type="search" placeholder="Search" value="${esc(params.get("q") || "")}">
        </label>
      </div>
      <nav class="status-tabs" aria-label="Filter by status">${tabs}</nav>
      ${callout}
      <div class="table-wrap">
        <table class="tracker-table">
          <thead><tr>
            <th scope="col">Company</th><th scope="col">Role</th><th scope="col">Date updated</th>
            <th scope="col">Location</th><th scope="col">Status</th>
            <th scope="col" class="col-pulse">Response</th>
          </tr></thead>
          <tbody>${body}</tbody>
        </table>
      </div>
    </div>`;
}

function responseCell(job, o) {
  if (!o) return `<span class="subtle">—</span>`;
  switch (o.kind) {
    case "heard":
      return `<span class="resp good">${icon.check}Heard back</span>`;
    case "followed":
      return `<span class="resp">Followed up ${formatDate(state.tracker[job.id].followedUpOn)}</span>`;
    case "after-deadline":
      return `<span class="resp">Reviews after ${formatDate(isoDaysFromToday(job.deadlineInDays))}</span>`;
    case "waiting":
      return `<span class="resp">Day ${o.day} · follow up from day ${o.due}<span class="resp-bar"><span style="width:${Math.min(100, (o.day / o.due) * 100)}%"></span></span></span>`;
    case "follow-up":
      return `<span class="resp alert">Day ${o.day} · ${o.basis === "employer" ? `90% of replies by day ${o.replyBy}` : "no reply history yet"}</span>
        <button type="button" class="btn btn-small" data-follow="${job.id}">Follow up</button>`;
  }
}

function trackerRow({ job, entry, outlook: o }) {
  const label = { saved: "Saved", applied: "Applied", interviewing: "Interviewing", hired: "Hired", declined: "Declined" }[entry.status];
  return `
    <tr>
      <td><button type="button" class="row-link" data-open-job="${job.id}">${logo(job, "sm")}${esc(job.company)}</button></td>
      <td>${esc(job.role)}</td>
      <td>${shortDate(entry.date)}</td>
      <td>${esc(job.mode === "Remote" ? "Remote" : job.location)}</td>
      <td><span class="status-pill status-${entry.status}">${label}</span></td>
      <td class="col-pulse"><div class="resp-cell">${responseCell(job, o)}</div></td>
    </tr>`;
}

// ---------- dialogs ----------

function openDialog(title, bodyHtml, actionsHtml, onSubmit) {
  $("dialog-title").textContent = title;
  $("dialog-body").innerHTML = bodyHtml;
  $("dialog-actions").innerHTML = actionsHtml;
  const dialog = $("dialog");
  dialog.onclose = () => {
    if (dialog.returnValue && dialog.returnValue !== "cancel") onSubmit?.(dialog.returnValue);
  };
  dialog.returnValue = "";
  dialog.showModal();
}

function draftFor(job) {
  const entry = state.tracker[job.id];
  return entry.draft ?? `Hi ${job.recruiter.name.split(" ")[0]},

I applied for the ${job.role} role on ${formatDate(entry.date)} and I'm still very interested. Is there an update on the timeline for this position?

Thank you for your time,
${student.name}`;
}

function openFollowUp(job) {
  const o = outlookFor(job);
  const reason = `It's day ${o.day}. ${timingSentence(job, o)}`;
  const activity = activityInfo(job.activityDaysAgo);
  const staleNote = activity.kind === "stale"
    ? `<p class="subtle">${esc(job.company)} hasn't reviewed applications in ${job.activityDaysAgo} days, so they may be hiring another way. A reply isn't guaranteed.</p>`
    : "";
  openDialog(
    `Message ${job.recruiter.name}`,
    `<p class="subtle">${esc(job.recruiter.title)}, ${esc(job.company)}</p>
     <p class="dialog-reason">${icon.clock}${esc(reason)}</p>
     ${staleNote}
     <label for="draft" class="field-label">Message</label>
     <textarea id="draft" rows="9" maxlength="1200">${esc(draftFor(job))}</textarea>
     <p class="subtle">Demo only: sending records the follow-up here but no message leaves your browser.</p>`,
    `<button class="btn btn-outline" value="draft">Save draft</button><button class="btn btn-dark" value="send">Send</button>`,
    (action) => {
      const entry = state.tracker[job.id];
      entry.draft = $("draft").value;
      if (action === "send") entry.followedUpOn = isoDaysFromToday(0);
      save();
      render();
      toast(action === "send" ? `Follow-up recorded for ${job.company}. Nothing was actually sent.` : "Draft saved.");
    }
  );
}

function openMessage(job) {
  if (outlookFor(job)?.kind === "follow-up") return openFollowUp(job);
  openDialog(
    `Message ${job.recruiter.name}`,
    `<p class="subtle">${esc(job.recruiter.title)}, ${esc(job.company)}</p>
     <label for="draft" class="field-label">Message</label>
     <textarea id="draft" rows="7" placeholder="Ask about the role or the interview process"></textarea>
     <p class="subtle">Demo only: no message leaves your browser.</p>`,
    `<button class="btn btn-dark" value="send">Send</button>`,
    () => toast("Demo only: nothing was sent.")
  );
}

function openApply(job) {
  openDialog(
    `Apply to ${job.company}`,
    `<p>This records an application to <strong>${esc(job.role)}</strong> in the demo tracker. Nothing is submitted.</p>`,
    `<button class="btn btn-outline" value="cancel">Cancel</button><button class="btn btn-dark" value="apply">Mark as applied</button>`,
    () => {
      state.tracker[job.id] = { status: "applied", date: isoDaysFromToday(0) };
      save();
      render();
      toast("Added to your tracker as Applied.");
    }
  );
}

function openMethod(job) {
  const s = summaries.get(job.id);
  openDialog(
    "How Recruiting Pulse is calculated",
    `<p>These numbers come from <strong>made-up</strong> past applications to ${esc(job.company)}. In real Handshake they'd come from application status changes employers already make.</p>
     <h4>Who's counted</h4>
     <p>Applications sent ${WINDOW_DAYS}–${HISTORY_DAYS} days ago, so each one had a full 3 weeks to get a reply. Everyone counts, including people who never heard back${s.sufficient ? ` (${s.count} applications here)` : ""}.</p>
     <h4>What counts as a reply</h4>
     <p>The employer's first real action: an interview invite, a decision, or a message. Automatic "we got your application" emails don't count.</p>
     <h4>Typical first reply and "90% by"</h4>
     <p>Both are measured only among applicants who heard back within 3 weeks, so they aren't a promise about your own wait. The follow-up suggestion uses the "90% by" day, but never sooner than day 14.</p>
     <h4>When numbers are hidden</h4>
     <p>With fewer than ${MIN_SAMPLE} past applications, every number is hidden. Small samples mislead, and they could reveal individual applicants.</p>
     <h4>What it never does</h4>
     <p>It never says a job is closed or that you were rejected. Silence isn't a no, and some employers recruit off-platform.</p>`,
    `<button class="btn btn-dark" value="cancel">Got it</button>`
  );
}

// ---------- events ----------

function currentParams() {
  return Object.fromEntries(route().params);
}

document.addEventListener("click", (event) => {
  const target = event.target.closest("button, a");
  if (!target) return;
  const d = target.dataset;

  if ("disabled" in d) {
    event.preventDefault();
    toast("This prototype only covers Jobs and the Tracker.");
    return;
  }
  if (d.openJob) {
    go("jobs", { ...(route().page === "jobs" ? currentParams() : {}), job: d.openJob });
    return;
  }
  if (d.chip) {
    const p = currentParams();
    go("jobs", { ...p, chip: p.chip === d.chip ? "" : d.chip, job: "" });
    return;
  }
  if (d.save) {
    const job = findJob(d.save);
    const entry = state.tracker[job.id];
    if (!entry) {
      state.tracker[job.id] = { status: "saved", date: isoDaysFromToday(0) };
      toast("Saved to your tracker.");
    } else if (entry.status === "saved") {
      delete state.tracker[job.id];
      toast("Removed from your tracker.");
    } else {
      toast("You've applied to this job, so it stays in your tracker.");
      return;
    }
    save();
    render();
    return;
  }
  if (d.apply) return openApply(findJob(d.apply));
  if (d.follow) return openFollowUp(findJob(d.follow));
  if (d.message) return openMessage(findJob(d.message));
  if (d.method) return openMethod(findJob(d.method));
  if ("onlyDue" in d) {
    const p = currentParams();
    go("tracker", { ...p, only: p.only === "followup" ? "" : "followup" });
    return;
  }
  if (target.id === "reset-demo") {
    openDialog(
      "Reset the demo?",
      "<p>This clears your saved jobs, applications and follow-ups in this browser and restores the starting data.</p>",
      `<button class="btn btn-outline" value="cancel">Cancel</button><button class="btn btn-dark" value="reset">Reset</button>`,
      () => {
        state = freshState();
        save();
        go("jobs");
        render();
        toast("Demo reset.");
      }
    );
  }
});

// Search boxes update the URL without re-rendering on every key (keeps focus in the input).
let searchTimer;
document.addEventListener("input", (event) => {
  if (!["job-search", "tracker-search"].includes(event.target.id)) return;
  clearTimeout(searchTimer);
  const value = event.target.value;
  const page = event.target.id === "job-search" ? "jobs" : "tracker";
  searchTimer = setTimeout(() => {
    history.replaceState(null, "", `#/${page}?${new URLSearchParams({ ...currentParams(), q: value, job: "" }).toString()}`);
    const input = $(event.target.id);
    const caret = input.selectionStart;
    render();
    const fresh = $(event.target.id);
    fresh.focus();
    fresh.setSelectionRange(caret, caret);
  }, 150);
});

window.addEventListener("hashchange", () => {
  render();
  if (window.matchMedia("(max-width: 900px)").matches && route().params.get("job")) {
    document.querySelector(".job-detail")?.scrollIntoView({ behavior: "smooth" });
  }
});

$("avatar").textContent = student.initials;
render();
