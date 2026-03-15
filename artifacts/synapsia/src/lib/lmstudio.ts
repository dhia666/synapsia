import {
  DEFAULT_SUMMARY_BY_SCENARIO,
  SUPPORTED_SCENARIOS,
  normalizeClassification,
} from "@/lib/pathologyMap";
import type {
  SupportedScenario,
  VisualizationClassificationResult,
} from "@/types/visualization";
interface LmStudioHealth {
  ok: boolean;
  message: string;
}

interface RagAnswerResult {
  ok: boolean;
  answer: string;
  usedSnippets: string[];
  warning?: string;
}

export interface AttachmentInput {
  name: string;
  type: "text" | "image" | "url";
  content: string;
}

export interface TutorResponse {
  topic: string;
  format: "structured" | "freeform";
  answer?: string;
  explanation: {
    definition: string;
    mechanism: string;
    symptoms: string;
    diagnosis: string;
    treatment: string;
    takeaway: string;
  };
  references?: string[];
}

export interface FlashcardsResponse {
  topic: string;
  flashcards: Array<{ id: string; front: string; back: string }>;
  source?: "lmstudio" | "fallback";
  warning?: string;
}

export interface QuizResponse {
  topic: string;
  questions: Array<{
    id: string;
    question: string;
    options: Array<{ id: string; text: string }>;
    correctAnswer: string;
    explanation: string;
  }>;
  source?: "lmstudio" | "fallback";
  warning?: string;
}

export interface ClinicalCaseResponse {
  topic: string;
  specialty?: string;
  difficulty?: "beginner" | "intermediate" | "advanced";
  case: {
    patientAge: number;
    patientGender: string;
    chiefComplaint: string;
    historyOfPresentIllness: string;
    pastMedicalHistory: string;
    examinationFindings: string;
    likelyDiagnosis: string;
    reflectionQuestions: string[];
  };
}

const env = import.meta.env as Record<string, string | undefined>;

const LMSTUDIO_BASE_URL =
  env.NEXT_PUBLIC_LMSTUDIO_BASE_URL ||
  env.VITE_LMSTUDIO_BASE_URL ||
  "http://192.168.56.1:1234/v1";

const LMSTUDIO_MODEL =
  env.NEXT_PUBLIC_LMSTUDIO_MODEL ||
  env.VITE_LMSTUDIO_MODEL ||
  "medgemma-1.5-4b-it";

const OPENAI_API_KEY =
  env.NEXT_PUBLIC_OPENAI_API_KEY || env.VITE_OPENAI_API_KEY || "";

const PROXY_BASE_URL = "/lmstudio/v1";

const KEYWORD_RULES: Array<{ scenario: SupportedScenario; patterns: RegExp[] }> = [
  {
    scenario: "myocardial_infarction",
    patterns: [
      /heart\s*attack/i,
      /infarction/i,
      /coronary/i,
      /myocard/i,
      /chest\s*pain/i,
    ],
  },
  {
    scenario: "asthma",
    patterns: [/asthma/i, /airway/i, /bronch/i, /wheez/i, /lung[s]?\s+breath/i],
  },
  {
    scenario: "kidney_stone",
    patterns: [/kidney\s*stone/i, /ureter/i, /renal\s*colic/i, /obstruction/i, /kidney\s*pain/i],
  },
];

export function classifyByKeywords(prompt: string): VisualizationClassificationResult {
  const scenario =
    KEYWORD_RULES.find((rule) => rule.patterns.some((pattern) => pattern.test(prompt)))
      ?.scenario ?? "myocardial_infarction";

  const normalized = normalizeClassification({
    scenario,
    summary: DEFAULT_SUMMARY_BY_SCENARIO[scenario],
  });

  return {
    ...normalized,
    source: "keyword_fallback",
    warning:
      "LM Studio returned an invalid response. Synapsia used keyword fallback classification.",
  };
}

function extractJsonObject(raw: string): string | null {
  const trimmed = raw.trim();

  if (trimmed.startsWith("{") && trimmed.endsWith("}")) {
    return trimmed;
  }

  const firstBrace = trimmed.indexOf("{");
  if (firstBrace < 0) return null;

  let depth = 0;
  let start = -1;

  for (let i = firstBrace; i < trimmed.length; i += 1) {
    const ch = trimmed[i];
    if (ch === "{") {
      if (depth === 0) start = i;
      depth += 1;
    } else if (ch === "}") {
      depth -= 1;
      if (depth === 0 && start >= 0) {
        return trimmed.slice(start, i + 1);
      }
    }
  }

  return null;
}

function parseClassification(content: string): VisualizationClassificationResult | null {
  const jsonString = extractJsonObject(content);
  if (!jsonString) return null;

  let parsed: unknown;
  try {
    parsed = JSON.parse(jsonString);
  } catch {
    return null;
  }

  if (!parsed || typeof parsed !== "object") return null;

  const candidate = parsed as Record<string, unknown>;
  const scenario = candidate.scenario;

  if (typeof scenario !== "string" || !SUPPORTED_SCENARIOS.includes(scenario as SupportedScenario)) {
    return null;
  }

  const normalized = normalizeClassification({
    scenario: scenario as SupportedScenario,
    focusRegion: typeof candidate.focusRegion === "string" ? candidate.focusRegion : undefined,
    summary: typeof candidate.summary === "string" ? candidate.summary : undefined,
  });

  return {
    ...normalized,
    source: "lmstudio",
  };
}

function parseJson(content: string): unknown | null {
  const jsonString = extractJsonObject(content);
  if (!jsonString) return null;
  try {
    return JSON.parse(jsonString);
  } catch {
    return null;
  }
}

function cleanText(value: unknown, fallback: string) {
  return typeof value === "string" && value.trim() ? value.trim() : fallback;
}

async function repairJsonToSchema(raw: string, schemaHint: string) {
  const repaired = await callChatCompletions(
    [
      { role: "system", content: `Convert input to strict JSON only. Target schema: ${schemaHint}` },
      { role: "user", content: raw.slice(0, 8000) },
    ],
    0,
    { responseFormatJson: true },
  );
  return parseJson(repaired);
}

type ChatMessage = {
  role: "system" | "user" | "assistant";
  content: string | Array<{ type: string; text?: string; image_url?: { url: string } }>;
};

async function callChatCompletions(
  messages: ChatMessage[],
  temperature = 0.1,
  options?: { responseFormatJson?: boolean },
) {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };

  if (OPENAI_API_KEY) {
    headers.Authorization = `Bearer ${OPENAI_API_KEY}`;
  }

  const baseCandidates = Array.from(
    new Set([LMSTUDIO_BASE_URL.replace(/\/$/, ""), PROXY_BASE_URL]),
  );

  let lastError: Error | null = null;

  for (const baseUrl of baseCandidates) {
    try {
      const response = await fetch(`${baseUrl}/chat/completions`, {
        method: "POST",
        headers,
        body: JSON.stringify({
          model: LMSTUDIO_MODEL,
          temperature,
          ...(options?.responseFormatJson ? { response_format: { type: "json_object" } } : {}),
          messages,
        }),
      });

      if (!response.ok) {
        // Some LM Studio builds reject response_format; retry same base without it.
        if (options?.responseFormatJson && (response.status === 400 || response.status === 422)) {
          const retry = await fetch(`${baseUrl}/chat/completions`, {
            method: "POST",
            headers,
            body: JSON.stringify({
              model: LMSTUDIO_MODEL,
              temperature,
              messages,
            }),
          });
          if (!retry.ok) throw new Error(`LM Studio request failed: ${retry.status}`);
          const retryData = (await retry.json()) as {
            choices?: Array<{ message?: { content?: string | null } }>;
          };
          return retryData.choices?.[0]?.message?.content?.trim() || "";
        }
        throw new Error(`LM Studio request failed: ${response.status}`);
      }

      const data = (await response.json()) as {
        choices?: Array<{ message?: { content?: string | null } }>;
      };

      return data.choices?.[0]?.message?.content?.trim() || "";
    } catch (error) {
      lastError = error instanceof Error ? error : new Error("Unknown LM Studio error");
    }
  }

  throw lastError || new Error("LM Studio request failed");
}

export async function classifyMedicalUseCase(
  prompt: string,
): Promise<VisualizationClassificationResult> {
  const cleanPrompt = prompt.trim();
  if (!cleanPrompt) {
    return classifyByKeywords(prompt);
  }

  const systemPrompt = [
    "You are a medical use-case classifier for a Babylon.js 3D education tool.",
    "Classify the input into exactly one scenario: myocardial_infarction, asthma, kidney_stone.",
    "Return only valid JSON with keys scenario, model, focusRegion, summary.",
    "Allowed model values: heart, lungs, kidney.",
    "Do not add markdown or explanation.",
  ].join(" ");

  try {
    const content = await callChatCompletions(
      [
        { role: "system", content: systemPrompt },
        { role: "user", content: cleanPrompt },
      ],
      0.1,
    );
    if (!content) {
      throw new Error("LM Studio returned an empty response.");
    }

    const parsed = parseClassification(content);
    if (!parsed) {
      return classifyByKeywords(cleanPrompt);
    }

    return parsed;
  } catch (error) {
    const fallback = classifyByKeywords(cleanPrompt);
    const message = error instanceof Error ? error.message : "Unknown LM Studio error";
    return {
      ...fallback,
      warning: `LM Studio unavailable or invalid output (${message}). Keyword fallback was used.`,
    };
  }
}

function tokenize(value: string) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((token) => token.length > 2);
}

function buildGrounding(attachments: AttachmentInput[], query: string) {
  const textSources = attachments
    .filter((a) => a.type !== "image" && a.content.trim())
    .map((a) => `Source ${a.name}:\n${a.content}`)
    .join("\n\n");

  const snippets = textSources ? pickRelevantSnippets(textSources, query, 6) : [];
  const snippetText = snippets
    .map((snippet, index) => `[S${index + 1}] ${snippet}`)
    .join("\n\n");

  const imageAttachments = attachments.filter((a) => a.type === "image" && a.content.startsWith("data:image/"));
  const imageBlocks = imageAttachments.map((image) => ({
    type: "image_url",
    image_url: { url: image.content },
  }));

  return { snippets, snippetText, imageBlocks };
}

function pickRelevantSnippets(materials: string, query: string, maxSnippets = 4) {
  const chunks = materials
    .split(/\n{2,}/)
    .map((chunk) => chunk.trim())
    .filter((chunk) => chunk.length > 20)
    .slice(0, 60);

  const queryTerms = new Set(tokenize(query));
  const ranked = chunks
    .map((chunk) => {
      const score = tokenize(chunk).reduce((acc, term) => acc + (queryTerms.has(term) ? 1 : 0), 0);
      return { chunk, score };
    })
    .sort((a, b) => b.score - a.score);

  const matched = ranked.filter((entry) => entry.score > 0).slice(0, maxSnippets);
  if (matched.length > 0) {
    return matched.map((entry) => entry.chunk);
  }

  // If query is vague/empty, still provide top chunks so Tutor/Flashcards/Quiz remain grounded.
  return ranked.slice(0, maxSnippets).map((entry) => entry.chunk);
}

export async function checkLmStudioHealth(): Promise<LmStudioHealth> {
  const baseCandidates = Array.from(
    new Set([LMSTUDIO_BASE_URL.replace(/\/$/, ""), PROXY_BASE_URL]),
  );

  try {
    for (const baseUrl of baseCandidates) {
      try {
        const response = await fetch(`${baseUrl}/models`);
        if (response.ok) {
          return { ok: true, message: `LM Studio is online (${baseUrl}).` };
        }
      } catch {
        // try next base URL
      }
    }

    return { ok: false, message: "LM Studio unreachable from browser (direct and proxy paths failed)." };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown connectivity error";
    return { ok: false, message: `LM Studio is offline (${message}).` };
  }
}

export async function answerFromCourseMaterials(
  question: string,
  materials: string,
): Promise<RagAnswerResult> {
  const cleanQuestion = question.trim();
  const cleanMaterials = materials.trim();

  if (!cleanQuestion || !cleanMaterials) {
    return {
      ok: false,
      answer: "",
      usedSnippets: [],
      warning: "Question and course materials are required.",
    };
  }

  const snippets = pickRelevantSnippets(cleanMaterials, cleanQuestion);
  if (snippets.length === 0) {
    return {
      ok: false,
      answer: "",
      usedSnippets: [],
      warning: "No relevant material snippets found for the question.",
    };
  }

  const context = snippets
    .map((snippet, index) => `Snippet ${index + 1}:\n${snippet}`)
    .join("\n\n");

  try {
    const answer = await callChatCompletions(
      [
        {
          role: "system",
          content:
            "Answer only from the provided snippets. If evidence is insufficient, say exactly: 'Insufficient evidence in provided materials.'",
        },
        {
          role: "user",
          content: `Question:\n${cleanQuestion}\n\nCourse snippets:\n${context}`,
        },
      ],
      0.2,
    );

    return {
      ok: true,
      answer: answer || "Insufficient evidence in provided materials.",
      usedSnippets: snippets,
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown LM Studio error";
    return {
      ok: false,
      answer: "",
      usedSnippets: snippets,
      warning: `LM Studio RAG request failed (${message}).`,
    };
  }
}

export async function askMedicalTutor(
  topic: string,
  context?: string,
  attachments: AttachmentInput[] = [],
): Promise<TutorResponse> {
  const effectiveTopic = topic.trim() || "attached medical resources";
  const grounding = buildGrounding(attachments, effectiveTopic);
  const prompt = [
    `Topic: ${effectiveTopic}`,
    context ? `Context:\n${context}` : "",
    grounding.snippetText ? `Retrieved snippets:\n${grounding.snippetText}` : "",
    "If snippets exist, answer from them only and cite references like [S1], [S2] for each section.",
  ]
    .filter(Boolean)
    .join("\n\n");

  const fallback: TutorResponse = {
    topic: effectiveTopic,
    format: "structured",
    explanation: {
      definition: `${effectiveTopic} is a clinically relevant medical condition that requires structured understanding.`,
      mechanism: "Underlying mechanisms involve tissue-level and physiological changes that drive symptoms.",
      symptoms: "Common findings depend on severity and timing, often including pain, functional changes, or systemic signs.",
      diagnosis: "Diagnosis relies on history, focused examination, and confirmatory tests appropriate to the case.",
      treatment: "Management includes stabilization, targeted therapy, and monitoring for complications.",
      takeaway: `For ${effectiveTopic}, early recognition and evidence-based intervention improve outcomes.`,
    },
  };

  try {
    const content = await callChatCompletions(
      [
        {
          role: "system",
          content:
            "Return only valid JSON with this schema: { topic, format: 'structured'|'freeform', answer?: string, explanation?: { definition, mechanism, symptoms, diagnosis, treatment, takeaway }, references?: string[] }. Choose freeform when the user asks for specific style/length/format; choose structured only for classic educational breakdown.",
        },
        { role: "user", content: prompt },
        ...(grounding.imageBlocks.length > 0
          ? [
              {
                role: "user" as const,
                content: [
                  { type: "text", text: "Use attached image(s) only if the model supports vision." },
                  ...grounding.imageBlocks,
                ],
              },
            ]
          : []),
      ],
      0.2,
    );

    const parsed = parseJson(content) as Record<string, unknown> | null;
    const explanation = (parsed?.explanation as Record<string, unknown> | undefined) || {};
    const format = parsed?.format === "freeform" ? "freeform" : "structured";
    const refs = Array.isArray(parsed?.references)
      ? (parsed?.references as unknown[])
          .filter((item) => typeof item === "string")
          .map((item) => String(item))
      : grounding.snippets.slice(0, 3).map((_, i) => `[S${i + 1}]`);

    return {
      topic: cleanText(parsed?.topic, effectiveTopic),
      format,
      answer: cleanText(parsed?.answer, ""),
      explanation: {
        definition: cleanText(explanation.definition, fallback.explanation.definition),
        mechanism: cleanText(explanation.mechanism, fallback.explanation.mechanism),
        symptoms: cleanText(explanation.symptoms, fallback.explanation.symptoms),
        diagnosis: cleanText(explanation.diagnosis, fallback.explanation.diagnosis),
        treatment: cleanText(explanation.treatment, fallback.explanation.treatment),
        takeaway: cleanText(explanation.takeaway, fallback.explanation.takeaway),
      },
      references: refs,
    };
  } catch {
    return {
      ...fallback,
      format: "structured",
      references: grounding.snippets.slice(0, 2).map((_, i) => `[S${i + 1}]`),
    };
  }
}

export async function createFlashcards(
  topic: string,
  caseContent?: string,
  attachments: AttachmentInput[] = [],
): Promise<FlashcardsResponse> {
  const effectiveTopic = topic.trim() || "attached medical resources";
  const grounding = buildGrounding(attachments, effectiveTopic);
  const fallbackCards = Array.from({ length: 6 }).map((_, i) => ({
    id: `c${i + 1}`,
    front: `${effectiveTopic} key point ${i + 1}`,
    back: `High-yield explanation ${i + 1} for ${effectiveTopic}.`,
  }));

  try {
    const content = await callChatCompletions(
      [
        {
          role: "system",
          content:
            "Return only JSON: { topic, flashcards:[{id,front,back}] }. Create 6 concise, high-yield cards. If snippets are provided, ground all cards in snippets and avoid generic facts.",
        },
        {
          role: "user",
          content: `Topic: ${effectiveTopic}\n\nContext:\n${caseContent || "N/A"}\n\nRetrieved snippets:\n${grounding.snippetText || "None"}`,
        },
        ...(grounding.imageBlocks.length > 0
          ? [
              {
                role: "user" as const,
                content: [
                  { type: "text", text: "Use attached image(s) only if the model supports vision." },
                  ...grounding.imageBlocks,
                ],
              },
            ]
          : []),
      ],
      0.2,
      { responseFormatJson: true },
    );

    let parsed = parseJson(content) as Record<string, unknown> | null;
    if (!parsed) {
      parsed = (await repairJsonToSchema(
        content,
        "{ topic:string, flashcards:[{id:string,front:string,back:string}] }",
      )) as Record<string, unknown> | null;
    }
    const cardsRaw = (parsed?.flashcards as Array<Record<string, unknown>> | undefined) || [];
    const flashcards = cardsRaw
      .slice(0, 12)
      .map((card, idx) => ({
        id: cleanText(card.id, `c${idx + 1}`),
        front: cleanText(card.front, `${effectiveTopic} point ${idx + 1}`),
        back: cleanText(card.back, `Summary for ${effectiveTopic}.`),
      }))
      .filter((card) => card.front && card.back);

    return {
      topic: cleanText(parsed?.topic, effectiveTopic),
      flashcards: flashcards.length > 0 ? flashcards : fallbackCards,
      source: flashcards.length > 0 ? "lmstudio" : "fallback",
      warning: flashcards.length > 0 ? undefined : "LM Studio output was invalid. Contextual fallback used.",
    };
  } catch {
    return {
      topic: effectiveTopic,
      flashcards: fallbackCards,
      source: "fallback",
      warning: "LM Studio unavailable. Contextual fallback used.",
    };
  }
}

function buildFallbackQuiz(topic: string, snippets: string[], numberOfQuestions: number): QuizResponse["questions"] {
  const sourceLines = snippets.length > 0 ? snippets : [`Core notes for ${topic}.`];
  return Array.from({ length: numberOfQuestions }).map((_, i) => {
    const line = sourceLines[i % sourceLines.length].slice(0, 160);
    return {
      id: `q${i + 1}`,
      question: `Based on provided material, what is the best interpretation of: "${line}"?`,
      options: [
        { id: "A", text: `It is a clinically relevant point for ${topic}.` },
        { id: "B", text: "It is unrelated to the topic." },
        { id: "C", text: "It definitively excludes the condition." },
        { id: "D", text: "It has no educational relevance." },
      ],
      correctAnswer: "A",
      explanation: `This fallback item was grounded on your prompt/attachment snippets for ${topic}.`,
    };
  });
}

export async function createQuiz(
  topic: string,
  caseContent?: string,
  numberOfQuestions = 5,
  attachments: AttachmentInput[] = [],
): Promise<QuizResponse> {
  const effectiveTopic = topic.trim() || "attached medical resources";
  const grounding = buildGrounding(attachments, effectiveTopic);
  const fallbackQuestions = buildFallbackQuiz(effectiveTopic, grounding.snippets, numberOfQuestions);

  try {
    const content = await callChatCompletions(
      [
        {
          role: "system",
          content:
            "Return only JSON: { topic, questions:[{id,question,options:[{id,text}],correctAnswer,explanation}] }. Use A-D options. If snippets are provided, questions must be based on snippets.",
        },
        {
          role: "user",
          content: `Topic: ${effectiveTopic}\nQuestions: ${numberOfQuestions}\n\nContext:\n${caseContent || "N/A"}\n\nRetrieved snippets:\n${grounding.snippetText || "None"}`,
        },
        ...(grounding.imageBlocks.length > 0
          ? [
              {
                role: "user" as const,
                content: [
                  { type: "text", text: "Use attached image(s) only if the model supports vision." },
                  ...grounding.imageBlocks,
                ],
              },
            ]
          : []),
      ],
      0.2,
      { responseFormatJson: true },
    );

    let parsed = parseJson(content) as Record<string, unknown> | null;
    if (!parsed) {
      parsed = (await repairJsonToSchema(
        content,
        "{ topic:string, questions:[{id:string,question:string,options:[{id:string,text:string}],correctAnswer:string,explanation:string}] }",
      )) as Record<string, unknown> | null;
    }
    const questionsRaw = (parsed?.questions as Array<Record<string, unknown>> | undefined) || [];

    const questions = questionsRaw.slice(0, numberOfQuestions).map((q, idx) => {
      const optionsRaw = (q.options as Array<Record<string, unknown>> | undefined) || [];
      const options =
        optionsRaw.length > 0
          ? optionsRaw.slice(0, 4).map((opt, i) => ({
              id: cleanText(opt.id, String.fromCharCode(65 + i)).toUpperCase(),
              text: cleanText(opt.text, `Option ${String.fromCharCode(65 + i)}`),
            }))
          : fallbackQuestions[idx].options;

      return {
        id: cleanText(q.id, `q${idx + 1}`),
        question: cleanText(q.question, fallbackQuestions[idx].question),
        options,
        correctAnswer: cleanText(q.correctAnswer, "A").toUpperCase(),
        explanation: cleanText(q.explanation, fallbackQuestions[idx].explanation),
      };
    });

    return {
      topic: cleanText(parsed?.topic, effectiveTopic),
      questions: questions.length > 0 ? questions : fallbackQuestions,
      source: questions.length > 0 ? "lmstudio" : "fallback",
      warning: questions.length > 0 ? undefined : "LM Studio output was invalid. Contextual fallback quiz used.",
    };
  } catch {
    return {
      topic: effectiveTopic,
      questions: fallbackQuestions,
      source: "fallback",
      warning: "LM Studio unavailable. Contextual fallback quiz used.",
    };
  }
}

export async function createClinicalCaseFromLmStudio(input: {
  topic: string;
  specialty?: string;
  difficulty?: "beginner" | "intermediate" | "advanced";
  yearOfStudy?: number;
}): Promise<ClinicalCaseResponse> {
  const topic = input.topic.trim() || "medical case";
  const specialty = input.specialty || "general_medicine";
  const difficulty = input.difficulty || "intermediate";
  const yearOfStudy = input.yearOfStudy || 3;

  const fallback: ClinicalCaseResponse = {
    topic,
    specialty,
    difficulty,
    case: {
      patientAge: 58,
      patientGender: "male",
      chiefComplaint: `Primary complaint related to ${topic}.`,
      historyOfPresentIllness: `Progressive symptoms suggestive of ${topic} requiring focused evaluation.`,
      pastMedicalHistory: "Hypertension and dyslipidemia.",
      examinationFindings: "Abnormal focused exam findings consistent with the presentation.",
      likelyDiagnosis: topic,
      reflectionQuestions: [
        "What immediate differential diagnoses should be excluded first?",
        "Which investigations confirm the working diagnosis?",
        "What is the first-line management strategy?",
      ],
    },
  };

  try {
    const content = await callChatCompletions(
      [
        {
          role: "system",
          content:
            "Return only valid JSON with schema: { topic, specialty, difficulty, case:{ patientAge:number, patientGender:string, chiefComplaint:string, historyOfPresentIllness:string, pastMedicalHistory:string, examinationFindings:string, likelyDiagnosis:string, reflectionQuestions:string[] } }.",
        },
        {
          role: "user",
          content: `Generate a realistic clinical case.\nTopic: ${topic}\nSpecialty: ${specialty}\nDifficulty: ${difficulty}\nYear of study: ${yearOfStudy}`,
        },
      ],
      0.3,
    );

    const parsed = parseJson(content) as Record<string, unknown> | null;
    const caseObj = (parsed?.case as Record<string, unknown> | undefined) || {};
    const questionsRaw = Array.isArray(caseObj.reflectionQuestions)
      ? (caseObj.reflectionQuestions as unknown[])
      : [];

    const reflectionQuestions = questionsRaw
      .map((q) => (typeof q === "string" ? q.trim() : ""))
      .filter(Boolean)
      .slice(0, 6);

    return {
      topic: cleanText(parsed?.topic, topic),
      specialty: cleanText(parsed?.specialty, specialty),
      difficulty:
        parsed?.difficulty === "beginner" ||
        parsed?.difficulty === "intermediate" ||
        parsed?.difficulty === "advanced"
          ? (parsed.difficulty as "beginner" | "intermediate" | "advanced")
          : difficulty,
      case: {
        patientAge:
          typeof caseObj.patientAge === "number" && Number.isFinite(caseObj.patientAge)
            ? Math.max(1, Math.min(100, Math.round(caseObj.patientAge)))
            : fallback.case.patientAge,
        patientGender: cleanText(caseObj.patientGender, fallback.case.patientGender),
        chiefComplaint: cleanText(caseObj.chiefComplaint, fallback.case.chiefComplaint),
        historyOfPresentIllness: cleanText(
          caseObj.historyOfPresentIllness,
          fallback.case.historyOfPresentIllness,
        ),
        pastMedicalHistory: cleanText(caseObj.pastMedicalHistory, fallback.case.pastMedicalHistory),
        examinationFindings: cleanText(caseObj.examinationFindings, fallback.case.examinationFindings),
        likelyDiagnosis: cleanText(caseObj.likelyDiagnosis, fallback.case.likelyDiagnosis),
        reflectionQuestions: reflectionQuestions.length > 0 ? reflectionQuestions : fallback.case.reflectionQuestions,
      },
    };
  } catch {
    return fallback;
  }
}

export const lmStudioConfig = {
  baseUrl: LMSTUDIO_BASE_URL,
  model: LMSTUDIO_MODEL,
  proxyBaseUrl: PROXY_BASE_URL,
};
