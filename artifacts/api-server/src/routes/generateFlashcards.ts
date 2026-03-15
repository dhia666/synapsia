import { Router, type IRouter } from "express";
import { medicalAgent } from "../services/medicalAgent.js";
import { GenerateFlashcardsBody, GenerateFlashcardsResponse } from "@workspace/api-zod";

const router: IRouter = Router();

router.post("/generate-flashcards", async (req, res) => {
  try {
    const body = GenerateFlashcardsBody.parse(req.body);
    const result = await medicalAgent.generateFlashcards(body.topic, body.caseContent);
    const response = GenerateFlashcardsResponse.parse(result);
    res.json(response);
  } catch (err: any) {
    if (err.name === "LMStudioError") {
      res.status(503).json({ error: "AI service unavailable", detail: err.message });
    } else {
      console.error("Error in /generate-flashcards:", err);
      res.status(500).json({ error: "Internal server error", detail: err.message });
    }
  }
});

export default router;
