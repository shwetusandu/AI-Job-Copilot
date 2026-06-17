import { Router, type IRouter } from "express";
import healthRouter from "./health";
import resumesRouter from "./resumes";
import jobsRouter from "./jobs";
import applicationsRouter from "./applications";
import tailoredResumesRouter from "./tailoredResumes";
import coverLettersRouter from "./coverLetters";
import interviewPrepsRouter from "./interviewPreps";
import dashboardRouter from "./dashboard";

const router: IRouter = Router();

router.use(healthRouter);
router.use(resumesRouter);
router.use(jobsRouter);
router.use(applicationsRouter);
router.use(tailoredResumesRouter);
router.use(coverLettersRouter);
router.use(interviewPrepsRouter);
router.use(dashboardRouter);

export default router;
