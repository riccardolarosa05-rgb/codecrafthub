// =============================================================
// CodeCraftHub - a simple learning tracker REST API
// Built with Node.js + Express, storing data in a JSON file.
// Run it with:  node app.js   (then open http://localhost:5000)
// =============================================================

// ---- 1. Import the modules we need ----------------------------
const express = require('express'); // web framework that handles routes and requests
const fs = require('fs/promises');  // file system functions that return Promises (work with async/await)
const path = require('path');       // helps build file paths that work on Windows, Mac and Linux

// ---- 2. Basic settings ---------------------------------------
const app = express();
const PORT = 5000;

// The JSON file lives next to this app.js file.
// __dirname = the folder this file is in.
const DATA_FILE = path.join(__dirname, 'courses.json');

// The only status values we accept.
const VALID_STATUSES = ['Not Started', 'In Progress', 'Completed'];

// ---- 3. Middleware -------------------------------------------
// express.json() reads the JSON body of incoming requests
// and puts it on req.body so we can use it in our routes.
app.use(express.json());

// CORS: lets a web page served from a different address/port (e.g. courses.html
// opened with Live Server) call this API from the browser.
app.use((req, res, next) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') return res.sendStatus(204); // browser "preflight" check
  next();
});

// =============================================================
// 4. FILE HELPERS - the only functions that touch courses.json
// =============================================================

// Create courses.json with an empty list [] if it doesn't exist yet.
async function ensureDataFile() {
  try {
    await fs.access(DATA_FILE); // throws an error if the file is missing
  } catch {
    await fs.writeFile(DATA_FILE, '[]', 'utf8');
    console.log('courses.json not found - created a new empty one.');
  }
}

// Read all courses from the file and return them as a JavaScript array.
async function readCourses() {
  await ensureDataFile(); // in case someone deleted the file while the server runs
  const text = await fs.readFile(DATA_FILE, 'utf8'); // the file content as text
  return JSON.parse(text);                           // turn text -> array
}

// Save the full array of courses back to the file.
// JSON.stringify(data, null, 2) makes the file nicely indented and easy to read.
async function writeCourses(courses) {
  await fs.writeFile(DATA_FILE, JSON.stringify(courses, null, 2), 'utf8');
}

// =============================================================
// 5. VALIDATION HELPERS
// =============================================================

// Checks a YYYY-MM-DD string is a real calendar date (e.g. rejects 2027-02-30).
function isValidDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(value + 'T00:00:00Z');
  return !isNaN(date) && date.toISOString().startsWith(value);
}

// Checks the data sent by the client and returns a list of error messages.
// An empty list means everything is OK.
// - For POST (create) all fields are required  -> isUpdate = false
// - For PUT (update) fields are optional, but whatever is sent must be valid -> isUpdate = true
function validateCourse(body, isUpdate = false) {
  const errors = [];
  const { name, description, target_date, status } = body;

  // "Is this field missing?" - only matters when creating
  const missing = value => value === undefined || value === null || String(value).trim() === '';

  if (!isUpdate) {
    if (missing(name)) errors.push('name is required');
    if (missing(description)) errors.push('description is required');
    if (missing(target_date)) errors.push('target_date is required');
    if (missing(status)) errors.push('status is required');
  }

  // Type / format checks (run only if the field was actually sent)
  if (name !== undefined && (typeof name !== 'string' || name.trim() === '')) {
    if (isUpdate || !missing(name)) errors.push('name must be a non-empty text');
  }
  if (description !== undefined && (typeof description !== 'string' || description.trim() === '')) {
    if (isUpdate || !missing(description)) errors.push('description must be a non-empty text');
  }
  if (!missing(target_date) && !isValidDate(target_date)) {
    errors.push('target_date must be a valid date in YYYY-MM-DD format');
  }
  if (!missing(status) && !VALID_STATUSES.includes(status)) {
    errors.push(`status must be one of: ${VALID_STATUSES.join(', ')}`);
  }

  return errors;
}

// Turns the :id from the URL into a number, or null if it isn't a valid id.
function parseId(idText) {
  const id = Number(idText);
  return Number.isInteger(id) && id > 0 ? id : null;
}

// =============================================================
// 6. ROUTES (the REST API endpoints)
// Each route is "async" because reading/writing files takes time.
// try/catch sends any unexpected error to the error handler via next(err).
// =============================================================

// Welcome route - handy to check the server is running
app.get('/', (req, res) => {
  res.json({ message: 'Welcome to CodeCraftHub API. Try GET /api/courses' });
});

// ---- CREATE: POST /api/courses -------------------------------
app.post('/api/courses', async (req, res, next) => {
  try {
    // 1. Validate the input
    const errors = validateCourse(req.body);
    if (errors.length > 0) {
      return res.status(400).json({ error: 'Validation failed', details: errors });
    }

    // 2. Read existing courses
    const courses = await readCourses();

    // 3. Generate the next id: highest existing id + 1 (starts at 1 when the list is empty)
    const nextId = courses.length > 0 ? Math.max(...courses.map(c => c.id)) + 1 : 1;

    // 4. Build the new course object
    const newCourse = {
      id: nextId,
      name: req.body.name.trim(),
      description: req.body.description.trim(),
      target_date: req.body.target_date,
      status: req.body.status,
      created_at: new Date().toISOString() // e.g. "2026-12-16T10:20:08.563Z"
    };

    // 5. Add it to the list and save
    courses.push(newCourse);
    await writeCourses(courses);

    // 201 = "Created"
    res.status(201).json(newCourse);
  } catch (err) {
    next(err);
  }
});

// ---- READ ALL: GET /api/courses ------------------------------
app.get('/api/courses', async (req, res, next) => {
  try {
    const courses = await readCourses();
    res.json(courses); // 200 OK is the default status
  } catch (err) {
    next(err);
  }
});

// ---- READ ONE: GET /api/courses/:id --------------------------
// ":id" is a route parameter - for /api/courses/3, req.params.id is "3"
app.get('/api/courses/:id', async (req, res, next) => {
  try {
    const id = parseId(req.params.id);
    if (id === null) return res.status(400).json({ error: 'Course id must be a positive whole number' });

    const courses = await readCourses();
    const course = courses.find(c => c.id === id);

    if (!course) {
      return res.status(404).json({ error: `Course with id ${id} not found` });
    }
    res.json(course);
  } catch (err) {
    next(err);
  }
});

// ---- UPDATE: PUT /api/courses/:id ----------------------------
// Send only the fields you want to change, e.g. { "status": "Completed" }
app.put('/api/courses/:id', async (req, res, next) => {
  try {
    const id = parseId(req.params.id);
    if (id === null) return res.status(400).json({ error: 'Course id must be a positive whole number' });

    // Make sure at least one field we know about was sent
    const allowedFields = ['name', 'description', 'target_date', 'status'];
    const sentFields = Object.keys(req.body).filter(key => allowedFields.includes(key));
    if (sentFields.length === 0) {
      return res.status(400).json({
        error: 'Validation failed',
        details: [`Send at least one of: ${allowedFields.join(', ')}`]
      });
    }

    // Validate whatever was sent
    const errors = validateCourse(req.body, true);
    if (errors.length > 0) {
      return res.status(400).json({ error: 'Validation failed', details: errors });
    }

    const courses = await readCourses();
    const index = courses.findIndex(c => c.id === id); // -1 means "not found"
    if (index === -1) {
      return res.status(404).json({ error: `Course with id ${id} not found` });
    }

    // Copy only the allowed fields onto the existing course.
    // id and created_at are never changed.
    const course = courses[index];
    for (const field of sentFields) {
      const value = req.body[field];
      course[field] = typeof value === 'string' ? value.trim() : value;
    }

    await writeCourses(courses);
    res.json(course);
  } catch (err) {
    next(err);
  }
});

// ---- DELETE: DELETE /api/courses/:id -------------------------
app.delete('/api/courses/:id', async (req, res, next) => {
  try {
    const id = parseId(req.params.id);
    if (id === null) return res.status(400).json({ error: 'Course id must be a positive whole number' });

    const courses = await readCourses();
    const index = courses.findIndex(c => c.id === id);
    if (index === -1) {
      return res.status(404).json({ error: `Course with id ${id} not found` });
    }

    // splice(index, 1) removes 1 item at that position and returns it in an array
    const [deletedCourse] = courses.splice(index, 1);
    await writeCourses(courses);

    res.json({ message: `Course with id ${id} deleted`, course: deletedCourse });
  } catch (err) {
    next(err);
  }
});

// =============================================================
// 7. ERROR HANDLING
// =============================================================

// Any URL that didn't match a route above ends up here -> 404
app.use((req, res) => {
  res.status(404).json({ error: `Route ${req.method} ${req.originalUrl} not found` });
});

// Central error handler. Express knows it's an error handler
// because it has FOUR parameters (err, req, res, next).
app.use((err, req, res, next) => {
  // The client sent broken JSON in the request body
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'Request body is not valid JSON' });
  }

  // courses.json exists but contains broken JSON
  if (err instanceof SyntaxError) {
    console.error('courses.json is corrupted:', err.message);
    return res.status(500).json({ error: 'Data file is corrupted. Check courses.json.' });
  }

  // File system problems (no permission, disk full, ...) have a "code" like EACCES or ENOSPC
  if (err.code) {
    console.error('File read/write error:', err.code, err.message);
    return res.status(500).json({ error: 'Could not read or write the data file' });
  }

  // Anything else we didn't expect
  console.error('Unexpected error:', err);
  res.status(500).json({ error: 'Something went wrong on the server' });
});

// =============================================================
// 8. START THE SERVER
// First make sure courses.json exists, then start listening.
// =============================================================
ensureDataFile()
  .then(() => {
    app.listen(PORT, '0.0.0.0', () => {
      console.log(`CodeCraftHub API running at http://localhost:${PORT}`);
    });
  })
  .catch(err => {
    console.error('Could not create courses.json - server not started:', err.message);
    process.exit(1); // stop the program with an error code
  });
