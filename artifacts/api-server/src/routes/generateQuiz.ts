import { Router, type IRouter } from "express";
import { medicalAgent } from "../services/medicalAgent.js";
import { GenerateQuizBody, GenerateQuizResponse } from "@workspace/api-zod";

const router: IRouter = Router();

router.post("/generate-quiz", async (req, res) => {
  try {
    const body = GenerateQuizBody.parse(req.body);
    const result = await medicalAgent.generateQuiz(body.topic, body.caseContent, body.numberOfQuestions ?? 5);
    const response = GenerateQuizResponse.parse(result);
    res.json(response);
  } catch (err: any) {
    if (err.name === "LMStudioError") {
      res.status(503).json({ error: "AI service unavailable", detail: err.message });
    } else {
      console.error("Error in /generate-quiz:", err);
      res.status(500).json({ error: "Internal server error", detail: err.message });
    }
  }
});

export default router;
