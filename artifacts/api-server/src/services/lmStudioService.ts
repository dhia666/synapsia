const LM_STUDIO_BASE_URL = process.env.LMSTUDIO_BASE_URL || "http://localhost:1234/v1";

// Model strategy: preferred = MedGemma 1.5 4B IT, fallback = MediPhi-Instruct 3.8B
const PREFERRED_MODEL = process.env.LMSTUDIO_MODEL_PREFERRED || process.env.LMSTUDIO_MODEL || "medgemma-4b-it";
const FALLBACK_MODEL  = process.env.LMSTUDIO_MODEL_FALLBACK  || "medphi-3.8b-instruct";

export class LMStudioError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "LMStudioError";
  }
}

interface ChatMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

async function callModel(model: string, messages: ChatMessage[], temperature: number, maxTokens: number): Promise<string> {
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  const apiKey = process.env.OPENAI_API_KEY;
  if (apiKey) headers["Authorization"] = `Bearer ${apiKey}`;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 90000);

  try {
    const response = await fetch(`${LM_STUDIO_BASE_URL}/chat/completions`, {
      method: "POST",
      headers,
      body: JSON.stringify({ model, messages, temperature, max_tokens: maxTokens }),
      signal: controller.signal,
    });

    clearTimeout(timeout);

    if (!response.ok) {
      const errorText = await response.text();
      throw new LMStudioError(`LM Studio returned ${response.status}: ${errorText}`);
    }

    const data = (await response.json()) as {
      choices: Array<{ message: { content: string } }>;
    };

    const content = data.choices?.[0]?.message?.content;
    if (!content) throw new LMStudioError("Empty response from model");
    return content;

  } catch (err: any) {
    clearTimeout(timeout);
    if (err.name === "LMStudioError") throw err;
    if (err.name === "AbortError") throw new LMStudioError("Request timed out after 90 seconds");
    throw new LMStudioError(`Cannot connect to LM Studio at ${LM_STUDIO_BASE_URL}: ${err.message}`);
  }
}

export async function callLMStudio(
  messages: ChatMessage[],
  temperature = 0.7,
  maxTokens = 2000
): Promise<string> {
  // Try preferred model (MedGemma) first, then fallback (MediPhi)
  try {
    return await callModel(PREFERRED_MODEL, messages, temperature, maxTokens);
  } catch (err: any) {
    if (err.name === "LMStudioError" && err.message.includes("404")) {
      console.warn(`[LMStudio] Model ${PREFERRED_MODEL} not found, trying fallback: ${FALLBACK_MODEL}`);
      try {
        return await callModel(FALLBACK_MODEL, messages, temperature, maxTokens);
      } catch (fallbackErr: any) {
        throw new LMStudioError(`Both models unavailable. Primary (${PREFERRED_MODEL}): ${err.message}. Fallback (${FALLBACK_MODEL}): ${fallbackErr.message}`);
      }
    }
    throw err;
  }
}

export function parseJsonFromResponse(text: string): any {
  const jsonMatch =
    text.match(/```json\n?([\s\S]*?)\n?```/) ||
    text.match(/```\n?([\s\S]*?)\n?```/) ||
    text.match(/(\{[\s\S]*\})/);

  if (jsonMatch) {
    try { return JSON.parse(jsonMatch[1]); } catch { }
  }

  try { return JSON.parse(text); } catch {
    throw new Error(`Could not parse JSON from AI response: ${text.substring(0, 200)}`);
  }
}
