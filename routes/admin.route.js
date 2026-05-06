import express from "express";
import { adminLogin, adminLogout } from "../controllers/admin.controller.js";
import { authAdmin } from "../middlewares/adminAuth.js";

const adminRouter = express.Router();

adminRouter.post("/login", adminLogin);
adminRouter.post("/logout", authAdmin, adminLogout);

export default adminRouter;
