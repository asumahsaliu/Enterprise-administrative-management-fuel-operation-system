# Requirements Document

## Introduction

This document defines the requirements for the **System Run Requirements** feature of EAMFOS
(Enterprise Administrative Management and Fuel Operations System). The feature covers everything a
developer or operator needs to know to set up, configure, and run the full EAMFOS stack locally —
including prerequisites, installation, environment configuration, startup procedures, demo
credentials, and health verification.

EAMFOS is a full-stack web application consisting of:
- A **Backend** REST API built with Node.js and Express, running on port 5000, using an in-memory
  data store, JWT-based authentication, and bcrypt password hashing.
- A **Frontend** single-page application built with React 19 and Vite, running on port 5173,
  communicating with the backend via Axios.

---

## Glossary

- **EAMFOS**: Enterprise Administrative Management and Fuel Operations System — the full-stack
  application described by these requirements.
- **Backend**: The Node.js/Express REST API server located in the `backend/` directory.
- **Frontend**: The React 19/Vite single-page application located in the `frontend/` directory.
- **Operator**: A developer or system administrator responsible for installing and running EAMFOS.
- **Demo_User**: A pre-seeded user account available in the in-memory data store for
  demonstration and testing purposes.
- **JWT_Secret**: The secret key used by the Backend to sign and verify JSON Web Tokens, configured
  via the `JWT_SECRET` environment variable.
- **In-Memory_Store**: The runtime data store used by the Backend; all data is reset when the
  Backend process restarts.
- **Health_Endpoint**: The HTTP endpoint `GET /api/health` exposed by the Backend that returns the
  current API status.
- **Node.js**: The server-side JavaScript runtime required to execute the Backend.
- **npm**: The Node Package Manager used to install dependencies and run scripts for both Backend
  and Frontend.
- **Vite**: The frontend build tool and development server used by the Frontend.
- **nodemon**: A development utility that automatically restarts the Backend when source files
  change.
- **CORS**: Cross-Origin Resource Sharing policy configured on the Backend to allow requests from
  the Frontend origin `http://localhost:5173`.

---

## Requirements

### Requirement 1: Node.js and npm Prerequisite

**User Story:** As an Operator, I want clear minimum version requirements for Node.js and npm, so
that I can ensure my local environment is compatible with EAMFOS before attempting installation.

#### Acceptance Criteria

1. THE Documentation SHALL state that Node.js version 18.0.0 or higher is required to run EAMFOS.
2. THE Documentation SHALL state that npm version 8.0.0 or higher is required to install
   dependencies and run scripts.
3. THE Documentation SHALL provide the exact commands `node --version` and `npm --version` that the
   Operator can use to verify installed versions.
4. IF the Operator's Node.js version is below 18.0.0, THEN THE Documentation SHALL direct the
   Operator to the official Node.js download page at `https://nodejs.org` to obtain a compatible
   version.

---

### Requirement 2: Repository Acquisition

**User Story:** As an Operator, I want instructions for obtaining the EAMFOS source code, so that
I have the project files available before installation.

#### Acceptance Criteria

1. THE Documentation SHALL instruct the Operator to clone the repository or extract the project
   archive into a local directory.
2. THE Documentation SHALL specify that the project root contains two subdirectories: `backend/`
   and `frontend/`.
3. WHEN the Operator navigates to the project root, THE Documentation SHALL confirm the expected
   top-level directory structure so the Operator can verify a complete checkout.

---

### Requirement 3: Backend Dependency Installation

**User Story:** As an Operator, I want step-by-step instructions for installing Backend
dependencies, so that all required Node.js packages are available before starting the Backend
server.

#### Acceptance Criteria

1. THE Documentation SHALL instruct the Operator to open a terminal and navigate to the `backend/`
   directory.
2. THE Documentation SHALL provide the exact command `npm install` to install all Backend
   dependencies listed in `backend/package.json`.
3. THE Documentation SHALL list the production dependencies installed: `express` (4.18.2),
   `cors` (2.8.5), `bcryptjs` (2.4.3), `jsonwebtoken` (9.0.2), and `uuid` (9.0.0).
4. THE Documentation SHALL list the development dependency installed: `nodemon` (3.0.2).
5. WHEN `npm install` completes successfully, THE Documentation SHALL confirm that the
   `backend/node_modules/` directory is populated.

---

### Requirement 4: Frontend Dependency Installation

**User Story:** As an Operator, I want step-by-step instructions for installing Frontend
dependencies, so that all required packages are available before starting the Frontend
development server.

#### Acceptance Criteria

1. THE Documentation SHALL instruct the Operator to open a separate terminal and navigate to the
   `frontend/` directory.
2. THE Documentation SHALL provide the exact command `npm install` to install all Frontend
   dependencies listed in `frontend/package.json`.
3. THE Documentation SHALL list the runtime dependencies installed: `react` (^19.2.6),
   `react-dom` (^19.2.6), `react-router-dom` (^7.18.0), `axios` (^1.18.0),
   `recharts` (^3.8.1), and `lucide-react` (^1.21.0).
4. WHEN `npm install` completes successfully, THE Documentation SHALL confirm that the
   `frontend/node_modules/` directory is populated.

---

### Requirement 5: Environment Configuration

**User Story:** As an Operator, I want to understand the environment variables available for
EAMFOS, so that I can configure the system appropriately for my environment.

#### Acceptance Criteria

1. THE Documentation SHALL describe the `PORT` environment variable for the Backend, which
   defaults to `5000` when not set.
2. THE Documentation SHALL describe the `JWT_SECRET` environment variable for the Backend, which
   defaults to the string `eamfos-super-secret-key-2024` when not set.
3. THE Documentation SHALL warn the Operator that the default `JWT_SECRET` value is insecure and
   MUST be replaced with a strong, unique secret in any non-local or shared environment.
4. THE Documentation SHALL instruct the Operator to create a `backend/.env` file to set
   environment variables, and provide an example file with entries for `PORT` and `JWT_SECRET`.
5. THE Documentation SHALL state that the Frontend requires no environment variable configuration
   for local development, as the backend base URL `http://localhost:5000/api` is hardcoded in
   `frontend/src/api/client.js`.
6. WHERE a custom `PORT` is set for the Backend, THE Documentation SHALL instruct the Operator to
   update the `baseURL` in `frontend/src/api/client.js` and the CORS origin in
   `backend/src/index.js` to match.

---

### Requirement 6: Starting the Backend Server

**User Story:** As an Operator, I want clear instructions for starting the Backend server in both
development and production modes, so that the REST API is available for the Frontend to consume.

#### Acceptance Criteria

1. THE Documentation SHALL provide the command `npm run dev` (which uses nodemon) for starting
   the Backend in development mode with automatic restart on file changes.
2. THE Documentation SHALL provide the command `npm start` (which uses `node src/index.js`) for
   starting the Backend in production mode without file-watching.
3. WHEN the Backend starts successfully, THE Documentation SHALL state that the Operator will see
   the startup banner in the terminal, confirming the server is listening on port 5000.
4. THE Documentation SHALL identify the startup banner text that confirms a successful start:
   `EAMFOS API Server running on port 5000`.
5. THE Documentation SHALL instruct the Operator to verify the Backend is running by making a
   GET request to `http://localhost:5000/api/health`, which returns
   `{"status":"ok","service":"EAMFOS API"}`.
6. THE Documentation SHALL state that all commands must be run from within the `backend/`
   directory.

---

### Requirement 7: Starting the Frontend Development Server

**User Story:** As an Operator, I want clear instructions for starting the Frontend development
server, so that the EAMFOS web interface is accessible in a browser.

#### Acceptance Criteria

1. THE Documentation SHALL provide the command `npm run dev` for starting the Vite development
   server from the `frontend/` directory.
2. WHEN the Frontend starts successfully, THE Documentation SHALL state that Vite will output the
   local URL `http://localhost:5173` in the terminal.
3. THE Documentation SHALL instruct the Operator to open `http://localhost:5173` in a web browser
   to access the EAMFOS login page.
4. THE Documentation SHALL state that the Backend MUST be running before the Frontend is opened in
   a browser, as all data operations require the Backend API.
5. THE Documentation SHALL state that all commands must be run from within the `frontend/`
   directory.

---

### Requirement 8: Startup Order and Concurrency

**User Story:** As an Operator, I want to know the correct order for starting EAMFOS services, so
that the system initialises without connectivity errors.

#### Acceptance Criteria

1. THE Documentation SHALL state that the Backend MUST be started before the Frontend development
   server.
2. THE Documentation SHALL instruct the Operator to use two separate terminal sessions: one for
   the Backend process and one for the Frontend process.
3. THE Documentation SHALL confirm that both processes run concurrently during normal operation
   and neither should be terminated while the system is in use.
4. IF the Backend process is stopped while the Frontend is running, THEN THE Documentation SHALL
   note that all Frontend API calls will fail with network errors until the Backend is restarted.

---

### Requirement 9: Demo Credentials

**User Story:** As an Operator or tester, I want a list of pre-seeded demo credentials for each
user role, so that I can log in and explore all areas of the application without creating new
accounts.

#### Acceptance Criteria

1. THE Documentation SHALL list the Admin demo credential: email `admin@petrocore.com`,
   password `Admin@1234`, role `admin`.
2. THE Documentation SHALL list the Manager demo credential: email `manager@petrocore.com`,
   password `Manager@1234`, role `manager`.
3. THE Documentation SHALL list the Employee demo credential: email `john.doe@petrocore.com`,
   password `Employee@1234`, role `employee`.
4. THE Documentation SHALL describe the access level for each role:
   - `admin` — full system access including employee management, payroll, fuel operations, assets,
     and reports.
   - `manager` — access to fuel station operations, stock transfers, sales recording, and leave
     request management.
   - `employee` — access to personal dashboard, attendance clock-in/out, leave requests, and
     banking details.
5. THE Documentation SHALL warn the Operator that the In-Memory_Store resets on every Backend
   restart, restoring all demo data to its seeded state.

---

### Requirement 10: In-Memory Store Behaviour and Data Persistence

**User Story:** As an Operator, I want to understand the data persistence model of EAMFOS, so
that I have correct expectations about data retention across restarts.

#### Acceptance Criteria

1. THE Documentation SHALL state that EAMFOS uses an In-Memory_Store and does not persist data to
   a database or file system.
2. WHEN the Backend process is restarted, THE Documentation SHALL state that all data changes made
   during the previous session are lost and the store is re-initialised from seed data.
3. THE Documentation SHALL list the data seeded on startup: company (PetroCore Enterprises Ltd),
   four user accounts, three employee records, payroll runs, fuel depots, two fuel stations, depot
   and station stock, sample stock transfers, 30 days of fuel sales history, leave balances, and
   two assets.
4. THE Documentation SHALL advise the Operator that the In-Memory_Store is intended for
   development and demonstration only, and is not suitable for production use without replacing it
   with a persistent data store.

---

### Requirement 11: CORS Configuration

**User Story:** As an Operator, I want to understand the CORS configuration of the Backend, so
that I can diagnose and resolve cross-origin request errors if they occur.

#### Acceptance Criteria

1. THE Documentation SHALL state that the Backend allows cross-origin requests only from
   `http://localhost:5173` by default.
2. WHERE the Frontend is served from a different origin, THE Documentation SHALL instruct the
   Operator to update the `origin` value in the `cors()` middleware call in
   `backend/src/index.js` to match the Frontend's actual origin.
3. THE Documentation SHALL state that the CORS configuration includes `credentials: true` to
   support Authorization header forwarding from the Frontend.

---

### Requirement 12: Authentication and JWT Configuration

**User Story:** As an Operator, I want to understand how EAMFOS authentication works, so that I
can configure it correctly and understand session behaviour.

#### Acceptance Criteria

1. THE Documentation SHALL state that EAMFOS uses JWT Bearer token authentication; the token is
   stored in `localStorage` under the key `eamfos_token`.
2. THE Documentation SHALL state that JWT tokens expire after 8 hours, after which the user must
   log in again.
3. THE Documentation SHALL state that after 3 consecutive failed login attempts, the account is
   locked for 15 minutes.
4. THE Documentation SHALL state that the JWT_Secret used to sign tokens is read from the
   `JWT_SECRET` environment variable, defaulting to `eamfos-super-secret-key-2024` if the
   variable is not set.
5. WHEN the Backend is restarted, THE Documentation SHALL note that all previously issued tokens
   are invalidated because the in-memory token deny list is cleared, requiring all users to log
   in again.

---

### Requirement 13: Health Check Verification

**User Story:** As an Operator, I want a simple way to verify the Backend is running correctly
after startup, so that I can confirm the system is ready before opening the Frontend.

#### Acceptance Criteria

1. THE Documentation SHALL instruct the Operator to send a GET request to
   `http://localhost:5000/api/health` to verify the Backend is running.
2. WHEN the Backend is running correctly, THE Documentation SHALL state that the Health_Endpoint
   returns HTTP status 200 with a JSON body containing `"status": "ok"`,
   `"service": "EAMFOS API"`, a `"timestamp"` field, and `"version": "1.0.0"`.
3. THE Documentation SHALL provide a `curl` command example:
   `curl http://localhost:5000/api/health` for operators using a command-line tool.
4. IF the Health_Endpoint returns a connection error, THEN THE Documentation SHALL direct the
   Operator to verify that the Backend process is running and listening on port 5000.

---

### Requirement 14: Complete Quick-Start Summary

**User Story:** As an Operator, I want a concise quick-start section that lists all setup and
startup steps in order, so that I can get EAMFOS running without reading the full documentation.

#### Acceptance Criteria

1. THE Documentation SHALL include a Quick-Start section that lists all steps in sequential order,
   from cloning the repository to opening the application in a browser.
2. THE Documentation SHALL present the Quick-Start steps as a numbered list with the exact
   commands to run at each step.
3. THE Quick-Start section SHALL cover: (a) prerequisite check, (b) navigate to `backend/` and
   run `npm install`, (c) start the Backend with `npm run dev`, (d) navigate to `frontend/` and
   run `npm install`, (e) start the Frontend with `npm run dev`, (f) verify health endpoint, and
   (g) open `http://localhost:5173` in a browser.
4. THE Quick-Start section SHALL include the demo credentials table for immediate reference.
