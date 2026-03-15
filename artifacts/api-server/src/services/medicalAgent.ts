import { callLMStudio, parseJsonFromResponse, LMStudioError } from "./lmStudioService.js";
import { DEMO_DATA } from "../data/demoData.js";

const SUPPORTED_SCENARIOS = ["myocardial_infarction", "asthma", "kidney_stone"];

function detectScenario(prompt: string): string {
  const lower = prompt.toLowerCase();
  if (lower.includes("heart") || lower.includes("cardiac") || lower.includes("myocardial") || lower.includes("infarction") || lower.includes("mi ") || lower.includes("heart attack")) {
    return "myocardial_infarction";
  }
  if (lower.includes("asthma") || lower.includes("breathing") || lower.includes("airway") || lower.includes("bronch") || lower.includes("wheez")) {
    return "asthma";
  }
  if (lower.includes("kidney") || lower.includes("renal") || lower.includes("urinary") || lower.includes("stone") || lower.includes("calcul")) {
    return "kidney_stone";
  }
  return "myocardial_infarction";
}

async function tryWithFallback<T>(aiCall: () => Promise<T>, fallback: T): Promise<T> {
  try {
    return await aiCall();
  } catch (err: any) {
    if (err.name === "LMStudioError") {
      console.warn("[MedicalAgent] LM Studio unavailable, using fallback data:", err.message);
      return fallback;
    }
    throw err;
  }
}

export const medicalAgent = {
  async explainTopic(topic: string, context?: string) {
    const fallbackData = DEMO_DATA.explanation;

    return tryWithFallback(async () => {
      const systemPrompt = `You are an expert medical educator helping medical students learn. 
Always respond with valid JSON only, no markdown, no extra text.`;

      const userPrompt = `Explain "${topic}" for medical students. ${context ? `Additional context: ${context}` : ""}

Return a JSON object with this exact structure:
{
  "definition": "Clear definition of the condition",
  "mechanism": "Pathophysiology and mechanism in detail",
  "symptoms": "Signs and symptoms organized clearly",
  "diagnosis": "How it is diagnosed including tests and criteria",
  "treatment": "Management and treatment approach",
  "takeaway": "Key clinical pearl or takeaway message"
}`;

      const response = await callLMStudio([
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt },
      ]);

      const explanation = parseJsonFromResponse(response);

      return {
        topic,
        explanation,
        generatedAt: new Date().toISOString(),
      };
    }, fallbackData);
  },

  async generateCase(topic: string, specialty?: string, difficulty?: string, yearOfStudy?: number) {
    const fallbackData = DEMO_DATA.clinicalCase;

    return tryWithFallback(async () => {
      const systemPrompt = `You are an expert medical educator creating realistic clinical cases.
Always respond with valid JSON only, no markdown, no extra text.`;

      const userPrompt = `Create a realistic clinical case study for: "${topic}"
Specialty: ${specialty || "general medicine"}
Difficulty: ${difficulty || "intermediate"}
Year of study: ${yearOfStudy || 3}

Return JSON with this exact structure:
{
  "patientAge": 55,
  "patientGender": "male",
  "chiefComplaint": "Patient's main complaint",
  "historyOfPresentIllness": "Detailed HPI narrative",
  "pastMedicalHistory": "Relevant past history",
  "examinationFindings": "Physical exam and vital signs",
  "likelyDiagnosis": "Most likely diagnosis with reasoning",
  "reflectionQuestions": ["Question 1?", "Question 2?", "Question 3?"]
}`;

      const response = await callLMStudio([
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt },
      ]);

      const caseData = parseJsonFromResponse(response);

      return {
        topic,
        specialty: specialty || "general medicine",
        difficulty: difficulty || "intermediate",
        case: caseData,
        generatedAt: new Date().toISOString(),
      };
    }, fallbackData);
  },

  async generateFlashcards(topic: string, caseContent?: string) {
    const fallbackData = DEMO_DATA.flashcards;

    return tryWithFallback(async () => {
      const systemPrompt = `You are a medical educator creating effective flashcards for students.
Always respond with valid JSON only, no markdown, no extra text.`;

      const userPrompt = `Create 8-10 high-yield flashcards for: "${topic}"
${caseContent ? `Based on this clinical content: ${caseContent}` : ""}

Return JSON array:
[
  { "id": "1", "front": "Question or concept", "back": "Answer or explanation" },
  ...
]`;

      const response = await callLMStudio([
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt },
      ]);

      let flashcards = parseJsonFromResponse(response);
      if (!Array.isArray(flashcards)) {
        flashcards = flashcards.flashcards || [];
      }

      flashcards = flashcards.map((f: any, i: number) => ({
        ...f,
        id: f.id || String(i + 1),
      }));

      return {
        topic,
        flashcards,
        generatedAt: new Date().toISOString(),
      };
    }, fallbackData);
  },

  async generateQuiz(topic: string, caseContent?: string, numberOfQuestions = 5) {
    return tryWithFallback(async () => {
      const systemPrompt = `You are a medical educator creating multiple choice questions for students.
Always respond with valid JSON only, no markdown, no extra text.`;

      const userPrompt = `Create ${numberOfQuestions} multiple choice questions about: "${topic}"
${caseContent ? `Based on this content: ${caseContent}` : ""}

Return JSON array:
[
  {
    "id": "q1",
    "question": "Question text?",
    "options": [
      { "id": "A", "text": "Option A" },
      { "id": "B", "text": "Option B" },
      { "id": "C", "text": "Option C" },
      { "id": "D", "text": "Option D" }
    ],
    "correctAnswer": "A",
    "explanation": "Explanation of the correct answer"
  }
]`;

      const response = await callLMStudio([
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt },
      ]);

      let questions = parseJsonFromResponse(response);
      if (!Array.isArray(questions)) {
        questions = questions.questions || [];
      }

      return {
        topic,
        questions,
        generatedAt: new Date().toISOString(),
      };
    }, {
      topic,
      questions: getDemoQuiz(topic),
      generatedAt: new Date().toISOString(),
    });
  },

  async planAnimation(prompt: string) {
    const scenario = detectScenario(prompt);
    const supported = SUPPORTED_SCENARIOS.includes(scenario);
    const fallbackPlan = getAnimationFallback(scenario);

    return tryWithFallback(async () => {
      const systemPrompt = `You are a medical visualization expert planning 3D animations for education.
Always respond with valid JSON only, no markdown, no extra text.`;

      const userPrompt = `Plan a 3D medical animation for: "${prompt}"
Detected scenario: ${scenario}

Return JSON with this exact structure:
{
  "scenario": "${scenario}",
  "organSystem": "Name of organ system",
  "structures": ["Structure 1", "Structure 2", "Structure 3"],
  "labels": ["Label 1", "Label 2"],
  "animationSteps": [
    { "step": 1, "description": "First animation step", "duration": "3s" },
    { "step": 2, "description": "Second step", "duration": "4s" }
  ],
  "cameraFocus": "Where the camera focuses",
  "educationalSummary": "Educational summary of what the animation shows"
}`;

      const response = await callLMStudio([
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt },
      ]);

      const plan = parseJsonFromResponse(response);

      return {
        prompt,
        plan: { ...plan, scenario },
        supported,
        generatedAt: new Date().toISOString(),
      };
    }, {
      prompt,
      plan: fallbackPlan,
      supported,
      generatedAt: new Date().toISOString(),
    });
  },
};

function getDemoQuiz(topic: string) {
  return [
    {
      id: "q1",
      question: `Which of the following is the most common cause of ${topic}?`,
      options: [
        { id: "A", text: "Atherosclerosis" },
        { id: "B", text: "Infection" },
        { id: "C", text: "Trauma" },
        { id: "D", text: "Autoimmune" },
      ],
      correctAnswer: "A",
      explanation: "Atherosclerosis is the most common underlying cause, leading to plaque formation and vessel occlusion.",
    },
    {
      id: "q2",
      question: "Which enzyme is most specific for myocardial injury?",
      options: [
        { id: "A", text: "AST" },
        { id: "B", text: "LDH" },
        { id: "C", text: "Troponin I" },
        { id: "D", text: "CK" },
      ],
      correctAnswer: "C",
      explanation: "Troponin I is highly specific for myocardial injury and is the gold standard biomarker.",
    },
    {
      id: "q3",
      question: "What is the first-line treatment in acute management?",
      options: [
        { id: "A", text: "Beta-blockers only" },
        { id: "B", text: "Aspirin + reperfusion therapy" },
        { id: "C", text: "Observation and rest" },
        { id: "D", text: "ACE inhibitors" },
      ],
      correctAnswer: "B",
      explanation: "Immediate aspirin and reperfusion (PCI or thrombolytics) are the cornerstones of acute treatment.",
    },
  ];
}

function getAnimationFallback(scenario: string) {
  const plans: Record<string, any> = {
    myocardial_infarction: {
      scenario: "myocardial_infarction",
      organSystem: "Cardiovascular System",
      structures: ["Left coronary artery", "Left anterior descending artery", "Myocardium", "Atherosclerotic plaque", "Platelet thrombus"],
      labels: ["Coronary artery occlusion", "Ischemic zone", "Necrotic zone", "Zone of injury"],
      animationSteps: [
        { step: 1, description: "Zoom into coronary artery with atherosclerotic plaque formation", duration: "4s" },
        { step: 2, description: "Show plaque rupture and platelet aggregation forming thrombus", duration: "5s" },
        { step: 3, description: "Demonstrate complete vessel occlusion and cessation of blood flow", duration: "3s" },
        { step: 4, description: "Reveal ischemic cascade: ATP depletion, cell swelling, necrosis", duration: "6s" },
        { step: 5, description: "Show zone of infarction expanding from subendocardium outward", duration: "4s" },
        { step: 6, description: "Pan out to show effect on cardiac function (reduced ejection fraction)", duration: "3s" },
      ],
      cameraFocus: "Left anterior descending artery and anterior wall of left ventricle",
      educationalSummary: "Myocardial infarction occurs when a coronary artery is blocked, cutting off blood supply to the heart muscle. The blockage typically results from rupture of an atherosclerotic plaque followed by thrombus formation. Without oxygen, myocardial cells progress from ischemia to injury to necrosis within hours.",
    },
    asthma: {
      scenario: "asthma",
      organSystem: "Respiratory System",
      structures: ["Bronchus", "Bronchiole", "Smooth muscle", "Mucus glands", "Inflammatory cells", "Alveoli"],
      labels: ["Airway inflammation", "Bronchospasm", "Mucus hypersecretion", "Air trapping"],
      animationSteps: [
        { step: 1, description: "Show normal airway cross-section with clear lumen", duration: "3s" },
        { step: 2, description: "Trigger exposure causes mast cell degranulation and histamine release", duration: "4s" },
        { step: 3, description: "Smooth muscle contraction causing bronchoconstriction", duration: "4s" },
        { step: 4, description: "Goblet cell hypersecretion producing thick mucus plugging", duration: "3s" },
        { step: 5, description: "Air trapping and hyperinflation of alveoli distal to obstruction", duration: "4s" },
        { step: 6, description: "Bronchodilator response showing airway reopening", duration: "3s" },
      ],
      cameraFocus: "Bronchial tree from main bronchi to terminal bronchioles",
      educationalSummary: "Asthma involves chronic airway inflammation leading to bronchospasm, mucus hypersecretion, and airway remodeling. During an acute attack, smooth muscle contraction and mucus plugging severely reduce airway diameter, causing the characteristic wheeze and dyspnea.",
    },
    kidney_stone: {
      scenario: "kidney_stone",
      organSystem: "Urinary System",
      structures: ["Renal pelvis", "Ureter", "Calcium oxalate crystal", "Collecting duct", "Bladder"],
      labels: ["Stone formation site", "Obstruction point", "Hydronephrosis", "Pain pathway"],
      animationSteps: [
        { step: 1, description: "Supersaturation of urine with calcium oxalate crystals", duration: "4s" },
        { step: 2, description: "Crystal aggregation forming a stone in the renal pelvis", duration: "4s" },
        { step: 3, description: "Stone migration into the ureter causing obstruction", duration: "3s" },
        { step: 4, description: "Ureteric peristalsis attempting to pass stone, causing colic", duration: "5s" },
        { step: 5, description: "Proximal hydronephrosis due to backpressure", duration: "3s" },
        { step: 6, description: "Stone passage into bladder and voiding with relief", duration: "3s" },
      ],
      cameraFocus: "Ureteropelvic junction and mid-ureter (common obstruction sites)",
      educationalSummary: "Kidney stones form when urinary solutes become supersaturated and crystallize. The most common type is calcium oxalate. Stones cause severe flank pain (renal colic) as they migrate through the ureter. Treatment depends on stone size and location.",
    },
  };

  return plans[scenario] || plans["myocardial_infarction"];
}
