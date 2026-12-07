import { Router, type IRouter } from "express";
import healthRouter from "./health";
import poolRouter from "./pool";
import statsRouter from "./stats";
import adminRouter from "./admin";

const router: IRouter = Router();

router.use(healthRouter);
router.use(poolRouter);
router.use(statsRouter);
router.use(adminRouter);

export default router;
