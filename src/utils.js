export const parseTimetableCSV = (csvText) => {
  const lines = csvText.split(/\r?\n/);
  const schedules = [];
  let currentBlock = null;
  let capturingData = false;
  let lastSeenDay = ""; // Tracker for merged cells

  for (let i = 0; i < lines.length; i++) {
    // Split by comma but ignore commas inside quotes
    const row = lines[i].split(/,(?=(?:(?:[^"]*"){2})*[^"]*$)/);
    const firstCell = row[0] ? row[0].trim() : "";

    // 1. Detect Start of a Block
    if (firstCell.includes("Name of Program")) {
      if (currentBlock) {
        schedules.push(currentBlock);
      }

      // Reset tracker for new block
      lastSeenDay = ""; 
      
      // Attempt to find Session (Year-Year) in the row
      let foundSession = row.find(cell => /\d{4}-\d{4}/.test(cell));
      if (!foundSession && row[6]) foundSession = row[6];

      currentBlock = {
        id: Date.now() + i,
        program: row[1]?.replace(/"/g, "").trim() || "Unknown Program",
        session: foundSession?.replace(/"/g, "").trim() || "N/A",
        semester: "",
        timetable: []
      };
      capturingData = false;
      continue;
    }

    // 2. Capture Semester
    if (currentBlock && firstCell.includes("Semester")) {
      currentBlock.semester = firstCell.split(":")[1]?.trim() || firstCell;
      continue;
    }

    // 3. Detect Table Header
    if (currentBlock && firstCell === "Day") {
      capturingData = true;
      continue;
    }

    // 4. Stop on Footer
    if (firstCell.includes("Coordinator") || firstCell.includes("Dr.")) {
      capturingData = false;
      continue;
    }

    // 5. Capture Data Rows (WITH FIX)
    if (currentBlock && capturingData) {
      const rawDay = row[0]?.trim();
      const courseCode = row[1]?.trim();
      const courseTitle = row[2]?.trim();

      // STRICT TRACKING: Update lastSeenDay if a new day is explicitly mentioned, 
      // even if the row seems empty otherwise.
      if (rawDay) {
        lastSeenDay = rawDay; 
      }

      // Only process rows that actually have a Course Code or Title
      if (courseCode || courseTitle) {
        // Use the current known day (either from this row or carried over)
        const effectiveDay = lastSeenDay;

        if (effectiveDay) {
          currentBlock.timetable.push({
             day: effectiveDay,
             code: courseCode,
             title: courseTitle?.replace(/"/g, ""),
             credit: row[3],
             teacher: row[4],
             time: row[5],
             room: row[6]
          });
        }
      }
    }
  }

  if (currentBlock) schedules.push(currentBlock);

  return schedules;
};