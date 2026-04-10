import { Router, type IRouter } from "express";
import healthRouter from "./health";
import aiRouter from "./ai";
import sosRouter from "./sos";
import authRouter from "./auth";

const router: IRouter = Router();

router.use(healthRouter);
router.use("/ai", aiRouter);
router.use("/sos", sosRouter);
router.use("/auth", authRouter);

export default router;
