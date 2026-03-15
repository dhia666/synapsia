# Synapsia — AI Medical Learning Platform

Synapsia is a full-stack AI-powered medical education platform designed for medical students. It provides structured AI explanations, clinical case generation, flashcards, quizzes, and 3D medical visualizations.

## Features

- **AI Tutor** — Ask any medical question and get a structured explanation with definition, mechanism, symptoms, diagnosis, treatment, and key takeaway
- **Clinical Cases** — Generate realistic patient scenarios for clinical reasoning practice
- **Flashcards** — AI-generated high-yield flashcards with flip animations and study/quiz modes
- **Quizzes** — Multiple-choice questions with explanations
- **3D Visualizer** — Scene planning for 3D medical animations (myocardial infarction, asthma, kidney stone)
- **Study History** — Save and revisit all generated content

## Demo Flow (Myocardial Infarction)

1. Go to **AI Tutor** → Click "Load MI Demo" → See structured explanation
2. Click "Generate Clinical Case" → Get a realistic cardiology case
3. Click "Generate Flashcards" → Study the flashcards
4. Go to **3D Visualizer** → Click "Load MI Demo" → See the animation scene plan

## Architecture

```
synapsia/
├── artifacts/
│   ├── synapsia/          # React + Vite frontend
│   └── api-server/        # Express backend
│       └── src/
│           ├── routes/    # API endpoints
│           ├── services/  # Business logic
│           │   ├── medicalAgent.ts    # AI orchestrator
│           │   ├── lmStudioService.ts # LM Studio integration
│           │   ├── threeDService.ts   # 3D generation service
│           │   └── historyService.ts  # Study history
│           └── data/
│               └── demoData.ts        # Pre-loaded demo content
├── lib/
│   ├── api-spec/          # OpenAPI specification
│   ├── api-client-react/  # Generated React Query hooks
│   ├── api-zod/           # Generated Zod validation schemas
│   └── db/                # Drizzle ORM + PostgreSQL schema
```

## Setup

### Prerequisites

- Node.js 20+
- pnpm
- PostgreSQL (or use Replit's built-in database)
- LM Studio (for AI features)

### Install Dependencies

```bash
pnpm install
```

### Environment Variables

Copy `.env.example` to `.env` and configure:

```bash
cp .env.example .env
```

Required variables:
- `DATABASE_URL` — PostgreSQL connection string
- `LMSTUDIO_BASE_URL` — LM Studio base URL (default: `http://localhost:1234/v1`)
- `LMSTUDIO_MODEL` — Model name (default: `Qwen2.5-7B-Instruct`)
- `THREE_D_API_KEY` — (Optional) 3D generation API key (e.g., Meshy.ai)
- `PORT` — Server port (default: 8080)

### Database Setup

```bash
pnpm --filter @workspace/db run push
```

### Run the Application

**Frontend:**
```bash
pnpm --filter @workspace/synapsia run dev
```

**Backend:**
```bash
pnpm --filter @workspace/api-server run dev
```

## LM Studio Setup

1. Download LM Studio from [lmstudio.ai](https://lmstudio.ai)
2. Download the model: `Qwen2.5-7B-Instruct` (recommended) or any instruction-tuned model
3. Start the local server in LM Studio (default port: 1234)
4. Set environment variable: `LMSTUDIO_BASE_URL=http://localhost:1234/v1`

**Without LM Studio:** The app automatically uses pre-loaded demo data for all endpoints, so it works fully for demos without any AI setup.

## 3D Generation API (Optional)

The 3D visualizer uses an external API for actual 3D rendering. Without an API key, it runs in "demo mode" showing the scene plan and educational content.

To enable real 3D generation:
1. Sign up for [Meshy.ai](https://www.meshy.ai) or another compatible 3D generation API
2. Set `THREE_D_API_KEY=your_key_here`
3. Optionally set `THREE_D_API_URL` if using a different provider

## API Endpoints

| Method | Path | Description |
|--------|------|-------------|
| POST | `/api/ask` | Get AI explanation for a medical topic |
| POST | `/api/generate-case` | Generate a clinical case study |
| POST | `/api/generate-flashcards` | Generate flashcards |
| POST | `/api/generate-quiz` | Generate MCQ quiz |
| POST | `/api/plan-animation` | Plan a 3D animation scene |
| POST | `/api/render-animation` | Render the 3D animation |
| GET | `/api/history` | Get study history |
| POST | `/api/history/save` | Save item to history |
| DELETE | `/api/history/:id` | Delete a history item |
| GET | `/api/demo/preload` | Get pre-loaded MI demo data |

## Supported 3D Scenarios

- `myocardial_infarction` — Heart attack visualization
- `asthma` — Airway inflammation and bronchospasm
- `kidney_stone` — Stone formation and ureteral passage
