# CivicSeva 🔌🚨

**AI-Powered Civic Grievance Management & Volunteering Platform**

CivicSeva is a state-of-the-art MERN stack web application designed to bridge the gap between citizens, municipal departments, and system administrators. By combining interactive mapping, real-time analytics, AI-assisted grievance classification, and a gamified volunteering ecosystem, it empowers local communities to take control of their public infrastructure.


## 🌟 Overview

CivicSeva changes the dynamic of civic grievance resolution. Instead of reports disappearing into a municipal black box, the platform exposes public tickets on a localized map. When city departments face backlogs, qualified citizen volunteers can claim open issues. When resolved, the original reporter verifies the proof of work before points and achievements are unlocked.

---
## 🎯 Problem Statement

Citizens often face delays and lack of transparency while reporting civic issues. Existing systems provide limited visibility into complaint progress and offer little community participation.

CivicSeva addresses this by enabling transparent issue tracking, community volunteering, real-time updates, and AI-assisted issue classification.
---
## ⭐ Key Features

- Role-Based Authentication (Citizen, Officer, Admin)
- Interactive Map-Based Issue Reporting
- AI-Powered Issue Classification
- Volunteer Management System
- Issue Resolution Validation Workflow
- Real-Time Notifications
- Leaderboards and Gamification
- Analytics Dashboard
- Geo-Spatial Search Using MongoDB 2dsphere Indexes


## 📸 Screenshots

### Citizen Dashboard

![Citizen Dashboard](screenshots/citizen-dashboard.png)

### Map View

![Map View](screenshots/map-view.png)

### Officer Dashboard

![Officer Dashboard](screenshots/officer-dashboard.png)

### Admin Dashboard

![Admin Dashboard](screenshots/admin-dashboard.png)

### Architecture Diagram

![Architecture Diagram](screenshots/architecture-diagram.png)


## 🏗️ Core Architecture Flow

The system employs a client-server MVC pattern backed by a document database and integrated AI analysis tools:

```text
       [Citizen / Officer / Admin Client]
                       │
             HTTPS REST & JSON Web Tokens
                       │
                       ▼
             [Express API Gateway]
                       │
        ┌──────────────┴──────────────┐
        ▼                             ▼
 [Auth Middleware]            [AI Helper Service]
 (JWT Verify & RBAC)          (Gemini NLP Analysis)
        │
        ▼
 [Mongoose Controller]
        │
        ├─────────────────────────────┐
        ▼                             ▼
  [MongoDB Store]             [ Base64 Image storage]
 (2dsphere Spatial)          (Evidence & Resolution Photos)
```

---

## 🚀 Features

### 1. Citizen Portal
* **Geospatial Proximity Feed**: Automatically fetches and maps issues within a **5km radius** of the user's browser location.
* **Smart Reporting Form**: Features voice-to-text dictation via the browser's native Web Speech API and **Gemini AI auto-classification** (which infers title, category, and urgency).
* **Volunteering Cycle**: Users can volunteer for open issues. Once approved by the Admin, the task moves to the "Assigned to Me" queue with a dynamic deadline countdown timer.
* **Validation Loop**: Volunteers submit base64 photo proofs. The issue status is updated to `PENDING_APPROVAL`, requiring the original reporter to approve it before closing the ticket.
* **Gamification & Leaderboard**: Earn points for reporting (+5 pts), validating (+10 pts), or resolving (+20 pts) issues. Features custom badge indicators (e.g., *Novice Watcher*, *City Sentinel*) and podium charts.

### 2. Department Officer Portal
* **Custom Workspace Titles**: Renders dynamic headers based on the officer's department (e.g., *Water Officer Dashboard*, *Roads Officer Dashboard*).
* **Targeted Backlog List**: Renders active complaints matching the officer's department, featuring searching, sorting, and severity filters.
* **Geographical Distribution Map**: Displays a Leaflet map plotting localized department issues.
* **Direct Resolution Upload**: Lets officers upload descriptions, notes, and photo proofs directly to clear the ticket queue.

### 3. Super Admin Portal
* **AI Summary Panel**: Automatically queries MongoDB statistics to generate a natural language AI summary overview of backlog densities and critical areas.
* **Grievance Console**: Allows administrators to reassign issue departments, change severity levels, or update ticket statuses dynamically.
* **Volunteer Approval Hub**: Evaluates and approves/rejects citizen requests to work on municipal concerns.
* **Audit Trail**: Tracks user sign-ups, category reassignments, and resolution submissions to ensure platform accountability.
* **Analytics Charts**: Renders visual representation charts using Recharts for department backlog density and open-vs-resolved ratios.

---


## 💻 Tech Stack

### Frontend
* **React.js**: Stateful single-page application framework.
* **Tailwind CSS**: Utility-first CSS styling framework.
* **React Router**: Client-side page routing.
* **React Leaflet (Leaflet.js)**: Interactive mapping container utilizing OpenStreetMap tiles.
* **Recharts**: Declarative SVG graphing components.
* **Axios**: Promised-based client-to-backend API communication.

### Backend
* **Node.js & Express.js**: Asynchronous event-driven server environment.
* **MongoDB & Mongoose**: NoSQL document store with standard geospatial schemas.
* **JWT (JSON Web Tokens)**: Stateless client-session validation.
* **bcryptjs**: Blowfish-based password encryption.
* **Gemini AI API**: Natural language processor for grievance analysis and summaries.
* Base64 Image Storage for issue evidence and resolution proof.

---

## 🗄️ Database Design

The system uses three core collections mapping relationships:

### 1. User
* `username`: `String` (Unique, Indexed)
* `email`: `String` (Unique, Indexed)
* `password`: `String` (Excluded from default selections)
* `role`: `String` (Enum: `CITIZEN`, `DEPT_OFFICER`, `ADMIN`)
* `department`: `String` (Enum: `HYGIENE`, `ROADS`, `ELECTRICITY`, `WATER`, `SAFETY`, `INFRA`, `OTHER`, `NONE`)
* `points`: `Number` (Default: 0)

### 2. Issue
* `title`: `String`
* `description`: `String`
* `category`: `String` (Enum matching department categories)
* `severity`: `String` (Enum: `Critical`, `High`, `Medium`, `Low`)
* `address`: `String`
* `location`: GeoJSON structure containing coordinates `[longitude, latitude]`. Supported by a `"location.coordinates": "2dsphere"` index.
* `photo`: `String` (Image URL/Base64 string)
* `status`: `String` (Enum: `OPEN`, `ASSIGNED`, `PENDING_APPROVAL`, `RESOLVED`)
* `citizen`: `ObjectId` (References User - Reporter)
* `assignedUser`: `ObjectId` (References User - Volunteer Assignee)
* `communityDeadline`: `Date`
* `resolvedBy`: `ObjectId` (References User - Resolver)
* `resolutionProof`: `String`

### 3. AuditLog
* `action`: `String`
* `performedBy`: `ObjectId` (References User)
* `targetId`: `ObjectId` (References target collection doc)
* `details`: `String`

---

## 🔌 API Endpoints

### Auth Paths (`/api/auth`)
* `POST /register` - Register a new user. Enforces single-admin check constraint.
* `POST /login` - Sign in and receive JWT.
* `GET /me` - Retrieve user profile details.

### Issue Paths (`/api/issues`)
* `POST /` - Report a new issue.
* `GET /` - Fetch all issues (supports `lat`, `lng`, `distance` query params).
* `POST /analyze` - Analyze description transcript using Gemini.
* `PUT /:id/resolve` - Submit proof of resolution.
* `PUT /:id/approve` - Approve resolution and close ticket.

### Volunteer Paths (`/api/volunteer`)
* `POST /request/:id` - Submit volunteer request for an issue.
* `GET /requests` - Fetch all pending volunteer requests (Admin only).
* `PUT /requests/:id/approve` - Approve volunteer assignment (Admin only).

---

## 🛠️ Installation & Setup

### Prerequisites
* **Node.js** (v18 or higher recommended)
* **MongoDB** (Local instance or Atlas cloud cluster)
* **Gemini API Key** (Required for text analysis features)

---

### 1. Backend Environment Setup
1. Navigate to the backend directory:
   ```bash
   cd backend
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Create a `.env` file in the root of the `backend/` directory:
   ```env
   PORT=5000
   MONGO_URI=mongodb://localhost:27017/civicseva_auth
   JWT_SECRET=your_jwt_signature_secret_key
   JWT_EXPIRE=24h
   GEMINI_API_KEY=your_google_gemini_api_key
   ```
4. Run the database seed/initialization or start the dev server directly:
   ```bash
   npm run dev
   ```

---

### 2. Frontend Setup
1. Navigate to the frontend directory:
   ```bash
   cd ../frontend
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Start the Vite development server:
   ```bash
   npm run dev
   ```
4. Build the production package to test compilation:
   ```bash
   npm run build
   ```

---
## 📊 Highlights

- 3 User Roles
- 20+ Civic Issue Categories
- Geo-Spatial Issue Search within 5km Radius
- JWT-Based Authentication
- AI-Assisted Issue Analysis using Gemini
- Interactive GIS Mapping using Leaflet

---



## 🚀 Future Enhancements

- Mobile Application
- Push Notifications
- Cloud-Based Image Storage
- Duplicate Issue Detection using AI
- Multi-Language Support
- Government Portal Integration
- Advanced Analytics Dashboard

----
## 👨‍💻 Author

Shivaji  Ganesh Gande

B.Tech Computer Science

Project: CivicSeva - AI Powered Civic Grievance Management Platform
