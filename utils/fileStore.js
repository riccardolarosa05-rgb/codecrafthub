// utils/fileStore.js
// Everything that touches the JSON file lives here, so the routes never deal with fs directly.
const fs = require('fs/promises');
const path = require('path');

const DATA_FILE = path.join(__dirname, '..', 'data', 'courses.json');

// Read all courses. If the file doesn't exist yet, start with an empty list.
async function readCourses() {
  try {
    const text = await fs.readFile(DATA_FILE, 'utf8');
    return JSON.parse(text);
  } catch (err) {
    if (err.code === 'ENOENT') return []; // file missing -> no courses yet
    throw err;                            // invalid JSON or other problem -> let the error handler report it
  }
}

// Save the full list back to disk (pretty-printed so you can read the file yourself).
async function writeCourses(courses) {
  await fs.mkdir(path.dirname(DATA_FILE), { recursive: true });
  await fs.writeFile(DATA_FILE, JSON.stringify(courses, null, 2), 'utf8');
}

module.exports = { readCourses, writeCourses };
