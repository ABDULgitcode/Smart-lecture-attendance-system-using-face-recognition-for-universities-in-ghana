# Smart lecture attendance (Ghana universities)

Face-recognition lecture attendance for a Ghana university pilot. Lecturers open a session, students are marked by camera match or a short check-in code, and staff can review reports, disputes, and department analytics.

Default pilot branding: **University of Ghana** (Legon). Change `UNIVERSITY_NAME` for another campus.

## What you get

| Role | Can do |
| --- | --- |
| Student | Register with a signup key, enroll face photos (with consent), check in with a code, view attendance, open disputes |
| Lecturer | Open/close lecture sessions, projector code, camera scan, manual marks, course reports (JSON / PDF / Excel) |
| HOD | Department attendance overview and dispute review for courses in their department |
| Admin | Departments, courses, venues, offerings, student/staff accounts, spreadsheet import, classroom devices, audit log |

Attendance methods: **face** (camera frame → face service → encrypted templates), **qr/code** (rotating 6-character code + static backup), **manual** (lecturer override with reason).

## Stack

- **API + UI**: Node.js / Express (`server/`), static app in `public/`
- **Face service**: FastAPI + OpenCV HOG embeddings (`face-service/`) — CPU-friendly pilot model
- **Database**: MongoDB 7
- **Local orchestration**: Docker Compose
- **Optional host**: Vercel rewrites non-static traffic to `api/` (needs MongoDB Atlas + a reachable face service)

## Quick start (Docker)

```bash
cp .env.example .env
docker compose up --build -d
docker compose --profile seed run --rm seed
```

Open [http://localhost:4000](http://localhost:4000).

Seeded accounts (University of Ghana pilot):

| Role | Email | Password |
| --- | --- | --- |
| Admin | `admin@ug.edu.gh` | `Admin12345` |
| HOD | `hod@ug.edu.gh` | `Hod12345` |
| Lecturer | `lecturer@ug.edu.gh` | `Lecturer12345` |
| Student | `ama@ug.edu.gh` (also `kojo@`, `efua@`) | `Student12345` |

Student self-registration signup key: `legon-pilot` (override with `STUDENT_SIGNUP_KEY`).

Stop with `docker compose down`.

## Local bring-up without Docker

Needs MongoDB on `27017`, Node 20+, and Python 3.11+.

```bash
cp .env.example .env
# terminal 1 — MongoDB already running
# terminal 2
pip install -r face-service/requirements.txt
uvicorn app.main:app --app-dir face-service --host 127.0.0.1 --port 8000
# terminal 3
cd server && npm ci && npm run seed && npm start
```

App: [http://localhost:4000](http://localhost:4000) · Face health: [http://127.0.0.1:8000/health](http://127.0.0.1:8000/health)

Root helpers: `npm start`, `npm run seed`, `npm test`, `npm run face`, `npm run docker:up`, `npm run docker:seed`.

## Environment variables

Copy `.env.example` to `.env`. Compose reads the same names.

| Variable | Purpose |
| --- | --- |
| `PORT` | API port (default `4000`) |
| `MONGO_URI` | MongoDB connection string (`MONGODB_URI` accepted as alias) |
| `JWT_ACCESS_SECRET` / `JWT_REFRESH_SECRET` | Sign access (15m) and refresh (7d) tokens |
| `EMBEDDING_KEY` | 64 hex chars (32 bytes) for AES-256-GCM face-template encryption |
| `FACE_SERVICE_URL` | Base URL of the face service |
| `FACE_INTERNAL_KEY` | Shared secret header `X-Internal-Key` between API and face service |
| `MATCH_THRESHOLD` / `MATCH_MARGIN` | Cosine match acceptance and ambiguity margin |
| `UNIVERSITY_NAME` | Shown in the UI header |
| `POLICY_VERSION` | Stored with face-consent records |
| `EXPOSE_OTP` | When `true`, password-reset codes are returned in API responses (pilot only) |
| `STUDENT_SIGNUP_KEY` | Required for `/api/auth/register` |
| `INACTIVITY_MINUTES` | Force re-login after idle time |
| `BOOTSTRAP_KEY` | Optional; enables `POST /api/auth/bootstrap-pilot` to seed an empty Atlas DB |

Generate a production embedding key:

```bash
openssl rand -hex 32
```

## Typical lecture flow

1. Admin seeds (or creates) department → course → offering, assigns lecturer and students.
2. Student signs in, consents under the Data Protection Act, 2012 (Act 843), and uploads ~5 face photos.
3. Lecturer opens **Take attendance** for the offering. Projector mode shows the rotating code.
4. Lecturer scans the room camera (or uploads a still). Matches are marked present/late; unmatched faces are listed.
5. Students without a usable face template can type the rotating code (or the session backup code).
6. Lecturer closes the session; unmarked enrolled students become absent. Reports export from the course card.

## Product defaults (Ghana pilot)

- **Org model**: University → faculty name on department → department → course → semester offering (`academicYear` + `semester` 1|2).
- **Auth**: Email / index number / staff ID + password; JWT access + rotating refresh; roles `student | lecturer | hod | admin`.
- **Privacy**: Face templates encrypted at rest; consent + policy version required before enrollment; students can delete their template.
- **Recognition**: Deterministic HOG embedding (`hog-nn-v1`) for the pilot. Swap `embed_crop` in `face-service/app/pipeline.py` for ArcFace/InsightFace and bump `MODEL_VERSION` for production accuracy.
- **Eligibility**: Default minimum attendance **75%** (present + late over closed lectures; excused removed from the denominator).

## API smoke checks

```bash
curl -s http://localhost:4000/api/health
curl -s http://localhost:4000/api/meta
```

Auth and data routes live under `/api/...` (see `server/src/routes/`).

## Tests

```bash
cd server && npm test
```

Unit coverage includes attendance timing/matching, rotating codes, embedding crypto, and static/API smoke HTTP checks (no Mongo required for those).

## Vercel deploy (login + API)

`vercel.json` rewrites non-static paths to `api/index.js`. The UI can load without env vars, but **sign-in requires MongoDB Atlas**. Face recognition also needs a separate hosted face service.

### 1. Create MongoDB Atlas

1. Create a free/shared cluster and a database user.
2. Network Access: allow `0.0.0.0/0` for the pilot (or Vercel egress IPs if you restrict later).
3. Copy the connection string, e.g. `mongodb+srv://USER:PASSWORD@cluster.../lecture_attendance?retryWrites=true&w=majority`.

### 2. Set Vercel project environment variables

Project → **Settings → Environment Variables** (Production + Preview). Redeploy after saving.

| Variable | Required for login? | Notes |
| --- | --- | --- |
| `MONGO_URI` | **Yes** | Atlas URI. `MONGODB_URI` also works as an alias. |
| `JWT_ACCESS_SECRET` | Strongly recommended | Long random string (defaults exist but are insecure). |
| `JWT_REFRESH_SECRET` | Strongly recommended | Different long random string. |
| `EMBEDDING_KEY` | Yes before face enroll | 64 hex chars: `openssl rand -hex 32` |
| `BOOTSTRAP_KEY` | For one-click pilot seed | Long random string; enables `POST /api/auth/bootstrap-pilot` |
| `FACE_SERVICE_URL` | For camera recognition only | Public HTTPS URL of the Python face service (not localhost) |
| `FACE_INTERNAL_KEY` | With face service | Must match the face service env |
| `UNIVERSITY_NAME` | Optional | Default `University of Ghana` |
| `STUDENT_SIGNUP_KEY` | Optional | Default `legon-pilot` |
| `EXPOSE_OTP` | Optional | Keep `true` only for pilot password resets |

Generate secrets (do not commit the values):

```bash
openssl rand -hex 32   # EMBEDDING_KEY
openssl rand -base64 48  # JWT / BOOTSTRAP_KEY candidates
```

### 3. Seed pilot accounts

Atlas starts empty. Seed once after `MONGO_URI` is set:

**Option A — from your laptop**

```bash
export MONGO_URI='mongodb+srv://…'
cd server && npm ci && npm run seed
```

**Option B — bootstrap API** (after setting `BOOTSTRAP_KEY` on Vercel and redeploying)

```bash
curl -s -X POST https://YOUR-APP.vercel.app/api/auth/bootstrap-pilot \
  -H 'Content-Type: application/json' \
  -d '{"bootstrapKey":"YOUR_BOOTSTRAP_KEY"}'
```

Then sign in with `lecturer@ug.edu.gh` / `Lecturer12345` (see seeded accounts above).

### 4. Verify

```bash
curl -s https://YOUR-APP.vercel.app/api/health
# expect: "mongo": true, and no "error" field

curl -s -X POST https://YOUR-APP.vercel.app/api/auth/login \
  -H 'Content-Type: application/json' \
  -d '{"identifier":"lecturer@ug.edu.gh","password":"Lecturer12345"}'
```

If Mongo is missing, `/api/health` returns **503** with an actionable `error` string, and the login page banner shows the same guidance (no more generic “Something went wrong” for DB outages).

Face recognition will not run on Vercel alone; keep the Python service on a VM/container and point `FACE_SERVICE_URL` at it.

## Project layout

```
api/                 Vercel entry (re-exports Express app)
public/              Lecturer/student UI
server/src/          Express API, models, seed
face-service/        FastAPI recognition service
docker-compose.yml   mongo + face + api (+ optional seed profile)
```
