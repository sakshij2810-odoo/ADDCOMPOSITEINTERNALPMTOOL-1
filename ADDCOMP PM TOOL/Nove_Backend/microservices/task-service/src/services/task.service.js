const pool = require("../database/connection").default;

const getTaskCalendarData = async () => {
  try {
    const query = `
      SELECT 
        task_module_wise_uuid as task_uuid,
        title,
        COALESCE(schedule_date::timestamp, create_ts) as start,
        COALESCE(due_date::timestamp, create_ts + interval '1 day') as end,
        status,
        COALESCE(task_type, 'project') as type
      FROM task_module_wise
      WHERE status != 'DELETED'
      ORDER BY create_ts DESC
      LIMIT 100
    `;

    const result = await pool.query(query);
    return result.rows;
  } catch (error) {
    console.error("❌ Error fetching task calendar data:", error);
    throw error;
  }
};

const getTaskStatuses = async () => {
  try {
    const query = `
      SELECT 
        status_code,
        status_label,
        status_description,
        status_color,
        display_order,
        is_active
      FROM task_status
      WHERE is_active = true
      ORDER BY display_order ASC
    `;

    const result = await pool.query(query);
    return result.rows;
  } catch (error) {
    console.error("❌ Error fetching task statuses:", error);
    throw error;
  }
};

module.exports = {
  getTaskCalendarData,
  getTaskStatuses,
};
