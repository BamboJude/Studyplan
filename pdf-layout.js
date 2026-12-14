// Reads HSRW timetable PDFs by column position, so titles, lecturers and rooms
// that wrap onto a second line stay in the right place.
const courseTypeSource = "(?:SL|PT|L|E|P|S|V|Ü)(?:&(?:SL|PT|L|E|P|S|V|Ü))*";
const courseTypeExact = new RegExp(`^${courseTypeSource}$`);
const personStart = /^(?:Prof\.|Professor|Dr\.|Mr\.|Ms\.|Mrs\.|Herr|Frau|N\.\s?N\.)/;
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
  let columns = null;

  pages.forEach((items) => {
    const rows = toPdfRows(toPdfWords(items));
    const isCourseRow = (row) => row.length > 2 && clockExact.test(row[0].text) && clockExact.test(row[1].text);
    columns = findPdfColumns(rows.filter(isCourseRow)) || columns;
    if (!columns) return;
    const group = rows.map((row) => row.map((word) => word.text).join(" ")).join(" ").match(/\b(\d{1,2})\.\s*Semester\b/i);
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
    day: row.day,
    start: row.start,
    end: row.end,
    ...parseSchedule(row.notes.join(" ")),
    selected: false,
  };
}
