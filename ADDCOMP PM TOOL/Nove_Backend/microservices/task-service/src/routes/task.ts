import express from "express";
import { getTaskCalendar, getTaskStatusList } from "../controllers/task.controller.js";

const router = express.Router();

router.get("/get-task-calender", getTaskCalendar);
router.get("/get-task-status", getTaskStatusList);

export { router as taskRoutes };
