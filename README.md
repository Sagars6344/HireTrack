# ⚡ HireTrack – Smart Job & Placement Platform (Final Year Project)

AI-assisted campus placement system. Students upload a PDF resume, skills are auto-detected, and every
application gets an **ML resume↔job match score** (TF-IDF + cosine similarity + skill-gap analysis).
Recruiters get applicants ranked by score, students can **follow companies** (LinkedIn-style) and get
**notifications** 🔔; the TPO/admin gets a placement dashboard.

## Features
- **Student:** dashboard, job search + filters, match % per job, one-click apply, PDF resume analyser, application tracker, profile page, follow/unfollow companies.
- **Recruiter:** dashboard, post/delete jobs, applicants ranked by ML score, change status (Applied → Shortlisted → Interview → Selected/Rejected), follower count.
- **Admin / TPO:** placement stats + placement-rate dashboard.
- **Messages (chat):** students ↔ recruiters one-to-one chat with unread badge; students can message any company, recruiters can message candidates who applied to their jobs (auto-refresh every 4 s).
- **Notifications bell:** new job from a followed company · shortlisted / interview / selected / rejected · new applicant · new follower (polls every 15 s).
- **UI:** landing page, dark/light theme, animations, responsive.

## Architecture
| Layer | Tech | Folder | Deploy |
|---|---|---|---|
| Frontend | React 18 + Vite | `frontend/` | Vercel |
| Backend API | Node.js, Express, JWT, Multer, pdf-parse v2 | `backend/` | Render |
| ML service | Python Flask, scikit-learn | `ml-service/` | Render |
| Database | MongoDB (Mongoose) | – | MongoDB Atlas |

If the ML service is down/asleep, the backend automatically falls back to a keyword-based matcher.

## Run locally (3 terminals)
Requirements: **Node 20.16+** (`node -v`, 22 LTS recommended), Python 3.10+, a MongoDB Atlas URI (or local MongoDB).
```powershell
# Terminal 1 – ML service (optional but recommended)
cd ml-service
pip install -r requirements.txt
python app.py                       # http://127.0.0.1:8000

# Terminal 2 – Backend
cd backend
copy .env.example .env              # then edit MONGO_URI inside .env
npm install
npm run seed                        # demo data (re-running it resets the database)
npm run dev                         # http://localhost:5000

# Terminal 3 – Frontend
cd frontend
copy .env.example .env
npm install
npm run dev                         # http://localhost:5173
```
Mac/Linux: use `cp` instead of `copy`.

## Demo logins (after `npm run seed`)
| Role | Email | Password |
|---|---|---|
| Student | student@demo.com (also priya@demo.com, rohan@demo.com) | student123 |
| Recruiter | hr@acme.com (NovaTech) · hr@cloudnine.com · hr@pixelforge.com · hr@dataspring.com · hr@orbitai.com · hr@healthloop.com | hr12345 |
| Admin / TPO | admin@hiretrack.com | admin123 |

Try this flow: login as `student@demo.com` → follow a company → login as that recruiter (another browser/incognito) → post a job → the student's 🔔 gets a notification. Student opens Companies → 💬 Message to chat with HR (the demo student already has a chat with NovaTech). Recruiter sees the chat in Messages. Change an applicant's status to **Selected** → student gets a "You are selected" notification.

## Environment variables
**backend/.env** – `PORT`, `MONGO_URI`, `JWT_SECRET` (required in production), `CLIENT_URL` (frontend URL, no trailing slash), `ML_URL`
**frontend/.env** – `VITE_API_URL` (e.g. `https://your-api.onrender.com/api`)

## Deploy overview
1. **MongoDB Atlas** – free cluster, Network Access `0.0.0.0/0`, copy connection string (`.../hiretrack`).
2. **Render – ML**: Web Service, root `ml-service`, build `pip install -r requirements.txt`, start `gunicorn app:app`.
3. **Render – API**: Web Service, root `backend`, build `npm install`, start `npm start`; set `MONGO_URI`, `JWT_SECRET`, `CLIENT_URL`, `ML_URL`. Seed once from your PC against Atlas (`npm run seed`).
4. **Vercel** – root `frontend`, framework Vite, env `VITE_API_URL`.

## API summary
`POST /api/auth/register|login` · `GET|PUT /api/me` · `POST /api/me/resume` · `GET|POST|DELETE /api/jobs` · `POST /api/jobs/:id/apply`
· `GET /api/applications` · `PATCH /api/applications/:id` · `GET /api/recruiters` · `POST|DELETE /api/recruiters/:id/follow`
· `GET /api/messages/conversations|unread|:userId` · `POST /api/messages/:userId`
· `GET /api/notifications` · `PATCH /api/notifications/read-all|:id/read` · `GET /api/stats`

## How the match score works
`score = 0.7 × skill-overlap % + 0.3 × TF-IDF cosine similarity(resume text, job text)`; missing skills are shown as a skill-gap hint.

## Troubleshooting
- **`ERR_CONNECTION_REFUSED` on :5000** – backend is not running; check `MONGO_URI` in `backend/.env`, Atlas Network Access, then `npm run dev`.
- **Login says invalid email/password** – run `npm run seed`.
- **`pip install scikit-learn` tries to compile (Windows)** – don't pin versions; use `pip install -r requirements.txt` from this repo.
- **Resume upload fails** – use a text-based PDF (not a scanned image) under 5 MB and Node 20.16+.
- **First request on Render is slow** – free tier sleeps; wait ~30–60 s.

## Future scope
Email notifications, interview scheduling, BERT-based resume ranking, WebSocket real-time notifications, Docker compose.
