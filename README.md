# Frigga Task Manager

A full-stack **MERN** (MongoDB, Express.js, React.js, Node.js) task management application for organizing work items, tracking progress across workflow stages, and prioritizing tasks.

## Problem & Solution

Teams and individuals often lose track of work across plain notes or disconnected checklists. **Frigga Task Manager** provides a focused workflow where users can create tasks with priorities, filter and search across titles and descriptions, update status inline, inspect full task metadata, and view real-time status counts.

## Features & Functionality

- **Kanban Board & List View Toggle**:
  - **Board View**: Three-column workflow (`Pending`, `In Progress`, `Completed`) with drag-and-drop cards, 1-click stage move buttons, and quick per-column `+` task creation.
  - **List View**: Paginated card list with inline status updates.
- **Full CRUD Workflow + Rich Task Metadata**:
  - Create, view details, edit, move across stages, and delete tasks
  - **Due Dates & Overdue Indicators**: Visual `Overdue` / `Due Today` badges and an `Overdue Only` filter
  - **Tags & Categories**: Multi-tag support (`DevOps`, `API`, `Database`, `Frontend`, etc.) with dynamic tag filtering
  - **Subtasks / Checklists**: Add checklist items in the form, track progress bars on cards, and toggle completion directly in the detail modal
- **Workspace Analytics & Utilities**:
  - Live summary counts, **Overall Completion** progress bar, **Priority Mix** distribution bar, **Dark / Light theme toggle**, **Export JSON**, **Clear Completed**, and **Load Sample Tasks** (`POST /api/tasks/seed`)
- **Search, Filtering, Sorting & Pagination**:
  - Case-insensitive search across `title`, `description`, and `tags`
  - Filter by `status`, `priority`, `tag`, and `overdue`
  - Sort by `createdAt`, `updatedAt`, `dueDate`, `title`, `status`, or `priority` (`asc` / `desc`)
  - Server-side pagination (`page`, `limit`)
- **Validation & Error Handling**:
  - Client-side required-field validation plus structured server-side validation (`details` per field)
  - ObjectId validation, JSON syntax error handling, Mongoose `ValidationError` / `CastError` handling, and centralized Express error middleware
- **API & Database Health Check**: Live `/api/health` indicator in the UI header.

## Technologies Used

- **MongoDB & Mongoose**: Persistent document storage and schema validation (`Task` model)
- **Express.js & Node.js**: RESTful API server, validation, filtering/pagination, and centralized error handling
- **React.js & Vite**: Component-based SPA frontend with dev proxy to `/api`

## Application Architecture

```text
FRIGGA/
├── client/                     # React.js (Vite) frontend
│   ├── src/
│   │   ├── api/tasksApi.js     # Fetch wrapper for backend REST API
│   │   ├── components/         # Header, StatsGrid, FilterBar, KanbanBoard, TaskCard, Modals, Pagination
│   │   ├── App.jsx             # Main application state and workflows
│   │   ├── main.jsx            # React entrypoint
│   │   ├── utils.js            # Shared constants & formatting helpers
│   │   └── index.css           # Responsive styles
│   ├── index.html
│   ├── vite.config.js          # Proxies /api to http://localhost:5000 in dev
│   └── package.json
├── server/                     # Node.js + Express + Mongoose backend
│   ├── controllers/
│   │   └── taskController.js   # CRUD, search/filter/pagination, validation helpers
│   ├── models/
│   │   └── Task.js             # Mongoose Task schema & indexes
│   ├── routes/
│   │   └── taskRoutes.js       # /api/tasks router
│   ├── tests/
│   │   └── taskController.test.js # Unit tests using node:test
│   ├── .env.example
│   ├── server.js               # Express app, middleware, /api/health, static dist serving
│   └── package.json
├── .gitignore
└── README.md
```

### REST API Endpoints

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/api/health` | API and MongoDB connection status |
| `GET` | `/api/tasks` | List tasks (`status`, `priority`, `tag`, `overdue`, `search`, `sortBy`, `order`, `page`, `limit`) + `pagination`, `summary`, and `availableTags` |
| `GET` | `/api/tasks/:id` | Get a single task by ObjectId |
| `POST` | `/api/tasks` | Create a new task (with optional `dueDate`, `tags`, `subtasks`) |
| `POST` | `/api/tasks/seed` | Seed sample tasks when the database is empty |
| `PUT` | `/api/tasks/:id` | Update task fields (`title`, `description`, `status`, `priority`, `dueDate`, `tags`, `subtasks`) |
| `DELETE` | `/api/tasks/completed` | Bulk delete all completed tasks |
| `DELETE` | `/api/tasks/:id` | Delete a task |

## Setup & Installation

### Prerequisites
- **Node.js** (v18+ recommended) and **npm**
- **MongoDB** running locally (default: `mongodb://127.0.0.1:27017/taskmanager`) or a MongoDB Atlas URI

### 1. Backend Setup
```bash
cd server
npm install
```

Create `server/.env` (or copy `server/.env.example`):
```env
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/taskmanager
```

### 2. Frontend Setup
```bash
cd client
npm install
```

## Running the Application

### Development Mode (two terminals)
1. Start the Express API server:
   ```bash
   cd server
   npm start
   ```
2. Start the React (Vite) dev server:
   ```bash
   cd client
   npm run dev
   ```
3. Open `http://localhost:5173` in your browser (Vite proxies `/api` requests to `http://localhost:5000`).

### Production Build (single server)
1. Build the React frontend:
   ```bash
   cd client
   npm run build
   ```
2. Start the backend server:
   ```bash
   cd server
   npm start
   ```
3. Open `http://localhost:5000` (Express serves `client/dist` automatically when built).

## Running Tests

Backend unit tests (`node:test`):
```bash
cd server
npm test
```

## Known Limitations

- Single-workspace task list without user authentication/multi-user accounts.
- Search uses case-insensitive regex matching rather than MongoDB text-search scoring.
- `server/package.json` defines `"dev": "nodemon server.js"`, which requires `nodemon` installed globally or added as a devDependency; `npm start` runs directly with `node server.js`.

## Deployment

- **Live Web App (Vercel):** https://frigga-cloud-ten.vercel.app/
- **Backend API (Render):** https://frigga-cloud-cxp6.onrender.com/api/health
- **GitHub Repository:** https://github.com/Ayush00029/FRIGGA_CLOUD
- **Database:** MongoDB Atlas

## Screenshots / Demonstration

### Dashboard & Empty State (Dark Mode)
![Dashboard Dark Mode](docs/screenshots/dashboard-dark.jpg)

### Create Task Modal (Due Date, Tags & Subtasks)
![Create Task Modal](docs/screenshots/create-task-modal.png)

### List View, Analytics & Filters (Light Mode)
![List View and Analytics Light Mode](docs/screenshots/list-light-analytics.jpg)

## AI Development Experience

I attempted to use the **Code0 VS Code Extension** as specified in the assessment instructions, but it did not function properly in my local IDE environment. To stay productive within the 72-hour deadline, I used an AI coding assistant during development and independently reviewed, tested, and deployed every part of the implementation.

### Specific Development & Verification Activities
1. **Backend Bug Identification & Fix**: Identified a missing `mongoose` import in `server/controllers/taskController.js`, dropped validation `details` in `server/server.js`, and missing `GET /api/tasks/:id` route; fixed async error forwarding (`asyncHandler`) and verified error payloads.
2. **Search, Filtering, Sorting & Pagination**: Implemented query validation and filtering across `status`, `priority`, `tag`, `overdue`, and escaped regex `search`, along with pagination metadata and MongoDB aggregation summary counts.
3. **React Frontend & Kanban Workflow**: Migrated the client to a modular React + Vite application (`Header`, `StatsGrid`, `FilterBar`, `KanbanBoard`, `TaskCard`, `TaskFormModal`, `TaskDetailModal`, `DeleteConfirmModal`, `Pagination`) with drag-and-drop stage transitions, Dark/Light theme toggle, and subtask checklists.
4. **Unit Testing & Debugging**: Added controller and validation unit tests in `server/tests/taskController.test.js` using `node:test`, caught and fixed an async resolution issue in the test helper (`runController`), and verified all tests locally.
5. **Cloud Deployment & Integration Verification**: Configured MongoDB Atlas, deployed the Express API to Render (`/api/health`), and deployed the React frontend to Vercel with `VITE_API_BASE`, verifying end-to-end CRUD and sample seeding in the live browser UI.
