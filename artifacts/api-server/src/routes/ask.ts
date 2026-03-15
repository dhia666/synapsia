import { Router, type IRouter } from "express";
import { medicalAgent } from "../services/medicalAgent.js";
import { AskMedicalQuestionBody, AskMedicalQuestionResponse } from "@workspace/api-zod";

const router: IRouter = Router();

router.post("/ask", async (req, res) => {
  try {
    const body = AskMedicalQuestionBody.parse(req.body);
    const result = await medicalAgent.explainTopic(body.topic, body.context);
    const response = AskMedicalQuestionResponse.parse(result);
    res.json(response);
  } catch (err: any) {
    if (err.name === "LMStudioError") {
      res.status(503).json({ error: "AI service unavailable", detail: err.message });
    } else {
      console.error("Error in /ask:", err);
      res.status(500).json({ error: "Internal server error", detail: err.message });
    }
  }
});

export default router;
