// routes/courses.js
// The REST endpoints for /api/courses
const express = require('express');
const { readCourses, writeCourses } = require('../utils/fileStore');

const router = express.Router();
const VALID_STATUSES = ['Not Started', 'In Progress', 'Completed'];

// Check the fields sent by the client. `partial` = true for updates (fields are optional).
function validate(body, partial = false) {
  const errors = [];
  const { name, description, targetDate, status } = body;

  if (!partial || name !== undefined) {
    if (typeof name !== 'string' || name.trim() === '') errors.push('name is required and must be a non-empty string');
  }
  if (description !== undefined && typeof description !== 'string') {
    errors.push('description must be a string');
  }
  if (!partial || targetDate !== undefined) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(targetDate || '') || isNaN(Date.parse(targetDate))) {
      errors.push('targetDate is required in YYYY-MM-DD format');
    }
  }
  if (status !== undefined && !VALID_STATUSES.includes(status)) {
    errors.push(`status must be one of: ${VALID_STATUSES.join(', ')}`);
  }
  return errors;
}

// GET /api/courses  (optional filter: ?status=In%20Progress)
router.get('/', async (req, res, next) => {
  try {
    let courses = await readCourses();
    if (req.query.status) courses = courses.filter(c => c.status === req.query.status);
    res.json(courses);
  } catch (err) { next(err); }
});

// GET /api/courses/:id
router.get('/:id', async (req, res, next) => {
  try {
    const courses = await readCourses();
    const course = courses.find(c => c.id === Number(req.params.id));
    if (!course) return res.status(404).json({ error: 'Course not found' });
    res.json(course);
  } catch (err) { next(err); }
});

// POST /api/courses
router.post('/', async (req, res, next) => {
  try {
    const errors = validate(req.body);
    if (errors.length) return res.status(400).json({ errors });

    const courses = await readCourses();
    const nextId = courses.length ? Math.max(...courses.map(c => c.id)) + 1 : 1;
    const now = new Date().toISOString();

    const course = {
      id: nextId,
      name: req.body.name.trim(),
      description: req.body.description || '',
      targetDate: req.body.targetDate,
      status: req.body.status || 'Not Started',
      createdAt: now,
      updatedAt: now
    };

    courses.push(course);
    await writeCourses(courses);
    res.status(201).json(course);
  } catch (err) { next(err); }
});

// PUT /api/courses/:id  (send only the fields you want to change)
router.put('/:id', async (req, res, next) => {
  try {
    const errors = validate(req.body, true);
    if (errors.length) return res.status(400).json({ errors });

    const courses = await readCourses();
    const index = courses.findIndex(c => c.id === Number(req.params.id));
    if (index === -1) return res.status(404).json({ error: 'Course not found' });

    const { name, description, targetDate, status } = req.body;
    const updated = {
      ...courses[index],
      ...(name !== undefined && { name: name.trim() }),
      ...(description !== undefined && { description }),
      ...(targetDate !== undefined && { targetDate }),
      ...(status !== undefined && { status }),
      updatedAt: new Date().toISOString()
    };

    courses[index] = updated;
    await writeCourses(courses);
    res.json(updated);
  } catch (err) { next(err); }
});

// DELETE /api/courses/:id
router.delete('/:id', async (req, res, next) => {
  try {
    const courses = await readCourses();
    const index = courses.findIndex(c => c.id === Number(req.params.id));
    if (index === -1) return res.status(404).json({ error: 'Course not found' });

    courses.splice(index, 1);
    await writeCourses(courses);
    res.status(204).send();
  } catch (err) { next(err); }
});

module.exports = router;
