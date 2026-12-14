const dayLabels = {
  MO: "Monday",
  TU: "Tuesday",
  WE: "Wednesday",
  TH: "Thursday",
  FR: "Friday",
  SA: "Saturday",
};

const dayNameToCode = {
  Montag: "MO",
  Dienstag: "TU",
  Mittwoch: "WE",
  Donnerstag: "TH",
  Freitag: "FR",
  Samstag: "SA",
  Sonnabend: "SA",
  Monday: "MO",
  Tuesday: "TU",
  Wednesday: "WE",
  Thursday: "TH",
  Friday: "FR",
  Saturday: "SA",
};

let semesterPlanText = "";
let currentSearch = "";
let activeTourIndex = 0;

let courses = [];
let role = "student";
let semester = getSemester(semesterIdForDate(toLocalIsoDate(new Date())));
let activeView = "week";
let activeWeek = "";
let exams = [];
let examSearch = "";
// Messages are functions, so they follow a change of language.
let statusMessage = null;
let importMessage = null;
let examMessage = null;

// Android phones are guided to Google Calendar only.
const isAndroid = /Android/i.test(navigator.userAgent);

// Class times are always German time, wherever the calendar is opened.
const berlinTimeZone = [
  "BEGIN:VTIMEZONE",
  "TZID:Europe/Berlin",
  "BEGIN:DAYLIGHT",
  "TZOFFSETFROM:+0100",
  "TZOFFSETTO:+0200",
  "TZNAME:CEST",
  "DTSTART:19700329T020000",
  "RRULE:FREQ=YEARLY;BYMONTH=3;BYDAY=-1SU",
  "END:DAYLIGHT",
  "BEGIN:STANDARD",
  "TZOFFSETFROM:+0200",
  "TZOFFSETTO:+0100",
  "TZNAME:CET",
  "DTSTART:19701025T030000",
  "RRULE:FREQ=YEARLY;BYMONTH=10;BYDAY=-1SU",
  "END:STANDARD",
  "END:VTIMEZONE",
];

const sampleTimetableText = `Information Engineering and Computer Sciences Sample

Monday
08:15-11:30
9511 System Simulation
L
Prof. Dr. Zimmer
PC-Pool 2
02 01 520

Monday
12:15-15:30
9532 Mobile and Internet Computing
L
Prof. Dr. Boek
Cloud Resilience Lab
03 02 110

Tuesday
12:15-15:30
9515 Artificial Intelligence and its Application
L
Prof. Dr. Ressel
Seminarraum 6
03 02 135

Wednesday
08:15-11:30
9534 Privacy in Distributed Systems
L
Prof. Dr. Grosse-Kampmann
Cloud Resilience Lab
03 02 110

Thursday
12:15-15:30
9512 Data Analysis & Information Engineering
L
Prof. Dr. Schwind
RAG
06 01 120

Thursday
12:15-15:30
9538 Advanced Software Engineering
L
Prof. Dr. Example
PC-Pool 1
02 01 510`;

const tourSteps = [
  {
    target: () => el.uploadZone,
    title: "Add the lecture timetable",
    body: "Choose the official timetable PDF from your faculty. The app reads the courses, times, rooms and professors from it.",
  },
  {
    target: () => el.semesterCard,
    title: "Check the semester",
    body: "Every class stops at the end of the semester. HSRW lecture dates and breaks are already filled in.",
  },
  {
    target: () => el.courseList,
    title: "Pick your courses",
    body: "Tick the courses you need. Professors can enter their surname above to select all their teaching at once.",
  },
  {
    target: () => el.weekView,
    title: "Look through the weeks",
    body: "Move from week to week to see block courses, breaks and late starts on their real dates.",
  },
  {
    target: () => el.icsButton,
    title: "Add it to your calendar",
    body: isAndroid
      ? "Download the calendar file and import it into Google Calendar. The steps are at the bottom of the page."
      : "Download the calendar file and open it in Apple Calendar, Google Calendar or Outlook.",
  },
];

const el = {
  phoneButton: document.querySelector("#phoneButton"),
  phoneDialog: document.querySelector("#phoneDialog"),
  phoneText: document.querySelector("#phoneText"),
  phoneCode: document.querySelector("#phoneCode"),
  languageButton: document.querySelector("#languageButton"),
  resetButton: document.querySelector("#resetButton"),
  examsSection: document.querySelector("#examsSection"),
  examFile: document.querySelector("#examFile"),
  examSummary: document.querySelector("#examSummary"),
  examTools: document.querySelector("#examTools"),
  examSearch: document.querySelector("#examSearch"),
  examFilter: document.querySelector("#examFilter"),
  examList: document.querySelector("#examList"),
  shareButton: document.querySelector("#shareButton"),
  shareDialog: document.querySelector("#shareDialog"),
  shareText: document.querySelector("#shareText"),
  reminderSelect: document.querySelector("#reminderSelect"),
  googleButton: document.querySelector("#googleButton"),
  googleDialog: document.querySelector("#googleDialog"),
  googleReplace: document.querySelector("#googleReplace"),
  googleStatus: document.querySelector("#googleStatus"),
  googleCancel: document.querySelector("#googleCancel"),
  googleContinue: document.querySelector("#googleContinue"),
  uploadZone: document.querySelector("label[for='sourceFile']"),
  sourceFile: document.querySelector("#sourceFile"),
  fileStatus: document.querySelector("#fileStatus"),
  semesterPlanFile: document.querySelector("#semesterPlanFile"),
  semesterPlanStatus: document.querySelector("#semesterPlanStatus"),
  rawText: document.querySelector("#rawText"),
  parseTextButton: document.querySelector("#parseTextButton"),
  sampleButton: document.querySelector("#sampleButton"),
  importSummary: document.querySelector("#importSummary"),
  studentName: document.querySelector("#studentName"),
  programmeName: document.querySelector("#programmeName"),
  programmeLabel: document.querySelector("#programmeLabel"),
  semesterStart: document.querySelector("#semesterStart"),
  semesterEnd: document.querySelector("#semesterEnd"),
  semesterCard: document.querySelector("#semesterCard"),
  semesterSelect: document.querySelector("#semesterSelect"),
  semesterProgress: document.querySelector("#semesterProgress"),
  semesterSpan: document.querySelector("#semesterSpan"),
  periodControl: document.querySelector("#periodControl"),
  periodNote: document.querySelector("#periodNote"),
  keyDates: document.querySelector("#keyDates"),
  datesSource: document.querySelector("#datesSource"),
  datesChecked: document.querySelector("#datesChecked"),
  introText: document.querySelector("#introText"),
  professorTools: document.querySelector("#professorTools"),
  professorName: document.querySelector("#professorName"),
  professorList: document.querySelector("#professorList"),
  findTeachingButton: document.querySelector("#findTeachingButton"),
  planDetails: document.querySelector("#planDetails"),
  manualForm: document.querySelector("#manualForm"),
  manualTitle: document.querySelector("#manualTitle"),
  manualProfessor: document.querySelector("#manualProfessor"),
  manualRoom: document.querySelector("#manualRoom"),
  manualDay: document.querySelector("#manualDay"),
  manualStart: document.querySelector("#manualStart"),
  manualEnd: document.querySelector("#manualEnd"),
  courseList: document.querySelector("#courseList"),
  conflictPanel: document.querySelector("#conflictPanel"),
  courseSearch: document.querySelector("#courseSearch"),
  groupFilter: document.querySelector("#groupFilter"),
  courseStats: document.querySelector("#courseStats"),
  weekView: document.querySelector("#weekView"),
  weekTitle: document.querySelector("#weekTitle"),
  weekSubtitle: document.querySelector("#weekSubtitle"),
  weekGrid: document.querySelector("#weekGrid"),
  previousWeek: document.querySelector("#previousWeek"),
  nextWeek: document.querySelector("#nextWeek"),
  printArea: document.querySelector("#printArea"),
  printTitle: document.querySelector("#printTitle"),
  printSubtitle: document.querySelector("#printSubtitle"),
  printDates: document.querySelector("#printDates"),
  calendarHelp: document.querySelector("#calendarHelp"),
  calendarGrid: document.querySelector("#calendarGrid"),
  agendaList: document.querySelector("#agendaList"),
  actionBar: document.querySelector("#actionBar"),
  actionStatus: document.querySelector("#actionStatus"),
  printButton: document.querySelector("#printButton"),
  icsButton: document.querySelector("#icsButton"),
  selectAllButton: document.querySelector("#selectAllButton"),
  clearSelectionButton: document.querySelector("#clearSelectionButton"),
  tourLauncher: document.querySelector("#tourLauncher"),
  tourOverlay: document.querySelector("#tourOverlay"),
  tourCard: document.querySelector("#tourCard"),
  tourProgress: document.querySelector("#tourProgress"),
  tourTitle: document.querySelector("#tourTitle"),
  tourBody: document.querySelector("#tourBody"),
  tourNextButton: document.querySelector("#tourNextButton"),
  tourBackButton: document.querySelector("#tourBackButton"),
  tourSkipButton: document.querySelector("#tourSkipButton"),
};

function render() {
  const conflicts = getConflicts(getPlannedItems());
  el.importSummary.textContent = importMessage ? importMessage() : "";
  el.resetButton.hidden = !courses.length && !exams.length;
  renderSemester();
  renderStats(conflicts);
  renderCourseList(conflicts);
  renderExams(conflicts);
  renderSchedule(conflicts);
  saveState();
}

function getState() {
  return {
    courses,
    exams,
    semester: semester.id,
    start: el.semesterStart.value,
    end: el.semesterEnd.value,
    role,
    reminder: Number(el.reminderSelect.value),
    studentName: el.studentName.value,
    programmeName: el.programmeName.value,
    professorName: el.professorName.value,
  };
}

function saveState() {
  writeSavedState(courses.length || exams.length ? getState() : null);
}

function applyState(state) {
  courses = state.courses;
  exams = state.exams;
  if (state.semester) setSemester(state.semester);
  if (state.start && state.end) {
    const range = clampWindow(semester, state.start, state.end);
    el.semesterStart.value = range.start;
    el.semesterEnd.value = range.end;
  }
  fillChoices();
  fillExamFilter();
}

function semesterLabel(value = semester) {
  return t(value.season === "winter" ? "Winter Semester {year}" : "Summer Semester {year}", { year: value.yearLabel });
}

// Selected exams join the week view, clash check and calendar as one-day entries.
function getPlannedItems() {
  return [...getSelectedCourses(), ...getSelectedExams().map(examToItem)];
}

function getSelectedExams() {
  return exams.filter((exam) => exam.selected).sort((a, b) => `${a.date}${a.start}`.localeCompare(`${b.date}${b.start}`));
}

function examToItem(exam) {
  return {
    ...exam,
    code: "",
    title: t("Exam: {title}", { title: exam.title }),
    day: weekdayCodes[parseIsoDate(exam.date).getDay()],
    dates: [exam.date],
    isExam: true,
  };
}

function describeItems(courseCount, examCount) {
  return [
    courseCount || !examCount ? plural(courseCount, "1 course", "{count} courses") : "",
    examCount ? plural(examCount, "1 exam", "{count} exams") : "",
  ].filter(Boolean).join(", ");
}

function renderSchedule(conflicts = getConflicts(getPlannedItems())) {
  renderConflicts(conflicts);
  renderWeek();
  renderTimetable();
  renderHeader();
}

function getRange() {
  return clampWindow(semester, el.semesterStart.value, el.semesterEnd.value);
}

function setSemester(id) {
  semester = getSemester(id);
  const [start, end] = semester.lectures || [semester.start, semester.end];
  [el.semesterStart, el.semesterEnd].forEach((input) => {
    input.min = semester.start;
    input.max = semester.end;
  });
  el.semesterStart.value = start;
  el.semesterEnd.value = end;
  activeWeek = "";
}

function renderSemester() {
  const currentId = semesterIdForDate(toLocalIsoDate(new Date()));
  const nextId = nextSemesterId(currentId);
  const ids = [previousSemesterId(currentId), currentId, nextId, nextSemesterId(nextId)];
  if (!ids.includes(semester.id)) ids.push(semester.id);
  ids.sort((a, b) => getSemester(a).start.localeCompare(getSemester(b).start));
  el.semesterSelect.innerHTML = ids
    .map((id) => `<option value="${id}" ${id === semester.id ? "selected" : ""}>${semesterLabel(getSemester(id))}</option>`)
    .join("");

  const today = toLocalIsoDate(new Date());
  const length = parseIsoDate(semester.end) - parseIsoDate(semester.start);
  const done = Math.min(1, Math.max(0, (parseIsoDate(today) - parseIsoDate(semester.start)) / length));
  el.semesterProgress.style.width = `${done * 100}%`;
  const total = weeksBetween(semester.start, semester.end) + 1;
  const state = today < semester.start
    ? t("not started yet")
    : today > semester.end
      ? t("finished")
      : t("week {week} of {total}", { week: weeksBetween(semester.start, today) + 1, total });
  el.semesterSpan.textContent = `${t("{start} to {end}", { start: formatDate(semester.start), end: formatDate(semester.end) })}, ${state}`;

  const range = getRange();
  el.periodControl.hidden = !semester.lectures;
  const periods = { lectures: semester.lectures, semester: [semester.start, semester.end] };
  el.periodControl.querySelectorAll("button").forEach((button) => {
    const period = periods[button.dataset.period];
    button.setAttribute("aria-pressed", String(Boolean(period) && period[0] === range.start && period[1] === range.end));
  });
  el.periodNote.textContent = semester.lectures
    ? t("Weekly classes repeat between these days and skip lecture-free days.")
    : t("The lecture period for this semester is not stored here, so classes fill the whole semester. Check the official dates and adjust the days above.");

  const rows = semester.breaks
    .filter(([start, end]) => end >= range.start && start <= range.end)
    .map(([start, end]) => [t("No lectures"), formatDateSpan(start < range.start ? range.start : start, end > range.end ? range.end : end)]);
  if (role === "student") rows.push([t("Re-register for next semester by"), formatDate(semester.reRegistration)]);
  el.keyDates.innerHTML = rows.map(([label, value]) => `<div><dt>${label}</dt><dd>${value}</dd></div>`).join("");
}

function renderHeader() {
  const range = getRange();
  el.printTitle.textContent = el.studentName.value.trim() || t("Personal timetable");
  el.printSubtitle.textContent = [el.programmeName.value.trim(), semesterLabel()].filter(Boolean).join(", ");
  el.printDates.textContent = t("{start} to {end}", { start: formatDate(range.start), end: formatDate(range.end) });
}

function renderCourseList(conflicts) {
  if (!courses.length) {
    el.courseList.innerHTML = `<p class="empty">${t("Your courses appear here after you add a timetable.")}</p>`;
    return;
  }
  const visibleCourses = courses.filter(isVisible);
  if (!visibleCourses.length) {
    el.courseList.innerHTML = `<p class="empty">${t("No courses match. Try a different search.")}</p>`;
    return;
  }
  const clashing = new Set(conflicts.flatMap((conflict) => [conflict.first.id, conflict.second.id]));
  el.courseList.innerHTML = Object.entries(dayLabels).map(([dayCode, label]) => {
    const dayCourses = visibleCourses
      .filter((course) => course.day === dayCode)
      .sort((a, b) => a.start.localeCompare(b.start));
    if (!dayCourses.length) return "";
    return `
      <section class="day-group">
        <h3>${t(label)}</h3>
        <div class="day-courses">${dayCourses.map((course) => renderCourseCard(course, clashing.has(course.id))).join("")}</div>
      </section>
    `;
  }).join("");
}

function renderCourseCard(course, hasConflict) {
  const details = [course.professor, formatLocation(course)].filter(Boolean).join(", ");
  const schedule = describeSchedule(course);
  return `
    <article class="course-card ${course.selected ? "selected" : ""}">
      <label class="course-toggle">
        <input type="checkbox" ${course.selected ? "checked" : ""} data-course="${course.id}">
        <span>
          <strong>${escapeHtml(course.title)}</strong>
          <span>${escapeHtml([`${course.start}\u2013${course.end}`, course.type, course.code].filter(Boolean).join(" · "))}</span>
          ${details ? `<span>${escapeHtml(details)}</span>` : ""}
          ${schedule ? `<span>${escapeHtml(schedule)}</span>` : ""}
        </span>
      </label>
      <div class="course-foot">
        ${hasConflict ? `<span class="badge clash">${t("Time clash")}</span>` : ""}
        ${course.suggested ? `<span class="badge">${t("In your study plan")}</span>` : ""}
        <button class="text-button" type="button" data-edit="${course.id}" aria-label="${escapeHtml(t(course.editing ? "Finish editing {title}" : "Edit {title}", { title: course.title }))}">${t(course.editing ? "Done" : "Edit")}</button>
        <button class="text-button" type="button" data-remove="${course.id}" aria-label="${escapeHtml(t("Remove {title}", { title: course.title }))}">${t("Remove")}</button>
      </div>
      ${course.editing ? renderCourseEditor(course) : ""}
    </article>
  `;
}

function describeSchedule(course) {
  if (course.dates?.length) return t("Only on {dates}", { dates: course.dates.map(formatShortDate).join(", ") });
  if (course.datesPending) return t("Block course, dates not announced");
  const date = course.startDate ? formatShortDate(course.startDate) : "";
  if (course.interval === 2) return date ? t("Every two weeks from {date}", { date }) : t("Every two weeks, check the first date");
  return date ? t("From {date}", { date }) : "";
}

function renderCourseEditor(course) {
  const field = (name, label, type, wide) => `
    <label class="${wide ? "wide" : ""}">${t(label)}
      <input data-edit-field="${name}" data-id="${course.id}" type="${type}" value="${escapeHtml(course[name])}">
    </label>`;
  return `
    <div class="course-editor">
      ${field("title", "Course name", "text", true)}
      ${field("professor", "Lecturer", "text")}
      ${field("room", "Room", "text")}
      ${field("start", "Starts", "time")}
      ${field("end", "Ends", "time")}
      <label>${t("Day")}
        <select data-edit-field="day" data-id="${course.id}">
          ${Object.entries(dayLabels).map(([value, label]) => `<option value="${value}" ${course.day === value ? "selected" : ""}>${t(label)}</option>`).join("")}
        </select>
      </label>
      ${course.dates?.length ? "" : `
        ${field("startDate", "First class (optional)", "date")}
        <label class="wide">${t("Repeats")}
          <select data-edit-field="interval" data-id="${course.id}">
            <option value="1" ${course.interval === 2 ? "" : "selected"}>${t("Every week")}</option>
            <option value="2" ${course.interval === 2 ? "selected" : ""}>${t("Every two weeks")}</option>
          </select>
        </label>`}
    </div>
  `;
}

function renderStats(conflicts = getConflicts(getPlannedItems())) {
  const selected = getSelectedCourses().length;
  const examCount = getSelectedExams().length;
  const planned = selected + examCount;
  const total = courses.length;
  el.courseStats.textContent = total ? t("{selected} of {total} selected", { selected, total }) : t("No timetable loaded yet.");
  el.actionBar.hidden = !total && !exams.length && !document.body.classList.contains("tour-open");
  [el.icsButton, el.googleButton, el.printButton, el.shareButton].forEach((button) => { button.disabled = !planned; });
  const items = [
    describeItems(selected, examCount),
    conflicts.length ? plural(conflicts.length, "1 time clash", "{count} time clashes") : "",
  ].filter(Boolean).join(", ");
  el.actionStatus.textContent = statusMessage ? statusMessage() : planned
    ? t("{items}. Last class by {date}.", { items, date: formatDate(getRange().end) })
    : t("Select courses to build your calendar.");
}

function matchesExamSearch(exam) {
  const text = normalizeForMatch([exam.title, ...exam.codes, exam.professor, exam.room, exam.roomCode].join(" "));
  return text.includes(examSearch);
}

function renderExams(conflicts = getConflicts(getPlannedItems())) {
  const outside = exams.some((exam) => exam.selected && (exam.date < semester.start || exam.date > semester.end));
  el.examSummary.textContent = [
    examMessage ? examMessage() : "",
    outside ? t("Some exams are outside the {semester}. Check that this is the right exam plan.", { semester: semesterLabel() }) : "",
  ].filter(Boolean).join(" ");
  el.examTools.hidden = !exams.length;
  if (!exams.length) return;
  const filter = el.examFilter.value;
  // A search always looks through the whole plan.
  const visible = exams
    .filter((exam) => examSearch
      ? matchesExamSearch(exam) && (filter === "mine" || filter === "all" || exam.programmes.includes(filter))
      : filter === "all" || (filter === "mine" ? exam.selected : exam.programmes.includes(filter)))
    .sort((a, b) => `${a.date}${a.start}`.localeCompare(`${b.date}${b.start}`));
  if (!visible.length) {
    el.examList.innerHTML = `<p class="empty wide">${examSearch ? t("No exams match. Try a different search.") : t("No exams selected yet. Search, or choose a programme.")}</p>`;
    return;
  }
  const clashing = new Set(conflicts.flatMap((conflict) => [conflict.first.id, conflict.second.id]));
  el.examList.innerHTML = visible.map((exam) => `
    <article class="course-card ${exam.selected ? "selected" : ""}">
      <label class="course-toggle">
        <input type="checkbox" ${exam.selected ? "checked" : ""} data-exam="${exam.id}">
        <span>
          <strong>${escapeHtml(exam.title)}</strong>
          <span>${formatDate(exam.date)}, ${exam.start}\u2013${exam.end}</span>
          <span>${escapeHtml([exam.professor, formatLocation(exam)].filter(Boolean).join(", "))}</span>
          <span>${escapeHtml([exam.type, exam.codes.join(", ")].filter(Boolean).join(" · "))}</span>
          ${clashing.has(exam.id) ? `<span><b class="badge clash">${t("Time clash")}</b></span>` : ""}
        </span>
      </label>
    </article>
  `).join("");
}

function fillExamFilter() {
  const current = el.examFilter.value;
  const programmes = [...new Set(exams.flatMap((exam) => exam.programmes))].sort();
  el.examFilter.innerHTML = `
    <option value="mine">${t("My exams")}</option>
    <option value="all">${t("All programmes")}</option>
    ${programmes.map((name) => `<option value="${escapeHtml(name)}">${escapeHtml(name)}</option>`).join("")}`;
  el.examFilter.value = current === "all" || programmes.includes(current) ? current : "mine";
}

async function handleExamUpload(file) {
  examMessage = () => t("Reading {name}...", { name: file.name });
  renderExams();
  try {
    const { exams: found, skipped } = parseExamLayout(await extractPdfPages(file));
    if (!found.length) {
      examMessage = () => t("No exams found. This needs the HSRW exam plan PDF.");
      renderExams();
      return;
    }
    exams = found;
    const count = selectMatchingExams();
    fillExamFilter();
    examMessage = () => [
      t("{count} exams found.", { count: found.length }),
      count ? t("{count} match your courses and are selected. Check them against the official plan.", { count }) : t("None match your selected courses. Search for yours below."),
      skipped.length ? t("Left out because no end time is given: {titles}.", { titles: skipped.join("; ") }) : "",
    ].filter(Boolean).join(" ");
    statusMessage = null;
    render();
  } catch (error) {
    console.error(error);
    examMessage = () => t("This exam plan could not be read.");
    renderExams();
  }
}

// Same module number or same name as a selected course. Equal names also exist in
// other programmes, so the student's own programme is used when the plan lists it.
function selectMatchingExams() {
  const selected = getSelectedCourses();
  // "Computer Sciences" in the timetable is "Computer Science" in the exam plan.
  const simplify = (name) => normalizeForMatch(name).replace(/s\b/g, "");
  const titleOf = (title) => normalizeForMatch(title.replace(/\((?:part|teil)\b.*?\)/gi, ""));
  const listed = new Set(exams.flatMap((exam) => exam.programmes.map(simplify)));
  exams.forEach((exam) => {
    const programmes = exam.programmes.map(simplify);
    exam.selected = selected.some((course) => {
      const programme = simplify(course.programme || "");
      if (listed.has(programme) && !programmes.includes(programme)) return false;
      return exam.codes.includes(course.code) || titleOf(course.title) === titleOf(exam.title);
    });
  });
  return getSelectedExams().length;
}

function renderConflicts(conflicts) {
  el.conflictPanel.innerHTML = conflicts.length ? `
    <h3>${t("Some entries overlap")}</h3>
    <ul>
      ${conflicts.map((conflict) => `
        <li>${t(dayLabels[conflict.day])} ${conflict.start}\u2013${conflict.end}: ${escapeHtml(t("{first} and {second}", { first: conflict.first.title, second: conflict.second.title }))}${conflict.dates.length <= 3 ? ` (${conflict.dates.map(formatShortDate).join(", ")})` : ""}</li>
      `).join("")}
    </ul>
  ` : "";
}

function getHueClasses(selected) {
  const titles = [...new Set(selected.map((course) => course.title))];
  return new Map(titles.map((title, index) => [title, `hue-${index % 7}`]));
}

function hasValidTimes(course) {
  return Boolean(parseTime(course.start) && parseTime(course.end) && course.start < course.end);
}

// Places overlapping classes side by side.
function assignLanes(events) {
  const placed = [];
  let cluster = [];
  let clusterEnd = 0;
  const finish = () => {
    const lanes = Math.max(0, ...cluster.map((event) => event.lane + 1));
    cluster.forEach((event) => placed.push({ ...event, lanes }));
    cluster = [];
  };
  events
    .map((course) => ({ course, from: timeToMinutes(course.start), to: timeToMinutes(course.end) }))
    .sort((a, b) => a.from - b.from || b.to - a.to)
    .forEach((event) => {
      if (cluster.length && event.from >= clusterEnd) finish();
      if (!cluster.length) clusterEnd = 0;
      let lane = 0;
      while (cluster.some((other) => other.lane === lane && other.to > event.from)) lane += 1;
      cluster.push({ ...event, lane });
      clusterEnd = Math.max(clusterEnd, event.to);
    });
  finish();
  return placed;
}

function renderWeek() {
  const range = getRange();
  const today = toLocalIsoDate(new Date());
  const selected = getPlannedItems().filter(hasValidTimes);
  const schedule = selected.map((course) => ({ course, dates: getOccurrences(course, range) }));
  const allDates = schedule.flatMap((item) => item.dates).sort();
  const firstDate = allDates[0] && allDates[0] < range.start ? allDates[0] : range.start;
  const lastDate = allDates.length && allDates[allDates.length - 1] > range.end ? allDates[allDates.length - 1] : range.end;
  const firstWeek = getMonday(firstDate);
  const lastWeek = getMonday(lastDate);
  if (!activeWeek) activeWeek = today >= firstWeek && today <= range.end ? getMonday(today) : getMonday(range.start);
  if (activeWeek < firstWeek) activeWeek = firstWeek;
  if (activeWeek > lastWeek) activeWeek = lastWeek;

  el.previousWeek.disabled = activeWeek === firstWeek;
  el.nextWeek.disabled = activeWeek === lastWeek;
  const showSaturday = selected.some((course) => course.day === "SA");
  const dayCodes = Object.keys(dayLabels).slice(0, showSaturday ? 6 : 5);
  const dates = dayCodes.map((_, index) => addDays(activeWeek, index));
  el.weekTitle.textContent = formatDateSpan(dates[0], dates[dates.length - 1]);

  const days = dates.map((date) => ({
    date,
    free: date < range.start || date > range.end ? "Outside lectures" : isInBreak(date, semester.breaks) ? "No lectures" : "",
    events: assignLanes(schedule.filter((item) => item.dates.includes(date)).map((item) => item.course)),
  }));
  const count = days.reduce((sum, day) => sum + day.events.length, 0);
  const week = t("Week {week} of {total}", { week: weeksBetween(firstWeek, activeWeek) + 1, total: weeksBetween(firstWeek, lastWeek) + 1 });
  el.weekSubtitle.textContent = selected.length
    ? `${week}, ${count ? plural(count, "1 entry", "{count} entries") : t("nothing planned")}`
    : t("{week}. Select courses to fill it.", { week });

  const firstHour = Math.min(8, ...selected.map((course) => Math.floor(timeToMinutes(course.start) / 60)));
  const lastHour = Math.max(18, ...selected.map((course) => Math.ceil(timeToMinutes(course.end) / 60)));
  const hours = lastHour - firstHour;
  const hues = getHueClasses(selected);
  const emptyClass = (day) => (day.events.length || day.free === "No lectures" ? "" : "no-classes");

  el.weekGrid.innerHTML = `
    <div class="week" style="--days:${days.length};--hours:${hours}">
      <span class="week-corner"></span>
      <div class="week-hours">
        ${Array.from({ length: hours - 1 }, (_, index) => `<span style="--row:${index + 1}">${String(firstHour + index + 1).padStart(2, "0")}:00</span>`).join("")}
      </div>
      ${days.map((day, index) => `
        <div class="week-day-name ${emptyClass(day)} ${day.date === today ? "today" : ""}" style="grid-column:${index + 2};grid-row:1">${t(dayLabels[dayCodes[index]])} <b>${Number(day.date.slice(8))}</b></div>
        <div class="week-column ${emptyClass(day)} ${day.free ? "free" : ""}" style="grid-column:${index + 2};grid-row:2">
          ${day.free && !day.events.length ? `<span class="free-label">${t(day.free)}</span>` : ""}
          ${day.events.map((event) => `
            <article class="week-event ${event.course.isExam ? "exam" : hues.get(event.course.title)} ${event.lanes > 2 ? "narrow" : ""}" title="${escapeHtml(`${event.course.title}, ${event.course.start}\u2013${event.course.end}, ${formatLocation(event.course)}`)}" style="--top:${event.from / 60 - firstHour};--length:${(event.to - event.from) / 60};--lane:${event.lane};--lanes:${event.lanes}">
              <strong>${escapeHtml(event.course.title)}</strong>
              <span>${event.course.start}\u2013${event.course.end}</span>
              <span>${escapeHtml(formatLocation(event.course))}</span>
              ${role === "student" ? `<span>${escapeHtml(event.course.professor)}</span>` : ""}
            </article>
          `).join("")}
        </div>
      `).join("")}
    </div>
  `;
}

function renderTimetable() {
  const selected = getSelectedCourses();
  renderBlockDetails(selected);
  if (!selected.length) {
    el.calendarGrid.innerHTML = `<p class="note">${t("Select courses to build your timetable.")}</p>`;
    return;
  }
  const hues = getHueClasses(selected);
  const days = Object.entries(dayLabels).filter(([code]) => code !== "SA" || selected.some((course) => course.day === "SA"));
  el.calendarGrid.innerHTML = `
    <table class="timetable-table">
      <thead>
        <tr>
          <th>${t("Time")}</th>
          ${days.map(([, label]) => `<th>${t(label)}</th>`).join("")}
        </tr>
      </thead>
      <tbody>
        ${getTimeSlots(selected).map((slot) => `
          <tr>
            <th class="time-cell">${slot.start}\u2013${slot.end}</th>
            ${days.map(([dayCode]) => {
              const coursesInCell = selected
                .filter((course) => course.day === dayCode && course.start === slot.start && course.end === slot.end)
                .sort((a, b) => a.title.localeCompare(b.title));
              return `<td>${coursesInCell.map((course) => renderTableCourse(course, hues.get(course.title))).join("")}</td>`;
            }).join("")}
          </tr>
        `).join("")}
      </tbody>
    </table>
  `;
}

function getTimeSlots(selected) {
  const slots = selected
    .map((course) => ({ start: course.start, end: course.end }))
    .filter((slot) => slot.start && slot.end);
  const seen = new Set();
  return slots
    .filter((slot) => {
      const key = `${slot.start}-${slot.end}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .sort((a, b) => timeToMinutes(a.start) - timeToMinutes(b.start) || timeToMinutes(a.end) - timeToMinutes(b.end));
}

function renderTableCourse(course, hue) {
  const lines = [
    [course.type, role === "student" ? course.professor : ""].filter(Boolean).join(", "),
    formatLocation(course),
    course.dates?.length ? t("Selected dates only, see below") : describeSchedule(course),
  ].filter(Boolean);
  return `
    <article class="table-course ${hue}">
      <strong>${escapeHtml(course.title)}</strong>
      ${lines.map((line) => `<span>${escapeHtml(line)}</span>`).join("")}
    </article>
  `;
}

function renderBlockDetails(selected) {
  const blockCourses = selected.filter((course) => course.dates?.length);
  const outside = blockCourses.some((course) => course.dates.some((date) => date < semester.start || date > semester.end));
  const table = (heads, rows) => `
    <table class="block-table">
      <thead><tr>${heads.map((head) => `<th>${t(head)}</th>`).join("")}</tr></thead>
      <tbody>${rows.map((row) => `<tr>${row.map((cell) => `<td>${escapeHtml(cell)}</td>`).join("")}</tr>`).join("")}</tbody>
    </table>`;
  const blocks = blockCourses.length ? `
    <h3>${t("Block course dates")}</h3>
    ${outside ? `<p class="note">${t("Some dates are outside the {semester}. Check that the right semester is selected.", { semester: semesterLabel() })}</p>` : ""}
    ${table(["Course", "Dates", "Time", "Lecturer", "Room"], blockCourses.map((course) => [
      course.title, course.dates.map(formatDate).join(", "), `${course.start}\u2013${course.end}`, course.professor, formatLocation(course),
    ]))}` : "";
  const selectedExams = getSelectedExams();
  const examTable = selectedExams.length ? `
    <h3>${t("Exams")}</h3>
    ${table(["Exam", "Date", "Time", "Examiner", "Room", "Type"], selectedExams.map((exam) => [
      exam.title, formatDate(exam.date), `${exam.start}\u2013${exam.end}`, exam.professor, formatLocation(exam), exam.type,
    ]))}` : "";
  el.agendaList.innerHTML = blocks + examTable;
}

function getSelectedCourses() {
  return courses.filter((course) => course.selected);
}

function getConflicts(selected) {
  const range = getRange();
  const occurrences = new Map(selected.map((course) => [course.id, getOccurrences(course, range)]));
  const conflicts = [];
  selected.forEach((first, firstIndex) => {
    selected.slice(firstIndex + 1).forEach((second) => {
      if (!hasValidTimes(first) || !hasValidTimes(second)) return;
      const start = Math.max(timeToMinutes(first.start), timeToMinutes(second.start));
      const end = Math.min(timeToMinutes(first.end), timeToMinutes(second.end));
      if (start >= end) return;
      // Block courses only clash when they really meet on the same date.
      const dates = occurrences.get(first.id).filter((date) => occurrences.get(second.id).includes(date));
      if (!dates.length) return;
      conflicts.push({
        day: first.day,
        start: minutesToTime(start),
        end: minutesToTime(end),
        dates,
        first,
        second,
      });
    });
  });
  return conflicts;
}

function isVisible(course) {
  return matchesSearch(course) && (!el.groupFilter.value || course.group === el.groupFilter.value);
}

function matchesSearch(course) {
  if (!currentSearch) return true;
  const haystack = normalizeForMatch([
    course.code,
    course.title,
    course.professor,
    course.room,
    course.roomCode,
    dayLabels[course.day],
    t(dayLabels[course.day]),
  ].filter(Boolean).join(" "));
  return haystack.includes(currentSearch);
}

function addManualCourse(event) {
  event.preventDefault();
  if (el.manualEnd.value <= el.manualStart.value) {
    el.manualEnd.setCustomValidity(t("The end must be after the start."));
    el.manualEnd.reportValidity();
    return;
  }
  courses.push({
    id: crypto.randomUUID(),
    code: "",
    title: el.manualTitle.value.trim(),
    professor: el.manualProfessor.value.trim(),
    room: el.manualRoom.value.trim(),
    roomCode: "",
    type: "",
    day: el.manualDay.value,
    start: el.manualStart.value,
    end: el.manualEnd.value,
    dates: [],
    startDate: "",
    interval: 1,
    selected: true,
  });
  el.manualTitle.value = "";
  render();
}

const courseTypeStart = new RegExp(`^(${courseTypeSource})(?:\\s+(.*))?$`);
const courseTypeEnd = new RegExp(`^(.+?)\\s+(${courseTypeSource})$`);

function parseTimetableText(text) {
  const lines = prepareLines(text);
  const parsed = [];
  let currentDay = "";
  let index = 0;

  while (index < lines.length) {
    const line = lines[index];
    const dayCode = getDayCode(line);
    if (dayCode) {
      currentDay = dayCode;
      index += 1;
      continue;
    }

    const range = parseTimeRange(line);
    if (currentDay && range) {
      const collected = collectCourseDetails(lines, index + 1);
      const details = range.remainder ? [range.remainder, ...collected.details] : collected.details;
      const nextIndex = collected.nextIndex;
      const course = detailsToCourse(details, currentDay, range.start, range.end);
      if (course) parsed.push(course);
      index = nextIndex;
      continue;
    }

    const startTime = parseTime(line);
    if (currentDay && startTime && parseTime(lines[index + 1])) {
      const start = startTime;
      const end = parseTime(lines[index + 1]);
      index += 2;
      const details = [];
      while (
        index < lines.length &&
        !getDayCode(lines[index]) &&
        !parseTimeRange(lines[index]) &&
        !parseTime(lines[index])
      ) {
        details.push(lines[index]);
        index += 1;
      }
      const course = detailsToCourse(details, currentDay, start, end);
      if (course) parsed.push(course);
      continue;
    }

    if (currentDay && startTime) {
      const { details, nextIndex } = collectCourseDetails(lines, index + 1);
      const nextStart = parseTime(lines[nextIndex]) || "";
      const start = startTime;
      const end = nextStart && nextStart > start ? nextStart : addMinutes(start, 90);
      const course = detailsToCourse(details, currentDay, start, end);
      if (course) parsed.push(course);
      index = nextIndex;
      continue;
    }
    index += 1;
  }

  return dedupeCourses(parsed);
}

function detailsToCourse(details, day, start, end) {
  const cleanedDetails = details.map(cleanLine).filter((line) => line && !isNoiseLine(line));
  if (!cleanedDetails.length) return null;
  const normalizedDetails = moveTrailingCourseType(cleanedDetails);
  const modeIndex = normalizedDetails.findIndex((line) => courseTypeStart.test(line));
  const possibleTitleLines = getTitleLines(details, modeIndex);
  const blockIndex = possibleTitleLines.findIndex((line) => scheduleNotePattern.test(line));
  const titleLines = blockIndex > -1 ? possibleTitleLines.slice(0, blockIndex) : possibleTitleLines;
  const titleRaw = titleLines.join(" ").replace(/\s+/g, " ").trim();
  const codeMatch = titleRaw.match(/^(\d{4})\s*(.+)$/);
  const code = codeMatch ? codeMatch[1] : "";
  const title = codeMatch ? codeMatch[2] : titleRaw;
  if (!title) return null;
  const typeMatch = modeIndex > -1 ? normalizedDetails[modeIndex].match(courseTypeStart) : null;
  const type = typeMatch ? typeMatch[1] : "";
  const inlineAfterType = typeMatch?.[2] ? [typeMatch[2]] : [];
  const rest = modeIndex === 0
    ? normalizedDetails.slice(1 + titleLines.length)
    : modeIndex > 0
      ? [...inlineAfterType, ...normalizedDetails.slice(modeIndex + 1)]
      : normalizedDetails.slice(titleLines.length);
  const meta = extractCourseMeta(rest);

  return {
    id: crypto.randomUUID(),
    code,
    title,
    professor: meta.professor,
    room: meta.room,
    roomCode: meta.roomCode,
    type,
    day,
    start,
    end,
    ...parseSchedule(normalizedDetails.join(" ")),
    selected: false,
  };
}

function extractCourseMeta(rest) {
  let professor = "";
  let room = "";
  let roomCode = "";

  rest.forEach((line) => {
    if (!roomCode) {
      const roomCodeMatch = line.match(/\b\d{2}\s+\d{2}\s+\d{3}\b/);
      if (roomCodeMatch) roomCode = roomCodeMatch[0];
    }

    if (isProfessorLine(line) && !professor) {
      const split = splitProfessorAndRoom(line);
      professor = split.professor;
      if (!room && split.room) room = split.room;
      return;
    }

    if (!room && isLikelyRoomLine(line)) {
      room = line.replace(/\b\d{2}\s+\d{2}\s+\d{3}\b/g, "").trim();
    }
  });

  return { professor, room, roomCode };
}

function splitProfessorAndRoom(line) {
  const roomStart = line.search(/\b(tba|physik-raum|seminarraum|pc-pool|pool|lab|labor|raum|room|digital|online|rag)\b/i);
  if (roomStart === -1) return { professor: line, room: "" };
  return {
    professor: line.slice(0, roomStart).trim(),
    room: line.slice(roomStart).replace(/\b\d{2}\s+\d{2}\s+\d{3}\b/g, "").trim(),
  };
}

function isLikelyRoomLine(line) {
  return /\b(tba|physik-raum|seminarraum|pc-pool|pool|lab|labor|raum|room|digital|online|rag)\b/i.test(line) ||
    /\b\d{2}\s+\d{2}\s+\d{3}\b/.test(line);
}

function getTitleLines(details, modeIndex) {
  const cleanedDetails = moveTrailingCourseType(details.map(cleanLine).filter((line) => line && !isNoiseLine(line)));
  const titleSource = modeIndex === 0
    ? cleanedDetails.slice(1)
    : modeIndex > 0
      ? cleanedDetails.slice(0, modeIndex)
      : cleanedDetails;

  const titleLines = [];
  for (const line of titleSource) {
    if (isCourseMetadata(line)) break;
    titleLines.push(line);
  }
  return titleLines.length ? titleLines : titleSource.slice(0, 2);
}

function isCourseMetadata(line) {
  return isProfessorLine(line) ||
    /^\d{2}\s+\d{2}\s+\d{3}$/.test(line) ||
    scheduleNotePattern.test(line) ||
    /\b\d{2}\.\d{2}\.\d{2,4}\b/.test(line);
}

function prepareLines(text) {
  return text
    .replace(/\u00a0/g, " ")
    .split(/\r?\n/)
    .map(cleanLine)
    .flatMap(splitPackedLine)
    .map(cleanLine)
    .filter(Boolean);
}

function cleanLine(line = "") {
  let cleaned = String(line).replace(/\s+/g, " ").trim();
  cleaned = collapseSpacedLetterRuns(cleaned);
  cleaned = cleaned.replace(/\b([A-ZÄÖÜ])\s+([a-zäöüß]{2,})/g, "$1$2");
  cleaned = cleaned.replace(/\bD\s*r\s*\./g, "Dr.");
  cleaned = cleaned.replace(/\bP\s*r\s*o\s*f\s*\./g, "Prof.");
  cleaned = cleaned.replace(/(\d{4})(?=[A-Za-zÄÖÜäöüß])/g, "$1 ");
  cleaned = cleaned.replace(/([a-zäöüß])([A-ZÄÖÜ])/g, "$1 $2");
  cleaned = cleaned.replace(/([a-zäöüß])and(?=\s+[A-ZÄÖÜ])/g, "$1 and");
  return cleaned;
}

function collapseSpacedLetterRuns(line) {
  return line.replace(/(?:\b[A-Za-zÄÖÜäöüß]\b\s*){3,}/g, (match) => match.replace(/\s+/g, ""));
}

function splitPackedLine(line) {
  const timeRangePattern = /(\b\d{1,2}[:.]\d{2}\s*(?:-|–|—|to|bis)\s*\d{1,2}[:.]\d{2}\b)/i;
  const match = line.match(timeRangePattern);
  if (match && line !== match[0]) {
    return line.split(timeRangePattern).map((part) => part.trim()).filter(Boolean);
  }
  return [line];
}

function getDayCode(line = "") {
  const normalized = line.replace(/:$/, "").trim().toLowerCase();
  return Object.entries(dayNameToCode).find(([label]) => label.toLowerCase() === normalized)?.[1] || "";
}

function collectCourseDetails(lines, startIndex) {
  const details = [];
  let index = startIndex;
  while (
    index < lines.length &&
    !getDayCode(lines[index]) &&
    !parseTimeRange(lines[index]) &&
    !parseTime(lines[index])
  ) {
    details.push(lines[index]);
    index += 1;
  }
  return { details, nextIndex: index };
}

function isNoiseLine(line = "") {
  return /^(seite|page)\s+\d+/i.test(line) ||
    /^information engineering and computer sciences/i.test(line) ||
    /^\d{1,2}\.\s*semester$/i.test(line) ||
    /^semester$/i.test(line);
}

function isProfessorLine(line = "") {
  return /^(Prof\.|Professor|Mr\.|Ms\.|Mrs\.|Dr\.)/i.test(line);
}

function parseTimeRange(value = "") {
  const match = value.match(/\b(\d{1,2})[:.](\d{2})\s*(?:(?:-|–|—|to|bis)\s*)?(\d{1,2})[:.](\d{2})(.*)$/i);
  if (!match) return null;
  return {
    start: `${match[1].padStart(2, "0")}:${match[2]}`,
    end: `${match[3].padStart(2, "0")}:${match[4]}`,
    remainder: cleanLine(match[5] || ""),
  };
}

function moveTrailingCourseType(details) {
  return details.flatMap((line) => {
    const match = line.match(courseTypeEnd);
    if (!match) return [line];
    return [match[2], match[1]];
  });
}

function pdfItemsToLines(items) {
  const rows = [];
  items.forEach((item) => {
    const text = cleanLine(item.str);
    if (!text) return;
    const x = Math.round(item.transform[4]);
    const y = Math.round(item.transform[5]);
    const width = Number(item.width) || 0;
    const height = Number(item.height) || Math.abs(Number(item.transform?.[3])) || 10;
    let row = rows.find((candidate) => Math.abs(candidate.y - y) <= 3);
    if (!row) {
      row = { y, items: [] };
      rows.push(row);
    }
    row.items.push({ x, text, width, height });
  });
  return rows
    .sort((a, b) => b.y - a.y)
    .map((row) => pdfRowToLine(row.items))
    .join("\n");
}

function pdfRowToLine(items) {
  const sorted = items.sort((a, b) => a.x - b.x);
  let line = "";
  let previousRight = null;

  sorted.forEach((item) => {
    const gap = previousRight === null ? 0 : item.x - previousRight;
    const gapThreshold = Math.max(2.5, item.height * 0.28);
    const needsSpace = line && gap > gapThreshold && !/^\s/.test(item.text);
    line += `${needsSpace ? " " : ""}${item.text}`;
    previousRight = Math.max(previousRight ?? item.x, item.x + item.width);
  });

  return cleanLine(line);
}

function setImportSummary(message) {
  importMessage = message;
  el.importSummary.textContent = message ? message() : "";
}

async function handleFileUpload(file) {
  el.fileStatus.textContent = t("Reading {name}...", { name: file.name });
  setImportSummary(null);
  try {
    const { text, parsed } = await readTimetable(file);
    el.rawText.value = text;
    el.fileStatus.textContent = file.name;
    importCourses(parsed, text);
  } catch (error) {
    console.error(error);
    el.fileStatus.textContent = file.name;
    setImportSummary(() => t("This file could not be read. Open the PDF, copy its text, and use Paste text instead."));
  }
}

async function handleSemesterPlanUpload(file) {
  el.semesterPlanStatus.textContent = t("Reading {name}...", { name: file.name });
  try {
    semesterPlanText = (await readTimetable(file)).text;
    const matchCount = suggestCoursesFromPlan(semesterPlanText);
    el.semesterPlanStatus.textContent = matchCount
      ? t("{count} courses in the timetable match your study plan.", { count: matchCount })
      : t("Study plan added. No matching courses yet.");
    render();
  } catch (error) {
    console.error(error);
    el.semesterPlanStatus.textContent = t("This study plan could not be read. You can still pick courses yourself.");
  }
}

async function readTimetable(file) {
  if (file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf")) {
    const pages = await extractPdfPages(file);
    const text = pages.map(pdfItemsToLines).join("\n\n");
    const parsed = parsePdfLayout(pages);
    return { text, parsed: parsed.length ? parsed : parseTimetableText(text) };
  }
  const text = await file.text();
  return { text, parsed: parseTimetableText(text) };
}

async function extractPdfPages(file) {
  const pdfjsLib = await loadPdfJs();
  const buffer = await file.arrayBuffer();
  const pdf = await pdfjsLib.getDocument({ data: buffer }).promise;
  const pages = [];
  for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber += 1) {
    const page = await pdf.getPage(pageNumber);
    const content = await page.getTextContent();
    pages.push(content.items);
  }
  return pages;
}

async function loadPdfJs() {
  if (window.pdfjsLib) {
    window.pdfjsLib.GlobalWorkerOptions.workerSrc = new URL("assets/pdf.worker.min.js", window.location.href).href;
    return window.pdfjsLib;
  }

  throw new Error("PDF.js is not loaded. Check that assets/pdf.min.js is available on the hosted site.");
}

function importCourses(parsed, text) {
  if (!parsed.length) {
    setImportSummary(() => t("No courses found. The timetable needs weekdays and times."));
    return;
  }
  courses = dedupeCourses(parsed);
  statusMessage = null;
  const detectedId = detectSemesterId(text, courses.flatMap((course) => [...(course.dates || []), course.startDate].filter(Boolean)));
  if (detectedId) setSemester(detectedId);
  if (semesterPlanText) suggestCoursesFromPlan(semesterPlanText);
  fillChoices();
  const found = { count: courses.length, semester };
  setImportSummary(() => detectedId
    ? t("{count} courses found for the {semester}.", { count: found.count, semester: semesterLabel(found.semester) })
    : t("{count} courses found.", { count: found.count }));
  if (role === "professor" && el.professorName.value.trim()) selectTeaching();
  else render();
}

function fillChoices() {
  const professors = [...new Set(courses.map((course) => course.professor).filter(Boolean))].sort();
  el.professorList.innerHTML = professors.map((name) => `<option value="${escapeHtml(name)}"></option>`).join("");
  const groups = [...new Set(courses.map((course) => course.group).filter(Boolean))];
  el.groupFilter.hidden = groups.length < 2;
  el.groupFilter.innerHTML = `<option value="">${t("All study semesters")}</option>${groups.map((group) => `<option>${escapeHtml(group)}</option>`).join("")}`;
}

// Accepts "Hansen" as well as "Prof. Dr. Hansen".
function selectTeaching() {
  const wanted = normalizeForMatch(el.professorName.value)
    .split(" ")
    .filter((word) => word && !["prof", "professor", "dr", "mr", "ms", "mrs"].includes(word));
  if (!wanted.length) {
    el.professorName.focus();
    return;
  }
  if (!courses.length) {
    setImportSummary(() => t("Add the timetable first, then your teaching is selected."));
    return;
  }
  const teaches = (course) => {
    const words = normalizeForMatch(course.professor).split(" ");
    return wanted.every((word) => words.includes(word));
  };
  const count = courses.filter(teaches).length;
  if (!count) {
    setImportSummary(() => t("No courses found under that name. Check the spelling used in the timetable."));
    return;
  }
  statusMessage = null;
  courses = courses.map((course) => ({ ...course, selected: teaches(course) }));
  setImportSummary(() => t("{count} courses selected.", { count }));
  render();
}

function setRole(nextRole) {
  role = nextRole;
  const isProfessor = role === "professor";
  setPressed("role", role);
  el.introText.textContent = isProfessor
    ? t("Upload the HSRW lecture timetable, enter your surname, and add your teaching to your calendar.")
    : t("Upload the HSRW lecture timetable, pick your courses, and add them to your phone.");
  el.professorTools.hidden = !isProfessor;
  el.planDetails.hidden = isProfessor;
  el.programmeLabel.textContent = t(isProfessor ? "Faculty" : "Programme");
  render();
}

function setPressed(name, value) {
  document.querySelectorAll(`[data-${name}]`).forEach((button) => {
    button.setAttribute("aria-pressed", String(button.dataset[name] === value));
  });
}

function suggestCoursesFromPlan(text) {
  const normalizedPlan = normalizeForMatch(text);
  let count = 0;
  courses = courses.map((course) => {
    const courseName = normalizeForMatch(course.title);
    const courseCode = normalizeForMatch(course.code);
    const suggested = Boolean(
      (courseName && normalizedPlan.includes(courseName)) ||
      (courseCode && normalizedPlan.includes(courseCode))
    );
    if (suggested) count += 1;
    return { ...course, suggested };
  });
  return count;
}

function dedupeCourses(list) {
  const seen = new Set();
  return list.filter((course) => {
    const key = normalizeForMatch([course.code, course.title, course.day, course.start, course.end, course.professor, course.room].join(" "));
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

// Returns everything that can go into a calendar, or explains why nothing can.
function collectExport() {
  const range = getRange();
  const items = getPlannedItems();
  const ready = items.filter((item) => hasValidTimes(item) && getOccurrences(item, range).length);
  const examCount = ready.filter((item) => item.isExam).length;
  const skipped = items.length - ready.length;
  if (!ready.length) {
    statusMessage = () => t("Nothing selected has a date in this period.");
    renderStats();
    return null;
  }
  return { range, ready, describe: () => describeItems(ready.length - examCount, examCount), skipped };
}

function downloadIcs() {
  const data = collectExport();
  if (!data) return;
  const ics = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//HSRW Timetable Studio//Semester Planner//EN",
    "CALSCALE:GREGORIAN",
    `X-WR-CALNAME:${escapeIcs(`HSRW ${semesterLabel()}`)}`,
    ...berlinTimeZone,
    ...data.ready.flatMap((item) => courseToEvents(item, data.range)),
    "END:VCALENDAR",
    "",
  ].join("\r\n");
  downloadFile(`hsrw-${semester.id}.ics`, ics, "text/calendar;charset=utf-8");
  statusMessage = () => [
    t("Calendar downloaded: {items}.", { items: data.describe() }),
    data.skipped ? t("{count} left out because no valid date or time is set.", { count: data.skipped }) : "",
  ].filter(Boolean).join(" ");
  renderStats();
  if (isAndroid) {
    el.calendarHelp.open = true;
    el.calendarHelp.scrollIntoView({ block: "center" });
  }
}

function eventTitle(course) {
  return course.code ? `${course.code} ${course.title}` : course.title;
}

// The repeat rule and skipped days, shared by the file and Google Calendar.
function getRecurrence(course, occurrences) {
  if (course.dates?.length) return [];
  const last = occurrences[occurrences.length - 1];
  const step = 7 * (course.interval || 1);
  const lines = [`RRULE:FREQ=WEEKLY;INTERVAL=${course.interval || 1};UNTIL=${toIcsDate(last)}T235959Z`];
  for (let day = occurrences[0]; day < last; day = addDays(day, step)) {
    if (!occurrences.includes(day)) lines.push(`EXDATE;TZID=Europe/Berlin:${toIcsDateTime(day, course.start)}`);
  }
  return lines;
}

function courseToEvents(course, range) {
  const occurrences = getOccurrences(course, range);
  const recurrence = getRecurrence(course, occurrences);
  const starts = recurrence.length ? [occurrences[0]] : occurrences;
  const reminder = Number(el.reminderSelect.value);
  return starts.map((date, index) => [
    "BEGIN:VEVENT",
    `UID:${course.id}-${index}@hsrw-timetable.local`,
    `DTSTAMP:${toUtcStamp(new Date())}`,
    `DTSTART;TZID=Europe/Berlin:${toIcsDateTime(date, course.start)}`,
    `DTEND;TZID=Europe/Berlin:${toIcsDateTime(date, course.end)}`,
    `SUMMARY:${escapeIcs(eventTitle(course))}`,
    `LOCATION:${escapeIcs(formatLocation(course))}`,
    `DESCRIPTION:${escapeIcs([course.professor, course.type].filter(Boolean).join(" · "))}`,
    ...recurrence,
    ...(reminder ? ["BEGIN:VALARM", "ACTION:DISPLAY", `DESCRIPTION:${escapeIcs(eventTitle(course))}`, `TRIGGER:-PT${reminder}M`, "END:VALARM"] : []),
    "END:VEVENT",
  ].join("\r\n"));
}

function courseToGoogleEvents(course, range) {
  const occurrences = getOccurrences(course, range);
  const recurrence = getRecurrence(course, occurrences);
  const starts = recurrence.length ? [occurrences[0]] : occurrences;
  const reminder = Number(el.reminderSelect.value);
  return starts.map((date) => ({
    summary: eventTitle(course),
    location: formatLocation(course),
    description: [course.professor, course.type].filter(Boolean).join(" · "),
    start: { dateTime: `${date}T${course.start}:00`, timeZone: "Europe/Berlin" },
    end: { dateTime: `${date}T${course.end}:00`, timeZone: "Europe/Berlin" },
    ...(recurrence.length ? { recurrence } : {}),
    reminders: { useDefault: false, overrides: reminder ? [{ method: "popup", minutes: reminder }] : [] },
  }));
}

function googleCalendarKey() {
  return `timetableStudio.google.${semester.id}`;
}

function openGoogleDialog() {
  el.googleStatus.textContent = "";
  el.googleReplace.hidden = !localStorage.getItem(googleCalendarKey());
  el.googleContinue.disabled = false;
  el.googleDialog.showModal();
  loadGoogleSignIn().catch(() => {});
}

async function addToGoogle() {
  const data = collectExport();
  if (!data) {
    el.googleDialog.close();
    return;
  }
  const events = data.ready.flatMap((item) => courseToGoogleEvents(item, data.range));
  const key = googleCalendarKey();
  el.googleContinue.disabled = true;
  el.googleCancel.disabled = true;
  try {
    await loadGoogleSignIn();
    const token = await requestGoogleToken();
    const calendarId = await sendToGoogle(token, `HSRW ${semesterLabel()}`, events, (done, total) => {
      el.googleStatus.textContent = t("Adding {done} of {total}...", { done, total });
    });
    const previousId = localStorage.getItem(key);
    localStorage.setItem(key, calendarId);
    // The old copy goes only after the new one is complete.
    if (previousId) await googleRequest(token, `/${encodeURIComponent(previousId)}`, "DELETE").catch(() => {});
    statusMessage = () => t("Added to Google Calendar.");
    renderStats();
    el.googleDialog.close();
  } catch (error) {
    console.error(error);
    el.googleStatus.textContent = t("Google Calendar could not be updated. Nothing was added. Try again or download the file.");
  } finally {
    el.googleContinue.disabled = false;
    el.googleCancel.disabled = false;
  }
}

const SITE_URL = "https://plankton-app-ilvnc.ondigitalocean.app/";
// Longer links make a QR code too dense for many phone cameras.
const MAX_QR_LENGTH = 1100;

// A copy opened from disk has no address a phone or friend could reach.
function getPageUrl() {
  return location.protocol === "file:" ? SITE_URL : location.href.split("#")[0];
}

async function createShareLink() {
  // Names typed into the page are never part of the link.
  const state = {
    courses: getSelectedCourses().map(({ id, editing, suggested, ...course }) => course),
    exams: getSelectedExams().map(({ id, ...exam }) => exam),
    semester: semester.id,
    start: el.semesterStart.value,
    end: el.semesterEnd.value,
  };
  return `${getPageUrl()}#t=${await encodeShare(state)}`;
}

async function openPhoneDialog() {
  const selectedCourses = getSelectedCourses().length;
  const selectedExams = getSelectedExams().length;
  const items = describeItems(selectedCourses, selectedExams);
  let link = getPageUrl();
  let message = t("Scan this code with your phone’s camera to open the app.");
  if (selectedCourses || selectedExams) {
    const shared = await createShareLink().catch(() => "");
    if (shared && shared.length <= MAX_QR_LENGTH) {
      link = shared;
      message = t("Scan this code with your phone’s camera. Your selection comes along: {items}.", { items });
    } else {
      message = t("Scan this code with your phone’s camera to open the app. Your selection is too large for a QR code, so use Share to send it to your phone.");
    }
  }
  // The code is drawn here, so the timetable is not sent to a QR service.
  const code = qrcode(0, link.length > 300 ? "L" : "M");
  code.addData(link);
  code.make();
  el.phoneCode.innerHTML = code.createSvgTag({ cellSize: 4, margin: 16, scalable: true });
  el.phoneText.textContent = message;
  el.phoneDialog.showModal();
}

async function shareTimetable() {
  let link;
  try {
    link = await createShareLink();
  } catch (error) {
    console.error(error);
    statusMessage = () => t("This link could not be created. Try a newer browser.");
    renderStats();
    return;
  }
  if (navigator.share && matchMedia("(pointer: coarse)").matches) {
    try {
      await navigator.share({ title: t("My timetable"), url: link });
      return;
    } catch (error) {
      if (error.name === "AbortError") return;
    }
  }
  try {
    await navigator.clipboard.writeText(link);
    statusMessage = () => t("Link copied. Anyone with it can see the courses and exams you selected.");
    renderStats();
  } catch {
    prompt(t("Copy this link:"), link);
  }
}

async function openSharedLink() {
  const match = location.hash.match(/^#t=([\w-]+)$/);
  if (!match) return false;
  history.replaceState(null, "", location.href.split("#")[0]);
  const shared = await decodeShare(match[1]);
  if (!shared) {
    setImportSummary(() => t("This shared link is damaged or incomplete."));
    return true;
  }
  const describe = () => describeItems(shared.courses.length, shared.exams.length);
  if (courses.length || exams.length) {
    el.shareText.textContent = t("It contains {items} and replaces the timetable saved in this browser.", { items: describe() });
    el.shareDialog.returnValue = "keep";
    el.shareDialog.showModal();
    await new Promise((resolve) => { el.shareDialog.addEventListener("close", resolve, { once: true }); });
    if (el.shareDialog.returnValue !== "open") return true;
  }
  applyState(shared);
  statusMessage = null;
  examMessage = null;
  setImportSummary(() => t("Shared timetable opened: {items}.", { items: describe() }));
  render();
  return true;
}

function setLanguage(next) {
  applyLanguage(next);
  el.languageButton.textContent = language === "de" ? "English" : "Deutsch";
  el.languageButton.lang = language === "de" ? "en" : "de";
  el.datesChecked.textContent = t(", checked {date}", { date: formatDate(HSRW_DATES_CHECKED) });
  if (isAndroid) el.icsButton.textContent = t("Get Google Calendar file");
  fillChoices();
  fillExamFilter();
  setRole(role);
}

function downloadFile(name, content, type) {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  URL.revokeObjectURL(url);
}

function formatLocation(course) {
  return [course.room, course.roomCode].filter(Boolean).join(", ");
}

function parseTime(value = "") {
  const match = String(value).trim().match(/^(\d{1,2})[:.](\d{2})(?:\s*(?:Uhr|h))?$/i);
  if (!match) return "";
  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  if (hours > 23 || minutes > 59) return "";
  return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`;
}

function normalizeTime(value) {
  return parseTime(value);
}

function addMinutes(time, minutesToAdd) {
  const [hours, minutes] = time.split(":").map(Number);
  const date = new Date(2000, 0, 1, hours, minutes + minutesToAdd);
  return `${String(date.getHours()).padStart(2, "0")}:${String(date.getMinutes()).padStart(2, "0")}`;
}

function formatDate(value) {
  if (!value) return "";
  return new Intl.DateTimeFormat(language === "de" ? "de-DE" : "en-GB", { day: "numeric", month: "short", year: "numeric" }).format(new Date(`${value}T00:00:00`));
}

function formatShortDate(value) {
  return new Intl.DateTimeFormat(language === "de" ? "de-DE" : "en-GB", { day: "numeric", month: "short" }).format(parseIsoDate(value));
}

function formatDateSpan(start, end) {
  if (start === end) return formatDate(start);
  const first = start.slice(0, 4) === end.slice(0, 4) ? formatShortDate(start) : formatDate(start);
  return t("{start} to {end}", { start: first, end: formatDate(end) });
}

function toIcsDate(value) {
  return value.replaceAll("-", "");
}

function toIcsDateTime(date, time) {
  return `${toIcsDate(date)}T${time.replace(":", "")}00`;
}

function toUtcStamp(date) {
  return date.toISOString().replaceAll("-", "").replaceAll(":", "").replace(/\.\d{3}Z$/, "Z");
}

function timeToMinutes(time) {
  const [hours, minutes] = time.split(":").map(Number);
  return hours * 60 + minutes;
}

function minutesToTime(value) {
  const hours = Math.floor(value / 60);
  const minutes = value % 60;
  return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`;
}

function escapeHtml(value = "") {
  return String(value).replace(/[&<>"']/g, (char) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;",
  }[char]));
}

function escapeIcs(value = "") {
  return String(value)
    .replaceAll("\\", "\\\\")
    .replaceAll(";", "\\;")
    .replaceAll(",", "\\,")
    .replace(/\r?\n/g, "\\n");
}

function normalizeForMatch(value = "") {
  return String(value)
    .toLowerCase()
    .replace(/ß/g, "ss")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/&/g, "and")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function startTour(force = false) {
  if (!force && localStorage.getItem("hsrwTimetableTourSeen") === "yes") return;
  activeTourIndex = 0;
  el.tourOverlay.classList.add("active");
  el.tourOverlay.setAttribute("aria-hidden", "false");
  document.body.classList.add("tour-open");
  renderStats();
  updateTour();
}

function finishTour() {
  localStorage.setItem("hsrwTimetableTourSeen", "yes");
  clearTourHighlight();
  el.tourOverlay.classList.remove("active");
  el.tourOverlay.setAttribute("aria-hidden", "true");
  document.body.classList.remove("tour-open");
  renderStats();
}

function updateTour() {
  const step = tourSteps[activeTourIndex];
  const target = step.target();
  clearTourHighlight();
  if (target) {
    target.classList.add("tour-highlight");
    target.scrollIntoView({ behavior: "instant", block: target.offsetHeight > window.innerHeight * 0.6 ? "start" : "center", inline: "center" });
  }

  el.tourProgress.textContent = t("Step {step} of {total}", { step: activeTourIndex + 1, total: tourSteps.length });
  el.tourTitle.textContent = t(step.title);
  el.tourBody.textContent = t(step.body);
  el.tourBackButton.disabled = activeTourIndex === 0;
  el.tourNextButton.textContent = activeTourIndex === tourSteps.length - 1 ? t("Done") : t("Next");
  positionTourCard(target);
  setTimeout(() => el.tourCard.focus(), 120);
}

function positionTourCard(target) {
  const cardWidth = Math.min(380, window.innerWidth - 32);
  el.tourCard.style.width = `${cardWidth}px`;

  if (!target) {
    el.tourCard.style.left = "16px";
    el.tourCard.style.top = "16px";
    return;
  }

  const rect = target.getBoundingClientRect();
  const gap = 14;
  const preferRight = rect.right + gap + cardWidth < window.innerWidth;
  const preferBelow = rect.bottom + gap + 220 < window.innerHeight;
  const left = preferRight ? rect.right + gap : Math.max(16, Math.min(rect.left, window.innerWidth - cardWidth - 16));
  const top = preferBelow ? rect.bottom + gap : Math.max(16, Math.min(rect.top, window.innerHeight - 240));

  el.tourCard.style.left = `${left}px`;
  el.tourCard.style.top = `${top}px`;
}

function clearTourHighlight() {
  document.querySelectorAll(".tour-highlight").forEach((item) => item.classList.remove("tour-highlight"));
}

function updateEditedCourse(target) {
  const field = target.dataset.editField;
  const id = target.dataset.id;
  if (!field || !id) return;
  const value = field === "interval" ? Number(target.value) : target.value.trim();
  courses = courses.map((course) => course.id === id ? { ...course, [field]: value } : course);
  statusMessage = null;
  renderStats();
  renderSchedule();
  saveState();
}

function renderKeepingFocus(selector) {
  statusMessage = null;
  render();
  document.querySelector(selector)?.focus({ preventScroll: true });
}

el.courseList.addEventListener("change", (event) => {
  const id = event.target.dataset.course;
  if (!id) return;
  const course = courses.find((item) => item.id === id);
  if (course) course.selected = event.target.checked;
  renderKeepingFocus(`[data-course="${id}"]`);
});
el.courseList.addEventListener("click", (event) => {
  const removeId = event.target.dataset.remove;
  const editId = event.target.dataset.edit;
  if (removeId) {
    courses = courses.filter((course) => course.id !== removeId);
    statusMessage = null;
    render();
  }
  if (editId) {
    courses = courses.map((course) => course.id === editId ? { ...course, editing: !course.editing } : course);
    renderKeepingFocus(`[data-edit="${editId}"]`);
  }
});
el.courseList.addEventListener("input", (event) => updateEditedCourse(event.target));

[el.studentName, el.programmeName].forEach((input) => input.addEventListener("input", () => {
  renderHeader();
  saveState();
}));
el.semesterSelect.addEventListener("change", () => {
  setSemester(el.semesterSelect.value);
  statusMessage = null;
  render();
});
[el.semesterStart, el.semesterEnd].forEach((input) => {
  input.addEventListener("change", () => {
    statusMessage = null;
    render();
  });
  // Typed dates outside the semester snap back to it.
  input.addEventListener("blur", () => {
    const range = getRange();
    el.semesterStart.value = range.start;
    el.semesterEnd.value = range.end;
  });
});
el.periodControl.addEventListener("click", (event) => {
  const period = event.target.dataset.period;
  if (!period) return;
  [el.semesterStart.value, el.semesterEnd.value] = period === "lectures" ? semester.lectures : [semester.start, semester.end];
  statusMessage = null;
  render();
});

document.querySelectorAll("[data-role]").forEach((button) => {
  button.addEventListener("click", () => setRole(button.dataset.role));
});
el.findTeachingButton.addEventListener("click", selectTeaching);
el.professorName.addEventListener("keydown", (event) => {
  if (event.key === "Enter") selectTeaching();
});
document.querySelectorAll("[data-view]").forEach((button) => {
  button.addEventListener("click", () => {
    activeView = button.dataset.view;
    setPressed("view", activeView);
    el.weekView.hidden = activeView !== "week";
    el.printArea.hidden = activeView !== "overview";
  });
});
el.previousWeek.addEventListener("click", () => {
  activeWeek = addDays(activeWeek, -7);
  renderWeek();
});
el.nextWeek.addEventListener("click", () => {
  activeWeek = addDays(activeWeek, 7);
  renderWeek();
});

el.manualForm.addEventListener("submit", addManualCourse);
[el.manualStart, el.manualEnd].forEach((input) => {
  input.addEventListener("input", () => el.manualEnd.setCustomValidity(""));
});
el.parseTextButton.addEventListener("click", () => importCourses(parseTimetableText(el.rawText.value), el.rawText.value));
el.sampleButton.addEventListener("click", () => {
  el.rawText.value = sampleTimetableText;
  el.fileStatus.textContent = t("Sample timetable");
  importCourses(parseTimetableText(sampleTimetableText).map((course) => ({ ...course, selected: true })), sampleTimetableText);
});
el.courseSearch.addEventListener("input", () => {
  currentSearch = normalizeForMatch(el.courseSearch.value);
  renderCourseList(getConflicts(getPlannedItems()));
});
el.groupFilter.addEventListener("change", () => renderCourseList(getConflicts(getPlannedItems())));
[[el.selectAllButton, true], [el.clearSelectionButton, false]].forEach(([button, selected]) => {
  button.addEventListener("click", () => {
    courses = courses.map((course) => isVisible(course) ? { ...course, selected } : course);
    statusMessage = null;
    render();
  });
});
el.printButton.addEventListener("click", () => window.print());
el.icsButton.addEventListener("click", downloadIcs);
[[el.sourceFile, handleFileUpload], [el.semesterPlanFile, handleSemesterPlanUpload], [el.examFile, handleExamUpload]].forEach(([input, handler]) => {
  input.addEventListener("change", () => {
    const [file] = input.files;
    if (file) handler(file);
    input.value = "";
  });
});
["dragover", "dragleave", "drop"].forEach((type) => {
  el.uploadZone.addEventListener(type, (event) => {
    event.preventDefault();
    el.uploadZone.classList.toggle("dragging", type === "dragover");
    const file = type === "drop" && event.dataTransfer.files[0];
    if (file) handleFileUpload(file);
  });
});
el.examSearch.addEventListener("input", () => {
  examSearch = normalizeForMatch(el.examSearch.value);
  renderExams();
});
el.examFilter.addEventListener("change", () => renderExams());
el.examList.addEventListener("change", (event) => {
  const exam = exams.find((item) => item.id === event.target.dataset.exam);
  if (!exam) return;
  exam.selected = event.target.checked;
  renderKeepingFocus(`[data-exam="${exam.id}"]`);
});
el.shareButton.addEventListener("click", shareTimetable);
el.phoneButton.addEventListener("click", openPhoneDialog);
el.googleButton.addEventListener("click", openGoogleDialog);
el.googleContinue.addEventListener("click", addToGoogle);
el.googleCancel.addEventListener("click", () => el.googleDialog.close());
el.reminderSelect.addEventListener("change", saveState);
el.resetButton.addEventListener("click", () => {
  if (!confirm(t("Delete all courses and exams saved in this browser?"))) return;
  writeSavedState(null);
  location.reload();
});
el.languageButton.addEventListener("click", () => {
  setLanguage(language === "de" ? "en" : "de");
  try {
    localStorage.setItem("timetableStudio.language", language);
  } catch { /* storage is switched off */ }
});
window.addEventListener("hashchange", openSharedLink);
el.tourLauncher.addEventListener("click", () => startTour(true));
el.tourNextButton.addEventListener("click", () => {
  if (activeTourIndex === tourSteps.length - 1) {
    finishTour();
    return;
  }
  activeTourIndex += 1;
  updateTour();
});
el.tourBackButton.addEventListener("click", () => {
  if (activeTourIndex === 0) return;
  activeTourIndex -= 1;
  updateTour();
});
el.tourSkipButton.addEventListener("click", finishTour);
el.tourOverlay.addEventListener("click", (event) => {
  if (event.target.dataset.tourClose !== undefined) finishTour();
});
window.addEventListener("resize", () => {
  if (el.tourOverlay.classList.contains("active")) updateTour();
});
window.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && el.tourOverlay.classList.contains("active")) finishTour();
});

if (isAndroid) {
  document.querySelectorAll("[data-not-android]").forEach((item) => { item.hidden = true; });
}
el.googleButton.hidden = !GOOGLE_CLIENT_ID;
if (GOOGLE_CLIENT_ID) el.icsButton.classList.add("secondary");
el.datesSource.href = HSRW_DATES_URL;
collectStaticTexts();
language = preferredLanguage();
setSemester(semester.id);
const savedState = readSavedState();
if (savedState) {
  role = savedState.role;
  el.reminderSelect.value = String(savedState.reminder);
  ["studentName", "programmeName", "professorName"].forEach((name) => { el[name].value = savedState[name]; });
  applyState(savedState);
}
setLanguage(language);
openSharedLink().then((opened) => {
  if (!opened && !savedState) setTimeout(() => startTour(), 700);
});
