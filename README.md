# Recruiting Pulse

**Live demo:** https://prudent05.github.io/recruiting-pulse/

A prototype of a Handshake feature that shows students how an employer has responded to past applicants, before and after they apply.

Handshake already tells you whether you match a job. It doesn't tell you whether anyone will ever reply. Recruiting Pulse adds that, in two places:

- **On every job posting:** what share of past applicants heard back within 3 weeks, how long a first reply usually takes, and when the employer last reviewed applications.
- **In the Tracker:** each application shows where you are against that employer's usual reply time, and flags the ones where a follow-up is reasonable.

All companies, people, jobs and numbers are made up.

![Recruiting Pulse on a job posting](docs/screenshot.png)

![The Tracker with the new Response column](docs/tracker.png)

## Why I picked this

I'm a computer science student applying for software engineering internships, and Handshake is where I do most of it. When I opened my Tracker to pick something for this challenge, the answer was already sitting there: 43 applications, and every one I could see still said "Applied". Some of them were from August, four months earlier.

That one word was doing a lot of work. It could mean "a recruiter hasn't opened it yet," "they're reviewing after the deadline," "the role was filled weeks ago," or "this company stopped using Handshake." From my side they all look the same. So I kept doing the two things students do in that situation: wait, or guess. I never knew whether a follow-up message would be helpful or annoying, or whether I'd already missed the window to send one.

I looked at what Handshake already does before deciding. It's good at the part *before* you apply: postings show whether you match the qualifications, whether US work authorization is required, and you can filter for visa sponsorship. So "Do I qualify?" wasn't the gap. The gap is everything *after* you click Apply. The Tracker can't be updated, has nowhere for notes, and says nothing about whether the silence is normal.

My first idea was a better tracker: editable statuses, notes, reminders. I dropped it, because that's a spreadsheet with Handshake's colours, and lots of tools already do it. What only Handshake can do is look across all the applicants an employer has received and tell me what usually happens. "71% of past applicants heard back within 3 weeks, and 90% of replies came by day 17" changes what I do on day 24. "This employer hasn't reviewed applications in 96 days" changes whether I bother applying at all.

I also think it helps employers, not just students. Right now, ignoring applicants costs an employer nothing. If students can see that a company replies to almost everyone within two weeks, that becomes a reason to apply there, and a reason for slower employers to update people.

I wanted the numbers to be fair, though. A company with a handful of applicants shouldn't get a bad label from a tiny sample, and silence isn't the same as rejection. That's why the prototype hides numbers below 20 applications and never says a job is "closed". It's also why the "fast" shortcut judges every applicant, not just the few who got a quick reply.

## Try it

1. **Jobs → Northline Technologies.** Scroll to *Recruiting Pulse*: 71% of 84 past applicants heard back within 3 weeks; 90% of replies came by day 17. You applied 24 days ago, so it suggests a follow-up.
2. **Follow up.** It opens a message to the recruiter with a draft you can edit. Sending records the follow-up; nothing actually leaves the browser.
3. **Compare other employers:**
   - Harborview Capital: no recruiting activity in 96 days.
   - Fablepoint Analytics: reviews after the deadline, so silence is expected.
   - Kitebridge Systems: too few past applications, so every number is hidden.
   - Bloomfield Digital Works: new employer with no history.
4. **Shortcut chip "Most applicants hear back within 2 weeks".** Filters search to employers where at least half of *all* past applicants got a reply by day 14. An employer that answers a few people quickly doesn't qualify.
5. **Saved → Tracker.** The new *Response* column and a banner show which applications are past the employer's usual reply time. Try **Show only these**.
6. **Reset demo** (bottom left) restores the starting data.

## Decisions I made

- **Everyone counts in the reply rate**, including people who never heard back. Otherwise the rate looks better than it is.
- **Only applications 21–90 days old are counted**, so every one had a full 3 weeks to get a reply.
- **The follow-up day comes from the employer**: the day by which 90% of their replies arrived, but never earlier than day 14. Without enough history it falls back to day 21. When the 14-day floor applies, the page shows both numbers ("90% of replies by day 7; we still suggest waiting until day 14"), so the posting, the Tracker and the message dialog always agree.
- **"Fast" is judged on everyone.** The search shortcut uses the share of all applicants who heard back within 2 weeks, not how quickly the employer answered the few it did.
- **Fewer than 20 past applications means no numbers.** Small samples mislead and could reveal individual applicants.
- **It never says "closed" or "rejected".** Silence isn't a no, and some employers recruit off-platform.
- **There's no employer score or ranking.** One number would hide the difference between a slow employer and one that reviews after the deadline.
- **I kept it to Jobs and the Tracker.** The other nav items are there so the page looks like Handshake, but they don't do anything.

## What's faked

Real Handshake could compute this from status changes employers already make (interview invites, rejections, messages). I don't have that data, so `src/data.js` builds made-up histories for 12 employers from a few bucket counts. The demo student's applications are stored in `localStorage`. There is no backend, no login and no network request.

## How it's built

Plain HTML, CSS and JavaScript modules, with no framework and no dependencies.

| File | What it does |
| --- | --- |
| `src/insights.js` | Pure functions: reply rate, median, 90th-percentile reply day, activity labels, follow-up rules |
| `src/data.js` | Made-up employers, jobs and the demo student's starting tracker |
| `src/app.js` | Routing (`#/jobs`, `#/tracker`), state, rendering and dialogs |
| `src/styles.css` | Layout modelled on Handshake's Jobs and Tracker screens |
| `tests/insights.test.js` | 13 tests for the calculations, follow-up rules and data consistency |

Run it locally (ES modules need a server):

```sh
python -m http.server 8000
# open http://localhost:8000
```

Run the tests (Node 18+):

```sh
npm test
```

## What I'd test next

- Whether students read "71% heard back" correctly, or take it as their own odds.
- Whether it changes where people apply, and whether follow-ups get more replies.
- How employers with small or off-platform hiring feel about it, and whether it pushes slow employers to update applicants.
- With real data: what counts as a "real" reply, splitting by role and season, and a privacy review of the minimum sample size.

## How I used AI

The problem comes from my own Handshake account. I used AI tools throughout, and I want to be clear about where:

- **Claude (Claude Code)** went through Handshake's student screens with me to check which features already exist, suggested the "will I hear back?" direction, and later rebuilt the page to match Handshake's layout. It also restructured the code and tests, and helped me put my reasons into words for the "Why I picked this" section.
- **ChatGPT** built the first working version and reviewed later versions. Its review caught some data inconsistencies and a flaw in how the "fast employer" filter was calculated, which I then had fixed.

I chose the problem, decided which ideas to keep or drop (including dropping the plain tracker), and checked that the reasoning above matches my own experience. I can explain every product decision in this README.

## Disclaimer

A student project for Handshake's prototype challenge. It isn't made by or affiliated with Handshake, and it uses no real student, recruiter or employer data.
