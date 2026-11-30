# MockMate AI - AI Mock Interview Platform

A full-stack app that runs realistic technical and HR mock interviews. An AI interviewer (Google Gemini) asks one question at a time, adapts to your answers, scores each response and produces a detailed report with a study plan. No login or registration: each browser gets an anonymous id.

| Layer | Technology |
|---|---|
| Frontend | React 18 + Vite, Tailwind CSS, Recharts, jsPDF |
| Backend | Java 25, Spring Boot 3.5 (REST, JPA, Validation) |
| Database | MySQL 8 |
| AI | Gemini API (called only from the backend) |
| API testing | Postman collection in `postman/` |

## Features
- Dashboard: stats, performance chart, recent sessions, strongest/weakest topics, one-click quick starts
- Setup: 11 categories, 3 difficulties, 5/10/15 questions, text or voice mode
- Live interview: one question at a time, adaptive follow-ups, countdown timer, progress, exit confirmation, speech-to-text (mic) and text-to-speech
- Per-answer AI feedback: score /10, what was right, missing points, suggestions, follow-up question; ideal answer hidden until you click it
- Report: overall score /100, level, technical/clarity/concept scores, charts, weak/strong topics, study topics, improvement plan, PDF export
- History (view / resume / delete), analytics with AI performance analysis, settings, dark/light theme, toasts, empty and loading states

## Project structure
```
ai-mock-interview-platform/
  backend/    Spring Boot API (controller / service / repository / model / dto / exception)
  frontend/   React app
  database/   schema.sql (optional, Hibernate creates tables automatically)
  postman/    Postman collection
```

## Setup

### 1. Prerequisites
Java 25+, Maven 3.9+, Node 18+, MySQL 8 running locally, and a free Gemini API key from https://aistudio.google.com/apikey

### 2. Backend
```bash
cd backend
cp .env.example .env        # Windows: copy .env.example .env
# edit .env: GEMINI_API_KEY, DB_USERNAME, DB_PASSWORD
mvn spring-boot:run
```
The database `ai_mock_interview` and its tables are created automatically on first start. API: http://localhost:8080 (health check: `/api/health`).
Always start the backend from the `backend` folder so `.env` is found. Alternatively set the same names as real environment variables.

### 3. Frontend
```bash
cd frontend
npm install
npm run dev
```
Open http://localhost:5173. The dev server proxies `/api` to port 8080.

### 4. Production build
```bash
cd frontend && npm run build        # output in frontend/dist
cd backend && mvn clean package     # java -jar target/ai-mock-interview-1.0.0.jar
```
When hosting the API on another domain, set `VITE_API_URL` before building and add the site URL to `CORS_ALLOWED_ORIGINS`.

## REST API
All requests need the header `X-Client-Id` (the frontend generates it).

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/api/interviews` | Create interview, generate first question |
| GET | `/api/interviews` | History |
| GET | `/api/interviews/{id}` | Session with current question |
| POST | `/api/interviews/{id}/answers` | Submit answer, AI evaluation |
| POST | `/api/interviews/{id}/next` | Next adaptive question |
| POST | `/api/interviews/{id}/complete` | Finish, generate report |
| GET | `/api/interviews/{id}/report` | Get report |
| DELETE | `/api/interviews/{id}` | Delete session |
| DELETE | `/api/interviews` | Delete all sessions of this client |
| GET | `/api/dashboard/stats` | Dashboard statistics |
| GET | `/api/analytics/performance` | Trends, category averages, recommendation |
| GET | `/api/analytics/ai-insights` | AI performance analysis |
| GET | `/api/health` | Status and whether the AI key is configured |

Import `postman/AI-Mock-Interview.postman_collection.json` into Postman and run requests 1-6 in order.

## Security notes
- The Gemini key lives only in `backend/.env` (git-ignored) and is never sent to the browser.
- Candidate answers are wrapped in tags and the model is told to treat them as data (basic prompt-injection resistance).
- Sessions are scoped by the anonymous client id, so one browser cannot read another's interviews unless it knows the id. This is not authentication; add real auth before putting sensitive data in it.

## Troubleshooting
- **"Gemini API key is not configured"**: fill `GEMINI_API_KEY` in `backend/.env` and restart.
- **"Gemini model not found"**: change `GEMINI_MODEL` (default `gemini-3.5-flash-lite`) to a model your key supports.
- **Rate limit (429)**: the free tier is limited; wait a few seconds. The backend retries automatically.
- **MySQL access denied**: check `DB_USERNAME` / `DB_PASSWORD`.
- **Mic does not work**: use Chrome or Edge and allow microphone access.
