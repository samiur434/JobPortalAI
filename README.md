# Talently: an AI job portal

Talently is a job site that shows **why** a candidate fits a job. It compares a CV with each requirement in a job post, marks it as met, partly met or not found, and quotes the line of the CV that supports it.

![Home page](docs/home.png)

## Contents

- [What it does](#what-it-does)
- [How the matching works](#how-the-matching-works)
- [Tech stack](#tech-stack)
- [Run it on your computer](#run-it-on-your-computer)
- [Settings](#settings)
- [Project structure](#project-structure)
- [API](#api)
- [Deployment](#deployment)

## What it does

### For candidates

- Upload a CV as a PDF and see a match score on every open job
- Search in plain words: "people who can draw logos" finds *Graphic Designer*
- See which requirements you meet, and which skills are missing, before applying
- Save jobs, apply, and follow each application from sent to decision
- Ask the career assistant about open jobs

![A job with its match breakdown](docs/job-match.png)

### For employers

- Post, edit, close, reopen and delete jobs
- See applicants ranked by how well their CV supports the requirements
- Read a short summary, the evidence behind it, and the CV text
- Accept or reject applicants, with an optional n8n webhook to notify them

![Reviewing an applicant](docs/applicant-review.png)

## How the matching works

```mermaid
flowchart LR
    CV[CV as PDF] --> Text[Extract text] --> Passages[Split into passages] --> EmbedCV[Embed]
    Job[Job post] --> Requirements[Split into requirements] --> EmbedJob[Embed]
    EmbedCV --> Compare[Find the best CV passage<br/>for each requirement]
    EmbedJob --> Compare
    Compare --> Score[Match score<br/>and evidence]
    Score --> Summary[AI summary<br/>for the employer]
```

1. The CV and the job are split into short pieces, and each piece becomes a vector (`all-MiniLM-L6-v2`).
2. For each requirement, the closest CV passage is found. Skills named in the requirement, such as MongoDB, must also appear in the CV by name.
3. The score is 65% requirement coverage and 35% overall similarity.
4. A language model writes the summary from the retrieved evidence only. Emails and phone numbers are removed from the passages first.

**If Hugging Face is unavailable**, the same embedding model runs locally, so scores and search still work. Summaries and chat then use a built-in template.

**Limits.** The score is an estimate that helps decide what to read first, not a hiring decision. The age, gender and salary fields of a job are never used in it. The embedding model works best with English CVs, and scanned PDFs without text cannot be read.

## Tech stack

| Part | Built with |
|---|---|
| Frontend | Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4, Lucide icons |
| Backend | Node.js, Express 5, TypeScript, Mongoose, JWT, Multer, pdf-parse |
| Database | MongoDB |
| AI | Hugging Face Inference API, Transformers.js for the local fallback |

## Run it on your computer

You need [Node.js](https://nodejs.org) 20.19 or newer, and MongoDB or Docker.

**1. Get the code**

```bash
git clone https://github.com/samiur434/JobPortalAI.git
cd JobPortalAI
```

**2. Start the backend**

```bash
cd Backend
npm install
cp .env.example .env      # then open .env and set JWT_SECRET
docker compose up -d      # skip this if MongoDB is already running
npm run seed              # optional: adds demo data to an empty database
npm run dev               # http://localhost:5000
```

The first start downloads the embedding model, about 25 MB.

**3. Start the frontend** in a second terminal

```bash
cd frontend
npm install
npm run dev               # http://localhost:3000
```

**4. Log in with a demo account** (after `npm run seed`)

| Role | Login page | Email | Password |
|---|---|---|---|
| Candidate | `/user/login` | `candidate@demo.test` | `demo12345` |
| Employer | `/employee/login` | `employer@demo.test` | `demo12345` |

To see the matching, apply to *Full Stack Developer* as the candidate, then open that application as the employer.

### Commands

| Folder | Command | What it does |
|---|---|---|
| Backend | `npm run dev` | Start with automatic reload |
| Backend | `npm test` | Test the matching logic |
| Backend | `npm run build`, `npm start` | Build and run for production |
| Backend | `npm run backfill` | Rebuild outdated matching data now, instead of on next use |
| frontend | `npm run dev` | Start with automatic reload |
| frontend | `npm run build`, `npm start` | Build and run for production |
| frontend | `npm run lint` | Check the code |

## Settings

Backend settings go in `Backend/.env`. Never commit this file.

| Name | Required | Purpose |
|---|---|---|
| `MONGO_URI` | Yes | MongoDB address |
| `JWT_SECRET` | Yes | Long random text that signs logins |
| `HUGGINGFACE_API_KEY` | No | Turns on AI-written summaries and chat. Needs the "Inference Providers" permission |
| `HF_CHAT_MODELS` | No | Chat models to try, in order, separated by commas |
| `EMBEDDING_PROVIDER` | No | Set to `local` to never use the API for embeddings |
| `N8N_WEBHOOK_URL` | No | Called when an application is accepted or rejected |
| `PORT` | No | Default `5000` |

The frontend has one setting, `NEXT_PUBLIC_API_URL`, for a backend that is not at `http://localhost:5000`. Put it in `frontend/.env.local`.

## Project structure

```text
Backend/
  src/
    index.ts          Starts the server
    config/           Settings and database connection
    middleware/       Login checks and rate limits
    models/           MongoDB collections
    routes/           API endpoints
    services/
      embeddings.ts   Turns text into vectors (API, then local)
      matching.ts     Compares a CV with a job
      profiles.ts     Stores and refreshes matching data
      search.ts       Search by meaning and by keyword
      llm.ts          AI summaries and chat
    utils/            Text splitting, skill detection, helpers
    scripts/          Demo data and backfill
  test/               Tests for the matching logic
frontend/
  src/
    app/              Pages: home, user/, dashboard/, employee/
    components/       Shared interface parts
    lib/              API client, types, formatting
docs/                 Screenshots
```

In the code, "employee" means an employer account.

## API

All paths start with `/api`. Protected routes need the header `Authorization: Bearer <token>`.

| Method and path | Who | Purpose |
|---|---|---|
| `POST /auth/register`, `POST /auth/login` | Anyone | Candidate account |
| `GET /auth/me` | Candidate | Own profile |
| `POST /employee/register`, `POST /employee/login` | Anyone | Employer account |
| `GET /jobs/all`, `GET /jobs/:id` | Anyone | Open jobs, or one job |
| `GET /jobs/search?q=` | Anyone | Search by meaning |
| `POST /ai/chat` | Anyone | Career assistant |
| `POST /cv/upload`, `GET /cv/me` | Candidate | Upload or read own CV |
| `GET /jobs/recommended` | Candidate | Open jobs ranked against own CV |
| `GET /jobs/:id/match` | Candidate | Match details for one job |
| `POST /jobs/apply` | Candidate | Apply |
| `GET /jobs/check-applied/:jobId` | Candidate | Whether they already applied |
| `GET /jobs/my-applications` | Candidate | Own applications |
| `POST /jobs/post` | Employer | Create a job |
| `GET /jobs/my-jobs` | Employer | Own jobs |
| `PUT /jobs/:id`, `DELETE /jobs/:id` | Employer | Edit or delete a job |
| `PATCH /jobs/:id/open` | Employer | Close or reopen a job |
| `GET /jobs/applications` | Employer | Applicants with match scores |
| `GET /jobs/application/:id/analysis` | Employer | Evidence and summary for one applicant |
| `PUT /jobs/application/:id/status` | Employer | Change the status |

## Deployment

- **Backend:** `Backend/render.yaml` describes a [Render](https://render.com) service. Set its root directory to `Backend` and add the settings above. The local embedding model needs extra memory, which may be tight on a free plan.
- **Frontend:** `frontend/vercel.json` is ready for [Vercel](https://vercel.com). Set the root directory to `frontend` and `NEXT_PUBLIC_API_URL` to the address of your backend.

## License

MIT
