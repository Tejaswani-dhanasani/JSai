# JanaSeva AI — Government Schemes Portal

JanaSeva AI is a trilingual (English, Telugu, and Hindi), mobile-first government-schemes portal. Citizens can explore Central, State, and Union Territory schemes across India, inspect scheme details and application steps, check a preliminary eligibility match, and ask an assistant that returns official portal links. Chat uses Gemini when configured and answers from the scheme database when Gemini is unavailable. The homepage pairs a rural landscape hero with a decorative India map.

## Tech Stack

- **Frontend (`client/`)**: React 19, Vite 6, React Router 7, Tailwind CSS 4, Lucide Icons
- **Backend (`server/`)**: Node.js 22, Express 4, Mongoose 8 (MongoDB), `@google/genai` (Gemini API)
- **Database**: MongoDB 7 (auto-seeded on startup if missing via `seedIfEmpty()`, or manually reset/seeded via `server/seed.js`)
- **Containerization**: Docker & Docker Compose (`client`, `server`, `mongo`)

## Project Layout

```text
janaseva-ai/
├── client/
│   ├── public/             # Homepage imagery and compressed location data
│   ├── src/
│   │   ├── components/     # Navbar, Footer, SchemeCard, ChatWidget
│   │   ├── context/        # AuthContext and LanguageContext
│   │   ├── data/           # schemes.json (offline reference fallback)
│   │   ├── i18n/           # labels.js (EN / TE / HI dictionaries)
│   │   ├── pages/          # Catalog, eligibility, assistant, account, admin, About and Contact pages
│   │   └── utils/          # api.js, categoryMeta.js, liveUpdates.js
│   ├── .dockerignore
│   ├── Dockerfile
│   └── nginx.conf
├── server/
│   ├── data/               # schemesData.js (77 AP, Central, and tribal welfare schemes)
│   ├── models/             # Scheme.js, Stat.js, User.js, UserSession.js
│   ├── routes/             # schemes.js, stats.js, eligibility.js, chat.js, auth.js, account.js
│   ├── scripts/            # translation drafts and Gemini test scripts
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

## AI assistant and homepage visuals

The floating **Ask JanaSeva** chat and `/assistant` page use the existing `ChatWidget` and `POST /api/chat` integration. Replies follow the selected English, Telugu, or Hindi language; Telugu and Hindi responses are checked for their native script, with a corrective translation attempt when Gemini returns another language. Dynamic answers require `GEMINI_API_KEY`. Without it, chat uses stored scheme translations where available and otherwise returns a localized notice rather than presenting English as a translated answer.

Optional voice input uses the browser's speech-recognition API after the user presses the microphone button; JanaSeva sends the recognized text to its chat API and does not store or upload raw audio. Browser speech recognition may follow the browser provider's own processing policy. Assistant replies can be read aloud using browser speech synthesis. These voice features depend on browser support and microphone permission.

The homepage India outline is derived from [Natural Earth](https://www.naturalearthdata.com/), whose map data is public domain. The outline is illustrative, not an authoritative administrative boundary.

The curated catalog includes the 11 programmes currently listed on the [Ministry of Tribal Affairs schemes page](https://tribal.gov.in/schemes), with links to the relevant Ministry divisions. Coverage, eligibility, and application routes vary by programme; village- and institution-level programmes are identified as not being direct individual applications.

The homepage leadership portraits are credited to the Prime Minister's Office via the Press Information Bureau and used under the [Government Open Data License – India](https://data.gov.in/government-open-data-license-india). Each portrait links to its Commons source page. JanaSeva AI is independent and does not use the State Emblem of India or Government of India branding as its logo.

## Environment Variables

Copy `.env.example` to `.env` in the repository root for Docker Compose (and `server/.env.example` to `server/.env` if running locally without Docker):

| Variable | Required | Default | Description |
| --- | --- | --- | --- |
| `MONGO_URI` | Yes | `mongodb://localhost:27017/janaseva` | MongoDB connection URI (`mongodb://mongo:27017/janaseva` inside Docker Compose) |
| `GEMINI_API_KEY` | Optional | — | Google Gemini API key; without it, chat uses stored translations when available and returns a localized notice otherwise |
| `GEMINI_MODEL` | No | `gemini-2.5-flash` | Gemini model ID used by `POST /api/chat` |
| `PORT` | No | `5000` | Express API listening port |
| `CLIENT_ORIGIN` | No | `http://localhost:3000,http://localhost:5173` | Exact allowed frontend origins for credentialed account requests (comma-separated) |
| `ADMIN_SCHEME_SECRET` | For `/admin/schemes` | — | Minimum 32-character secret enabling protected scheme creation and translation review |
| `ADMIN_OFFICIAL_HOSTS` | No | — | Comma-separated approved official hosts outside `.gov.in`, `.nic.in`, `.gov` |

> Never commit `.env` files or API keys. `.env`, `.env.local`, `.env.*.local`, `server/.env`, and `client/.env` are excluded in `.gitignore`.

## Database & Seeding

- **Mongoose `Scheme` model (`server/models/Scheme.js`)**: Stores English scheme content, Telugu and Hindi `translations`, a `translationStatus` (`draft` or `reviewed`), eligibility, documents, application steps, official links and sources, and matching metadata.
- **Seed script (`server/seed.js`)**:
  - On API startup (`server/index.js`), `seedIfEmpty()` idempotently upserts all 77 curated Andhra Pradesh, Central, and tribal welfare schemes (without overwriting existing records) and initializes the global `Stat` counter.
  - Running `npm run seed` inside `server/` clears `schemes` and re-inserts all 77 schemes from `server/data/schemesData.js`.
- **CSV scheme import (`server/scripts/importSchemesCsv.js`)**:
  - Run `npm run import:schemes -- <path-to-csv>` from `server/` to safely upsert records by source slug without deleting existing schemes.
  - Add `--dry-run` to validate the CSV and report the unique scheme count without writing to MongoDB.
  - Source level, category labels, tags, application text, and official myScheme links are preserved. Imported rows without Telugu or Hindi translations continue to show the portal's untranslated-content notice.
  - The supplied catalog includes Central/State level, but not individual State/UT names. The directory filters on the available level values and does not infer a state from scheme descriptions.

## Citizen accounts

Citizens register with their name, location (state, district, mandal, and village), mobile number, gender, age, and password. Email is optional. They can sign in with their registered mobile number or email address and password; email verification is not configured. Indian mobile numbers are normalized and must be unique. Passwords are stored as salted scrypt hashes, and the registration form confirms the password before submission. Login creates a seven-day, HTTP-only, SameSite session cookie; only a hash of the session token is stored in MongoDB, and expired sessions are removed by MongoDB's TTL index. On server startup, the User collection's unique email/mobile indexes are updated to allow missing email and legacy accounts; scheme records are not modified. Configure `CLIENT_ORIGIN` with the deployed frontend origin when the client and API use different origins.

Registration uses cascading state, district, and subdistrict (shown as “Mandal”) dropdowns; village remains a required free-text field. Per-state compressed location data is loaded only after a state is selected. The data is from the [India Local Government Directory dataset](https://github.com/planemad/india-local-government-directory/tree/main/administrative): [state](https://github.com/planemad/india-local-government-directory/blob/main/administrative/1-state.csv), [district](https://github.com/planemad/india-local-government-directory/blob/main/administrative/2-district.csv), [subdistrict](https://github.com/planemad/india-local-government-directory/blob/main/administrative/3-subdistrict.csv), and [village code](https://github.com/planemad/india-local-government-directory/blob/main/administrative/4-village.csv.zip) records, retrieved March 11, 2022, under the [Government Open Data License – India](https://data.gov.in/government-open-data-license-india). Village names are entered by the citizen, not restricted to the source list. Because some source identifiers do not align, any subdistrict name absent from the source is labeled with its LGD code rather than invented.

Signed-in users can save scheme records and maintain private application notes and manually entered statuses. These statuses are personal tracking only; they are not checked against or sent to government systems. Account data is stored in MongoDB through `/api/account/dashboard`, `/api/account/saved-schemes/:schemeId`, and `/api/account/applications/:schemeId`. The admin dashboard displays live database totals and level coverage; scheme changes remain protected by `ADMIN_SCHEME_SECRET`.

### Protected In-Portal Scheme Management (`/admin/schemes`)

To enable in-website scheme management, set `ADMIN_SCHEME_SECRET` to a unique random value of at least 32 characters in the server environment. Optionally set `ADMIN_OFFICIAL_HOSTS` to a comma-separated list of exact official portal domains that do not end in `.gov.in`, `.nic.in`, or `.gov`.

Open **/admin/schemes** and enter the admin key to add a scheme. Submissions require English, Telugu, and Hindi content for the scheme details, eligibility, documents, exclusions, and steps, plus an HTTPS official portal URL, an official source URL, and confirmations that the source facts and translations were reviewed. Machine-generated translations remain marked as drafts until corrected and approved in the translation-review section on this page. Added schemes are saved to MongoDB and pushed to connected portal sessions through server-sent events.

### Draft translations for existing schemes

The 77 curated public schemes can be translated into Telugu and Hindi using Gemini. This sends only those curated scheme records to the Gemini API and stores the result as an **unreviewed draft** in MongoDB and the offline client catalog; user-added records are not sent. Configure `GEMINI_API_KEY` and a running MongoDB first, then run from `server/`:

```bash
npm run translate:schemes
```

The command verifies that the offline catalog contains all 77 curated schemes, then resumes only when both Telugu and Hindi translations are complete (including every list item). Incomplete translations are regenerated and saved as unreviewed drafts in MongoDB and the offline catalog. Review generated content against official sources in **/admin/schemes** before it is treated as verified. No translation API runs automatically in production. Until translations are generated, the portal displays English scheme content with a visible missing-translation notice rather than presenting it as Telugu or Hindi.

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
npm run seed           # Seeds 77 curated AP, Central, and tribal welfare schemes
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
| `GET` | `/api/health` | Readiness status including MongoDB, chat fallback, and admin configuration |
| `GET` | `/api/schemes?search=&category=&level=&lang=` | Search and filter schemes, including stored Telugu or Hindi content; optional `page`, `limit` (max 30), and `sort=recent` return paginated results |
| `GET` | `/api/schemes/updates` | Server-sent events for newly created schemes |
| `GET` | `/api/schemes/:id` | Fetch single scheme in official format |
| `GET` | `/api/schemes/admin/status` | Check whether protected scheme management is enabled |
| `POST` | `/api/schemes` | Add a scheme (requires `x-admin-key` matching `ADMIN_SCHEME_SECRET`) |
| `GET` | `/api/schemes/admin/translations` | List draft translations (requires `x-admin-key`) |
| `PATCH` | `/api/schemes/admin/translations/:id` | Update and mark translations reviewed (requires `x-admin-key`) |
| `GET` | `/api/stats` | Returns total, Central, State/UT and unclassified scheme counts, category counts, and `questionsAnswered` |
| `POST` | `/api/auth/register` | Register with profile details, mobile number, password, and optional email; starts a database-backed session |
| `POST` | `/api/auth/login` | Sign in with registered mobile number or email and password; starts a database-backed session |
| `GET` | `/api/auth/me` | Return the current user, or `{ user: null }` when signed out |
| `POST` | `/api/auth/logout` | Revoke the current session |
| `GET` | `/api/account/dashboard` | Return the signed-in user's saved schemes and manual application tracking |
| `PUT` / `DELETE` | `/api/account/saved-schemes/:schemeId` | Save or remove a scheme (session required) |
| `PUT` / `DELETE` | `/api/account/applications/:schemeId` | Create/update or remove manually tracked application details (session required) |
| `POST` | `/api/eligibility` | Body `{ income, category, age?, lang? }` -> per-scheme preliminary `{ eligible, reasons[] }` matches; final decisions remain with the department |
| `POST` | `/api/chat` | Body `{ message, lang }` -> `{ answer, officialLink, mode }`; Gemini is optional |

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
