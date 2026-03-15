const THREE_D_API_KEY = process.env.THREE_D_API_KEY;
const THREE_D_API_URL = process.env.THREE_D_API_URL || "https://api.meshy.ai/v2/text-to-3d";

export class ThreeDServiceError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ThreeDServiceError";
  }
}

interface AnimationPlan {
  scenario: string;
  organSystem: string;
  structures: string[];
  labels: string[];
  animationSteps: Array<{ step: number; description: string; duration: string }>;
  cameraFocus: string;
  educationalSummary: string;
}

interface RenderResult {
  status: "completed" | "processing" | "failed" | "demo";
  outputUrl?: string;
  thumbnailUrl?: string;
  educationalSummary?: string;
  scenario?: string;
  message?: string;
  generatedAt: string;
}

const DEMO_RESULTS: Record<string, Partial<RenderResult>> = {
  myocardial_infarction: {
    status: "demo",
    outputUrl: undefined,
    thumbnailUrl: undefined,
    message: "Demo mode: Configure THREE_D_API_KEY to enable real 3D generation. Scene plan is ready for rendering.",
  },
  asthma: {
    status: "demo",
    outputUrl: undefined,
    thumbnailUrl: undefined,
    message: "Demo mode: Configure THREE_D_API_KEY to enable real 3D generation. Scene plan is ready for rendering.",
  },
  kidney_stone: {
    status: "demo",
    outputUrl: undefined,
    thumbnailUrl: undefined,
    message: "Demo mode: Configure THREE_D_API_KEY to enable real 3D generation. Scene plan is ready for rendering.",
  },
};

function buildPromptFromPlan(plan: AnimationPlan): string {
  const steps = plan.animationSteps.map(s => s.description).join(". ");
  return `Medical 3D animation of ${plan.organSystem}: ${plan.scenario}. 
Structures: ${plan.structures.join(", ")}. 
Animation sequence: ${steps}. 
Camera focus: ${plan.cameraFocus}.
Style: photorealistic medical visualization, educational, high quality.`;
}

export const threeDService = {
  async render(plan: AnimationPlan): Promise<RenderResult> {
    const generatedAt = new Date().toISOString();
    const scenario = plan.scenario || "myocardial_infarction";

    if (!THREE_D_API_KEY) {
      console.warn("[3DService] THREE_D_API_KEY not set, returning demo mode");
      return {
        ...DEMO_RESULTS[scenario] || DEMO_RESULTS["myocardial_infarction"],
        educationalSummary: plan.educationalSummary,
        scenario,
        generatedAt,
      } as RenderResult;
    }

    try {
      const prompt = buildPromptFromPlan(plan);

      const submitRes = await fetch(THREE_D_API_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${THREE_D_API_KEY}`,
        },
        body: JSON.stringify({
          mode: "preview",
          prompt,
          art_style: "realistic",
          negative_prompt: "low quality, blurry, cartoon",
        }),
      });

      if (!submitRes.ok) {
        const errText = await submitRes.text();
        throw new ThreeDServiceError(`3D API submission failed: ${submitRes.status} ${errText}`);
      }

      const submitData = (await submitRes.json()) as { result: string };
      const taskId = submitData.result;

      let attempts = 0;
      const maxAttempts = 30;

      while (attempts < maxAttempts) {
        await new Promise(r => setTimeout(r, 5000));
        attempts++;

        const pollRes = await fetch(`${THREE_D_API_URL}/${taskId}`, {
          headers: { Authorization: `Bearer ${THREE_D_API_KEY}` },
        });

        if (!pollRes.ok) continue;

        const taskData = (await pollRes.json()) as {
          status: string;
          thumbnail_url?: string;
          video_url?: string;
          model_urls?: { glb?: string };
        };

        if (taskData.status === "SUCCEEDED") {
          return {
            status: "completed",
            outputUrl: taskData.model_urls?.glb || taskData.video_url,
            thumbnailUrl: taskData.thumbnail_url,
            educationalSummary: plan.educationalSummary,
            scenario,
            generatedAt,
          };
        }

        if (taskData.status === "FAILED") {
          return {
            status: "failed",
            message: "3D generation failed. Please try again.",
            educationalSummary: plan.educationalSummary,
            scenario,
            generatedAt,
          };
        }
      }

      return {
        status: "processing",
        message: "3D generation is still processing. Check back later.",
        educationalSummary: plan.educationalSummary,
        scenario,
        generatedAt,
      };
    } catch (err: any) {
      if (err.name === "ThreeDServiceError") throw err;
      throw new ThreeDServiceError(`3D service error: ${err.message}`);
    }
  },
};
