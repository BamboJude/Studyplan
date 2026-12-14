// Reads HSRW timetable PDFs by column position, so titles, lecturers and rooms
// that wrap onto a second line stay in the right place.
const courseTypeSource = "(?:SL|PT|L|E|P|S|V|Ü)(?:&(?:SL|PT|L|E|P|S|V|Ü))*";
const courseTypeExact = new RegExp(`^${courseTypeSource}$`);
const personStart = /^(?:Prof\.|Professor|Dr\.|Mr\.|Ms\.|Mrs\.|Herr|Frau|Hr\.|Fr\.|N\.\s?N\.)/;
const clockExact = /^\d{1,2}[:.]\d{2}$/;

function toPdfWords(items) {
  const words = [];
  items.forEach((item) => {
    const height = Number(item.height) || Math.abs(item.transform[3]) || 10;
    const charWidth = item.str.length ? item.width / item.str.length : 0;
    for (const match of item.str.replace(/ /g, " ").matchAll(/\S+/g)) {
      words.push({
        text: match[0],
        x: item.transform[4] + match.index * charWidth,
        right: item.transform[4] + (match.index + match[0].length) * charWidth,
        y: item.transform[5],
        height,
      });
    }
  });
  return words;
}

function toPdfRows(words) {
  const rows = [];
  words.forEach((word) => {
    let row = rows.find((candidate) => Math.abs(candidate.y - word.y) <= 3);
    if (!row) {
      row = { y: word.y, words: [] };
      rows.push(row);
    }
    row.words.push(word);
  });
  return rows.sort((a, b) => b.y - a.y).map((row) => {
    const joined = [];
    row.words.sort((a, b) => a.x - b.x).forEach((word) => {
      const last = joined[joined.length - 1];
      // Some PDFs draw a word in several pieces.
      if (last && word.x - last.right < word.height * 0.08) {
        last.text += word.text;
        last.right = word.right;
      } else {
        joined.push({ ...word });
      }
    });
    return joined;
  });
}

function mostCommonX(values) {
  let best = null;
  values.forEach((value) => {
    const near = values.filter((other) => Math.abs(other - value) <= 4);
    if (!best || near.length > best.count) best = { count: near.length, x: Math.min(...near) };
  });
  return best ? best.x : null;
}

function findPdfColumns(courseRows) {
  const titles = [];
  const types = [];
  const people = [];
  const rooms = [];
  courseRows.forEach((row) => {
    titles.push(row[2].x);
    const person = row.findIndex((word, index) => index > 2 && personStart.test(word.text));
    if (person < 0) return;
    people.push(row[person].x);
    if (courseTypeExact.test(row[person - 1].text)) types.push(row[person - 1].x);
    // The room is the next word after a gap wider than a normal space.
    for (let index = person + 1; index < row.length; index += 1) {
      if (row[index].x - row[index - 1].right > row[index].height * 0.6) {
        rooms.push(row[index].x);
        break;
      }
    }
  });
  if (!people.length) return null;
  const person = mostCommonX(people);
  return {
    title: mostCommonX(titles),
    type: mostCommonX(types) ?? person,
    person,
    room: mostCommonX(rooms) ?? Infinity,
  };
}

function parsePdfLayout(pages) {
  const parsed = [];
  let day = "";
  let programme = "";
  let columns = null;

  pages.forEach((items) => {
    const rows = toPdfRows(toPdfWords(items));
    const isCourseRow = (row) => row.length > 2 && clockExact.test(row[0].text) && clockExact.test(row[1].text);
    columns = findPdfColumns(rows.filter(isCourseRow)) || columns;
    if (!columns) return;
    const lines = rows.map((row) => row.map((word) => word.text).join(" "));
    const group = lines.join(" ").match(/\b(\d{1,2})\.\s*Semester\b/i);
    programme = lines.map((line) => line.match(/^(.+?)\s+(?:WS|WiSe|SoSe|SS)\s*20\d{2}/)?.[1]).find(Boolean) || programme;
    let current = null;

    const addWords = (words) => {
      const line = { title: [], type: [], person: [], room: [] };
      words.forEach((word) => {
        const x = word.x + 5;
        const column = x >= columns.room ? "room" : x >= columns.person ? "person" : x >= columns.type ? "type" : "title";
        line[column].push(word.text);
      });
      // A long title can run into the type column.
      if (line.type.length && !courseTypeExact.test(line.type.join(""))) {
        line.title.push(...line.type);
        line.type = [];
      }
      const title = line.title.join(" ");
      if (current.notes.length || scheduleNotePattern.test(title)) {
        if (title) current.notes.push(title);
      } else if (title) {
        current.title.push(title);
      }
      ["type", "person", "room"].forEach((key) => {
        if (line[key].length) current[key].push(line[key].join(" "));
      });
    };

    rows.forEach((row) => {
      const text = row.map((word) => word.text).join(" ");
      const dayCode = getDayCode(text);
      if (dayCode) {
        day = dayCode;
        current = null;
        return;
      }
      if (day && isCourseRow(row)) {
        current = {
          day,
          start: parseTime(row[0].text),
          end: parseTime(row[1].text),
          programme,
          group: group ? `Semester ${group[1]}` : "",
          title: [],
          type: [],
          person: [],
          room: [],
          notes: [],
        };
        parsed.push(current);
        addWords(row.slice(2));
        return;
      }
      if (/\b(?:seite|page)\s+\d+/i.test(text) || (current && row[0].x < columns.title - 8)) {
        current = null;
        return;
      }
      if (current) addWords(row);
    });
  });

  return parsed.map(pdfRowToCourse).filter((course) => course.title);
}

function joinWrapped(lines) {
  // "Große-" + "Kampmann" is one hyphenated name.
  return lines
    .map((line) => line.replace(/(?:(?<=^|\s)\S\s){3,}\S(?=\s|$)/g, (run) => run.replace(/\s/g, "")))
    .join(" ")
    .replace(/(\p{Ll})-\s+(?=\p{Lu})/gu, "$1-")
    .replace(/\s+/g, " ")
    .trim();
}

function pdfRowToCourse(row) {
  const title = joinWrapped(row.title);
  const codeMatch = title.match(/^(\d{4})\s*(.+)$/);
  const room = joinWrapped(row.room);
  const roomCode = room.match(/\b\d{2}\s\d{2}\s\d{3}\b/)?.[0] || "";
  return {
    id: crypto.randomUUID(),
    code: codeMatch ? codeMatch[1] : "",
    title: codeMatch ? codeMatch[2] : title,
    professor: joinWrapped(row.person),
    room: room.replace(roomCode, "").replace(/\b(tba)\s+tba\b/i, "$1").trim(),
    roomCode,
    type: row.type.join(""),
    group: row.group,
    programme: row.programme,
    day: row.day,
    start: row.start,
    end: row.end,
    ...parseSchedule(row.notes.join(" ")),
    selected: false,
  };
}

const examDateExact = /^\d{1,2}\.\d{1,2}\.\d{4}$/;

// Reads HSRW exam plans: subject, number, date, start, end, exam type, examiner, room.
function parseExamLayout(pages) {
  const parsed = [];
  const skipped = new Set();
  let programme = "";
  let columns = null;

  pages.forEach((items) => {
    const rows = toPdfRows(toPdfWords(items));
    const textOf = (row) => row.map((word) => word.text).join(" ");
    const isHeader = (row) => Boolean(row) && /^Fach\b.*\bDozent\b/.test(textOf(row));
    const dateIndex = (row) => row.findIndex((word, index) => examDateExact.test(word.text)
      && row.length > index + 2 && clockExact.test(row[index + 1].text) && clockExact.test(row[index + 2].text));
    columns = findExamColumns(rows, dateIndex) || columns;
    if (!columns) return;
    let current = null;

    const addWords = (words) => {
      const line = { title: [], type: [], person: [], room: [] };
      words.forEach((word) => {
        const x = word.x + 4;
        const column = x >= columns.room ? "room" : x >= columns.person ? "person" : x >= columns.type ? "type" : "title";
        line[column].push(word.text);
      });
      Object.keys(line).forEach((key) => {
        if (line[key].length) current[key].push(line[key].join(" "));
      });
    };

    rows.forEach((row, rowIndex) => {
      const text = textOf(row);
      if (isHeader(row) || /\b(?:seite|page)\s+\d+/i.test(text)) {
        current = null;
        return;
      }
      if (isHeader(rows[rowIndex + 1])) {
        programme = text;
        current = null;
        return;
      }
      const index = dateIndex(row);
      if (index > 0) {
        const hasCode = index > 1 && Math.abs(row[index - 1].x - columns.code) < 12;
        current = {
          programme,
          code: hasCode ? row[index - 1].text : "",
          date: extractDates(row[index].text)[0],
          start: parseTime(row[index + 1].text),
          end: parseTime(row[index + 2].text),
          title: [row.slice(0, hasCode ? index - 1 : index).map((word) => word.text).join(" ")],
          type: [],
          person: [],
          room: [],
        };
        parsed.push(current);
        addWords(row.slice(index + 3));
        return;
      }
      const loneDate = row.findIndex((word) => examDateExact.test(word.text));
      if (loneDate >= 0) {
        // Take-home exams have no end time, so they cannot become a calendar entry.
        const title = row.slice(0, Math.max(0, loneDate - 1)).map((word) => word.text).join(" ");
        if (title) skipped.add(title);
        current = null;
        return;
      }
      if (current) addWords(row);
    });
  });

  const exams = new Map();
  parsed.forEach((row) => {
    const room = joinWrapped(row.room);
    const roomCode = room.match(/\b\d{2}\s\d{2}\s\d{3}\b/)?.[0] || "";
    const exam = {
      id: crypto.randomUUID(),
      title: joinWrapped(row.title),
      codes: row.code ? [row.code] : [],
      programmes: row.programme ? [row.programme] : [],
      date: row.date,
      start: row.start,
      end: row.end,
      type: joinWrapped(row.type),
      professor: joinWrapped(row.person),
      room: room.replace(roomCode, "").trim(),
      roomCode,
      selected: false,
    };
    // The same exam is listed once per programme and regulation.
    const key = [exam.title, exam.date, exam.start, exam.end, exam.professor, room].join("|").toLowerCase();
    const known = exams.get(key);
    if (known) {
      known.codes = [...new Set([...known.codes, ...exam.codes])];
      known.programmes = [...new Set([...known.programmes, ...exam.programmes])];
    } else {
      exams.set(key, exam);
    }
  });
  return { exams: [...exams.values()], rowCount: parsed.length, skipped: [...skipped] };
}

function findExamColumns(rows, dateIndex) {
  const codes = [];
  const types = [];
  const people = [];
  const rooms = [];
  rows.forEach((row) => {
    const index = dateIndex(row);
    if (index < 1) return;
    codes.push(row[index - 1].x);
    if (row[index + 3]) types.push(row[index + 3].x);
    const person = row.findIndex((word, position) => position > index + 2 && personStart.test(word.text));
    if (person < 0) return;
    people.push(row[person].x);
    for (let position = person + 1; position < row.length; position += 1) {
      if (row[position].x - row[position - 1].right > row[position].height * 0.6) {
        rooms.push(row[position].x);
        break;
      }
    }
  });
  if (!people.length) return null;
  return { code: mostCommonX(codes), type: mostCommonX(types), person: mostCommonX(people), room: mostCommonX(rooms) ?? Infinity };
}
