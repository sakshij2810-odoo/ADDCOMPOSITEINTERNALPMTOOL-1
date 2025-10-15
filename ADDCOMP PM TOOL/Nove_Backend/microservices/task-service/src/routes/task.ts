import express from "express";
import { getTaskCalendar } from "../controllers/task.controller.js";

const router = express.Router();

router.get("/get-task-calender", getTaskCalendar);

export { router as taskRoutes };
