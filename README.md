# MockMate AI

MockMate AI is a full-stack mock interview platform. Choose an interview topic or upload a PDF resume, answer questions from an AI interviewer, and get feedback, scoring, and a personalized report.

| Layer | Technology |
|---|---|
| Frontend | React 18, Vite, Tailwind CSS, Recharts, jsPDF |
| Backend | Java 25, Spring Boot 3.5, Spring Data JPA |
| Database | MySQL 8 |
| AI | Google Gemini API with optional Groq fallback |
| PDF parsing | Apache PDFBox |

## Features

- Technical, HR, mixed, and resume-based interviews with adjustable difficulty and question count
- Text and voice interview modes, with speech recognition and text-to-speech where supported
- Adaptive questions and per-answer AI feedback
- Performance dashboard, interview history, analytics, and downloadable PDF reports
- PDF resume upload and text extraction for personalized questions
- Optional interview coach chat for quick concept explanations during a live interview; it does not change interview progress
- Light and dark themes
- Anonymous browser profiles; no account is required

## Project structure

```text
backend/       Spring Boot API and PDF resume parser
frontend/      React application
database/      Optional SQL schema
postman/       Postman API collection
docker-compose.yml
```

## Run with Docker

Docker is the quickest way to run the frontend, backend, and MySQL together. Install Docker Desktop with Docker Compose, then from the repository root run:

```powershell
Copy-Item .env.docker.example .env
```

Edit the new root `.env` file. Set `GEMINI_API_KEY` to your key from [Google AI Studio](https://aistudio.google.com/apikey), and replace the example database passwords. Then start the app:

```bash
docker compose up --build -d
```

Open [http://localhost:5173](http://localhost:5173). The frontend serves the production build and routes `/api` requests to the backend. MySQL data is stored in a named Docker volume and is retained when you stop the services with:

```bash
docker compose down
```

Useful Docker commands:

```bash
docker compose logs -f backend  # Follow backend logs
docker compose ps               # Show service status
docker compose restart backend  # Restart the API after configuration changes
```

Add a Gemini key or an optional Groq key to use AI features. When both are configured, Gemini is tried first and Groq is used if Gemini is unavailable. For Groq, create a key in GroqCloud and set `GROQ_API_KEY` in the root `.env`. The default fallback model is `openai/gpt-oss-20b`.

## Run locally without Docker

### Requirements

- Java 25+
- Maven 3.9+
- Node.js 18+
- MySQL 8
- A Gemini API key for AI features

### 1. Configure and start the backend

In a terminal:

```powershell
cd backend
Copy-Item .env.example .env
```

Set `GEMINI_API_KEY`, `DB_USERNAME`, and `DB_PASSWORD` in `backend/.env`. Make sure MySQL is running and the configured database user can create the `ai_mock_interview` database. Then start Spring Boot from the `backend` directory so it can load `.env`:

```bash
mvn spring-boot:run
```

The API runs at `http://localhost:8080`; the health endpoint is `http://localhost:8080/api/health`.

### 2. Start the frontend

In a second terminal:

```bash
cd frontend
npm install
npm run dev
```

Open [http://localhost:5173](http://localhost:5173). In development, Vite proxies `/api` requests to the backend on port 8080. Set `VITE_PROXY_TARGET` if the backend is running elsewhere.

## Production builds

Build the frontend:

```bash
cd frontend
npm ci
npm run build
```

Build the backend executable JAR:

```bash
cd backend
mvn clean package
```

The frontend build is written to `frontend/dist`; the backend JAR is written to `backend/target/`.

## REST API

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/api/resume/parse` | Extract text from an uploaded PDF resume |
| POST | `/api/interviews` | Create an interview and generate its first question |
| GET | `/api/interviews` | List this browser's interviews |
| GET | `/api/interviews/{id}` | Get an interview session |
| POST | `/api/interviews/{id}/answers` | Submit an answer and get AI feedback |
| POST | `/api/interviews/{id}/coach` | Ask the live interview coach a side question |
| POST | `/api/interviews/{id}/next` | Generate the next question |
| POST | `/api/interviews/{id}/complete` | Complete an interview and generate its report |
| GET | `/api/interviews/{id}/report` | Get an interview report |
| DELETE | `/api/interviews/{id}` | Delete an interview |
| DELETE | `/api/interviews` | Delete this browser's interviews |
| GET | `/api/dashboard/stats` | Get dashboard statistics |
| GET | `/api/analytics/performance` | Get performance trends and recommendations |
| GET | `/api/analytics/ai-insights` | Generate AI performance insights |
| GET | `/api/health` | Check API status and AI configuration |

Import `postman/AI-Mock-Interview.postman_collection.json` into Postman to explore the API.

## Configuration

The backend reads environment variables or a `.env` file in its working directory. Common settings include:

| Variable | Purpose | Default |
|---|---|---|
| `GEMINI_API_KEY` | Gemini API key | unset |
| `GEMINI_MODEL` | Gemini model name | `gemini-3.5-flash-lite` |
| `GROQ_API_KEY` | Optional Groq fallback API key | unset |
| `GROQ_MODEL` | Groq fallback model | `openai/gpt-oss-20b` |
| `DB_URL` | JDBC connection URL | Local MySQL on port 3306 |
| `DB_USERNAME` | MySQL user | `root` |
| `DB_PASSWORD` | MySQL password | Empty locally; set it for Docker |
| `SERVER_PORT` | Backend port | `8080` |

Docker Compose reads the ignored root `.env` file created from `.env.docker.example`. For local development, the backend reads `backend/.env`.

## Security and privacy

- Keep API keys and passwords in ignored `.env` files. Never commit them.
- The Gemini API key stays on the backend and is not sent to the browser.
- This app identifies interview data with a browser-generated client ID; this is not authentication or account-level access control. Add real authentication before exposing it publicly or storing sensitive data.
- Resume text and interview answers are stored with the interview data in MySQL.

## Troubleshooting

- **Gemini API key is not configured:** Set `GEMINI_API_KEY` in the appropriate `.env` file and restart the backend.
- **Gemini model not found or unavailable:** Set `GEMINI_MODEL` to a model available to your API key's Google AI Studio project, then restart the backend.
- **Gemini returns 503:** Configure `GROQ_API_KEY` in the same `.env` file and restart/rebuild the backend to enable fallback.
- **MySQL access denied:** Check `DB_USERNAME` and `DB_PASSWORD`. For Docker, use the root `.env`; for local runs, use `backend/.env`.
- **Frontend cannot reach the API:** Ensure the backend is running. With Docker, check `docker compose ps` and `docker compose logs -f backend`.
- **Microphone or voice input does not work:** Allow microphone access and use a supported browser such as Chrome or Edge. Voice input may require HTTPS outside localhost.
- **Resume PDF is rejected:** Upload a text-based PDF smaller than 5 MB; scanned image-only PDFs may not contain extractable text.
