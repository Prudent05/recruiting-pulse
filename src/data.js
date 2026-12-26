// Every company, job, person and number here is made up.
// Real Handshake would compute the history from application status changes;
// this file fakes that response so the prototype runs without a backend.

import { BUCKETS } from "./insights.js";

export const student = { name: "Alex Morgan", initials: "AM", school: "State University" };

// pattern = how many past applicants got their first update in each BUCKET.
// count   = all eligible past applicants, including those who never heard back.
const JOBS = [
  {
    id: "northline", company: "Northline Technologies", initials: "NT", color: "#3d5afe", industry: "Internet & Software",
    role: "Software Engineering Intern, Summer 2027", location: "Austin, TX", mode: "Hybrid", pay: "$30–36/hr",
    dates: "May 31—Aug 14", postedDaysAgo: 30, deadlineInDays: 18, activityDaysAgo: 2, process: "Rolling review",
    count: 84, pattern: [8, 22, 18, 12], workAuth: "US work authorization required",
    recruiter: { name: "Jordan Ellis", title: "University Recruiter" },
    summary: "Join a small product engineering team building tools that simplify campus operations.",
    duties: ["Build and test web features with a mentor.", "Take part in code reviews and sprint planning.", "Work with REST APIs, Postgres and React."],
    looking: ["Junior or Senior", "Computer Science or related major", "Experience with one programming language"],
  },
  {
    id: "harborview", company: "Harborview Capital", initials: "HC", color: "#0b6e4f", industry: "Investment / Portfolio Management",
    role: "Quantitative Research Intern", location: "New York, NY", mode: "Onsite", pay: "$55–60/hr",
    dates: "Jun 7—Aug 13", postedDaysAgo: 125, deadlineInDays: -60, activityDaysAgo: 96, process: "Rolling review",
    count: 120, pattern: [2, 4, 6, 8], workAuth: "Open to US visa sponsorship",
    recruiter: { name: "Priya Natarajan", title: "Campus Recruiting Lead" },
    summary: "Research and test systematic trading signals alongside the quant team.",
    duties: ["Clean and analyze large market datasets in Python.", "Back-test signal ideas and present results."],
    looking: ["Strong probability and statistics", "Python or C++", "Math, CS, Physics or Statistics major"],
  },
  {
    id: "tidewater", company: "Tidewater Health", initials: "TH", color: "#00838f", industry: "Healthcare",
    role: "Software QA Intern", location: "United States", mode: "Remote", pay: "$22–26/hr",
    dates: "Jan 10—May 15", postedDaysAgo: 21, deadlineInDays: 6, activityDaysAgo: 1, process: "Rolling review",
    count: 70, pattern: [20, 25, 5, 0], workAuth: "US work authorization required",
    recruiter: { name: "Marcus Bell", title: "Talent Partner" },
    summary: "Help keep a patient scheduling app reliable by writing and running test plans.",
    duties: ["Write manual and automated test cases.", "Report and reproduce bugs with engineers."],
    looking: ["Any year", "Computer Science or IT major", "Attention to detail"],
  },
  {
    id: "fablepoint", company: "Fablepoint Analytics", initials: "FA", color: "#ef6c00", industry: "Data & Analytics",
    role: "Data Science Intern", location: "Chicago, IL", mode: "Onsite", pay: "$28–34/hr",
    dates: "Jun 1—Aug 20", postedDaysAgo: 40, deadlineInDays: 22, activityDaysAgo: 39, process: "After deadline",
    count: 65, pattern: [2, 7, 10, 12], workAuth: "US work authorization required",
    recruiter: { name: "Dana Whitfield", title: "Recruiting Coordinator" },
    summary: "Work on an analytics team exploring how organizations use their data.",
    duties: ["Prepare datasets and explore them in Python.", "Help validate statistical models."],
    looking: ["Statistics or machine learning coursework", "Python", "Junior or Senior"],
  },
  {
    id: "bloomfield", company: "Bloomfield Digital Works", initials: "BD", color: "#c2185b", industry: "Internet & Software",
    role: "Technology Analyst Intern", location: "Jackson, MS", mode: "Onsite", pay: "$20–25/hr",
    dates: "May 24—Aug 6", postedDaysAgo: 35, deadlineInDays: 11, activityDaysAgo: null, process: "Not provided",
    count: 0, pattern: [0, 0, 0, 0], workAuth: "US work authorization required",
    recruiter: { name: "Tasha Greene", title: "HR Generalist" },
    summary: "Support a team building software for regional nonprofits.",
    duties: ["Gather requirements and write test cases.", "Maintain internal tools and documentation."],
    looking: ["Technology or computing major", "Sophomore or above"],
  },
  {
    id: "meridian", company: "Meridian Harbor", initials: "MH", color: "#6a1b9a", industry: "Internet & Software",
    role: "Product Engineering Intern", location: "Boston, MA", mode: "Hybrid", pay: "$33–40/hr",
    dates: "Jun 1—Aug 21", postedDaysAgo: 60, deadlineInDays: -12, activityDaysAgo: 11, process: "After deadline",
    count: 96, pattern: [18, 31, 15, 9], workAuth: "US work authorization required",
    recruiter: { name: "Sam Okafor", title: "Early Careers Recruiter" },
    summary: "Partner with product managers and designers on early-stage features.",
    duties: ["Prototype features and iterate from user feedback.", "Measure product usage and help prioritize."],
    looking: ["Interest in product development", "Programming experience"],
  },
  {
    id: "kitebridge", company: "Kitebridge Systems", initials: "KS", color: "#1565c0", industry: "Internet & Software",
    role: "Backend Engineering Intern", location: "Atlanta, GA", mode: "Hybrid", pay: "$25–30/hr",
    dates: "May 17—Aug 9", postedDaysAgo: 12, deadlineInDays: 14, activityDaysAgo: 1, process: "Rolling review",
    count: 8, pattern: [1, 2, 2, 1], workAuth: "US work authorization required",
    recruiter: { name: "Elena Ruiz", title: "Technical Recruiter" },
    summary: "Build internal services and developer tooling.",
    duties: ["Implement API endpoints and fix bugs.", "Work with senior engineers on service reliability."],
    looking: ["Python, Java or Go", "Any year"],
  },
  {
    id: "pinecrest", company: "Pinecrest Medical Center", initials: "PM", color: "#2e7d32", industry: "Healthcare",
    role: "IT Support Intern", location: "Jackson, MS", mode: "Onsite", pay: "$16–18/hr",
    dates: "Jan 12—May 1", postedDaysAgo: 14, deadlineInDays: 9, activityDaysAgo: 3, process: "Rolling review",
    count: 42, pattern: [10, 14, 7, 0], workAuth: "US work authorization required",
    recruiter: { name: "Rhonda Pierce", title: "IT Manager" },
    summary: "Help clinical staff with hardware, accounts and day-to-day IT tickets.",
    duties: ["Resolve help-desk tickets.", "Set up laptops and printers for new staff."],
    looking: ["Any major", "Customer service experience"],
  },
  {
    id: "lumen", company: "Lumen Ridge Cloud", initials: "LR", color: "#455a64", industry: "Internet & Software",
    role: "Cloud Engineering Intern", location: "Seattle, WA", mode: "Hybrid", pay: "$38–45/hr",
    dates: "Jun 14—Sep 3", postedDaysAgo: 90, deadlineInDays: -30, activityDaysAgo: 5, process: "Rolling review",
    count: 150, pattern: [35, 50, 35, 0], workAuth: "US work authorization required",
    recruiter: { name: "Chris Haddad", title: "University Recruiter" },
    summary: "Automate infrastructure for a fast-growing cloud platform.",
    duties: ["Write Terraform and CI pipelines.", "Help run on-call drills."],
    looking: ["Linux basics", "Computer Science major"],
  },
  {
    id: "cedarline", company: "Cedarline Labs", initials: "CL", color: "#558b2f", industry: "Non-Profit",
    role: "Frontend Developer Intern", location: "United States", mode: "Remote", pay: "$26–32/hr",
    dates: "Jun 1—Aug 15", postedDaysAgo: 6, deadlineInDays: 9, activityDaysAgo: 4, process: "Rolling review",
    count: 48, pattern: [3, 10, 8, 8], workAuth: "US work authorization required",
    recruiter: { name: "Noor Haddad", title: "Engineering Manager" },
    summary: "Build accessible dashboards for community organizations.",
    duties: ["Build responsive, accessible components.", "Write tests and join usability sessions."],
    looking: ["HTML, CSS, JavaScript", "Interest in accessibility"],
  },
  {
    id: "ironleaf", company: "Ironleaf Mobile", initials: "IM", color: "#5d4037", industry: "Internet & Software",
    role: "Mobile Developer Intern", location: "Raleigh, NC", mode: "Hybrid", pay: "$27–31/hr",
    dates: "May 24—Aug 13", postedDaysAgo: 5, deadlineInDays: 25, activityDaysAgo: 0, process: "Rolling review",
    count: 33, pattern: [6, 10, 6, 0], workAuth: "US work authorization required",
    recruiter: { name: "Keisha Monroe", title: "Talent Acquisition" },
    summary: "Ship features in a budgeting app used by a million students.",
    duties: ["Build screens in Swift or Kotlin.", "Fix crashes reported by users."],
    looking: ["Mobile development experience", "Sophomore or above"],
  },
  {
    id: "sablepeak", company: "Sablepeak AI", initials: "SA", color: "#212121", industry: "Internet & Software",
    role: "Machine Learning Engineering Intern", location: "San Francisco, CA", mode: "Onsite", pay: "$50–58/hr",
    dates: "Jun 1—Aug 28", postedDaysAgo: 14, deadlineInDays: 30, activityDaysAgo: 18, process: "After deadline",
    count: 210, pattern: [5, 12, 20, 18], workAuth: "Open to US visa sponsorship",
    recruiter: { name: "Wen Li", title: "Recruiter, Research" },
    summary: "Train and evaluate models for document understanding.",
    duties: ["Run training experiments.", "Build evaluation datasets."],
    looking: ["PyTorch", "Machine learning coursework", "Junior, Senior or Masters"],
  },
];

// Turn the bucket counts into individual made-up past applications.
// Every record is 30–89 days old, so each one had the full 21-day window.
function makeHistory(job) {
  const times = [];
  job.pattern.forEach((quantity, i) => {
    const { from, to } = BUCKETS[i];
    for (let k = 0; k < quantity; k++) {
      times.push(from + Math.floor((k * (to - from + 1)) / quantity));
    }
  });
  return Array.from({ length: job.count }, (_, i) => ({
    appliedDaysAgo: 30 + ((i * 17) % 60),
    firstUpdateAfterDays: i < times.length ? times[i] : null,
  }));
}

export const jobs = JOBS.map((job) => ({ ...job, history: makeHistory(job) }));

// The demo student's starting tracker. daysAgo is relative to today.
export const seedTracker = {
  northline: { status: "applied", daysAgo: 24 },
  harborview: { status: "applied", daysAgo: 118 },
  tidewater: { status: "applied", daysAgo: 16 },
  fablepoint: { status: "applied", daysAgo: 32 },
  bloomfield: { status: "applied", daysAgo: 30 },
  kitebridge: { status: "applied", daysAgo: 9 },
  pinecrest: { status: "applied", daysAgo: 5 },
  meridian: { status: "interviewing", daysAgo: 40 },
  lumen: { status: "declined", daysAgo: 61 },
  cedarline: { status: "saved", daysAgo: 2 },
};
