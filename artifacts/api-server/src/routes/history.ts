import { Router, type IRouter } from "express";
import { historyService } from "../services/historyService.js";
import { SaveHistoryBody, DeleteHistoryItemParams } from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/history", async (_req, res) => {
  try {
    const items = await historyService.getAll();
    res.json({ items, total: items.length });
  } catch (err: any) {
    console.error("Error in GET /history:", err);
    res.status(500).json({ error: "Failed to retrieve history" });
  }
});

router.post("/history/save", async (req, res) => {
  try {
    const body = SaveHistoryBody.parse(req.body);
    const item = await historyService.save(body);
    res.json(item);
  } catch (err: any) {
    console.error("Error in POST /history/save:", err);
    res.status(500).json({ error: "Failed to save history item" });
  }
});

router.delete("/history/:id", async (req, res) => {
  try {
    const { id } = DeleteHistoryItemParams.parse(req.params);
    await historyService.delete(id);
    res.json({ success: true });
  } catch (err: any) {
    console.error("Error in DELETE /history/:id:", err);
    res.status(500).json({ error: "Failed to delete history item" });
  }
});

export default router;
