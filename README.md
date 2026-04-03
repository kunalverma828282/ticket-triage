# 🎫 Ticket Triage — AI-Powered Support Ticket Classifier

A full-stack application that classifies support tickets using local NLP heuristics.
No external AI/LLM APIs — runs entirely on your machine.

---

## Quick Start (Docker)

```bash
git clone <repo>
cd ticket-triage
docker-compose up --build
```

- **Frontend:** http://localhost:3000
- **Backend API:** http://localhost:4000

---

## Local Development (without Docker)

### Prerequisites
- Node.js 18+
- npm

### Backend

```bash
cd backend
npm install
npm run dev       # starts on http://localhost:4000
npm test          # run unit tests
```

### Frontend

```bash
cd frontend
npm install
npm run dev       # starts on http://localhost:3000
```

The Vite dev server proxies `/tickets` and `/health` to `localhost:4000` automatically.

---

## API Reference

### `POST /tickets/analyze`

Analyze a ticket message.

**Request:**
```json
{ "message": "My account was hacked and I can't login" }
```

**Response:**
```json
{
  "id": 1,
  "message": "My account was hacked...",
  "category": "Technical",
  "priority": "P0",
  "isUrgent": true,
  "confidence": 0.78,
  "keywords": ["hacked", "login"],
  "signals": { "category": [...], "priority": [...], "urgency": [...] },
  "customRule": { "name": "Security Escalation", "tag": "SECURITY_ESCALATION" },
  "createdAt": "2024-01-15T10:30:00"
}
```

### `GET /tickets?limit=50`

Returns recent tickets, newest first.

---

## Architecture

```
ticket-triage/
├── backend/
│   ├── src/
│   │   ├── config/
│   │   │   └── keywords.js       # All NLP rules & keyword lists (config-driven)
│   │   ├── services/
│   │   │   ├── analyzer.js       # Core NLP classification engine
│   │   │   └── ticketService.js  # Orchestrates analyzer + DB
│   │   ├── models/
│   │   │   └── database.js       # SQLite persistence via better-sqlite3
│   │   ├── controllers/
│   │   │   └── ticketsController.js  # Express route handlers + validation
│   │   └── index.js              # Express app entry point
│   └── tests/
│       └── analyzer.test.js      # Unit tests (Jest)
└── frontend/
    └── src/
        ├── App.jsx               # Full UI (React)
        ├── main.jsx
        └── index.css
```

### Data Model

Each ticket stored in SQLite with:

| Column | Type | Notes |
|--------|------|-------|
| id | INTEGER | Auto-increment PK |
| message | TEXT | Raw ticket text |
| category | TEXT | Billing/Technical/Account/Feature Request/Other |
| priority | TEXT | P0–P3 |
| is_urgent | INTEGER | 0 or 1 |
| confidence | REAL | 0.0–1.0 |
| keywords | TEXT | JSON array of matched terms |
| signals | TEXT | JSON object with category/priority/urgency signals |
| custom_rule | TEXT | JSON or NULL if no custom rule fired |
| created_at | TEXT | ISO datetime |

**Why SQLite?** Zero-config, single file, perfect for local assignments. Would switch to Postgres for production.

---

## Classification Approach

The NLP engine in `analyzer.js` runs 4 sequential steps:

1. **Category classification** — scores the message against per-category keyword lists (Billing, Technical, Account, Feature Request). The category with the most weighted matches wins. Falls back to "Other".

2. **Urgency detection** — scans for a dedicated urgency keyword list (urgent, asap, down, blocked, etc).

3. **Priority assignment** — maps priority-signal keywords (P0 through P3 each have their own list). Urgency nudges priority one level higher if not already P0.

4. **Custom rule overrides** — applied last so they can force-override both category and priority.

5. **Confidence score** — a normalized 0–1 score based on total evidence (category matches + priority signals + urgency signals). More keyword evidence = higher confidence.

---

## Custom Rule: Security & Refund Escalation

Defined in `config/keywords.js` under `CUSTOM_ESCALATION_RULES`.

### Security Escalation
**Trigger keywords:** hack, breach, compromised, phishing, malware, unauthorized access, data leak, fraud, exploit, etc.

**Action:** Force priority to **P0**, force category to **Technical**, tag as `SECURITY_ESCALATION`.

**Rationale:** Security incidents carry legal, reputational, and regulatory risk. Any hint of a breach must reach a human immediately regardless of other signals. A ticket saying "I think someone stole my data" should never sit in a P2 queue.

### Refund Escalation
**Trigger keywords:** refund, chargeback, dispute, double charged, unauthorized charge, etc.

**Action:** Force priority to **P1**, force category to **Billing**, tag as `REFUND_ESCALATION`.

**Rationale:** Refund disputes have financial and chargeback risk. Delayed responses can trigger payment processor disputes that are costly and damage merchant standing.

---

## Design Decisions & Trade-offs

### Why keyword-based NLP instead of a model?
The spec forbids external APIs and expects ~5-7 hours of effort. A transformer model would need significant infra (model serving, memory). Keyword heuristics are fast, deterministic, fully testable, and config-driven — easy for a team to maintain without ML expertise.

**Trade-off:** Keyword matching has no semantic understanding. "My account is great" would match the "Account" category. A real system would use embeddings or a fine-tuned classifier.

### Why config-driven keyword lists?
All rules live in `config/keywords.js`, not scattered through business logic. A non-engineer can add new keywords or categories without touching service code. This makes the system extensible — adding a new category is a one-file change.

### Why SQLite?
Zero setup friction for local development and Docker. `better-sqlite3` is synchronous, which simplifies the code considerably (no async DB calls). For production: Postgres with a proper ORM.

### Why Express over Fastify/Hono?
Familiarity and ecosystem maturity. For a 5-7h assignment, Express is the fastest path to a working, well-understood API.

### Confidence score limitations
The confidence score is a heuristic proxy, not a real probability. It rewards quantity of keyword evidence but doesn't penalize noisy or ambiguous tickets. A proper confidence score would use TF-IDF weighting or logistic regression.

---

## What I Would Improve With More Time

1. **TF-IDF or cosine similarity** instead of raw keyword counts for better classification accuracy
2. **Negation handling** — "not urgent" should reduce priority, not trigger urgency
3. **Multi-label classification** — a ticket can be both Billing and Technical
4. **Postgres + migrations** for production-readiness
5. **Auth** — tickets should be user-scoped
6. **Webhook/notification** for P0 tickets to alert on-call via email or Slack
7. **Feedback loop** — let agents mark classifications as correct/incorrect to improve the keyword lists
8. **Rate limiting** on the analyze endpoint to prevent abuse

---

## Running Tests

```bash
cd backend
npm test
```

Expected output: 15 passing tests covering category classification, urgency detection, priority assignment, custom rules, and end-to-end analysis.
