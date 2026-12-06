# JanaSeva AI — Andhra Pradesh Citizen Schemes Portal

JanaSeva AI is a bilingual (English & Telugu), mobile-first government-style welfare portal for Andhra Pradesh citizens. Citizens can explore verified AP State and Central Government schemes, inspect official scheme documents and application steps, verify eligibility by income and category, and ask questions to a strictly grounded Gemini AI chatbot that always returns official portal links.

## Tech Stack

- **Frontend (`client/`)**: React 19, Vite, React Router, Tailwind CSS, Lucide Icons
- **Backend (`server/`)**: Node.js, Express, Mongoose (MongoDB), `@google/genai` (Gemini API)
- **Database**: MongoDB 7 (auto-seeded on startup if empty, or manually via `server/seed.js`)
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
│   │   ├── pages/          # Home, Schemes, SchemeDetail, Eligibility
│   │   └── utils/          # api.js, categoryMeta.js
│   ├── Dockerfile
│   └── nginx.conf
├── server/
│   ├── data/               # schemesData.js (14 AP & Central schemes)
│   ├── models/             # Scheme.js, Stat.js
│   ├── routes/             # schemes.js, stats.js, eligibility.js, chat.js
│   ├── scripts/            # testGemini.js, testChat30.js
│   ├── tests/              # api.test.js
│   ├── utils/              # eligibilityEngine.js, schemeMatcher.js
│   ├── app.js
│   ├── index.js
│   ├── seed.js
│   └── Dockerfile
├── docs/
│   └── PROJECT_DOCUMENT.md
├── docker-compose.yml
├── .env.example
└── README.md
```

## Environment Variables

Copy `.env.example` to `.env` (and `server/.env.example` to `server/.env` if running locally without Docker):

```env
MONGO_URI=mongodb://localhost:27017/janaseva
GEMINI_API_KEY=your_gemini_api_key_here
GEMINI_MODEL=gemini-2.5-flash
PORT=5000
CLIENT_ORIGIN=http://localhost:5173
ADMIN_SCHEME_SECRET=replace-with-a-unique-random-secret-at-least-32-characters
```

> Never commit `.env` files or API keys. `.env` is ignored in `.gitignore`.

To enable in-website scheme management, set `ADMIN_SCHEME_SECRET` to a unique random value of at least 32 characters in the server environment. Optionally set `ADMIN_OFFICIAL_HOSTS` to a comma-separated list of exact official portal domains that do not end in `.gov.in`, `.nic.in`, or `.gov`. With Docker Compose, set these values in the root `.env`; locally, set them in `server/.env`.

Open **/admin/schemes** and enter the admin key to add a scheme. Submissions require eligibility, benefits, documents, application steps, an HTTPS official portal URL, at least one official source URL, supported categories, and confirmation that the information was checked against official sources. The API rejects unapproved domains and duplicate scheme names. These checks reduce errors but cannot independently verify factual claims; an administrator must compare the submitted details with the official source. The admin key is not stored in the browser.

Added schemes are saved directly to MongoDB, appear immediately in the directory after submission, and are included in the live dashboard counts. Open tabs receive an immediate browser update signal; directory pages and dashboard counts also refresh every 30 seconds and when a tab becomes active. The checked-in JSON file is only the offline fallback and is not modified by website submissions.

## Run with Docker Compose (Recommended)

1. Create a root `.env` file containing your `GEMINI_API_KEY`:
   ```bash
   cp .env.example .env
   ```
2. Start MongoDB, Express API, and React Nginx frontend:
   ```bash
   docker compose up --build
   ```
3. Open the portal at **http://localhost:3000** (API available at **http://localhost:5000**).
   - On first startup, `server/index.js` automatically seeds the curated schemes if the `schemes` collection is empty.

## Run Locally (Without Docker)

Ensure MongoDB is running locally on `mongodb://localhost:27017/janaseva`.

### 1. Backend (`server/`)
```bash
cd server
cp .env.example .env   # Add your GEMINI_API_KEY and ADMIN_SCHEME_SECRET
npm install
npm run seed           # Seeds curated AP & Central schemes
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
