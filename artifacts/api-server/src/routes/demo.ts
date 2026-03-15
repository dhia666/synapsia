import { Router, type IRouter } from "express";
import { DEMO_DATA } from "../data/demoData.js";

const router: IRouter = Router();

router.get("/demo/preload", (_req, res) => {
  res.json(DEMO_DATA);
});

export default router;
