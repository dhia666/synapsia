import { Router, type IRouter } from "express";
import healthRouter from "./health.js";
import askRouter from "./ask.js";
import generateCaseRouter from "./generateCase.js";
import generateFlashcardsRouter from "./generateFlashcards.js";
import generateQuizRouter from "./generateQuiz.js";
import planAnimationRouter from "./planAnimation.js";
import renderAnimationRouter from "./renderAnimation.js";
import historyRouter from "./history.js";
import demoRouter from "./demo.js";

const router: IRouter = Router();

router.use(healthRouter);
router.use(askRouter);
router.use(generateCaseRouter);
router.use(generateFlashcardsRouter);
router.use(generateQuizRouter);
router.use(planAnimationRouter);
router.use(renderAnimationRouter);
router.use(historyRouter);
router.use(demoRouter);

export default router;
