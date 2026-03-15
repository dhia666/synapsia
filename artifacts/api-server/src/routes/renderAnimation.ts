import { Router, type IRouter } from "express";
import { threeDService } from "../services/threeDService.js";
import { RenderAnimationBody, RenderAnimationResponse } from "@workspace/api-zod";

const router: IRouter = Router();

router.post("/render-animation", async (req, res) => {
  try {
    const body = RenderAnimationBody.parse(req.body);
    const result = await threeDService.render(body.plan);
    const response = RenderAnimationResponse.parse(result);
    res.json(response);
  } catch (err: any) {
    if (err.name === "ThreeDServiceError") {
      res.status(503).json({ error: "3D generation service unavailable", detail: err.message });
    } else {
      console.error("Error in /render-animation:", err);
      res.status(500).json({ error: "Internal server error", detail: err.message });
    }
  }
});

export default router;
