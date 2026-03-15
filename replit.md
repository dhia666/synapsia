# Synapsia — AI Medical Learning Platform

## Overview

Synapsia is a full-stack AI-powered medical education platform for medical students. Built with React + Vite frontend and Express backend.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **Frontend**: React + Vite + Tailwind CSS + Shadcn UI + Wouter + React Query
- **Backend**: Express 5 with TypeScript
- **Database**: PostgreSQL + Drizzle ORM
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec)
- **AI**: LM Studio (OpenAI-compatible, local) with demo fallback
- **Animations**: Framer Motion

## Structure

```
synapsia/
├── artifacts/
│   ├── synapsia/              # React + Vite frontend (port: 22193, path: /)
│   │   └── src/
│   │       ├── pages/         # Landing, Dashboard, Tutor, Cases, Flashcards, Visualizer, History
│   │       ├── components/    # Layout + Shadcn UI components
│   │       └── hooks/         # use-ai.ts, use-history.ts
│   └── api-server/            # Express backend (port: 8080, path: /api)
│       └── src/
│           ├── routes/        # ask, generateCase, generateFlashcards, generateQuiz, planAnimation, renderAnimation, history, demo
│           ├── services/      # medicalAgent, lmStudioService, threeDService, historyService
│           └── data/          # demoData.ts (preloaded MI demo content)
├── lib/
│   ├── api-spec/              # OpenAPI 3.1 spec
│   ├── api-client-react/      # Generated React Query hooks
│   ├── api-zod/               # Generated Zod schemas
│   └── db/                    # Drizzle + PostgreSQL (history table)
├── .env.example
└── README.md
```

## Key Features

- AI Tutor: structured explanations (definition, mechanism, symptoms, diagnosis, treatment, takeaway)
- Clinical Cases: realistic patient scenarios
- Flashcards: flip-card UI with study/quiz modes
- Quizzes: MCQ with explanations
- 3D Visualizer: scene planning for myocardial_infarction, asthma, kidney_stone
- Study History: persistent storage of all generated content

## AI Architecture

Single orchestrator agent (`medicalAgent.ts`) routes by intent:
- `explainTopic` → structured medical explanation
- `generateCase` → clinical case study
- `generateFlashcards` → flashcard set
- `generateQuiz` → MCQ quiz
- `planAnimation` → JSON scene plan

All intents fall back to pre-loaded demo data if LM Studio is unavailable.

## Demo Data

Preloaded myocardial infarction content available at `GET /api/demo/preload`. Also includes fallback data for asthma and kidney stone animations.

## Environment Variables

- `DATABASE_URL` — PostgreSQL (auto-provided by Replit)
- `LMSTUDIO_BASE_URL` — LM Studio URL (default: http://localhost:1234/v1)
- `LMSTUDIO_MODEL` — Model name (default: Qwen2.5-7B-Instruct)
- `THREE_D_API_KEY` — Optional 3D generation API key
- `PORT` — Backend port (auto-assigned)

## API Endpoints

All at `/api`:
- POST `/ask` — medical explanation
- POST `/generate-case` — clinical case
- POST `/generate-flashcards` — flashcard set
- POST `/generate-quiz` — MCQ quiz
- POST `/plan-animation` — 3D scene plan
- POST `/render-animation` — 3D rendering
- GET `/history` — study history
- POST `/history/save` — save item
- DELETE `/history/:id` — delete item
- GET `/demo/preload` — preloaded MI demo data
