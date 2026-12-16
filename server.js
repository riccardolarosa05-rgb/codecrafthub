// server.js - entry point
const express = require('express');
const coursesRouter = require('./routes/courses');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json()); // parse JSON request bodies into req.body

app.get('/', (req, res) => res.json({ message: 'Welcome to CodeCraftHub API' }));
app.use('/api/courses', coursesRouter);

// Unknown routes
app.use((req, res) => res.status(404).json({ error: 'Route not found' }));

// Central error handler (bad JSON in the request, file read/write problems, ...)
app.use((err, req, res, next) => {
  if (err.type === 'entity.parse.failed') return res.status(400).json({ error: 'Invalid JSON in request body' });
  console.error(err);
  res.status(500).json({ error: 'Something went wrong on the server' });
});

app.listen(PORT, () => console.log(`CodeCraftHub running at http://localhost:${PORT}`));
