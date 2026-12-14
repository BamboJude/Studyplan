// Semester calendar for Hochschule Rhein-Waal.
// A semester always lasts six months: 1 Mar - 31 Aug or 1 Sep - end of Feb.
// Lecture periods and breaks are copied from the official page below. Add a new
// entry here when the university publishes the next semester.
const HSRW_DATES_URL = "https://www.hochschule-rhein-waal.de/en/study/during-your-studies/semester-dates-and-deadlines";
const HSRW_DATES_CHECKED = "2026-12-14";

const officialTerms = {
  "summer-2026": {
    lectures: ["2026-04-06", "2026-07-31"],
    breaks: [
      ["2026-03-02", "2026-04-07"],
      ["2026-05-01", "2026-05-01"],
      ["2026-05-14", "2026-05-14"],
      ["2026-05-22", "2026-05-26"],
      ["2026-06-04", "2026-06-04"],
      ["2026-08-03", "2026-08-31"],
    ],
  },
  "winter-2026": {
    lectures: ["2026-10-05", "2027-02-12"],
    breaks: [
      ["2026-09-01", "2026-09-25"],
      ["2026-12-21", "2027-01-01"],
      ["2027-02-15", "2027-02-26"],
    ],
  },
  "summer-2027": {
    lectures: ["2027-03-31", "2027-07-23"],
    breaks: [
      ["2027-03-01", "2027-03-30"],
      ["2027-05-06", "2027-05-06"],
      ["2027-05-14", "2027-05-18"],
      ["2027-05-27", "2027-05-27"],
      ["2027-07-26", "2027-08-31"],
    ],
  },
  "winter-2027": {
    lectures: ["2027-10-04", "2028-02-11"],
    breaks: [
      ["2027-09-01", "2027-09-24"],
      ["2027-11-01", "2027-11-01"],
      ["2027-12-20", "2027-12-31"],
      ["2028-02-14", "2028-02-29"],
    ],
  },
};

const weekdayCodes = ["SU", "MO", "TU", "WE", "TH", "FR", "SA"];

function parseIsoDate(value) {
  const [year, month, day] = value.split("-").map(Number);
  return new Date(year, month - 1, day);
}

function toLocalIsoDate(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function addDays(value, days) {
  const date = parseIsoDate(value);
  date.setDate(date.getDate() + days);
  return toLocalIsoDate(date);
}

function getMonday(value) {
  return addDays(value, -((parseIsoDate(value).getDay() + 6) % 7));
}

function weeksBetween(start, end) {
  return Math.round((parseIsoDate(getMonday(end)) - parseIsoDate(getMonday(start))) / 604800000);
}

// A winter semester is named after the year it starts in.
function getSemester(id) {
  const [season, yearText] = id.split("-");
  const year = Number(yearText);
  const winter = season === "winter";
  const start = winter ? `${year}-09-01` : `${year}-03-01`;
  const end = winter ? toLocalIsoDate(new Date(year + 1, 2, 0)) : `${year}-08-31`;
  const official = officialTerms[id];
  return {
    id,
    season,
    start,
    end,
    label: winter ? `Winter Semester ${year}/${String(year + 1).slice(2)}` : `Summer Semester ${year}`,
    lectures: official?.lectures || null,
    breaks: official?.breaks || [],
    reRegistration: winter ? `${year + 1}-01-15` : `${year}-06-15`,
  };
}

function semesterIdForDate(value) {
  const [year, month] = value.split("-").map(Number);
  if (month >= 3 && month <= 8) return `summer-${year}`;
  return `winter-${month >= 9 ? year : year - 1}`;
}

function nextSemesterId(id) {
  return semesterIdForDate(addDays(getSemester(id).end, 1));
}

function previousSemesterId(id) {
  return semesterIdForDate(addDays(getSemester(id).start, -1));
}

// Reads "WS2026/27", "SoSe 2026", "Wintersemester 2026/27" and similar headings.
// Falls back to the dates in the timetable when they all belong to one semester.
function detectSemesterId(text, dates = []) {
  const match = text.match(/\b(winter\s?(?:semester|term)|wi\s?se|ws|sommer\s?semester|summer\s?(?:semester|term)|so\s?se|ss)\s*(20\d{2}|\d{2})\b/i);
  if (match) {
    const year = match[2].length === 2 ? `20${match[2]}` : match[2];
    return `${/^w/i.test(match[1]) ? "winter" : "summer"}-${year}`;
  }
  const ids = new Set(dates.map(semesterIdForDate));
  return ids.size === 1 ? [...ids][0] : "";
}

// Keeps teaching dates inside the six-month semester, so nothing can repeat forever.
function clampWindow(semester, start, end) {
  const isDate = (value) => /^\d{4}-\d{2}-\d{2}$/.test(value || "");
  const inside = (value) => value >= semester.start && value <= semester.end;
  const safeStart = isDate(start) && inside(start) ? start : semester.start;
  const safeEnd = isDate(end) && inside(end) && end >= safeStart ? end : semester.end;
  return { start: safeStart, end: safeEnd, breaks: semester.breaks };
}

function isInBreak(date, breaks) {
  return breaks.some(([start, end]) => date >= start && date <= end);
}

// Every real teaching date of a course. Calendar export, week view and clash
// detection all use this list, so they always agree.
function getOccurrences(course, range) {
  if (course.dates?.length) return [...new Set(course.dates)].sort();
  if (course.datesPending) return [];
  const target = weekdayCodes.indexOf(course.day);
  if (target < 0) return [];
  const from = course.startDate && course.startDate > range.start ? course.startDate : range.start;
  const offset = (target - parseIsoDate(from).getDay() + 7) % 7;
  const step = 7 * (course.interval || 1);
  const result = [];
  for (let date = addDays(from, offset); date <= range.end; date = addDays(date, step)) {
    if (!isInBreak(date, range.breaks)) result.push(date);
  }
  return result;
}

function extractDates(text) {
  const matches = text.match(/\b\d{1,2}\.\d{1,2}\.(?:\d{4}|\d{2})\b/g) || [];
  return matches.map((date) => {
    const [day, month, year] = date.split(".");
    return `${year.length === 2 ? `20${year}` : year}-${month.padStart(2, "0")}-${day.padStart(2, "0")}`;
  });
}

const scheduleNotePattern = /\(?\b(?:block\s?(?:course|kurs|veranstaltung)|start|beginn|bi-?\s?weekly|14-?\s?tägig|zweiwöchentlich|fortnightly)\b/i;

// "Start: 15.10.26" is a weekly course that begins later, not a one-day course.
function parseSchedule(text) {
  const startMatch = text.match(/\b(?:start|beginn)\s*:?\s*(\d{1,2}\.\d{1,2}\.(?:\d{4}|\d{2}))/i);
  const startDate = startMatch ? extractDates(startMatch[1])[0] : "";
  const dates = extractDates(startMatch ? text.replace(startMatch[0], " ") : text);
  return {
    startDate,
    dates,
    interval: /\b(?:bi-?\s?weekly|14-?\s?tägig|zweiwöchentlich|fortnightly)/i.test(text) ? 2 : 1,
    datesPending: !dates.length && /\bblock\s?(?:course|kurs|veranstaltung)\b/i.test(text),
  };
}
