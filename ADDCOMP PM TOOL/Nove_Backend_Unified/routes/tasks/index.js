const express = require("express");
const { v4: uuidv4 } = require("uuid");
const { getPool } = require("../../config/pgPool");
const { createApiResponse, createApiError } = require("../../utils/apiResponse");
const { generateTaskCode } = require("../../utils/helpers");

const router = express.Router();

router.get("/health", (req, res) => {
  res.json({
    success: true,
    message: "Task service is running",
    timestamp: new Date().toISOString(),
  });
});

router.post("/create-task-module-wise", async (req, res) => {
  console.log("📝 [TASK SERVICE] Create task module wise request received");
  console.log("📝 [TASK SERVICE] Request body:", req.body);

  try {
    const pool = getPool();
    const {
      task_module_wise_uuid,
      task_module_wise_code,
      module_name,
      sub_module_name,
      module_reference_column,
      module_reference_code_or_id,
      title,
      description,
      task_completed_date,
      task_priority,
      assigned_to_uuid,
      assigned_to_name,
      created_by_uuid,
      created_by_name,
      task_type,
      status: task_status = "NOT_ASSIGNED",
      file_upload,
      date_created,
      due_date,
      due_time,
      date_completed,
      time_completed,
    } = req.body;

    if (!module_name || !sub_module_name || !title || !task_type) {
      return res
        .status(400)
        .json(
          createApiResponse(
            false,
            null,
            createApiError("VALIDATION_ERROR", "Missing required fields")
          )
        );
    }

    const finalTaskCode = task_module_wise_code || generateTaskCode();

    let taskResult;
    let isUpdate = false;

    if (task_module_wise_uuid) {
      const existingResult = await pool.query(
        'SELECT * FROM task_module_wise WHERE task_module_wise_uuid = $1',
        [task_module_wise_uuid]
      );

      if (existingResult.rows.length > 0) {
        const updateResult = await pool.query(
          `UPDATE task_module_wise 
           SET task_module_wise_code = $1, module_name = $2, sub_module_name = $3,
               module_reference_column = $4, module_reference_code_or_id = $5, title = $6,
               description = $7, task_completed_date = $8, task_priority = $9,
               assigned_to_uuid = $10, assigned_to_name = $11, modified_by_uuid = $12,
               modified_by_name = $13, task_type = $14, status = $15, task_status = $16,
               file_upload = $17, date_created = $18, due_date = $19, due_time = $20,
               date_completed = $21, time_completed = $22, insert_ts = $23
           WHERE task_module_wise_uuid = $24 RETURNING *`,
          [finalTaskCode, module_name, sub_module_name, module_reference_column, module_reference_code_or_id,
           title, description, task_completed_date ? new Date(task_completed_date) : null, task_priority,
           assigned_to_uuid, assigned_to_name, created_by_uuid, created_by_name, task_type, 'ACTIVE',
           task_status, file_upload, date_created, due_date, due_time, date_completed, time_completed,
           new Date(), task_module_wise_uuid]
        );
        taskResult = updateResult.rows[0];
        isUpdate = true;
        console.log("✅ [TASK SERVICE] Task updated successfully:", taskResult.task_module_wise_uuid);
      } else {
        const createResult = await pool.query(
          `INSERT INTO task_module_wise 
           (task_module_wise_uuid, task_module_wise_code, module_name, sub_module_name,
            module_reference_column, module_reference_code_or_id, title, description,
            task_completed_date, task_priority, assigned_to_uuid, assigned_to_name,
            created_by_uuid, created_by_name, modified_by_uuid, modified_by_name,
            task_type, status, task_status, file_upload, date_created, due_date,
            due_time, date_completed, time_completed, create_ts, insert_ts)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20, $21, $22, $23, $24, $25, $26, $27)
           RETURNING *`,
          [task_module_wise_uuid, finalTaskCode, module_name, sub_module_name, module_reference_column,
           module_reference_code_or_id, title, description, task_completed_date ? new Date(task_completed_date) : null,
           task_priority, assigned_to_uuid, assigned_to_name, created_by_uuid, created_by_name,
           created_by_uuid, created_by_name, task_type, 'ACTIVE', task_status, file_upload,
           date_created, due_date, due_time, date_completed, time_completed, new Date(), new Date()]
        );
        taskResult = createResult.rows[0];
        console.log("✅ [TASK SERVICE] Task created successfully with provided UUID:", taskResult.task_module_wise_uuid);
      }
    } else {
      const createResult = await pool.query(
        `INSERT INTO task_module_wise 
         (task_module_wise_code, module_name, sub_module_name, module_reference_column,
          module_reference_code_or_id, title, description, task_completed_date, task_priority,
          assigned_to_uuid, assigned_to_name, created_by_uuid, created_by_name,
          modified_by_uuid, modified_by_name, task_type, status, task_status, file_upload,
          date_created, due_date, due_time, date_completed, time_completed, create_ts, insert_ts)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20, $21, $22, $23, $24, $25, $26)
         RETURNING *`,
        [finalTaskCode, module_name, sub_module_name, module_reference_column, module_reference_code_or_id,
         title, description, task_completed_date ? new Date(task_completed_date) : null, task_priority,
         assigned_to_uuid, assigned_to_name, created_by_uuid, created_by_name, created_by_uuid,
         created_by_name, task_type, 'ACTIVE', task_status, file_upload, date_created, due_date,
         due_time, date_completed, time_completed, new Date(), new Date()]
      );
      taskResult = createResult.rows[0];
      console.log("✅ [TASK SERVICE] Task created successfully:", taskResult.task_module_wise_uuid);
    }

    const responseData = {
      task_module_wise_id: taskResult.task_module_wise_id,
      task_module_wise_unique_id: taskResult.task_module_wise_unique_id,
      task_module_wise_uuid: taskResult.task_module_wise_uuid,
      task_module_wise_code: taskResult.task_module_wise_code,
      module_name: taskResult.module_name,
      sub_module_name: taskResult.sub_module_name,
      module_reference_column: taskResult.module_reference_column,
      module_reference_code_or_id: taskResult.module_reference_code_or_id,
      title: taskResult.title,
      description: taskResult.description,
      assigned_to_uuid: taskResult.assigned_to_uuid,
      assigned_to_name: taskResult.assigned_to_name,
      created_by_uuid: taskResult.created_by_uuid,
      created_by_name: taskResult.created_by_name,
      modified_by_uuid: taskResult.modified_by_uuid,
      modified_by_name: taskResult.modified_by_name,
      task_type: taskResult.task_type,
      status: taskResult.status,
      date_created: taskResult.date_created,
      due_date: taskResult.due_date,
      due_time: taskResult.due_time,
      create_ts: taskResult.create_ts
        .toISOString()
        .replace("T", " ")
        .substring(0, 19),
      insert_ts: taskResult.insert_ts
        .toISOString()
        .replace("T", " ")
        .substring(0, 19),
    };

    res.status(isUpdate ? 200 : 201).json({
      message: isUpdate
        ? "Task module wise updated successfully"
        : "Task module wise created successfully",
      data: responseData,
    });
  } catch (error) {
    console.error("❌ [TASK SERVICE] Create task error:", error);
    res
      .status(500)
      .json(
        createApiResponse(
          false,
          null,
          createApiError("INTERNAL_ERROR", "Internal server error")
        )
      );
  }
});

router.get("/get-tasks", async (req, res) => {
  console.log("📝 [TASK SERVICE] Get tasks request received");
  console.log("📝 [TASK SERVICE] Query params:", req.query);

  try {
    const pool = getPool();
    const {
      status,
      assigned_to_uuid,
      module_name,
      pageNo = 1,
      itemPerPage = 10,
    } = req.query;

    const whereClauses = [];
    const params = [];
    let paramIndex = 1;

    if (status) {
      whereClauses.push(`status = $${paramIndex++}`);
      params.push(status);
    }

    if (assigned_to_uuid) {
      whereClauses.push(`assigned_to_uuid = $${paramIndex++}`);
      params.push(assigned_to_uuid);
    }

    if (module_name) {
      whereClauses.push(`module_name = $${paramIndex++}`);
      params.push(module_name);
    }

    const whereClause = whereClauses.length > 0 ? `WHERE ${whereClauses.join(' AND ')}` : '';
    const offset = (parseInt(pageNo) - 1) * parseInt(itemPerPage);
    const limit = parseInt(itemPerPage);

    const [tasksResult, countResult] = await Promise.all([
      pool.query(
        `SELECT * FROM task_module_wise ${whereClause} ORDER BY create_ts DESC LIMIT $${paramIndex++} OFFSET $${paramIndex++}`,
        [...params, limit, offset]
      ),
      pool.query(
        `SELECT COUNT(*) FROM task_module_wise ${whereClause}`,
        params
      ),
    ]);

    const tasks = tasksResult.rows;
    const totalCount = parseInt(countResult.rows[0].count, 10);

    console.log("✅ [TASK SERVICE] Returning tasks, count:", tasks.length);

    res.json({
      message: "Tasks retrieved successfully",
      totalRecords: totalCount,
      currentRecords: tasks.length,
      data: tasks,
    });
  } catch (error) {
    console.error("❌ [TASK SERVICE] Get tasks error:", error);
    res
      .status(500)
      .json(
        createApiResponse(
          false,
          null,
          createApiError("INTERNAL_ERROR", "Internal server error")
        )
      );
  }
});

router.get("/get-task-calender", async (req, res) => {
  console.log("📅 [TASK SERVICE] Get task calendar request received");
  
  try {
    const pool = getPool();
    const tasksResult = await pool.query(`
      SELECT 
        task_module_wise_uuid as task_uuid,
        task_name as title,
        COALESCE(schedule_date::timestamp, create_ts) as start,
        COALESCE(due_date::timestamp, create_ts + interval '1 day') as end,
        status,
        COALESCE(task_type, 'project') as type
      FROM task_module_wise
      WHERE status != 'DELETED'
      ORDER BY create_ts DESC
      LIMIT 100
    `);
    const tasks = tasksResult.rows;

    console.log(`📅 [TASK SERVICE] Returning ${tasks.length} calendar tasks`);

    res.json({
      message: "Calender Task Data: ",
      data: tasks,
    });
  } catch (error) {
    console.error("❌ [TASK SERVICE] Get task calendar error:", error);
    res.status(500).json({
      success: false,
      error: {
        code: "INTERNAL_ERROR",
        message: "Failed to fetch task calendar data",
      },
    });
  }
});

router.get("/get-task-module-wise", async (req, res) => {
  console.log("📝 [TASK SERVICE] Get task module wise request received");
  console.log("📝 [TASK SERVICE] Query params:", req.query);
  try {
    const pool = getPool();
    const { from_date, to_date, pageNo = 1, itemPerPage = 11 } = req.query;

    const whereClauses = [];
    const params = [];
    let paramIndex = 1;

    if (from_date) {
      whereClauses.push(`create_ts >= $${paramIndex++}`);
      params.push(new Date(from_date));
    }
    if (to_date) {
      const endDate = new Date(to_date);
      endDate.setDate(endDate.getDate() + 1);
      whereClauses.push(`create_ts <= $${paramIndex++}`);
      params.push(endDate);
    }

    const whereClause = whereClauses.length > 0 ? `WHERE ${whereClauses.join(' AND ')}` : '';
    const offset = (parseInt(pageNo) - 1) * parseInt(itemPerPage);
    const limit = parseInt(itemPerPage);

    const [countResult, tasksResult] = await Promise.all([
      pool.query(`SELECT COUNT(*) FROM task_module_wise ${whereClause}`, params),
      pool.query(
        `SELECT * FROM task_module_wise ${whereClause} ORDER BY create_ts DESC LIMIT $${paramIndex++} OFFSET $${paramIndex++}`,
        [...params, limit, offset]
      ),
    ]);

    const totalRecords = parseInt(countResult.rows[0].count, 10);
    const tasks = tasksResult.rows;

    const formattedTasks = tasks.map((task, index) => ({
      task_module_wise_id: task.task_module_wise_id,
      task_module_wise_unique_id: index + 1,
      task_module_wise_uuid: task.task_module_wise_uuid,
      task_module_wise_code: task.task_module_wise_code,
      module_name: task.module_name,
      sub_module_name: task.sub_module_name,
      module_reference_column: task.module_reference_column,
      module_reference_code_or_id: task.module_reference_code_or_id,
      title: task.title,
      description: task.description,
      due_date: task.due_date,
      due_time: task.due_time,
      assigned_to_uuid: task.assigned_to_uuid,
      assigned_to_name: task.assigned_to_name,
      task_completed_date: task.task_completed_date,
      time_completed: task.time_completed,
      task_priority: task.task_priority,
      task_type: task.task_type,
      file_upload: task.file_upload,
      date_created: task.date_created,
      status: task.status,
      created_by_uuid: task.created_by_uuid,
      created_by_name: task.created_by_name,
      modified_by_uuid: task.modified_by_uuid,
      modified_by_name: task.modified_by_name,
      create_ts: task.create_ts,
      insert_ts: task.insert_ts,
    }));

    console.log(
      "✅ [TASK SERVICE] Task module wise retrieved successfully, count:",
      formattedTasks.length
    );

    res.json({
      message: "Task Module Wise",
      totalRecords: totalRecords,
      currentRecords: formattedTasks.length,
      data: formattedTasks,
    });
  } catch (error) {
    console.error("❌ [TASK SERVICE] Get task module wise error:", error);
    res.status(500).json({
      success: false,
      error: {
        code: "INTERNAL_ERROR",
        message: "Failed to fetch task module wise data",
      },
    });
  }
});

router.get("/get-task-list", async (req, res) => {
  console.log("📝 [TASK SERVICE] Get task list request received");
  console.log("📝 [TASK SERVICE] Query params:", req.query);

  try {
    const pool = getPool();
    const {
      pageNo = 1,
      itemPerPage = 10,
      search,
      status,
      assigned_to_uuid,
      created_by_uuid,
      from_date,
      to_date,
      task_priority,
      module_name,
      module_reference_code_or_id
    } = req.query;

    const whereClauses = [];
    const params = [];
    let paramIndex = 1;

    if (search) {
      whereClauses.push(`(title ILIKE $${paramIndex} OR description ILIKE $${paramIndex} OR task_module_wise_code ILIKE $${paramIndex})`);
      params.push(`%${search}%`);
      paramIndex++;
    }

    if (status) {
      whereClauses.push(`status = $${paramIndex++}`);
      params.push(status);
    }
    if (assigned_to_uuid) {
      whereClauses.push(`assigned_to_uuid = $${paramIndex++}`);
      params.push(assigned_to_uuid);
    }
    if (created_by_uuid) {
      whereClauses.push(`created_by_uuid = $${paramIndex++}`);
      params.push(created_by_uuid);
    }
    if (task_priority) {
      whereClauses.push(`task_priority = $${paramIndex++}`);
      params.push(task_priority);
    }
    if (module_name) {
      whereClauses.push(`module_name = $${paramIndex++}`);
      params.push(module_name);
    }
    if (module_reference_code_or_id) {
      whereClauses.push(`module_reference_code_or_id = $${paramIndex++}`);
      params.push(module_reference_code_or_id);
    }

    if (from_date) {
      whereClauses.push(`create_ts >= $${paramIndex++}`);
      params.push(new Date(from_date));
    }
    if (to_date) {
      const endDate = new Date(to_date);
      endDate.setDate(endDate.getDate() + 1);
      whereClauses.push(`create_ts <= $${paramIndex++}`);
      params.push(endDate);
    }

    const whereClause = whereClauses.length > 0 ? `WHERE ${whereClauses.join(' AND ')}` : '';
    const offset = (parseInt(pageNo) - 1) * parseInt(itemPerPage);
    const limit = parseInt(itemPerPage);

    const [tasksResult, countResult] = await Promise.all([
      pool.query(
        `SELECT * FROM task_module_wise ${whereClause} ORDER BY create_ts DESC LIMIT $${paramIndex++} OFFSET $${paramIndex++}`,
        [...params, limit, offset]
      ),
      pool.query(
        `SELECT COUNT(*) FROM task_module_wise ${whereClause}`,
        params
      ),
    ]);

    const tasks = tasksResult.rows;
    const totalCount = parseInt(countResult.rows[0].count, 10);

    console.log("✅ [TASK SERVICE] Task list retrieved, count:", tasks.length);

    res.json({
      message: "Task List",
      totalRecords: totalCount,
      currentRecords: tasks.length,
      data: tasks,
    });
  } catch (error) {
    console.error("❌ [TASK SERVICE] Get task list error:", error);
    res.status(500).json({
      success: false,
      error: {
        code: "INTERNAL_ERROR",
        message: "Failed to fetch task list",
      },
    });
  }
});

router.get("/get-subtask-list", async (req, res) => {
  console.log("📝 [TASK SERVICE] Get subtask list request received");
  console.log("📝 [TASK SERVICE] Query params:", req.query);

  try {
    const pool = getPool();
    const { parent_uuid } = req.query;

    if (!parent_uuid) {
      return res.status(400).json({
        success: false,
        error: {
          code: "MISSING_PARAMETER",
          message: "parent_uuid is required",
        },
      });
    }

    const subtasksResult = await pool.query(
      `SELECT * FROM task_module_wise WHERE parent_uuid = $1 AND status != $2 ORDER BY create_ts DESC`,
      [parent_uuid, 'DELETED']
    );
    const subtasks = subtasksResult.rows;

    console.log(`✅ [TASK SERVICE] Found ${subtasks.length} subtasks for parent ${parent_uuid}`);

    res.json({
      message: "Subtask List",
      totalRecords: subtasks.length,
      currentRecords: subtasks.length,
      data: subtasks,
    });
  } catch (error) {
    console.error("❌ [TASK SERVICE] Get subtask list error:", error);
    res.status(500).json({
      success: false,
      error: {
        code: "INTERNAL_ERROR",
        message: "Failed to fetch subtask list",
      },
    });
  }
});

router.get("/get-task/:uuid", async (req, res) => {
  console.log("📝 [TASK SERVICE] Get single task request received");
  console.log("📝 [TASK SERVICE] UUID:", req.params.uuid);

  try {
    const pool = getPool();
    const { uuid } = req.params;

    const taskResult = await pool.query(
      'SELECT * FROM task_module_wise WHERE task_module_wise_uuid = $1',
      [uuid]
    );
    const task = taskResult.rows[0];

    if (!task) {
      return res.status(404).json({
        success: false,
        error: {
          code: "NOT_FOUND",
          message: "Task not found",
        },
      });
    }

    console.log("✅ [TASK SERVICE] Task retrieved:", task.task_module_wise_uuid);

    res.json({
      message: "Task retrieved successfully",
      data: task,
    });
  } catch (error) {
    console.error("❌ [TASK SERVICE] Get task error:", error);
    res.status(500).json({
      success: false,
      error: {
        code: "INTERNAL_ERROR",
        message: "Failed to fetch task",
      },
    });
  }
});

router.get("/get-task", async (req, res) => {
  console.log("📋 [TASK SERVICE] Get tasks grouped by status request received");
  console.log("📋 [TASK SERVICE] Query params:", req.query);
  
  try {
    const pool = getPool();
    const tasksResult = await pool.query(`
      SELECT 
        tmw.*,
        COALESCE(
          (SELECT json_agg(json_build_object(
            'assignee_uuid', ta.assignee_uuid,
            'assignee_name', u.full_name,
            'assignee_email', u.email
          ))
          FROM task_assignees ta
          LEFT JOIN users u ON ta.assignee_uuid = u.user_uuid
          WHERE ta.task_uuid = tmw.task_module_wise_uuid),
          '[]'::json
        ) as assignees
      FROM task_module_wise tmw
      WHERE tmw.status != 'DELETED'
      ORDER BY tmw.create_ts DESC
    `);
    const tasks = tasksResult.rows;

    console.log(`📋 [TASK SERVICE] Found ${tasks.length} tasks`);

    const groupedTasks = {};
    const statusCounts = {};

    tasks.forEach(task => {
      const status = task.task_status || task.status || 'TODO';
      
      if (!groupedTasks[status]) {
        groupedTasks[status] = [];
        statusCounts[status] = 0;
      }

      const assigneeData = typeof task.assignees === 'string' 
        ? JSON.parse(task.assignees) 
        : (Array.isArray(task.assignees) ? task.assignees : []);

      const formattedTask = {
        task_uuid: task.task_module_wise_uuid,
        assignee: assigneeData,
        parent_uuid: task.parent_uuid,
        parent_story_uuid: null,
        billing_company_uuid: null,
        billing_company_name: null,
        billing_company_branch_uuid: null,
        billing_company_branch_name: null,
        type: task.module_name?.toLowerCase() || 'project',
        type_name: task.sub_module_name || task.module_name || 'General',
        type_uuid: task.module_reference_code_or_id,
        title: task.title,
        task_type: task.task_type,
        description: task.description,
        due_date: task.due_date,
        schedule_date: task.schedule_date || null,
        schedule_status: task.schedule_date ? 
          (new Date(task.due_date) < new Date() ? 'OVERDUE' : 'SCHEDULED') : null,
        upload_file: task.file_upload ? (Array.isArray(task.file_upload) ? task.file_upload : []) : [],
        priority: task.task_priority || 'MEDIUM',
        time_taken: task.time_completed || null,
        is_expanded: task.is_expanded || null,
        category_name: null,
        category_uuid: null,
        project_manager: null,
        project_manager_uuid: null,
        status: task.task_status || task.status,
        overdue: task.due_date && new Date(task.due_date) < new Date() ? 1 : 0,
        derived_status_uuid: null,
        expected_time: task.expected_time || '',
        estimated_time: task.estimated_time || '',
        created_by_uuid: task.created_by_uuid,
        created_by_name: task.created_by_name,
        modified_by_uuid: task.modified_by_uuid,
        modified_by_name: task.modified_by_name,
        create_ts: task.create_ts,
        insert_ts: task.insert_ts
      };

      groupedTasks[status].push(formattedTask);
      statusCounts[status]++;
    });

    console.log('📋 [TASK SERVICE] Tasks grouped by status:', statusCounts);

    res.json({
      message: "All Tasks according to status.",
      totalRecords: tasks.length,
      data: groupedTasks
    });
  } catch (error) {
    console.error("❌ [TASK SERVICE] Get tasks grouped by status error:", error);
    res.status(500).json({
      success: false,
      error: {
        code: "INTERNAL_ERROR",
        message: "Failed to fetch tasks",
      },
    });
  }
});

router.put("/update-task/:uuid", async (req, res) => {
  console.log("📝 [TASK SERVICE] Update task request received");
  console.log("📝 [TASK SERVICE] UUID:", req.params.uuid);
  console.log("📝 [TASK SERVICE] Request body:", req.body);

  try {
    const pool = getPool();
    const { uuid } = req.params;
    const updateData = { ...req.body };

    delete updateData.task_module_wise_uuid;
    delete updateData.task_module_wise_code;
    delete updateData.create_ts;
    
    if (updateData.status) {
      updateData.task_status = updateData.status;
      delete updateData.status;
    }

    const allowedFields = [
      'title', 'description', 'task_completed_date', 'task_priority', 'assigned_to_uuid',
      'assigned_to_name', 'modified_by_uuid', 'modified_by_name', 'task_type', 'task_status',
      'file_upload', 'date_created', 'due_date', 'due_time', 'date_completed', 'time_completed',
      'module_name', 'sub_module_name', 'module_reference_column', 'module_reference_code_or_id',
      'parent_uuid', 'schedule_date', 'schedule_status'
    ];

    const setClauses = [];
    const values = [];
    let paramIndex = 1;

    Object.keys(updateData).forEach((key) => {
      if (allowedFields.includes(key)) {
        setClauses.push(`${key} = $${paramIndex++}`);
        values.push(updateData[key]);
      }
    });

    setClauses.push(`status = $${paramIndex++}`);
    values.push('ACTIVE');
    setClauses.push(`insert_ts = $${paramIndex++}`);
    values.push(new Date());
    values.push(uuid);

    const updatedTaskResult = await pool.query(
      `UPDATE task_module_wise SET ${setClauses.join(', ')} WHERE task_module_wise_uuid = $${paramIndex} RETURNING *`,
      values
    );
    const updatedTask = updatedTaskResult.rows[0];

    console.log(
      "✅ [TASK SERVICE] Task updated successfully:",
      updatedTask.task_module_wise_uuid
    );

    res.json({
      message: "Task updated successfully",
      data: updatedTask,
    });
  } catch (error) {
    console.error("❌ [TASK SERVICE] Update task error:", error);
    res
      .status(500)
      .json(
        createApiResponse(
          false,
          null,
          createApiError("INTERNAL_ERROR", "Internal server error")
        )
      );
  }
});

router.post("/upsert-subtask", async (req, res) => {
  console.log("📝 [TASK SERVICE] Upsert subtask request received");
  console.log("📝 [TASK SERVICE] Request body:", req.body);

  try {
    const pool = getPool();
    const requestData = { ...req.body };
    
    const taskData = {};
    
    taskData.task_module_wise_uuid = requestData.task_uuid || requestData.task_module_wise_uuid;
    taskData.module_name = requestData.type_name || requestData.module_name || 'PROJECT';
    taskData.title = requestData.title;
    taskData.sub_module_name = requestData.sub_module_name || requestData.type_name || 'GENERAL';
    taskData.task_type = requestData.task_type || 'SUBTASK';
    
    if (requestData.description) taskData.description = requestData.description;
    taskData.task_status = requestData.status || 'NOT_ASSIGNED';
    taskData.status = 'ACTIVE';
    if (requestData.priority || requestData.task_priority) taskData.task_priority = requestData.priority || requestData.task_priority;
    if (requestData.due_date) taskData.due_date = requestData.due_date;
    if (requestData.upload_file !== undefined) taskData.file_upload = requestData.upload_file;
    if (requestData.created_by_name) taskData.created_by_name = requestData.created_by_name;
    if (requestData.created_by_uuid) taskData.created_by_uuid = requestData.created_by_uuid;
    if (requestData.modified_by_name) taskData.modified_by_name = requestData.modified_by_name;
    if (requestData.modified_by_uuid) taskData.modified_by_uuid = requestData.modified_by_uuid;
    if (requestData.module_reference_column) taskData.module_reference_column = requestData.module_reference_column;
    if (requestData.module_reference_code_or_id) taskData.module_reference_code_or_id = requestData.module_reference_code_or_id;
    if (requestData.task_completed_date) taskData.task_completed_date = requestData.task_completed_date;
    if (requestData.date_created) taskData.date_created = requestData.date_created;
    if (requestData.due_time) taskData.due_time = requestData.due_time;
    if (requestData.date_completed) taskData.date_completed = requestData.date_completed;
    if (requestData.time_completed) taskData.time_completed = requestData.time_completed;
    
    if (requestData.schedule_date !== undefined) taskData.schedule_date = requestData.schedule_date;
    if (requestData.schedule_status !== undefined) taskData.schedule_status = requestData.schedule_status;
    
    if (requestData.parent_uuid) {
      taskData.parent_uuid = requestData.parent_uuid;
    } else {
      return res.status(400).json({
        success: false,
        error: {
          code: "MISSING_PARENT_UUID",
          message: "parent_uuid is required for subtasks",
        },
      });
    }
    
    if (requestData.assignee && Array.isArray(requestData.assignee) && requestData.assignee.length > 0) {
      const assigneeUuid = requestData.assignee[0].assignee_uuid;
      const assigneeName = requestData.assignee[0].assignee_name;
      
      if (assigneeUuid === 'current-user') {
        taskData.assigned_to_uuid = requestData.created_by_uuid || requestData.modified_by_uuid;
        taskData.assigned_to_name = requestData.created_by_name || requestData.modified_by_name;
      } else {
        taskData.assigned_to_uuid = assigneeUuid;
        taskData.assigned_to_name = assigneeName;
      }
    }
    
    const taskUuid = taskData.task_module_wise_uuid;

    let task;

    if (taskUuid) {
      const existingTaskResult = await pool.query(
        'SELECT * FROM task_module_wise WHERE task_module_wise_uuid = $1',
        [taskUuid]
      );
      const existingTask = existingTaskResult.rows[0];

      if (existingTask) {
        delete taskData.task_module_wise_uuid;
        delete taskData.create_ts;

        const fields = Object.keys(taskData);
        const setClauses = fields.map((field, index) => `${field} = $${index + 1}`);
        setClauses.push(`insert_ts = $${fields.length + 1}`);
        
        const values = [...fields.map(field => taskData[field]), new Date(), taskUuid];

        const updateResult = await pool.query(
          `UPDATE task_module_wise SET ${setClauses.join(', ')} WHERE task_module_wise_uuid = $${fields.length + 2} RETURNING *`,
          values
        );
        task = updateResult.rows[0];
        console.log("✅ [TASK SERVICE] Subtask updated:", task.task_module_wise_uuid);
      } else {
        const taskCode = generateTaskCode();
        taskData.task_module_wise_code = taskCode;
        
        const fields = Object.keys(taskData);
        const placeholders = fields.map((_, index) => `$${index + 1}`);
        
        const now = new Date();
        const values = [...fields.map(field => taskData[field]), now, now];

        const createResult = await pool.query(
          `INSERT INTO task_module_wise (${fields.join(', ')}, create_ts, insert_ts) VALUES (${placeholders.join(', ')}, $${fields.length + 1}, $${fields.length + 2}) RETURNING *`,
          values
        );
        task = createResult.rows[0];
        console.log("✅ [TASK SERVICE] New subtask created:", task.task_module_wise_uuid);
      }
    } else {
      const newUuid = uuidv4();
      const taskCode = generateTaskCode();
      
      taskData.task_module_wise_uuid = newUuid;
      taskData.task_module_wise_code = taskCode;

      const fields = Object.keys(taskData);
      const placeholders = fields.map((_, index) => `$${index + 1}`);
      
      const now = new Date();
      const values = [...fields.map(field => taskData[field]), now, now];

      const createResult = await pool.query(
        `INSERT INTO task_module_wise (${fields.join(', ')}, create_ts, insert_ts) VALUES (${placeholders.join(', ')}, $${fields.length + 1}, $${fields.length + 2}) RETURNING *`,
        values
      );
      task = createResult.rows[0];
      console.log("✅ [TASK SERVICE] New subtask created:", task.task_module_wise_uuid);
    }

    res.json({
      message: "Subtask saved successfully",
      data: task,
    });
  } catch (error) {
    console.error("❌ [TASK SERVICE] Upsert subtask error:", error);
    res.status(500).json({
      success: false,
      error: {
        code: "INTERNAL_ERROR",
        message: "Internal server error",
      },
    });
  }
});

router.post("/upsert-task", async (req, res) => {
  console.log("📝 [TASK SERVICE] Upsert task request received");
  console.log("📝 [TASK SERVICE] Request body:", req.body);

  try {
    const pool = getPool();
    const requestData = { ...req.body };
    
    const taskData = {};
    
    taskData.task_module_wise_uuid = requestData.task_uuid || requestData.task_module_wise_uuid;
    taskData.module_name = requestData.type_name || requestData.module_name || 'PROJECT';
    taskData.title = requestData.title;
    taskData.sub_module_name = requestData.sub_module_name || requestData.type_name || 'GENERAL';
    taskData.task_type = requestData.task_type || 'TASK';
    
    if (requestData.description) taskData.description = requestData.description;
    taskData.task_status = requestData.status || 'NOT_ASSIGNED';
    taskData.status = 'ACTIVE';
    if (requestData.priority || requestData.task_priority) taskData.task_priority = requestData.priority || requestData.task_priority;
    if (requestData.due_date) taskData.due_date = requestData.due_date;
    if (requestData.upload_file !== undefined) taskData.file_upload = requestData.upload_file;
    if (requestData.created_by_name) taskData.created_by_name = requestData.created_by_name;
    if (requestData.created_by_uuid) taskData.created_by_uuid = requestData.created_by_uuid;
    if (requestData.modified_by_name) taskData.modified_by_name = requestData.modified_by_name;
    if (requestData.modified_by_uuid) taskData.modified_by_uuid = requestData.modified_by_uuid;
    if (requestData.module_reference_column) taskData.module_reference_column = requestData.module_reference_column;
    if (requestData.module_reference_code_or_id) taskData.module_reference_code_or_id = requestData.module_reference_code_or_id;
    if (requestData.task_completed_date) taskData.task_completed_date = requestData.task_completed_date;
    if (requestData.date_created) taskData.date_created = requestData.date_created;
    if (requestData.due_time) taskData.due_time = requestData.due_time;
    if (requestData.date_completed) taskData.date_completed = requestData.date_completed;
    if (requestData.time_completed) taskData.time_completed = requestData.time_completed;
    
    if (requestData.schedule_date !== undefined) taskData.schedule_date = requestData.schedule_date;
    if (requestData.schedule_status !== undefined) taskData.schedule_status = requestData.schedule_status;
    
    if (requestData.parent_uuid) taskData.parent_uuid = requestData.parent_uuid;
    
    if (requestData.assignee && Array.isArray(requestData.assignee) && requestData.assignee.length > 0) {
      const assigneeUuid = requestData.assignee[0].assignee_uuid;
      const assigneeName = requestData.assignee[0].assignee_name;
      
      if (assigneeUuid === 'current-user') {
        taskData.assigned_to_uuid = requestData.created_by_uuid || requestData.modified_by_uuid;
        taskData.assigned_to_name = requestData.created_by_name || requestData.modified_by_name;
      } else {
        taskData.assigned_to_uuid = assigneeUuid;
        taskData.assigned_to_name = assigneeName;
      }
    }
    
    const taskUuid = taskData.task_module_wise_uuid;

    let task;

    if (taskUuid) {
      const existingTaskResult = await pool.query(
        'SELECT * FROM task_module_wise WHERE task_module_wise_uuid = $1',
        [taskUuid]
      );
      const existingTask = existingTaskResult.rows[0];

      if (existingTask) {
        delete taskData.task_module_wise_uuid;
        delete taskData.create_ts;

        const fields = Object.keys(taskData);
        const setClauses = fields.map((field, index) => `${field} = $${index + 1}`);
        setClauses.push(`insert_ts = $${fields.length + 1}`);
        
        const values = [...fields.map(field => taskData[field]), new Date(), taskUuid];

        const updateResult = await pool.query(
          `UPDATE task_module_wise SET ${setClauses.join(', ')} WHERE task_module_wise_uuid = $${fields.length + 2} RETURNING *`,
          values
        );
        task = updateResult.rows[0];
        console.log("✅ [TASK SERVICE] Task updated:", task.task_module_wise_uuid);
      } else {
        const taskCode = generateTaskCode();
        taskData.task_module_wise_code = taskCode;
        
        const fields = Object.keys(taskData);
        const placeholders = fields.map((_, index) => `$${index + 1}`);
        
        const now = new Date();
        const values = [...fields.map(field => taskData[field]), now, now];

        const createResult = await pool.query(
          `INSERT INTO task_module_wise (${fields.join(', ')}, create_ts, insert_ts) VALUES (${placeholders.join(', ')}, $${fields.length + 1}, $${fields.length + 2}) RETURNING *`,
          values
        );
        task = createResult.rows[0];
        console.log("✅ [TASK SERVICE] New task created:", task.task_module_wise_uuid);
      }
    } else {
      const newUuid = uuidv4();
      const taskCode = generateTaskCode();
      
      taskData.task_module_wise_uuid = newUuid;
      taskData.task_module_wise_code = taskCode;

      const fields = Object.keys(taskData);
      const placeholders = fields.map((_, index) => `$${index + 1}`);
      
      const now = new Date();
      const values = [...fields.map(field => taskData[field]), now, now];

      const createResult = await pool.query(
        `INSERT INTO task_module_wise (${fields.join(', ')}, create_ts, insert_ts) VALUES (${placeholders.join(', ')}, $${fields.length + 1}, $${fields.length + 2}) RETURNING *`,
        values
      );
      task = createResult.rows[0];
      console.log("✅ [TASK SERVICE] New task created:", task.task_module_wise_uuid);
    }

    res.json({
      message: "Task saved successfully",
      data: task,
    });
  } catch (error) {
    console.error("❌ [TASK SERVICE] Upsert task error:", error);
    res.status(500).json({
      success: false,
      error: {
        code: "INTERNAL_ERROR",
        message: "Internal server error",
      },
    });
  }
});

router.get("/assign-task-with-ai", async (req, res) => {
  console.log("🤖 [TASK SERVICE] AI task assignment request received");
  console.log("🤖 [TASK SERVICE] Query params:", req.query);

  try {
    const pool = getPool();
    const { project_uuid, prompt } = req.query;

    if (!project_uuid || !prompt) {
      return res.status(400).json({
        success: false,
        error: {
          code: "MISSING_PARAMETERS",
          message: "project_uuid and prompt are required",
        },
      });
    }

    const newUuid = uuidv4();
    const taskCode = generateTaskCode();
    const now = new Date();

    const result = await pool.query(
      `INSERT INTO task_module_wise (
        task_module_wise_uuid, task_module_wise_code, module_name, sub_module_name,
        module_reference_code_or_id, title, task_type, status, task_status,
        task_priority, create_ts, insert_ts
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
      RETURNING *`,
      [newUuid, taskCode, "PROJECT", "GENERAL", project_uuid, prompt, "TASK", "ACTIVE", "TODO", "MEDIUM", now, now]
    );

    const task = result.rows[0];

    console.log("✅ [TASK SERVICE] AI task created:", task.task_module_wise_uuid);

    res.json({
      message: "Task assigned successfully",
      data: task,
    });
  } catch (error) {
    console.error("❌ [TASK SERVICE] AI task assignment error:", error);
    res.status(500).json({
      success: false,
      error: {
        code: "INTERNAL_ERROR",
        message: "Internal server error",
      },
    });
  }
});

router.delete("/delete-task/:uuid", async (req, res) => {
  console.log("📝 [TASK SERVICE] Delete task request received");
  console.log("📝 [TASK SERVICE] UUID:", req.params.uuid);

  try {
    const pool = getPool();
    const { uuid } = req.params;

    await pool.query(
      'DELETE FROM task_module_wise WHERE task_module_wise_uuid = $1',
      [uuid]
    );

    console.log("✅ [TASK SERVICE] Task deleted successfully:", uuid);

    res.json({
      message: "Task deleted successfully",
    });
  } catch (error) {
    console.error("❌ [TASK SERVICE] Delete task error:", error);
    res
      .status(500)
      .json(
        createApiResponse(
          false,
          null,
          createApiError("INTERNAL_ERROR", "Internal server error")
        )
      );
  }
});

router.get("/get-task-status", async (req, res) => {
  console.log("🏷️  [TASK SERVICE] Get task statuses request received");
  
  try {
    const pool = getPool();
    const result = await pool.query(
      `SELECT 
        status_code,
        status_label,
        status_description AS description,
        status_color,
        display_order,
        is_active
      FROM task_status
      WHERE is_active = true
      ORDER BY display_order ASC`
    );

    console.log(`✅ [TASK SERVICE] Retrieved ${result.rows.length} task statuses`);
    
    res.json(createApiResponse(true, result.rows));
  } catch (error) {
    console.error("❌ [TASK SERVICE] Get task statuses error:", error);
    res
      .status(500)
      .json(
        createApiResponse(
          false,
          null,
          createApiError("INTERNAL_ERROR", "Failed to fetch task statuses")
        )
      );
  }
});

module.exports = router;
