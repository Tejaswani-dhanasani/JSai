# JanaSeva AI — Project Document

## 1. Problem Statement
Citizens in Andhra Pradesh often struggle to discover which State and Central Government welfare schemes apply to their household, understand document requirements, and find authentic official application portals without falling for unofficial links or misinformation.

## 2. Solution Overview
**JanaSeva AI** is a mobile-first, bilingual (English and Telugu) citizen welfare portal styled like an official government service platform. It unifies:
1. **Live Portal Dashboard** showing real-time counts of schemes, categories, and citizen questions answered.
2. **Official Scheme Directory & Detail Views** structured into standard official sections (Description, Benefit, Implementing Department, Eligibility Table, Interactive Document Checklist, Ineligibility Rules, Step-by-Step Application Process, Official Portal Link, and Last Updated Stamp).
3. **Rule-Based Eligibility Checker** evaluating annual family income, citizen category, and optional age against every scheme with clear pass/fail reasons.
4. **Grounded Bilingual AI Chatbot** powered by Gemini API that answers strictly from matched scheme documents stored in MongoDB, replies in English or Telugu, refuses to hallucinate outside database facts, and always attaches the verified official portal link.

## 3. System Architecture

```text
+------------------------+         +-------------------------------+
|   React + Vite Client  |  /api   |   Node.js + Express Server    |
|  (Nginx in Docker :80) | ------> |     (Port 5000)               |
|  - Home Dashboard      |         |  - /api/schemes               |
|  - Schemes Directory   |         |  - /api/stats                 |
|  - Scheme Detail       |         |  - /api/eligibility           |
|  - Eligibility Checker |         |  - /api/chat (Gemini Grounded)|
|  - Bilingual ChatWidget|         +---------------+---------------+
+------------------------+                         |
                                                   v
                                        +---------------------+
                                        |   MongoDB 7 (:27017)|
                                        |  - schemes (14 docs)|
                                        |  - stats (counters) |
                                        +---------------------+
```

## 4. Database Schema (`Scheme`)
- `name`: String
- `category`: String (`Agriculture`, `Education`, `Healthcare`, `Women & Child`, `Welfare & Pensions`, `Housing`, `Employment & Skill`, `Financial Inclusion`)
- `description`: String
- `benefit`: String
- `deliveredBy`: String
- `eligibility`: `[{ criteria, condition }]`
- `documents`: `[String]`
- `ineligibility`: `[String]`
- `steps`: `[String]`
- `officialLink`: String
- `lastUpdated`: Date
- `maxIncome`: Number (nullable)
- `categories`: `[String]`

## 5. Team Ownership Summary
- **Member 1 (Backend)**: Express server, MongoDB connection, `/api/schemes`, `/api/stats`, `/api/eligibility`, CORS, centralized error handling.
- **Member 2 (Pages & i18n)**: Vite + React setup, Navbar, Footer, routing, Home page welcome banner, live dashboard, category cards, Telugu/English toggle (`labels.js`).
- **Member 3 (Schemes & Eligibility)**: Schemes search/filter page, `SchemeCard`, official-format `SchemeDetail` page, `schemes.json` fallback, and Eligibility Checker UI.
- **Member 4 (AI Chatbot)**: Gemini key check script (`testGemini.js`), MongoDB-grounded `POST /api/chat`, Telugu keyword mapping, floating `ChatWidget` with quick-question buttons, and 30-question test suite (`testChat30.js`).
- **Member 5 (Database, Docker & Docs)**: `Scheme` Mongoose model, `seed.js` with 14 real AP & Central schemes, client/server `Dockerfile`s, `docker-compose.yml`, `README.md`, and project documentation.
