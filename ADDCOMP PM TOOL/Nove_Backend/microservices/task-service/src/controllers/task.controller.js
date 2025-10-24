const { logger } = require("../utils/logger");
const { getTaskCalendarData, getTaskStatuses } = require("../services/task.service");

const getTaskCalendar = async (req, res) => {
  try {
    logger.info("📅 Get task calendar request received");

    const tasks = await getTaskCalendarData();

    logger.info(`📅 Returning ${tasks.length} calendar tasks`);

    res.json({
      message: "Calender Task Data: ",
      data: tasks,
    });
  } catch (error) {
    logger.error("❌ Get task calendar error:", error);
    res.status(500).json({
      success: false,
      error: {
        code: "INTERNAL_ERROR",
        message: "Failed to fetch task calendar data",
      },
    });
  }
};

const getTaskStatusList = async (req, res) => {
  try {
    logger.info("🏷️  Get task statuses request received");

    const statuses = await getTaskStatuses();

    logger.info(`🏷️  Returning ${statuses.length} task statuses`);

    res.json({
      success: true,
      message: "Task statuses retrieved successfully",
      data: statuses,
    });
  } catch (error) {
    logger.error("❌ Get task statuses error:", error);
    res.status(500).json({
      success: false,
      error: {
        code: "INTERNAL_ERROR",
        message: "Failed to fetch task statuses",
      },
    });
  }
};

module.exports = {
  getTaskCalendar,
  getTaskStatusList,
};
