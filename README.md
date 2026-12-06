# JanaSeva AI — Andhra Pradesh Citizen Schemes Portal

JanaSeva AI is a bilingual (English & Telugu), mobile-first government-style welfare portal for Andhra Pradesh citizens. Citizens can explore verified AP State and Central Government schemes, inspect official scheme documents and application steps, verify eligibility by income and category, and ask questions to a strictly grounded Gemini AI chatbot that always returns official portal links.

## Tech Stack

- **Frontend (`client/`)**: React 19, Vite 6, React Router 7, Tailwind CSS 4, Lucide Icons
- **Backend (`server/`)**: Node.js 22, Express 4, Mongoose 8 (MongoDB), `@google/genai` (Gemini API)
- **Database**: MongoDB 7 (auto-seeded on startup if missing via `seedIfEmpty()`, or manually reset/seeded via `server/seed.js`)
- **Containerization**: Docker & Docker Compose (`client`, `server`, `mongo`)

## Project Layout

```text
janaseva-ai/
├── client/
│   ├── src/
│   │   ├── components/     # Navbar, Footer, SchemeCard, ChatWidget
│   │   ├── context/        # LanguageContext (English / Telugu)
│   │   ├── data/           # schemes.json (offline reference fallback)
│   │   ├── i18n/           # labels.js (EN / TE dictionary)
│   │   ├── pages/          # Home, Schemes, SchemeDetail, Eligibility, AdminSchemes
│   │   └── utils/          # api.js, categoryMeta.js, liveUpdates.js
│   ├── .dockerignore
│   ├── Dockerfile
│   └── nginx.conf
├── server/
│   ├── data/               # schemesData.js (66 AP & Central schemes across 8 categories)
│   ├── models/             # Scheme.js, Stat.js
│   ├── routes/             # schemes.js, stats.js, eligibility.js, chat.js
│   ├── scripts/            # testGemini.js, testChat30.js
│   ├── tests/              # api.test.js
│   ├── utils/              # eligibilityEngine.js, schemeMatcher.js, schemeInput.js
│   ├── .dockerignore
│   ├── .env.example
│   ├── app.js
│   ├── index.js
│   ├── seed.js
│   └── Dockerfile
├── docs/
│   └── PROJECT_DOCUMENT.md
├── docker-compose.yml
├── .env.example
├── .gitignore
└── README.md
```

## Environment Variables

Copy `.env.example` to `.env` in the repository root for Docker Compose (and `server/.env.example` to `server/.env` if running locally without Docker):

| Variable | Required | Default | Description |
| --- | --- | --- | --- |
| `MONGO_URI` | Yes | `mongodb://localhost:27017/janaseva` | MongoDB connection URI (`mongodb://mongo:27017/janaseva` inside Docker Compose) |
| `GEMINI_API_KEY` | For Chatbot | — | Google Gemini API key (required for `POST /api/chat`) |
| `GEMINI_MODEL` | No | `gemini-2.5-flash` | Gemini model ID used by `POST /api/chat` |
| `PORT` | No | `5000` | Express API listening port |
| `CLIENT_ORIGIN` | No | `http://localhost:3000,http://localhost:5173` | Allowed CORS origins (comma-separated) or `*` |
| `ADMIN_SCHEME_SECRET` | For `/admin/schemes` | — | Minimum 32-character secret enabling `POST /api/schemes` |
| `ADMIN_OFFICIAL_HOSTS` | No | — | Comma-separated approved official hosts outside `.gov.in`, `.nic.in`, `.gov` |

> Never commit `.env` files or API keys. `.env`, `.env.local`, `.env.*.local`, `server/.env`, and `client/.env` are excluded in `.gitignore`.

## Database & Seeding

- **Mongoose `Scheme` model (`server/models/Scheme.js`)**: Stores `name`, `category`, `description`, `benefit`, `deliveredBy`, `eligibility` (`[{ criteria, condition }]`), `documents`, `ineligibility`, `steps`, `officialLink`, `officialLinks`, `sources`, `lastUpdated`, `maxIncome`, and `categories`, with text and field indexes.
- **Seed script (`server/seed.js`)**:
  - On API startup (`server/index.js`), `seedIfEmpty()` idempotently upserts all 66 curated AP & Central schemes (without overwriting existing records) and initializes the global `Stat` counter.
  - Running `npm run seed` inside `server/` clears `schemes` and re-inserts all 66 schemes from `server/data/schemesData.js`.

### Protected In-Portal Scheme Management (`/admin/schemes`)

To enable in-website scheme management, set `ADMIN_SCHEME_SECRET` to a unique random value of at least 32 characters in the server environment. Optionally set `ADMIN_OFFICIAL_HOSTS` to a comma-separated list of exact official portal domains that do not end in `.gov.in`, `.nic.in`, or `.gov`.

Open **/admin/schemes** and enter the admin key to add a scheme. Submissions require eligibility, benefits, documents, application steps, an HTTPS official portal URL, at least one official source URL, supported categories, and confirmation that the information was checked against official sources. Added schemes are saved directly to MongoDB and appear immediately in the directory and live dashboard counts.

## Run with Docker Compose (Recommended)

1. Create a root `.env` file from the template and add your `GEMINI_API_KEY`:
   ```bash
   cp .env.example .env
   ```
2. Build and start MongoDB, the Express API, and the Nginx React frontend:
   ```bash
   docker compose up --build
   ```
   - `mongo` starts with a `mongosh` healthcheck and persistent `mongo_data` volume.
   - `server` waits for healthy `mongo`, auto-seeds MongoDB on startup, and exposes `/api/health`.
   - `client` waits for healthy `server` and serves the built React app via Nginx on port `3000`, proxying `/api/*` to `server:5000`.
3. Open the portal at **http://localhost:3000** (API health check at **http://localhost:5000/api/health**).
4. To stop containers (add `-v` to wipe the MongoDB volume):
   ```bash
   docker compose down
   ```

## Run Locally (Without Docker)

Ensure MongoDB is running locally on `mongodb://localhost:27017/janaseva`.

### 1. Backend (`server/`)
```bash
cd server
cp .env.example .env   # Add your GEMINI_API_KEY and ADMIN_SCHEME_SECRET
npm install
npm run seed           # Seeds 66 curated AP & Central schemes
npm run dev            # Starts Express on http://localhost:5000
```

### 2. Frontend (`client/`)
```bash
cd client
npm install
npm run dev            # Starts Vite on http://localhost:5173 (proxies /api -> :5000)
```

## API Contract

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/api/health` | Health check (`{ status: "ok", service: "janaseva-api" }`) |
| `GET` | `/api/schemes?search=&category=` | Search and filter schemes |
| `GET` | `/api/schemes/:id` | Fetch single scheme in official format |
| `GET` | `/api/schemes/admin/status` | Check whether protected scheme management is enabled |
| `POST` | `/api/schemes` | Add a scheme (requires `x-admin-key` matching `ADMIN_SCHEME_SECRET`) |
| `GET` | `/api/stats` | Returns `{ totalSchemes, totalCategories, questionsAnswered }` |
| `POST` | `/api/eligibility` | Body `{ income, category, age? }` -> per-scheme `{ eligible, reasons[] }` |
| `POST` | `/api/chat` | Body `{ message, lang }` -> `{ answer, officialLink }` |

## Testing

```bash
# Unit & API tests (no external DB or Gemini call required)
cd server
npm test

# Verify Gemini API key
npm run test:gemini

# Run 30 English + Telugu chatbot evaluation questions against running server
npm run test:chat30
```
