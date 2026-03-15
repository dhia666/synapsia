import { Router, type IRouter } from "express";
import { medicalAgent } from "../services/medicalAgent.js";
import { GenerateClinicalCaseBody, GenerateClinicalCaseResponse } from "@workspace/api-zod";

const router: IRouter = Router();

router.post("/generate-case", async (req, res) => {
  try {
    const body = GenerateClinicalCaseBody.parse(req.body);
    const result = await medicalAgent.generateCase(
      body.topic,
      body.specialty,
      body.difficulty,
      body.yearOfStudy
    );
    const response = GenerateClinicalCaseResponse.parse(result);
    res.json(response);
  } catch (err: any) {
    if (err.name === "LMStudioError") {
      res.status(503).json({ error: "AI service unavailable", detail: err.message });
    } else {
      console.error("Error in /generate-case:", err);
      res.status(500).json({ error: "Internal server error", detail: err.message });
    }
  }
});

export default router;
