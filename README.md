# WorkBoard — Job Portal (Full SaaS Edition)

A role-based platform connecting **Candidates**, **Employers**, and **Admins** —
built to demonstrate production-grade patterns: RBAC, secure auth, file
uploads, full-text search, email notifications, and an admin analytics panel.

## Project structure

```
job-portal/
├── index.js                  # Main Express server
├── db.js                      # MongoDB connection bridge
├── package.json / .env.example / .gitignore
├── models/
│   ├── User.js                 # Candidate + Employer + Admin (role field)
│   ├── job.js                  # Job postings (with text-search index)
│   └── Application.js          # Candidate ⇄ Job join, with status history
├── middleware/
│   └── auth.js                 # protect() = JWT check, authorize(...roles) = RBAC
├── utils/
│   ├── sendEmail.js             # Nodemailer wrapper (logs to console if no SMTP set)
│   ├── upload.js                 # Multer config for resumes/avatars/logos
│   ├── geminiClient.js               # Google Gemini SDK wrapper for the AI assistant
│   └── seed.js                     # Creates the one admin account (npm run seed)
├── routes/
│   ├── authRoutes.js            # register / login / me / forgot / reset password
│   ├── jobRoutes.js              # search, filter, pagination, employer CRUD
│   ├── applicationRoutes.js      # apply, candidate dashboard, employer ATS, status updates
│   ├── userRoutes.js              # candidate profile + resume/avatar, employer company profile + logo
│   ├── adminRoutes.js              # platform stats for the admin dashboard
│   └── aiRoutes.js                  # conversational job-recommendation assistant (Gemini + function calling)
├── uploads/                    # local file storage (resumes, avatars, logos)
└── public/
    ├── index.html                # Login (role-aware redirect, language switcher)
    ├── register.html              # Sign-up with Candidate/Employer toggle, language switcher
    ├── forgot-password.html        # Request a reset link
    ├── reset-password.html          # Consume the emailed token
    ├── dashboard.html               # Candidate: browse/search jobs, AI job match, applications, profile
    ├── employer-dashboard.html       # Employer: post jobs, ATS, company profile
    ├── admin-dashboard.html           # Admin: stats + charts (Chart.js)
    ├── company.html                    # Public company profile page
    ├── locales/                          # en, hi, bn, ta, te, mr, gu, kn, pa, ml, ur translation JSON
    └── js/i18n.js                          # Language-switcher engine (no build step)
```

## 1. Prerequisites

- Node.js 18+
- MongoDB running locally, or a free MongoDB Atlas connection string

## 2. Install dependencies

```bash
cd job-portal
npm install
```

## 3. Configure environment variables

```bash
cp .env.example .env
```

Key values to set in `.env`:

```
MONGO_URI=mongodb://127.0.0.1:27017/job-portal
JWT_SECRET=some_long_random_string
CLIENT_URL=http://localhost:5000
GEMINI_API_KEY=...   # optional — powers the AI Job Match feature, free tier
```

Email is **optional for local dev** — if `SMTP_HOST`/`SMTP_USER` are left
blank, password-reset and status-change emails are printed to the server
console instead of actually sent, so you can still test the full flow.
To send real emails, fill in SMTP creds (Gmail App Password, SendGrid,
Mailtrap, etc).

The AI assistant is also optional, and runs on **Google Gemini's free tier**
— no credit card, no expiring credits. Get a key at
[aistudio.google.com/apikey](https://aistudio.google.com/apikey) and put it
in `GEMINI_API_KEY`. Without it, the "AI Job Match" feature returns a clear
"not configured" message instead of erroring. If you ever get a "model not
found" error, Google renames/retires free models more often than most
providers — open AI Studio, check the current free Flash model name, and
update `GEMINI_MODEL` in `.env` to match.

## 4. Run MongoDB locally (skip if using Atlas)

```bash
mongod
# or: brew services start mongodb-community   (macOS)
# or: sudo systemctl start mongod              (Linux)
```

## 5. (Optional) Seed an admin account

Admins can't self-register through the public form — run this once:

```bash
npm run seed
```

This creates `admin@workboard.dev` / `ChangeMe123!` by default (override
with `ADMIN_EMAIL` / `ADMIN_PASSWORD` / `ADMIN_NAME` env vars). **Change the
password after your first login.**

## 6. Start the server

```bash
npm run dev     # auto-restarts on file changes
# or
npm start
```

Visit **http://localhost:5000**. Register as a Candidate or Employer, or log
in as the seeded admin to see the stats dashboard.

## API reference

### Auth
| Method | Endpoint                     | Auth?     | Description                          |
|--------|--------------------------------|-----------|----------------------------------------|
| POST   | `/api/auth/register`            | No        | Create a candidate or employer account |
| POST   | `/api/auth/login`                | No        | Log in, returns a JWT + role           |
| GET    | `/api/auth/me`                    | Yes       | Get current logged-in user             |
| POST   | `/api/auth/forgot-password`        | No        | Emails a time-limited reset link       |
| POST   | `/api/auth/reset-password`          | No        | Set a new password using that token    |

### Jobs
| Method | Endpoint            | Auth?          | Description                                     |
|--------|-----------------------|----------------|---------------------------------------------------|
| GET    | `/api/jobs`             | No             | Search/filter/paginate jobs (`q`, `location`, `jobType`, `skills`, `salaryMin`, `salaryMax`, `page`, `limit`) |
| GET    | `/api/jobs/mine`          | Employer       | Jobs you've posted                              |
| GET    | `/api/jobs/:id`            | No             | Get one job                                     |
| POST   | `/api/jobs`                  | Employer       | Create a job posting                            |
| PUT    | `/api/jobs/:id`                | Employer (owner) | Update your own job posting                    |
| DELETE | `/api/jobs/:id`                  | Employer (owner) | Delete your own job posting                    |

### Applications (ATS)
| Method | Endpoint                          | Auth?             | Description                                |
|--------|--------------------------------------|--------------------|-----------------------------------------------|
| POST   | `/api/applications/:jobId`            | Candidate          | Apply to a job                                |
| GET    | `/api/applications/mine`               | Candidate          | Your application dashboard                    |
| GET    | `/api/applications/job/:jobId`           | Employer (owner)    | View all applicants for one of your jobs      |
| PATCH  | `/api/applications/:id/status`            | Employer (owner)      | Change a candidate's status — emails them automatically |

### Users / profiles
| Method | Endpoint                                | Auth?       | Description                          |
|--------|--------------------------------------------|-------------|----------------------------------------|
| GET    | `/api/users/profile`                         | Yes         | Your own full profile                  |
| PUT    | `/api/users/candidate-profile`                 | Candidate   | Update skills / education / experience / contact |
| POST   | `/api/users/candidate-profile/resume`            | Candidate   | Upload resume (PDF)                    |
| POST   | `/api/users/candidate-profile/avatar`              | Candidate   | Upload profile picture                 |
| PUT    | `/api/users/employer-profile`                        | Employer    | Update company name/description/website |
| POST   | `/api/users/employer-profile/logo`                     | Employer    | Upload company logo                    |
| GET    | `/api/users/company/:employerId`                         | No          | Public company profile + open roles    |

### AI Assistant
| Method | Endpoint             | Auth? | Description                                                      |
|--------|------------------------|-------|----------------------------------------------------------------------|
| POST   | `/api/ai/chat`           | No    | Conversational job matching (single response) — send `{ messages: [...] }`, get back `{ reply, jobs, history }` |
| POST   | `/api/ai/chat/stream`      | No    | Same, but streams the reply as NDJSON events (`text`/`status`/`done`/`error`) — used by the floating widget and dashboard tab |

### Admin
| Method | Endpoint            | Auth? | Description                              |
|--------|-----------------------|-------|---------------------------------------------|
| GET    | `/api/admin/stats`      | Admin | Totals, jobs-per-day (7d), applications by status |
| GET    | `/api/admin/users`        | Admin | List users, optional `?role=` filter     |

Protected routes need:
```
Authorization: Bearer <token from login/register response>
```

## Notable design decisions (useful to mention in an interview)

- **RBAC** is implemented as two composable middlewares: `protect` (valid
  JWT? who is this?) and `authorize('employer', 'admin')` (are they allowed
  here?). Ownership checks (e.g. "can only edit your own job") are done in
  the route handler itself, since that's a data-level check, not a role-level one.
- **Passwords**: hashed with bcrypt (never stored/returned in plaintext).
- **Password reset**: only a SHA-256 hash of the reset token is stored in
  Mongo — the raw token only ever exists in the emailed link — so a DB leak
  alone can't be used to hijack the reset flow. Tokens expire in 30 minutes.
  The endpoint responds identically whether or not the email is registered,
  to avoid leaking which emails have accounts.
- **Full-text search**: a MongoDB weighted text index across title,
  description, company, and skills (title weighted highest), used whenever a
  `q` param is present; falls back to newest-first otherwise.
- **Uploads**: local disk via Multer today. All the storage logic is
  isolated in `utils/upload.js` — swapping to AWS S3 or Cloudinary later
  means only editing that one file (replace `multer.diskStorage` with
  `multer-s3` or a Cloudinary engine), no route changes needed.
- **Email**: emails route through one function, `utils/sendEmail.js`. With no
  SMTP configured it logs to the console instead of failing, so the whole
  forgot-password and status-notification flow is testable without a real
  mail provider.
- **Pagination**: page/limit based (not infinite-scroll cursor) to keep the
  demo simple — the API shape (`{ jobs, pagination }`) is intentionally easy
  to swap for cursor-based pagination later if you want to build that upgrade.
- **AI Job Match**: two endpoints — `/api/ai/chat` (single response) and
  `/api/ai/chat/stream` (NDJSON streaming, used by the UI) — both built on
  Google Gemini's free tier and its function-calling feature. The model asks
  short follow-up questions (role/skills, location, job type, salary), then
  calls a `search_jobs` function that runs a real MongoDB query — it never
  invents listings, only describes what's actually on the board. The
  streaming version pushes reply tokens to the browser as they're generated
  (via a floating chat widget on every page, plus a full tab on the
  candidate dashboard), so it feels closer to a live conversation than a
  "type, wait, get a wall of text" form. Swapping providers again later
  (e.g. to Claude, or a self-hosted model) means editing `utils/geminiClient.js`
  and the request/response shape in `aiRoutes.js` — the frontend just talks
  NDJSON and doesn't care what's behind it.
- **Language support**: a lightweight i18n engine (`public/js/i18n.js`, no
  build step) with translation files for English + 21 of the 22 languages in
  the Indian Constitution's 8th Schedule (see caveat below for the one
  exception and confidence levels). Urdu, Sindhi, and Kashmiri render
  right-to-left automatically. The language switcher is on the login,
  register, and dashboard headers; the choice is remembered in
  `localStorage` across pages. **None of these translations have been
  reviewed by native speakers.** Confidence varies a lot by language:
  - **Solid enough for a demo**: Hindi, Bengali, Tamil, Telugu, Marathi,
    Gujarati, Kannada, Punjabi, Malayalam, Urdu, Odia, Assamese, Nepali,
    Sanskrit — languages I have reasonable working knowledge of.
  - **Rougher — flag for priority native review**: Konkani, Maithili,
    Dogri, Bodo, Sindhi, Kashmiri, Manipuri. These are real best-effort
    attempts, not filler, but my confidence in vocabulary/grammar accuracy
    is meaningfully lower, and script choice itself is a judgment call for
    a few (e.g. Manipuri here uses Bengali script rather than Meitei Mayek;
    Sindhi uses Perso-Arabic rather than Devanagari — both scripts are used
    in practice, but pick whichever your audience actually reads).
  - **Deliberately not included: Santali.** Its official script, Ol Chiki,
    is one I don't have reliable enough knowledge of to produce responsibly
    — a confident-looking but wrong translation risked being worse than no
    translation at all. If you need it, get an Ol Chiki file from a native
    speaker or translation service and drop it in `public/locales/sat.json`
    plus one line in `SUPPORTED_LANGUAGES` in `i18n.js` — the rest of the
    engine already supports it.
  Adding/replacing any language is one JSON file plus one array entry —
  nothing else in the app needs to change.

## Advanced feature roadmap (not built yet — ranked by likely impact)

Everything below is a proposal, not implemented. Grouped so you can pick a
theme rather than a grab-bag.

**Accessibility & reach (fits the "rural users" goal)**
- Voice input/output for the AI assistant (speech-to-text + text-to-speech)
  so low-literacy users can talk instead of type.
- WhatsApp/SMS bot (Twilio or Gupshup) as an alternate front door — huge
  in rural India where WhatsApp usage outpaces app installs.
- Progressive Web App (PWA) support with offline caching, for patchy
  connectivity.
- Native-speaker review pass on the 10 translation files already in place,
  plus the remaining scheduled languages (Odia, Assamese, Konkani, Maithili,
  Sanskrit, Nepali, Sindhi, Kashmiri, Dogri, Bodo, Manipuri, Santali).

**Trust & safety**
- Rate limiting on `/api/auth/*` and `/api/ai/*` to slow brute-force/abuse.
- Refresh tokens + short-lived access tokens (currently one 7-day JWT).
- Two-factor auth (email or SMS OTP) for employer accounts.
- Employer verification (GSTIN/company ID check) to cut fake job postings —
  a real problem on Indian job boards.
- Report/flag a job posting, with an admin moderation queue.

**Candidate experience**
- Saved jobs / bookmarks.
- Job alerts — save a search, get emailed when new matches appear.
- Skill assessment tests (short quiz per skill, badge on profile).
- Video resume upload alongside the PDF resume.
- Referral system (candidates refer others, employers see the source).

**Employer experience**
- Subscription tiers (free tier = limited postings, paid = more visibility).
- Bulk job import via CSV.
- Candidate rating/notes visible only to that employer.
- Team seats — multiple recruiters per company account.

**Search & performance**
- Swap MongoDB's text index for Algolia or Elasticsearch — real typo
  tolerance and much faster relevance tuning.
- Move from page-based pagination to cursor-based infinite scroll.
- Redis caching for the admin stats endpoint and popular searches.
- Geolocation-based search ("jobs near me" using device location).

**Infrastructure**
- Swap local file storage for AWS S3 or Cloudinary in `utils/upload.js`
  (the file is deliberately isolated so this is a small change).
- CI pipeline (lint + basic route tests) via GitHub Actions.
- WebSocket-based real-time notifications instead of polling/email only
  (e.g. instant "your status changed" toast while the candidate is online).
- Structured logging + basic error monitoring (e.g. Sentry).
