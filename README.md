# CodeCraftHub

A simple personal learning goal tracker API, built with **Node.js** and **Express**.

## Project overview

CodeCraftHub lets developers keep track of the courses they want to learn: what each course is, when they plan to finish it, and how far along they are.

It is meant as a beginner project for learning **REST API basics**, so it keeps things simple:

- No database: courses are saved in a plain JSON file (`courses.json`)
- No login or user accounts
- The whole API is in one well-commented file (`app.js`)

## Features

- Full **CRUD** for courses: create, read, update and delete
- Data saved to `courses.json`, which is **created automatically** if it doesn't exist
- Auto-generated `id` (starting from 1) and `created_at` timestamp
- Input validation:
  - required fields: `name`, `description`, `target_date`, `status`
  - `target_date` must be a real date in `YYYY-MM-DD` format
  - `status` must be `Not Started`, `In Progress` or `Completed`
- Clear JSON error messages with the right HTTP status codes (400, 404, 500)
- Handles broken request JSON and file read/write errors

## Project structure

```
codecrafthub/
├── app.js           # the Express API (routes, validation, file storage, error handling)
├── courses.json     # the data file (created automatically)
├── package.json     # project info, scripts and dependencies
└── README.md        # this file
```

## Installation

**Requirements:** [Node.js](https://nodejs.org/) version 18 or newer (this also installs npm).

Check that Node.js is installed:

```bash
node -v
npm -v
```

Then, from the project folder, install the dependencies:

```bash
cd codecrafthub
npm install
```

## Running the application

```bash
npm start
```

You should see:

```
CodeCraftHub API running at http://localhost:5000
```

For development, use auto-restart mode, so the server restarts every time you save a file:

```bash
npm run dev
```

Open http://localhost:5000 in your browser to check it's running. Press `Ctrl + C` in the terminal to stop the server.

## API documentation

**Base URL:** `http://localhost:5000/api/courses`

All requests and responses use JSON. For `POST` and `PUT` requests, send the header `Content-Type: application/json`.

### Course object

| Field         | Type   | Notes                                                  |
|---------------|--------|--------------------------------------------------------|
| `id`          | number | Auto-generated, starts from 1                          |
| `name`        | string | Required                                               |
| `description` | string | Required                                               |
| `target_date` | string | Required, `YYYY-MM-DD`                                 |
| `status`      | string | Required: `Not Started`, `In Progress` or `Completed`  |
| `created_at`  | string | Auto-generated ISO timestamp                           |

### Endpoints at a glance

| Method | Endpoint            | Description            | Success status |
|--------|---------------------|------------------------|----------------|
| POST   | `/api/courses`      | Add a new course       | 201 Created    |
| GET    | `/api/courses`      | Get all courses        | 200 OK         |
| GET    | `/api/courses/:id`  | Get a specific course  | 200 OK         |
| PUT    | `/api/courses/:id`  | Update a course        | 200 OK         |
| DELETE | `/api/courses/:id`  | Delete a course        | 200 OK         |

The examples below use `curl`. On Windows, use `curl.exe` in PowerShell, or see the PowerShell examples further down. You can also use tools such as Postman or the Thunder Client extension for VS Code.

---

### 1. Add a new course

`POST /api/courses`

```bash
curl -X POST http://localhost:5000/api/courses \
  -H "Content-Type: application/json" \
  -d '{"name": "Node.js Basics", "description": "Learn Node.js and Express", "target_date": "2027-01-31", "status": "Not Started"}'
```

**Response `201 Created`**

```json
{
  "id": 1,
  "name": "Node.js Basics",
  "description": "Learn Node.js and Express",
  "target_date": "2027-01-31",
  "status": "Not Started",
  "created_at": "2026-12-16T10:21:18.117Z"
}
```

**Response `400 Bad Request`** (fields missing)

```json
{
  "error": "Validation failed",
  "details": ["description is required", "target_date is required", "status is required"]
}
```

---

### 2. Get all courses

`GET /api/courses`

```bash
curl http://localhost:5000/api/courses
```

**Response `200 OK`**

```json
[
  {
    "id": 1,
    "name": "Node.js Basics",
    "description": "Learn Node.js and Express",
    "target_date": "2027-01-31",
    "status": "Not Started",
    "created_at": "2026-12-16T10:21:18.117Z"
  }
]
```

If there are no courses yet, you get an empty list: `[]`.

---

### 3. Get a specific course

`GET /api/courses/:id`

```bash
curl http://localhost:5000/api/courses/1
```

**Response `200 OK`**: the course object.

**Response `404 Not Found`**

```json
{ "error": "Course with id 99 not found" }
```

---

### 4. Update a course

`PUT /api/courses/:id`

Send **only the fields you want to change**. `id` and `created_at` cannot be changed.

```bash
curl -X PUT http://localhost:5000/api/courses/1 \
  -H "Content-Type: application/json" \
  -d '{"status": "In Progress"}'
```

**Response `200 OK`**

```json
{
  "id": 1,
  "name": "Node.js Basics",
  "description": "Learn Node.js and Express",
  "target_date": "2027-01-31",
  "status": "In Progress",
  "created_at": "2026-12-16T10:21:18.117Z"
}
```

**Response `400 Bad Request`** (invalid status)

```json
{
  "error": "Validation failed",
  "details": ["status must be one of: Not Started, In Progress, Completed"]
}
```

---

### 5. Delete a course

`DELETE /api/courses/:id`

```bash
curl -X DELETE http://localhost:5000/api/courses/1
```

**Response `200 OK`**

```json
{
  "message": "Course with id 1 deleted",
  "course": {
    "id": 1,
    "name": "Node.js Basics",
    "description": "Learn Node.js and Express",
    "target_date": "2027-01-31",
    "status": "In Progress",
    "created_at": "2026-12-16T10:21:18.117Z"
  }
}
```

---

### PowerShell examples (Windows)

```powershell
# Add a course
$body = @{ name = "Node.js Basics"; description = "Learn Node.js and Express"; target_date = "2027-01-31"; status = "Not Started" } | ConvertTo-Json
Invoke-RestMethod -Method Post -Uri http://localhost:5000/api/courses -ContentType "application/json" -Body $body

# Get all courses
Invoke-RestMethod http://localhost:5000/api/courses

# Update a course
Invoke-RestMethod -Method Put -Uri http://localhost:5000/api/courses/1 -ContentType "application/json" -Body '{"status":"Completed"}'

# Delete a course
Invoke-RestMethod -Method Delete -Uri http://localhost:5000/api/courses/1
```

### Error responses

| Status | When it happens                                                                      |
|--------|--------------------------------------------------------------------------------------|
| 400    | Missing or invalid fields, invalid status, bad date, non-numeric id, broken JSON body |
| 404    | Course id doesn't exist, or the route doesn't exist                                  |
| 500    | `courses.json` is corrupted or can't be read/written                                 |

## Troubleshooting

**`Error: Cannot find module 'express'`**
Dependencies aren't installed. Run `npm install` in the project folder.

**`Error: listen EADDRINUSE: address already in use :::5000`**
Something else is already using port 5000. This is often another copy of this server still running in a different terminal, so stop it with `Ctrl + C`. On macOS, port 5000 can also be taken by *AirPlay Receiver*: turn it off in System Settings → General → AirDrop & Handoff, or change `PORT` in `app.js` to a different port (e.g. `5001`).

**`'node' is not recognized as an internal or external command`**
Node.js isn't installed or isn't on your PATH. Install it from https://nodejs.org/ and open a new terminal window.

**`400 Request body is not valid JSON`**
Check your JSON: keys and text values need double quotes (`"name"`, not `'name'` or `name`), and there must be no trailing commas. In PowerShell, quoting is easiest with `ConvertTo-Json` (see the examples above).

**`400 Validation failed` even though the data looks right**
- Make sure you send the `Content-Type: application/json` header. Without it, the body is ignored.
- Use the field name `target_date` (with an underscore), not `targetDate`.
- Status values are case-sensitive: `In Progress` works, `in progress` doesn't.

**`500 Data file is corrupted. Check courses.json.`**
`courses.json` contains invalid JSON, probably after a manual edit. Fix the JSON, or reset the file so it contains just `[]` (this deletes all courses).

**`500 Could not read or write the data file`**
The app doesn't have permission to write in the project folder, or the file is locked by another program. Check the folder permissions, and close any program that has `courses.json` open.

**My changes to `app.js` don't show up**
Restart the server, or run `npm run dev` so it restarts automatically.

## License

MIT
