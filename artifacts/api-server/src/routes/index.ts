import { Router, type IRouter } from "express";
import healthRouter from "./health.js";
import authRouter from "./auth.js";
import couponsRouter from "./coupons.js";
import productsRouter from "./products.js";
import usersRouter from "./users.js";

const router: IRouter = Router();

router.use(healthRouter);
router.use("/auth", authRouter);
router.use("/coupons", couponsRouter);
router.use("/products", productsRouter);
router.use("/users", usersRouter);

export default router;
