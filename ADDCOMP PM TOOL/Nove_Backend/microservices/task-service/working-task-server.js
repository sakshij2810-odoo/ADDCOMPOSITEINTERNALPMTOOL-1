const express = require("express");
const cors = require("cors");
const { PrismaClient } = require("@prisma/client");
const { v4: uuidv4 } = require("uuid");

const app = express();
const PORT = process.env.TASK_SERVICE_PORT || process.env.PORT || 3004;

// Middleware
app.use(cors());
app.use(express.json());

// Initialize Prisma Client
const prisma = new PrismaClient({
  datasources: {
    db: {
      url:
        process.env.DATABASE_URL ||
        "postgresql://sakshikalyanjadhav@localhost:5432/pm_platform",
    },
  },
});

// Helper function to generate task code
function generateTaskCode() {
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
  let result = "";
  for (let i = 0; i < 6; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
}

// Helper function to create API response
function createApiResponse(success, data = null, error = null) {
  return {
    success,
    data,
    error,
    timestamp: new Date().toISOString(),
  };
}

// Helper function to create API error
function createApiError(code, message) {
  return {
    code,
    message,
  };
}

// Health check endpoint
app.get("/health", (req, res) => {
  res.json({
    success: true,
    message: "Task service is running",
    timestamp: new Date().toISOString(),
  });
});

// Create task module wise endpoint
app.post("/api/v1/task/create-task-module-wise", async (req, res) => {
  console.log("📝 [TASK SERVICE] Create task module wise request received");
  console.log("📝 [TASK SERVICE] Request body:", req.body);

  try {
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
      status: task_status = "NOT_ASSIGNED", // This is the task status (WORKING_ON_IT, DONE, etc.)
      file_upload,
      date_created,
      due_date,
      due_time,
      date_completed,
      time_completed,
    } = req.body;

    // Validate required fields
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

    // Generate task code if not provided
    const finalTaskCode = task_module_wise_code || generateTaskCode();

    let taskResult;
    let isUpdate = false;

    // Check if task_module_wise_uuid is provided for update
    if (task_module_wise_uuid) {
      // Check if task exists
      const existingTask = await prisma.taskModuleWise.findUnique({
        where: { task_module_wise_uuid: task_module_wise_uuid },
      });

      if (existingTask) {
        // Update existing task
        taskResult = await prisma.taskModuleWise.update({
          where: { task_module_wise_uuid: task_module_wise_uuid },
          data: {
            task_module_wise_code: finalTaskCode,
            module_name,
            sub_module_name,
            module_reference_column: module_reference_column || null,
            module_reference_code_or_id: module_reference_code_or_id || null,
            title,
            description: description || null,
            task_completed_date: task_completed_date
              ? new Date(task_completed_date)
              : null,
            task_priority: task_priority || null,
            assigned_to_uuid: assigned_to_uuid || null,
            assigned_to_name: assigned_to_name || null,
            modified_by_uuid: created_by_uuid || null,
            modified_by_name: created_by_name || null,
            task_type,
            status: 'ACTIVE', // Record-level status (for soft delete)
            task_status, // Task business status (WORKING_ON_IT, DONE, etc.)
            file_upload: file_upload || null,
            date_created: date_created || null,
            due_date: due_date || null,
            due_time: due_time || null,
            date_completed: date_completed || null,
            time_completed: time_completed || null,
            insert_ts: new Date(),
          },
        });
        isUpdate = true;
        console.log(
          "✅ [TASK SERVICE] Task updated successfully:",
          taskResult.task_module_wise_uuid
        );
      } else {
        // Task doesn't exist, create new one with provided UUID
        taskResult = await prisma.taskModuleWise.create({
          data: {
            task_module_wise_uuid: task_module_wise_uuid,
            task_module_wise_code: finalTaskCode,
            module_name,
            sub_module_name,
            module_reference_column: module_reference_column || null,
            module_reference_code_or_id: module_reference_code_or_id || null,
            title,
            description: description || null,
            task_completed_date: task_completed_date
              ? new Date(task_completed_date)
              : null,
            task_priority: task_priority || null,
            assigned_to_uuid: assigned_to_uuid || null,
            assigned_to_name: assigned_to_name || null,
            created_by_uuid: created_by_uuid || null,
            created_by_name: created_by_name || null,
            modified_by_uuid: created_by_uuid || null,
            modified_by_name: created_by_name || null,
            task_type,
            status: 'ACTIVE', // Record-level status (for soft delete)
            task_status, // Task business status (WORKING_ON_IT, DONE, etc.)
            file_upload: file_upload || null,
            date_created: date_created || null,
            due_date: due_date || null,
            due_time: due_time || null,
            date_completed: date_completed || null,
            time_completed: time_completed || null,
            create_ts: new Date(),
            insert_ts: new Date(),
          },
        });
        console.log(
          "✅ [TASK SERVICE] Task created successfully with provided UUID:",
          taskResult.task_module_wise_uuid
        );
      }
    } else {
      // Create new task with generated UUID
      taskResult = await prisma.taskModuleWise.create({
        data: {
          task_module_wise_code: finalTaskCode,
          module_name,
          sub_module_name,
          module_reference_column: module_reference_column || null,
          module_reference_code_or_id: module_reference_code_or_id || null,
          title,
          description: description || null,
          task_completed_date: task_completed_date
            ? new Date(task_completed_date)
            : null,
          task_priority: task_priority || null,
          assigned_to_uuid: assigned_to_uuid || null,
          assigned_to_name: assigned_to_name || null,
          created_by_uuid: created_by_uuid || null,
          created_by_name: created_by_name || null,
          modified_by_uuid: created_by_uuid || null,
          modified_by_name: created_by_name || null,
          task_type,
          status: 'ACTIVE', // Record-level status (for soft delete)
          task_status, // Task business status (WORKING_ON_IT, DONE, etc.)
          file_upload: file_upload || null,
          date_created: date_created || null,
          due_date: due_date || null,
          due_time: due_time || null,
          date_completed: date_completed || null,
          time_completed: time_completed || null,
          create_ts: new Date(),
          insert_ts: new Date(),
        },
      });
      console.log(
        "✅ [TASK SERVICE] Task created successfully:",
        taskResult.task_module_wise_uuid
      );
    }

    // Format response data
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

// Create task module wise (plural route for frontend compatibility)
app.post("/api/v1/tasks/create-task-module-wise", async (req, res) => {
  console.log(
    "📝 [TASK SERVICE] Create task module wise request received (plural route)"
  );
  console.log("📝 [TASK SERVICE] Request body:", req.body);

  try {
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
      modified_by_uuid,
      modified_by_name,
      task_type,
      status: task_status = "NOT_ASSIGNED", // This is the task status (WORKING_ON_IT, DONE, etc.)
      file_upload,
      date_created,
      due_date,
      due_time,
      date_completed,
      time_completed,
    } = req.body;

    // Validate required fields
    if (!module_name || !sub_module_name || !title || !task_type) {
      return res
        .status(400)
        .json(
          createApiResponse(
            false,
            null,
            createApiError("MISSING_REQUIRED_FIELD", "Missing required fields")
          )
        );
    }

    // Generate task code if not provided
    const finalTaskCode = task_module_wise_code || generateTaskCode();

    let taskResult;
    let isUpdate = false;

    // Check if task_module_wise_uuid is provided for update
    if (task_module_wise_uuid) {
      // Check if task exists
      const existingTask = await prisma.taskModuleWise.findUnique({
        where: { task_module_wise_uuid: task_module_wise_uuid },
      });

      if (existingTask) {
        // Update existing task
        taskResult = await prisma.taskModuleWise.update({
          where: { task_module_wise_uuid: task_module_wise_uuid },
          data: {
            task_module_wise_code: finalTaskCode,
            module_name,
            sub_module_name,
            module_reference_column,
            module_reference_code_or_id,
            title,
            description,
            task_completed_date: task_completed_date
              ? new Date(task_completed_date)
              : null,
            task_priority,
            assigned_to_uuid,
            assigned_to_name,
            modified_by_uuid: modified_by_uuid || created_by_uuid,
            modified_by_name: modified_by_name || created_by_name,
            task_type,
            status: 'ACTIVE', // Record-level status (for soft delete)
            task_status, // Task business status (WORKING_ON_IT, DONE, etc.)
            file_upload,
            date_created,
            due_date,
            due_time,
            date_completed,
            time_completed,
            insert_ts: new Date(),
          },
        });
        isUpdate = true;
        console.log(
          "✅ [TASK SERVICE] Task updated successfully:",
          taskResult.task_module_wise_uuid
        );
      } else {
        // Task doesn't exist, create new one with provided UUID
        taskResult = await prisma.taskModuleWise.create({
          data: {
            task_module_wise_uuid: task_module_wise_uuid,
            task_module_wise_code: finalTaskCode,
            module_name,
            sub_module_name,
            module_reference_column,
            module_reference_code_or_id,
            title,
            description,
            task_completed_date: task_completed_date
              ? new Date(task_completed_date)
              : null,
            task_priority,
            assigned_to_uuid,
            assigned_to_name,
            created_by_uuid,
            created_by_name,
            modified_by_uuid: modified_by_uuid || created_by_uuid,
            modified_by_name: modified_by_name || created_by_name,
            task_type,
            status: 'ACTIVE', // Record-level status (for soft delete)
            task_status, // Task business status (WORKING_ON_IT, DONE, etc.)
            file_upload,
            date_created,
            due_date,
            due_time,
            date_completed,
            time_completed,
            create_ts: new Date(),
            insert_ts: new Date(),
          },
        });
        console.log(
          "✅ [TASK SERVICE] Task created successfully with provided UUID:",
          taskResult.task_module_wise_uuid
        );
      }
    } else {
      // Create new task with generated UUID
      taskResult = await prisma.taskModuleWise.create({
        data: {
          task_module_wise_uuid: uuidv4(),
          task_module_wise_code: finalTaskCode,
          module_name,
          sub_module_name,
          module_reference_column,
          module_reference_code_or_id,
          task_name,
          description,
          task_completed_date: task_completed_date
            ? new Date(task_completed_date)
            : null,
          task_priority,
          assigned_to_uuid,
          assigned_to_name,
          created_by_uuid,
          created_by_name,
          modified_by_uuid: modified_by_uuid || created_by_uuid,
          modified_by_name: modified_by_name || created_by_name,
          task_type,
          status,
          file_upload,
          date_created,
          due_date,
          due_time,
          date_completed,
          time_completed,
          create_ts: new Date(),
          insert_ts: new Date(),
        },
      });
      console.log(
        "✅ [TASK SERVICE] Task created successfully:",
        taskResult.task_module_wise_uuid
      );
    }

    // Format response to match expected structure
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
      task_type: taskResult.task_type,
      status: taskResult.status,
      date_created: taskResult.date_created,
      due_date: taskResult.due_date,
      due_time: taskResult.due_time,
      modified_by_uuid: taskResult.modified_by_uuid,
      modified_by_name: taskResult.modified_by_name,
      create_ts: taskResult.create_ts,
      insert_ts: taskResult.insert_ts,
    };

    res.json({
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

// Get all tasks endpoint
app.get("/api/v1/task/get-tasks", async (req, res) => {
  console.log("📝 [TASK SERVICE] Get tasks request received");
  console.log("📝 [TASK SERVICE] Query params:", req.query);

  try {
    const {
      status,
      assigned_to_uuid,
      module_name,
      pageNo = 1,
      itemPerPage = 10,
    } = req.query;

    let where = {};

    if (status) {
      where.status = status;
    }

    if (assigned_to_uuid) {
      where.assigned_to_uuid = assigned_to_uuid;
    }

    if (module_name) {
      where.module_name = module_name;
    }

    const skip = (parseInt(pageNo) - 1) * parseInt(itemPerPage);
    const take = parseInt(itemPerPage);

    const [tasks, totalCount] = await Promise.all([
      prisma.taskModuleWise.findMany({
        where,
        orderBy: { create_ts: "desc" },
        skip,
        take,
      }),
      prisma.taskModuleWise.count({ where }),
    ]);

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

// Get task calendar endpoint
app.get("/api/v1/task/get-task-calender", async (req, res) => {
  console.log("📅 [TASK SERVICE] Get task calendar request received");
  
  try {
    const tasks = await prisma.$queryRaw`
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
    `;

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

// Get task module wise with date filters (for frontend compatibility)
app.get("/api/v1/tasks/get-task-module-wise", async (req, res) => {
  console.log("📝 [TASK SERVICE] Get task module wise request received");
  console.log("📝 [TASK SERVICE] Query params:", req.query);
  try {
    const { from_date, to_date, pageNo = 1, itemPerPage = 11 } = req.query;

    // Build where clause
    const whereClause = {};

    // Add date filters if provided
    if (from_date || to_date) {
      whereClause.create_ts = {};
      if (from_date) {
        whereClause.create_ts.gte = new Date(from_date);
      }
      if (to_date) {
        // Add one day to make the end date inclusive
        const endDate = new Date(to_date);
        endDate.setDate(endDate.getDate() + 1);
        whereClause.create_ts.lte = endDate;
      }
    }

    // Calculate pagination
    const skip = (parseInt(pageNo) - 1) * parseInt(itemPerPage);
    const take = parseInt(itemPerPage);

    // Get total count
    const totalRecords = await prisma.taskModuleWise.count({
      where: whereClause,
    });

    // Get tasks with pagination
    const tasks = await prisma.taskModuleWise.findMany({
      where: whereClause,
      skip,
      take,
      orderBy: { create_ts: "desc" },
    });

    // Format response to match expected structure
    const formattedTasks = tasks.map((task, index) => ({
      task_module_wise_id: task.task_module_wise_id,
      task_module_wise_unique_id: index + 1, // Generate unique ID for frontend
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
      message: "Task module wise Records fetched successfully!",
      totalRecords,
      currentRecords: formattedTasks.length,
      data: formattedTasks,
    });
  } catch (error) {
    console.error("❌ [TASK SERVICE] Get task module wise error:", error);
    res.status(500).json({
      success: false,
      error: {
        code: "INTERNAL_ERROR",
        message: "Internal server error",
      },
    });
  }
});

// Get task list with advanced filtering (Frontend compatibility endpoint)
app.get("/api/v1/task/get-task-list", async (req, res) => {
  console.log("📝 [TASK SERVICE] Get task list request received");
  console.log("📝 [TASK SERVICE] Query params:", req.query);
  
  try {
    const {
      from_date,
      to_date,
      pageNo = 1,
      itemPerPage = 10,
      pageLimit,
      advanceFilter,
      billing_company_uuid,
      assignee_uuid,
      task_uuid,
      parent_uuid,
      project_uuid,
    } = req.query;

    // Build where clause
    const whereClause = {};

    // Add date filters if provided
    if (from_date || to_date) {
      whereClause.create_ts = {};
      if (from_date) {
        whereClause.create_ts.gte = new Date(from_date);
      }
      if (to_date) {
        const endDate = new Date(to_date);
        endDate.setDate(endDate.getDate() + 1);
        whereClause.create_ts.lte = endDate;
      }
    }

    // Note: billing_company_uuid filter removed - field doesn't exist in schema
    // Tasks can be filtered by created_by_uuid if needed

    // Add assignee filter
    if (assignee_uuid) {
      const assigneeArray = typeof assignee_uuid === 'string' 
        ? assignee_uuid.split(',').map(id => id.trim())
        : [assignee_uuid];
      
      whereClause.OR = assigneeArray.map(uuid => ({
        assigned_to_uuid: { contains: uuid }
      }));
    }

    // Add task UUID filter (for single task fetch)
    if (task_uuid) {
      whereClause.task_module_wise_uuid = task_uuid;
    }

    // Add parent UUID filter (for subtasks)
    if (parent_uuid) {
      whereClause.parent_uuid = parent_uuid;
    }

    // Add project UUID filter
    if (project_uuid) {
      whereClause.module_reference_code_or_id = project_uuid;
    }

    // Parse and add advanced filters if provided
    if (advanceFilter) {
      try {
        const filters = JSON.parse(decodeURIComponent(advanceFilter));
        
        // Field mapping from frontend to database
        const fieldMapping = {
          'title': 'title',
          'assignee': 'assigned_to_name',
          'priority': 'task_priority',
        };
        
        // Fields that should be skipped (don't exist in task schema)
        const skipFields = ['type_uuid', 'project_manager_uuid', 'category_uuid', 'assignees'];
        
        filters.forEach(filter => {
          const frontendColumn = filter.column[0];
          
          // Skip fields that don't exist in task schema
          if (skipFields.includes(frontendColumn)) {
            return;
          }
          
          const column = fieldMapping[frontendColumn] || frontendColumn;
          const operator = filter.operator;
          const value = filter.value;
          
          // Skip empty values for CONTAINS/EQUALS operators
          if ((operator === 'CONTAINS' || operator === 'EQUALS') && value === '') {
            return;
          }
          
          // Skip empty arrays for CONTAINS/IN operators
          if (Array.isArray(value) && value.length === 0) {
            return;
          }
          
          if (operator === 'IN' && Array.isArray(value)) {
            whereClause[column] = { in: value };
          } else if (operator === 'CONTAINS') {
            whereClause[column] = { contains: value, mode: 'insensitive' };
          } else if (operator === 'EQUALS') {
            whereClause[column] = value;
          }
        });
      } catch (error) {
        console.error("❌ [TASK SERVICE] Error parsing advanceFilter:", error);
      }
    }

    // Calculate pagination
    const skip = (parseInt(pageNo) - 1) * parseInt(itemPerPage);
    const take = parseInt(pageLimit || itemPerPage);

    // Get total count
    const totalRecords = await prisma.taskModuleWise.count({
      where: whereClause,
    });

    // Get tasks with pagination
    const tasks = await prisma.taskModuleWise.findMany({
      where: whereClause,
      skip,
      take,
      orderBy: { create_ts: "desc" },
    });

    console.log(
      "✅ [TASK SERVICE] Task list retrieved successfully, count:",
      tasks.length
    );

    res.json({
      message: "Task List: ",
      totalRecords,
      currentRecords: tasks.length,
      data: tasks,
    });
  } catch (error) {
    console.error("❌ [TASK SERVICE] Get task list error:", error);
    res.status(500).json({
      success: false,
      error: {
        code: "INTERNAL_ERROR",
        message: "Internal server error",
      },
    });
  }
});

// Get subtask list endpoint (dedicated endpoint for subtasks)
app.get("/api/v1/task/get-subtask-list", async (req, res) => {
  console.log("📝 [TASK SERVICE] Get subtask list request received");
  console.log("📝 [TASK SERVICE] Query params:", req.query);
  
  try {
    const {
      parent_uuid,
      pageNo = 1,
      itemPerPage = 100,
    } = req.query;

    // Validate parent_uuid is provided
    if (!parent_uuid) {
      return res.status(400).json({
        success: false,
        error: {
          code: "VALIDATION_ERROR",
          message: "parent_uuid is required",
        },
      });
    }

    // Build where clause for subtasks
    const whereClause = {
      parent_uuid: parent_uuid,
    };

    // Calculate pagination
    const skip = (parseInt(pageNo) - 1) * parseInt(itemPerPage);
    const take = parseInt(itemPerPage);

    // Get total count
    const totalRecords = await prisma.taskModuleWise.count({
      where: whereClause,
    });

    // Get subtasks with pagination
    const subtasks = await prisma.taskModuleWise.findMany({
      where: whereClause,
      skip,
      take,
      orderBy: { create_ts: "desc" },
    });

    console.log(
      "✅ [TASK SERVICE] Subtask list retrieved successfully, count:",
      subtasks.length
    );

    res.json({
      message: "Subtask List retrieved successfully",
      totalRecords,
      currentRecords: subtasks.length,
      data: subtasks,
    });
  } catch (error) {
    console.error("❌ [TASK SERVICE] Get subtask list error:", error);
    res.status(500).json({
      success: false,
      error: {
        code: "INTERNAL_ERROR",
        message: "Internal server error",
      },
    });
  }
});

// Get task by UUID endpoint
app.get("/api/v1/task/get-task/:uuid", async (req, res) => {
  console.log("📝 [TASK SERVICE] Get task by UUID request received");
  console.log("📝 [TASK SERVICE] UUID:", req.params.uuid);

  try {
    const { uuid } = req.params;

    const task = await prisma.taskModuleWise.findUnique({
      where: { task_module_wise_uuid: uuid },
    });

    if (!task) {
      return res
        .status(404)
        .json(
          createApiResponse(
            false,
            null,
            createApiError("TASK_NOT_FOUND", "Task not found")
          )
        );
    }

    console.log("✅ [TASK SERVICE] Task found:", task.task_module_wise_uuid);

    res.json({
      message: "Task retrieved successfully",
      data: task,
    });
  } catch (error) {
    console.error("❌ [TASK SERVICE] Get task error:", error);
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

// Get tasks grouped by status (Taskboard endpoint)
app.get("/api/v1/task/get-task", async (req, res) => {
  console.log("📋 [TASK SERVICE] Get tasks grouped by status request received");
  console.log("📋 [TASK SERVICE] Query params:", req.query);
  
  try {
    // Fetch all non-deleted tasks with assignees using raw SQL
    const tasks = await prisma.$queryRaw`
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
    `;

    console.log(`📋 [TASK SERVICE] Found ${tasks.length} tasks`);

    // Group tasks by task_status (not record-level status)
    const groupedTasks = {};
    const statusCounts = {};

    tasks.forEach(task => {
      const status = task.task_status || task.status || 'TODO';
      
      if (!groupedTasks[status]) {
        groupedTasks[status] = [];
        statusCounts[status] = 0;
      }

      // Parse assignees JSON if it's a string
      const assigneeData = typeof task.assignees === 'string' 
        ? JSON.parse(task.assignees) 
        : (Array.isArray(task.assignees) ? task.assignees : []);

      // Map task_module_wise fields to EdgeNRoots-like structure
      const formattedTask = {
        task_uuid: task.task_module_wise_uuid,
        assignee: assigneeData,
        parent_uuid: task.parent_uuid,
        parent_story_uuid: null,
        billing_company_uuid: null, // Not in current schema
        billing_company_name: null,
        billing_company_branch_uuid: null,
        billing_company_branch_name: null,
        type: task.module_name?.toLowerCase() || 'project',
        type_name: task.sub_module_name || task.module_name || 'General',
        type_uuid: task.module_reference_code_or_id, // Using project reference as type_uuid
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
        category_name: null, // Not in current schema
        category_uuid: null,
        project_manager: null, // Not in current schema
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

// Update task endpoint
app.put("/api/v1/task/update-task/:uuid", async (req, res) => {
  console.log("📝 [TASK SERVICE] Update task request received");
  console.log("📝 [TASK SERVICE] UUID:", req.params.uuid);
  console.log("📝 [TASK SERVICE] Request body:", req.body);

  try {
    const { uuid } = req.params;
    const updateData = { ...req.body };

    // Remove fields that shouldn't be updated directly
    delete updateData.task_module_wise_uuid;
    delete updateData.task_module_wise_code;
    delete updateData.create_ts;
    
    // Map status to task_status and always keep status='ACTIVE'
    if (updateData.status) {
      updateData.task_status = updateData.status;
      delete updateData.status;
    }

    const updatedTask = await prisma.taskModuleWise.update({
      where: { task_module_wise_uuid: uuid },
      data: {
        ...updateData,
        status: 'ACTIVE', // Always set record-level status to ACTIVE
        insert_ts: new Date(),
      },
    });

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

// Upsert subtask endpoint (alias for upsert-task with parent_uuid)
app.post("/api/v1/task/upsert-subtask", async (req, res) => {
  console.log("📝 [TASK SERVICE] Upsert subtask request received");
  console.log("📝 [TASK SERVICE] Request body:", req.body);

  try {
    const requestData = { ...req.body };
    
    // Build taskData with only valid database fields
    const taskData = {};
    
    // Map and set required fields
    taskData.task_module_wise_uuid = requestData.task_uuid || requestData.task_module_wise_uuid;
    taskData.module_name = requestData.type_name || requestData.module_name || 'PROJECT';
    taskData.task_name = requestData.title || requestData.task_name;
    taskData.sub_module_name = requestData.sub_module_name || requestData.type_name || 'GENERAL';
    taskData.task_type = requestData.task_type || 'SUBTASK';
    
    // Map optional fields that exist in database (using exact database column names)
    if (requestData.description) taskData.description = requestData.description;
    taskData.task_status = requestData.status || 'NOT_ASSIGNED'; // Map status -> task_status with default
    taskData.status = 'ACTIVE'; // Always set record-level status to ACTIVE
    if (requestData.priority || requestData.task_priority) taskData.task_priority = requestData.priority || requestData.task_priority; // Map priority -> task_priority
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
    
    // Handle schedule fields
    if (requestData.schedule_date !== undefined) taskData.schedule_date = requestData.schedule_date;
    if (requestData.schedule_status !== undefined) taskData.schedule_status = requestData.schedule_status;
    
    // Handle parent_uuid for subtasks (REQUIRED for subtasks)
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
    
    // Handle assignee - convert to assigned_to fields (Replace "current-user" with actual user)
    if (requestData.assignee && Array.isArray(requestData.assignee) && requestData.assignee.length > 0) {
      const assigneeUuid = requestData.assignee[0].assignee_uuid;
      const assigneeName = requestData.assignee[0].assignee_name;
      
      // Replace "current-user" placeholder with actual logged-in user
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
      // Update existing subtask
      const existingTask = await prisma.taskModuleWise.findUnique({
        where: { task_module_wise_uuid: taskUuid },
      });

      if (existingTask) {
        // Remove fields that shouldn't be updated
        delete taskData.create_ts;

        task = await prisma.taskModuleWise.update({
          where: { task_module_wise_uuid: taskUuid },
          data: {
            ...taskData,
            insert_ts: new Date(),
          },
        });
        console.log("✅ [TASK SERVICE] Subtask updated:", task.task_module_wise_uuid);
      } else {
        // Create new subtask if UUID doesn't exist
        const taskCode = generateTaskCode();
        task = await prisma.taskModuleWise.create({
          data: {
            ...taskData,
            task_module_wise_uuid: taskUuid,
            task_module_wise_code: taskCode,
            create_ts: new Date(),
            insert_ts: new Date(),
          },
        });
        console.log("✅ [TASK SERVICE] New subtask created:", task.task_module_wise_uuid);
      }
    } else {
      // Create new subtask without UUID
      const newUuid = uuidv4();
      const taskCode = generateTaskCode();

      task = await prisma.taskModuleWise.create({
        data: {
          ...taskData,
          task_module_wise_uuid: newUuid,
          task_module_wise_code: taskCode,
          create_ts: new Date(),
          insert_ts: new Date(),
        },
      });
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

// Upsert task endpoint (create or update)
app.post("/api/v1/task/upsert-task", async (req, res) => {
  console.log("📝 [TASK SERVICE] Upsert task request received");
  console.log("📝 [TASK SERVICE] Request body:", req.body);

  try {
    const requestData = { ...req.body };
    
    // Build taskData with only valid database fields
    const taskData = {};
    
    // Map and set required fields
    taskData.task_module_wise_uuid = requestData.task_uuid || requestData.task_module_wise_uuid;
    taskData.module_name = requestData.type_name || requestData.module_name || 'PROJECT';
    taskData.title = requestData.title;
    taskData.sub_module_name = requestData.sub_module_name || requestData.type_name || 'GENERAL';
    taskData.task_type = requestData.task_type || 'TASK';
    
    // Map optional fields that exist in database (using exact database column names)
    if (requestData.description) taskData.description = requestData.description;
    taskData.task_status = requestData.status || 'NOT_ASSIGNED'; // Map status -> task_status with default
    taskData.status = 'ACTIVE'; // Always set record-level status to ACTIVE
    if (requestData.priority || requestData.task_priority) taskData.task_priority = requestData.priority || requestData.task_priority; // Map priority -> task_priority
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
    
    // Handle schedule fields
    if (requestData.schedule_date !== undefined) taskData.schedule_date = requestData.schedule_date;
    if (requestData.schedule_status !== undefined) taskData.schedule_status = requestData.schedule_status;
    
    // Handle parent_uuid for subtasks
    if (requestData.parent_uuid) taskData.parent_uuid = requestData.parent_uuid;
    
    // Handle assignee - convert to assigned_to fields (Replace "current-user" with actual user)
    if (requestData.assignee && Array.isArray(requestData.assignee) && requestData.assignee.length > 0) {
      const assigneeUuid = requestData.assignee[0].assignee_uuid;
      const assigneeName = requestData.assignee[0].assignee_name;
      
      // Replace "current-user" placeholder with actual logged-in user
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
      // Update existing task
      const existingTask = await prisma.taskModuleWise.findUnique({
        where: { task_module_wise_uuid: taskUuid },
      });

      if (existingTask) {
        // Remove fields that shouldn't be updated
        delete taskData.create_ts;

        task = await prisma.taskModuleWise.update({
          where: { task_module_wise_uuid: taskUuid },
          data: {
            ...taskData,
            insert_ts: new Date(),
          },
        });
        console.log("✅ [TASK SERVICE] Task updated:", task.task_module_wise_uuid);
      } else {
        // Create new task if UUID doesn't exist
        const taskCode = generateTaskCode();
        task = await prisma.taskModuleWise.create({
          data: {
            ...taskData,
            task_module_wise_uuid: taskUuid,
            task_module_wise_code: taskCode,
            create_ts: new Date(),
            insert_ts: new Date(),
          },
        });
        console.log("✅ [TASK SERVICE] New task created:", task.task_module_wise_uuid);
      }
    } else {
      // Create new task without UUID
      const newUuid = uuidv4();
      const taskCode = generateTaskCode();

      task = await prisma.taskModuleWise.create({
        data: {
          ...taskData,
          task_module_wise_uuid: newUuid,
          task_module_wise_code: taskCode,
          create_ts: new Date(),
          insert_ts: new Date(),
        },
      });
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

// AI Task Assignment endpoint
app.get("/api/v1/task/assign-task-with-ai", async (req, res) => {
  console.log("🤖 [TASK SERVICE] AI task assignment request received");
  console.log("🤖 [TASK SERVICE] Query params:", req.query);

  try {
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

    // For now, create a task based on the prompt
    // In the future, this could integrate with an AI service
    const newUuid = uuidv4();
    const taskCode = generateTaskCode();

    const task = await prisma.taskModuleWise.create({
      data: {
        task_module_wise_uuid: newUuid,
        task_module_wise_code: taskCode,
        module_name: "PROJECT",
        sub_module_name: "GENERAL",
        module_reference_code_or_id: project_uuid,
        title: prompt,
        task_type: "TASK",
        status: "TODO",
        task_priority: "MEDIUM",
        create_ts: new Date(),
        insert_ts: new Date(),
      },
    });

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

// Delete task endpoint
app.delete("/api/v1/task/delete-task/:uuid", async (req, res) => {
  console.log("📝 [TASK SERVICE] Delete task request received");
  console.log("📝 [TASK SERVICE] UUID:", req.params.uuid);

  try {
    const { uuid } = req.params;

    await prisma.taskModuleWise.delete({
      where: { task_module_wise_uuid: uuid },
    });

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

// Get task statuses from centralized task_status table
app.get("/api/v1/tasks/get-task-status", async (req, res) => {
  console.log("🏷️  [TASK SERVICE] Get task statuses request received");
  
  try {
    const result = await prisma.$queryRaw`
      SELECT 
        status_code,
        status_label,
        status_description AS description,
        status_color,
        display_order,
        is_active
      FROM task_status
      WHERE is_active = true
      ORDER BY display_order ASC
    `;

    console.log(`✅ [TASK SERVICE] Retrieved ${result.length} task statuses`);
    
    res.json(createApiResponse(true, result));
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

// Start server - bind to 0.0.0.0 for Replit deployment
app.listen(PORT, '0.0.0.0', async () => {
  try {
    console.log(`🚀 Task service running on port ${PORT}`);
    console.log(`📊 Database: Connected to PostgreSQL`);

    // Test database connection
    await prisma.$connect();
    console.log("✅ Connected to database successfully!");
  } catch (error) {
    console.error("❌ Failed to start task service:", error);
    process.exit(1);
  }
});

// Graceful shutdown
process.on("SIGINT", async () => {
  console.log("\n🛑 Shutting down task service...");
  await prisma.$disconnect();
  process.exit(0);
});

process.on("SIGTERM", async () => {
  console.log("\n🛑 Shutting down task service...");
  await prisma.$disconnect();
  process.exit(0);
});
