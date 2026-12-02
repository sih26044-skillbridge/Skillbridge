# SkillBridge — SIH26044

**Portal for Academia–Industry Collaboration for Skill Mapping, Internships and Placement**

SkillBridge connects students, colleges, and corporate recruiters through a unified placement platform. It automates skill extraction from PDF resumes, calculates transparent candidate-to-job match scores, provides applicant tracking, and generates personalized learning roadmaps to help students bridge skill gaps.

---

## 🚀 Key Features

### 1. Role-Based Portals

Three distinct roles with dedicated functionality:

- **Student:** Upload PDF resumes, automatically extract skills, manually manage proficiencies, extract project descriptions, explore job recommendations, analyze matched and missing skills, track applications, review personal Career Insights, and create personalized learning roadmaps.
- **Recruiter:** Post internships and jobs with required skill criteria, review candidates ranked by skill match score, inspect student skill portfolios, and update recruitment statuses.
- **Admin:** View platform analytics, including total students, recruiters, jobs, applications, and resumes, along with application status breakdowns and user management.

### 2. Resume Parsing & Skill Extraction

- Powered by `pdf-parse` in Node.js.
- Extracts technical skills from uploaded PDF resumes.
- Normalizes common technical acronyms, such as `ML` → `Machine Learning`, `JS` → `JavaScript`, and `NLP` → `Natural Language Processing`.
- Uses word-boundary matching to reduce false positives, such as matching `Java` inside `JavaScript` or `Git` inside `Digital`.
- Supports project description extraction from the resume's Projects section.

### 3. Deterministic Job Match Scoring

SkillBridge calculates candidate-to-job compatibility using a transparent skill-based formula:

\[
\text{Match Score} =
\left(
\frac{\text{Matched Required Skills}}
{\text{Total Required Skills}}
\right) \times 100
\]

Students can see:
- Matched skills they already possess.
- Missing skills required by the job.
- Their overall job match percentage.

### 4. Personalized Learning Roadmap

Students can create a learning roadmap based on a target job role.

The roadmap feature:

- Allows students to select a target job from the available job catalog.
- Compares the student's existing skills against the target job's required skills.
- Identifies matched skills and missing skills.
- Generates learning milestones for missing skills.
- Provides skill-specific learning resource search links.
- Allows students to mark milestones as completed or pending.
- Tracks overall learning progress as a percentage.
- Saves roadmap data in MongoDB so progress remains available across sessions.
- Reuses an existing roadmap for the same student and target job instead of creating duplicates.

This helps students understand what they need to learn to become better candidates for their target roles.

---

## 🛠️ Technology Stack

| Layer | Technologies |
|---|---|
| Frontend | React 19, Vite, Tailwind CSS v4 |
| Routing | React Router v7 |
| HTTP Client | Axios |
| UI Icons | Lucide React |
| Backend | Node.js 20+, Express.js |
| Database | MongoDB |
| ODM | Mongoose |
| Authentication | JWT (`jsonwebtoken`), bcrypt |
| File Parsing | pdf-parse |
| Middleware | CORS |
| Skill Matching | Skill dictionary and keyword matching |

---

## ⚡ Quick Start Guide

### Prerequisites

Make sure the following are installed:

- Node.js 20 or later
- npm
- MongoDB running locally on port `27017`, or a MongoDB Atlas connection string
- Git

### 1. Clone the Repository

```bash
git clone https://github.com/sih26044-skillbridge/Skillbridge.git
cd Skillbridge
```

### 2. Backend Setup

Open a terminal in the project root:

```powershell
cd backend

# Install backend dependencies
npm install

# Create the environment file
Copy-Item .env.example .env
```

Open `backend/.env` and configure the required environment variables. Set your MongoDB connection string, JWT secret, and other values required by `.env.example`.

For a local MongoDB installation, the connection string is typically:

```env
MONGODB_URI=mongodb://localhost:27017/skillbridge
```

Initialize the database with canonical skills, demo users, and sample jobs:

```powershell
npm run seed
```

Start the backend development server:

```powershell
npm run dev
```

The backend API will be available at:

- API Base URL: `http://localhost:8000/api/`
- Health Check: `http://localhost:8000/api/health`

Keep this terminal running.

### 3. Frontend Setup

Open a **second terminal** in the project root:

```powershell
cd frontend

# Install frontend dependencies
npm install

# Start the Vite development server
npm run dev
```

Open the application in your browser:

`http://localhost:5173`

### 4. Production Build

To create a frontend production build:

```powershell
cd frontend
npm run build
```

### Important Database Note

The backend connects to the MongoDB database configured in `.env` and initializes the required indexes during startup.

Run `npm run seed` to populate the initial skill catalog, demo accounts, and sample jobs. If you are using an existing database, back up your data before making schema or model changes.

---

## 👥 Demo Accounts

Use the demo account autofill buttons on the Login page (`/login`) or enter the credentials manually.

| Role | Username | Password | Purpose |
|---|---|---|---|
| Student (Data/ML) | `arjun_student` | `student123` | Python, SQL, Pandas, NumPy, Git |
| Student (Full Stack) | `priya_student` | `student123` | React, JavaScript, HTML, CSS, Django |
| Recruiter (TechCorp) | `techcorp_recruiter` | `recruiter123` | Enterprise job postings |
| Recruiter (AI Labs) | `aidynamics_recruiter` | `recruiter123` | AI and analytics postings |
| Platform Admin | `admin` | `admin123` | Admin dashboard and platform management |

---

## 📡 REST API Reference

All endpoints use the `/api` base path. Protected endpoints require authentication.

### Authentication

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/auth/register` | Register a student or recruiter |
| POST | `/api/auth/login` | Login and receive authentication tokens |
| POST | `/api/auth/logout` | Invalidate user session |
| GET | `/api/auth/me` | Retrieve authenticated user profile |

### Students

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/students/profile` | Fetch student academic profile and skills |
| PUT | `/api/students/profile` | Update student profile |
| POST | `/api/students/upload-resume` | Upload PDF resume and extract skills |
| POST | `/api/students/extract-projects` | Extract and save project details from the latest resume |
| GET | `/api/students/skills` | List student skills |
| POST | `/api/students/skills` | Add a manual skill |
| DELETE | `/api/students/skills/:id` | Remove a student skill |

### Recommendations & Jobs

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/recommendations` | Get ranked job recommendations with skill analysis |
| GET | `/api/jobs` | Search and filter active jobs |
| GET | `/api/jobs/:id` | Retrieve job details and skill match analysis |
| POST | `/api/jobs` | Create a job posting (Recruiter only) |
| DELETE | `/api/jobs/:id` | Delete a job posting (Recruiter owner only) |

### Applications

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/applications` | Submit a job application (Student only) |
| GET | `/api/applications/my` | View submitted applications and statuses |
| GET | `/api/jobs/:id/applications` | View applicants for a job (Recruiter only) |
| PATCH | `/api/applications/:id/status` | Update an application's recruitment status |
| PATCH | `/api/applications/:id/withdraw` | Withdraw an owned active application with a required reason (Student only) |

Application statuses include `Applied`, `Under Review`, `Shortlisted`, `Interview Scheduled`, `Rejected`, `Selected`, and `Withdrawn`. Withdrawal reason and details, along with the withdrawal timestamp, are stored on the application record. The Mongoose schema adds these fields with backward-compatible defaults, so existing MongoDB records remain readable without a separate migration.

### Career Insights

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/analytics/student/overview?range=30d` | Return student-scoped status, activity, role, skill-gap, and suggestion analytics |
| GET | `/api/analytics/student/application-history` | Search, filter, sort, and paginate the student's application history |
| GET | `/api/analytics/student/report` | Download a PDF report for the authenticated student |

Supported activity ranges are `7d`, `30d`, `3m`, `6m`, and `all`. Status trends use the current application status and its latest `statusUpdatedAt`; earlier status transitions are not available in the existing application model and are not inferred.

### Notifications

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/notifications` | List the authenticated user's latest notifications |
| GET | `/api/notifications?limit=50&cursor=<notification-id>` | Page through older notifications |
| GET | `/api/notifications/unread-count` | Get the authenticated user's unread count |
| PATCH | `/api/notifications/:id/read` | Mark one owned notification as read |
| PATCH | `/api/notifications/mark-all-read` | Mark all owned notifications as read |

Admin notifications are generated for student/recruiter registrations, new job postings, application submissions, and application status changes. The shared bell polls for updates, and each role can view its own paginated feed at `/student/notifications`, `/recruiter/notifications`, or `/admin/notifications`. Admin activity messages avoid exposing student/recruiter contact details.

### Personalized Learning Roadmaps

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/roadmaps/` | Create a roadmap for a selected target job or retrieve the existing one |
| GET | `/api/roadmaps/` | Retrieve the authenticated student's roadmaps |
| PATCH | `/api/roadmaps/:id/milestones/:milestoneId` | Update a milestone's completion status |

### Admin

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/admin/dashboard` | Retrieve platform analytics and status breakdown |
| GET | `/api/admin/users` | Retrieve platform users with role filters |
| PATCH | `/api/admin/jobs/:id/toggle-active` | Toggle job active/inactive status |

### Utility

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/skills` | List canonical skills in the catalog |
| GET | `/api/health` | Check API health |

---

## 📁 Project Structure

```text
Skillbridge/
│
├── backend/
│   ├── src/
│   │   ├── controllers/
│   │   ├── models/
│   │   ├── routes/
│   │   ├── services/
│   │   └── index.js
│   ├── tests/
│   ├── .env.example
│   └── package.json
│
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   ├── context/
│   │   ├── pages/
│   │   ├── services/
│   │   └── App.jsx
│   └── package.json
│
└── README.md
```

---

## 🧪 Testing

### Backend Tests

From the backend directory:

```powershell
npm test
```

### Frontend Build Verification

From the frontend directory:

```powershell
npm run build
```

---

## 🪟 Windows PowerShell Setup

For Windows users, use the following commands instead of Unix-specific commands:

```powershell
# From the project root
cd backend

# Create the environment file
Copy-Item .env.example .env

# Start the backend
npm run dev
```

Open another PowerShell terminal:

```powershell
# From the project root
cd frontend

# Start the frontend
npm run dev
```

Make sure MongoDB is running before starting the backend.

---

## 🎯 Project Objective

SkillBridge aims to reduce the gap between academic learning and industry requirements by connecting student skill profiles with real job requirements.

With resume-based skill extraction, transparent job matching, application tracking, and personalized learning roadmaps, the platform helps students identify skill gaps and take structured steps toward employability.

**Project ID:** SIH26044

**Repository:** https://github.com/sih26044-skillbridge/Skillbridge