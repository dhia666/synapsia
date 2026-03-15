import { Router, type IRouter } from "express";
import { medicalAgent } from "../services/medicalAgent.js";
import { PlanAnimationBody, PlanAnimationResponse } from "@workspace/api-zod";

const router: IRouter = Router();

router.post("/plan-animation", async (req, res) => {
  try {
    const body = PlanAnimationBody.parse(req.body);
    const result = await medicalAgent.planAnimation(body.prompt);
    const response = PlanAnimationResponse.parse(result);
    res.json(response);
  } catch (err: any) {
    if (err.name === "LMStudioError") {
      res.status(503).json({ error: "AI service unavailable", detail: err.message });
    } else {
      console.error("Error in /plan-animation:", err);
      res.status(500).json({ error: "Internal server error", detail: err.message });
    }
  }
});

export default router;
