# JanaSeva AI — Project Document

## 1. Problem Statement
Citizens in Andhra Pradesh often struggle to discover which State and Central Government welfare schemes apply to their household, understand document checklists and exclusion rules, check basic income/category eligibility, and locate authentic official application portals without falling for unofficial links or misinformation.

## 2. Solution Overview
**JanaSeva AI** is a mobile-first, bilingual (English and Telugu) citizen welfare portal styled like an official government service platform. It unifies:
1. **Live Portal Dashboard** opening with `"Welcome to JanaSeva, your schemes are here"`, showing real-time counts from `/api/stats` (`totalSchemes`, `totalCategories`, `questionsAnswered`) and clickable category cards across 8 welfare sectors.
2. **Official Scheme Directory & Detail Views** structured into standard official sections: Description, Benefit, Delivered By, Eligibility Table, Interactive Documents Checklist, Ineligibility Rules, Step-by-Step Application Process, Official Portal Link(s), and Last Updated Date.
3. **Rule-Based Eligibility Checker** evaluating annual family income, citizen category, and optional age/occupation against every MongoDB scheme with transparent pass/fail reasons.
4. **Grounded Bilingual AI Chatbot** powered by the Gemini API (`@google/genai`) that answers strictly from matched scheme records in MongoDB, replies in the user's selected language (English or Telugu), states clearly when information is unavailable, and always attaches an official portal link.
5. **Protected Scheme Management (`/admin/schemes`)** allowing verified administrators (via `ADMIN_SCHEME_SECRET`) to add new source-backed schemes directly into MongoDB.

## 3. System Architecture

```text
+------------------------+         +-------------------------------+
|   React + Vite Client  |  /api   |   Node.js + Express Server    |
|  (Nginx in Docker :80) | ------> |     (Port 5000)               |
|  - Home Dashboard      |         |  - /api/health                |
|  - Schemes Directory   |         |  - /api/schemes               |
|  - Scheme Detail       |         |  - /api/stats                 |
|  - Eligibility Checker |         |  - /api/eligibility           |
|  - Bilingual ChatWidget|         |  - /api/chat (Gemini Grounded)|
|  - Admin Schemes       |         +---------------+---------------+
+------------------------+                         |
                                                   v
                                        +---------------------+
                                        |   MongoDB 7 (:27017)|
                                        |  - schemes (66 docs)|
                                        |  - stats (counters) |
                                        +---------------------+
```

### Containerized Deployment (`docker-compose.yml`)
- **`mongo`**: Official `mongo:7` image with persistent `mongo_data` volume and `mongosh` ping healthcheck.
- **`server`**: Built from `server/Dockerfile` (`node:22-alpine`, `NODE_ENV=production`), waits for healthy `mongo`, runs `seedIfEmpty()` on startup, and exposes a `/api/health` Docker healthcheck.
- **`client`**: Multi-stage build from `client/Dockerfile` (`node:22-alpine` Vite build -> `nginx:1.27-alpine`), waits for healthy `server`, serves SPA assets on port `3000`, and proxies `/api/` to `http://server:5000`.

## 4. Database Schema

### `Scheme` (`server/models/Scheme.js`)
| Field | Type | Purpose |
| --- | --- | --- |
| `name` | `String` (required, indexed) | Official scheme title |
| `category` | `String` (required, indexed) | One of 8 welfare categories (`Agriculture`, `Education`, `Healthcare`, `Women & Child`, `Welfare & Pensions`, `Housing`, `Employment & Skill`, `Financial Inclusion`) |
| `description` | `String` (required) | Citizen-facing overview of the scheme |
| `benefit` | `String` (required) | Financial or service entitlement summary |
| `deliveredBy` | `String` (required) | Implementing department / agency |
| `eligibility` | `[{ criteria, condition }]` | Structured rows for the official eligibility table |
| `documents` | `[String]` | Required citizen documents checklist |
| `ineligibility` | `[String]` | Exclusion / disqualification conditions |
| `steps` | `[String]` | Ordered application steps |
| `officialLink` | `String` (required) | Primary verified HTTPS official portal URL |
| `officialLinks` / `sources` | `[{ label, url }]` | Optional secondary portals and verified official source references |
| `lastUpdated` | `Date` (required) | Date the scheme record was last verified |
| `maxIncome` | `Number \| null` | Annual household income ceiling (in INR) for eligibility checks |
| `categories` | `[String]` | Target beneficiary groups (`All`, `Farmer`, `Student`, `Women`, `SC`, `ST`, `BC`, `OC`, `Minority`, `Senior Citizen`, `Worker`, `Artisan`) |

### `Stat` (`server/models/Stat.js`)
- `key`: `'global'` (unique)
- `questionsAnswered`: `Number` incremented on chatbot queries (`POST /api/chat`)

## 5. API Contract Summary
- `GET /api/schemes?search=&category=` — Returns matching schemes sorted by category and name.
- `GET /api/schemes/:id` — Returns a single scheme document (`400` on invalid ObjectId, `404` if missing).
- `GET /api/stats` — Returns `{ totalSchemes, totalCategories, questionsAnswered }`.
- `POST /api/eligibility` — Accepts `{ income, category, age?, occupation? }` and returns per-scheme `{ eligible, reasons[] }`.
- `POST /api/chat` — Accepts `{ message, lang }` and returns `{ answer, officialLink }` grounded solely in MongoDB scheme data.

## 6. Security & Grounding Controls
- Secrets (`GEMINI_API_KEY`, `MONGO_URI`, `ADMIN_SCHEME_SECRET`) are loaded from `.env` files excluded by `.gitignore` and `.dockerignore` — never hardcoded.
- `POST /api/chat` grounds Gemini responses strictly on matched MongoDB `Scheme` JSON records and falls back honestly when no match is found.
- `POST /api/schemes` requires timing-safe comparison against `ADMIN_SCHEME_SECRET` (32+ chars) and enforces HTTPS URLs on approved official government hosts.

## 7. Team Ownership Summary
- **Member 1 (Backend)**: Express server, MongoDB connection, `/api/schemes`, `/api/stats`, `/api/eligibility`, CORS, centralized error handling.
- **Member 2 (Pages & i18n)**: Vite + React setup, Navbar, Footer, routing, Home page welcome banner, live dashboard, category cards, Telugu/English toggle (`labels.js`).
- **Member 3 (Schemes & Eligibility)**: Schemes search/filter page, `SchemeCard`, official-format `SchemeDetail` page, `schemes.json` fallback, and Eligibility Checker UI.
- **Member 4 (AI Chatbot)**: Gemini key check script (`testGemini.js`), MongoDB-grounded `POST /api/chat`, Telugu keyword mapping, floating `ChatWidget` with quick-question buttons, and 30-question test suite (`testChat30.js`).
- **Member 5 (Database, Docker & Docs)**: `Scheme` Mongoose model, `seed.js` with 66 real AP & Central schemes (`schemesData.js`), client/server `Dockerfile`s & `.dockerignore`s, `docker-compose.yml`, `.env.example`, `README.md`, and project documentation.
