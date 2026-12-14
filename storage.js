// Saving on this device and sharing by link. Both use the same checks, because
// a shared link can come from anyone.
const STORAGE_KEY = "timetableStudio.v1";
const MAX_ENTRIES = 600;

function cleanText(value, limit = 200) {
  return typeof value === "string" ? value.slice(0, limit) : "";
}

function cleanDate(value) {
  return /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(value)) ? value : "";
}

function cleanTime(value) {
  return /^([01]\d|2[0-3]):[0-5]\d$/.test(value) ? value : "";
}

function cleanList(value, clean) {
  return Array.isArray(value) ? value.slice(0, 80).map((item) => clean(item)).filter(Boolean) : [];
}

function cleanCourse(value) {
  if (!value || !cleanText(value.title) || !Object.hasOwn(dayLabels, value.day)) return null;
  return {
    id: crypto.randomUUID(),
    code: cleanText(value.code, 40),
    title: cleanText(value.title, 300),
    professor: cleanText(value.professor),
    room: cleanText(value.room),
    roomCode: cleanText(value.roomCode, 40),
    type: cleanText(value.type, 20),
    group: cleanText(value.group, 40),
    programme: cleanText(value.programme, 120),
    day: value.day,
    start: cleanTime(value.start),
    end: cleanTime(value.end),
    dates: cleanList(value.dates, cleanDate),
    startDate: cleanDate(value.startDate),
    interval: value.interval === 2 ? 2 : 1,
    datesPending: value.datesPending === true,
    suggested: value.suggested === true,
    selected: value.selected === true,
  };
}

function cleanExam(value) {
  const date = cleanDate(value?.date);
  if (!value || !cleanText(value.title) || !date) return null;
  return {
    id: crypto.randomUUID(),
    title: cleanText(value.title, 300),
    codes: cleanList(value.codes, (code) => cleanText(code, 40)),
    programmes: cleanList(value.programmes, (name) => cleanText(name, 120)),
    date,
    start: cleanTime(value.start),
    end: cleanTime(value.end),
    type: cleanText(value.type),
    professor: cleanText(value.professor),
    room: cleanText(value.room),
    roomCode: cleanText(value.roomCode, 40),
    selected: value.selected === true,
  };
}

function cleanState(value) {
  if (!value || typeof value !== "object") return null;
  const list = (items, clean) => (Array.isArray(items) ? items.slice(0, MAX_ENTRIES).map(clean).filter(Boolean) : []);
  return {
    courses: list(value.courses, cleanCourse),
    exams: list(value.exams, cleanExam),
    semester: /^(summer|winter)-20\d{2}$/.test(value.semester) ? value.semester : "",
    start: cleanDate(value.start),
    end: cleanDate(value.end),
    role: value.role === "professor" ? "professor" : "student",
    reminder: [0, 10, 15, 30, 60].includes(value.reminder) ? value.reminder : 0,
    studentName: cleanText(value.studentName),
    programmeName: cleanText(value.programmeName),
    professorName: cleanText(value.professorName),
  };
}

function readSavedState() {
  try {
    return cleanState(JSON.parse(localStorage.getItem(STORAGE_KEY)));
  } catch {
    return null;
  }
}

// Storage can be full or switched off. The app still works without it.
function writeSavedState(state) {
  try {
    if (state) localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    else localStorage.removeItem(STORAGE_KEY);
    return true;
  } catch {
    return false;
  }
}

async function pipeBytes(bytes, stream) {
  return new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(stream)).arrayBuffer());
}

// The timetable travels after the # in the link, which browsers never send to a server.
async function encodeShare(state) {
  const bytes = await pipeBytes(new TextEncoder().encode(JSON.stringify(state)), new CompressionStream("deflate-raw"));
  return btoa(Array.from(bytes, (byte) => String.fromCharCode(byte)).join(""))
    .replaceAll("+", "-")
    .replaceAll("/", "_")
    .replace(/=+$/, "");
}

async function decodeShare(text) {
  if (text.length > 30000) return null;
  try {
    const bytes = Uint8Array.from(atob(text.replaceAll("-", "+").replaceAll("_", "/")), (char) => char.charCodeAt(0));
    const state = cleanState(JSON.parse(new TextDecoder().decode(await pipeBytes(bytes, new DecompressionStream("deflate-raw")))));
    return state && (state.courses.length || state.exams.length) ? state : null;
  } catch {
    return null;
  }
}
