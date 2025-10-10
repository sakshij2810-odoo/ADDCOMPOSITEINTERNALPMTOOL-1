const express = require("express");
const cors = require("cors");
const { Pool } = require("pg");
const helmet = require("helmet");
const morgan = require("morgan");

const app = express();
const PORT = process.env.PROJECT_SERVICE_PORT || process.env.PORT || 3003;

// Database connection
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

// Middleware
app.use(cors({ origin: "*" }));
app.use(express.json());
app.use(helmet());
app.use(morgan("dev"));

// Helper functions
const createApiResponse = (success, message, data = null, totalRecords = 0, currentRecords = 0) => {
  return {
    success,
    message,
    data,
    totalRecords,
    currentRecords,
    timestamp: new Date().toISOString(),
  };
};

// Generate project ID with uniqueness check
const generateProjectId = async () => {
  const prefix = "PROJ";
  let attempts = 0;
  const maxAttempts = 10;

  while (attempts < maxAttempts) {
    const result = await pool.query(
      "SELECT project_id FROM project_fact ORDER BY project_fact_id DESC LIMIT 1"
    );
    
    let newNumber;
    if (result.rows.length === 0) {
      newNumber = "00001";
    } else {
      const lastId = result.rows[0].project_id;
      const lastNumber = parseInt(lastId.split("-")[1]);
      newNumber = (lastNumber + 1 + attempts).toString().padStart(5, "0");
    }
    
    const newProjectId = `${prefix}-${newNumber}`;
    
    // Check if this ID already exists
    const checkResult = await pool.query(
      "SELECT project_id FROM project_fact WHERE project_id = $1",
      [newProjectId]
    );
    
    if (checkResult.rows.length === 0) {
      return newProjectId;
    }
    
    attempts++;
  }
  
  // Fallback: use timestamp-based ID if all attempts fail
  const timestamp = Date.now().toString().slice(-5);
  return `${prefix}-${timestamp}`;
};

// Health check
app.get("/health", (req, res) => {
  res.json(
    createApiResponse(true, "Service healthy", {
      service: "project-service",
      status: "healthy",
      port: PORT,
      database: "connected",
    })
  );
});

// Get all projects
app.get("/api/v1/project/get-projects", async (req, res) => {
  try {
    const {
      pageNo = 1,
      itemPerPage = 10,
      status,
      search,
      billing_company_uuid,
      project_manager_uuid,
    } = req.query;

    const offset = (pageNo - 1) * itemPerPage;
    let whereConditions = [];
    let params = [];
    let paramCount = 1;

    if (status) {
      whereConditions.push(`p.status = $${paramCount}`);
      params.push(status);
      paramCount++;
    }

    if (billing_company_uuid) {
      whereConditions.push(`p.billing_company_uuid = $${paramCount}`);
      params.push(billing_company_uuid);
      paramCount++;
    }

    if (project_manager_uuid) {
      whereConditions.push(`p.project_manager_uuid = $${paramCount}`);
      params.push(project_manager_uuid);
      paramCount++;
    }

    if (search) {
      whereConditions.push(`(p.project_name ILIKE $${paramCount} OR p.project_id ILIKE $${paramCount})`);
      params.push(`%${search}%`);
      paramCount++;
    }

    const whereClause = whereConditions.length > 0 ? `WHERE ${whereConditions.join(" AND ")}` : "";

    // Get total count
    const countQuery = `
      SELECT COUNT(*) as total
      FROM project_fact p
      ${whereClause}
    `;
    const countResult = await pool.query(countQuery, params);
    const totalRecords = parseInt(countResult.rows[0].total);

    // Get projects
    const query = `
      SELECT 
        p.project_fact_id,
        p.project_uuid,
        p.project_id,
        p.project_name,
        p.title,
        p.legal_entity,
        p.project_manager_uuid,
        p.project_manager_name,
        p.finance_manager_uuid,
        p.finance_manager_name,
        p.status,
        p.start_date,
        p.end_date,
        p.remarks,
        p.billing_company_uuid,
        p.billing_company_name,
        p.created_by_uuid,
        p.created_by_name,
        p.modified_by_uuid,
        p.modified_by_name,
        p.create_ts,
        p.insert_ts,
        p.estimated_days,
        p.actual_days,
        p.budget,
        p.actual_cost,
        p.client_uuid,
        p.client_name,
        p.google_drive_folder_id,
        p.google_calendar_id,
        p.google_chat_space_id,
        p.tags,
        p.metadata,
        p.create_ts::text as "rowId"
      FROM project_fact p
      ${whereClause}
      ORDER BY p.create_ts DESC
      LIMIT $${paramCount} OFFSET $${paramCount + 1}
    `;

    params.push(parseInt(itemPerPage), parseInt(offset));

    const result = await pool.query(query, params);

    console.log(`📋 [PROJECT SERVICE] Retrieved ${result.rows.length} projects`);

    res.json(
      createApiResponse(
        true,
        "Projects retrieved successfully",
        result.rows,
        totalRecords,
        result.rows.length
      )
    );
  } catch (error) {
    console.error("❌ [PROJECT SERVICE] Get projects error:", error);
    res.status(500).json(
      createApiResponse(false, "Internal server error", null)
    );
  }
});

// Get single project
app.get("/api/v1/project/get-project", async (req, res) => {
  try {
    const { project_uuid } = req.query;

    if (!project_uuid) {
      return res.status(400).json(
        createApiResponse(false, "Project UUID is required", null)
      );
    }

    const query = `
      SELECT 
        p.project_fact_id,
        p.project_uuid,
        p.project_id,
        p.project_name,
        p.title,
        p.legal_entity,
        p.project_manager_uuid,
        p.project_manager_name,
        p.finance_manager_uuid,
        p.finance_manager_name,
        p.status,
        p.start_date,
        p.end_date,
        p.remarks,
        p.billing_company_uuid,
        p.billing_company_name,
        p.created_by_uuid,
        p.created_by_name,
        p.modified_by_uuid,
        p.modified_by_name,
        p.create_ts,
        p.insert_ts,
        p.estimated_days,
        p.actual_days,
        p.budget,
        p.actual_cost,
        p.client_uuid,
        p.client_name,
        p.google_drive_folder_id,
        p.google_calendar_id,
        p.google_chat_space_id,
        p.tags,
        p.metadata,
        p.create_ts::text as "rowId"
      FROM project_fact p
      WHERE p.project_uuid = $1
    `;

    const result = await pool.query(query, [project_uuid]);

    if (result.rows.length === 0) {
      return res.status(404).json(
        createApiResponse(false, "Project not found", null)
      );
    }

    console.log(`📋 [PROJECT SERVICE] Retrieved project: ${result.rows[0].project_name}`);

    res.json(
      createApiResponse(
        true,
        "Project retrieved successfully",
        result.rows,
        1,
        1
      )
    );
  } catch (error) {
    console.error("❌ [PROJECT SERVICE] Get project error:", error);
    res.status(500).json(
      createApiResponse(false, "Internal server error", null)
    );
  }
});

// Create new project
app.post("/api/v1/project/create-project", async (req, res) => {
  try {
    const {
      project_name,
      title,
      legal_entity,
      project_manager_uuid,
      project_manager_name,
      finance_manager_uuid,
      finance_manager_name,
      status = "ACTIVE",
      start_date,
      end_date,
      remarks,
      billing_company_uuid,
      billing_company_name,
      estimated_days,
      actual_days,
      budget,
      actual_cost,
      client_uuid,
      client_name,
      google_drive_folder_id,
      google_calendar_id,
      google_chat_space_id,
      tags,
      metadata,
    } = req.body;

    const user_uuid = req.headers["auth-user-uuid"] || req.headers["x-user-id"];
    const user_name = req.headers["auth-user-name"] || "System";

    // Validation
    if (!project_name) {
      return res.status(400).json(
        createApiResponse(false, "Project name is required", null)
      );
    }

    // Generate project ID
    const project_id = await generateProjectId();

    const query = `
      INSERT INTO project_fact (
        project_id,
        project_name,
        title,
        legal_entity,
        project_manager_uuid,
        project_manager_name,
        finance_manager_uuid,
        finance_manager_name,
        status,
        start_date,
        end_date,
        remarks,
        billing_company_uuid,
        billing_company_name,
        estimated_days,
        actual_days,
        budget,
        actual_cost,
        client_uuid,
        client_name,
        google_drive_folder_id,
        google_calendar_id,
        google_chat_space_id,
        tags,
        metadata,
        created_by_uuid,
        created_by_name,
        modified_by_uuid,
        modified_by_name
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20, $21, $22, $23, $24, $25, $26, $27, $28, $29)
      RETURNING *
    `;

    const values = [
      project_id,
      project_name,
      title,
      legal_entity,
      project_manager_uuid,
      project_manager_name,
      finance_manager_uuid,
      finance_manager_name,
      status,
      start_date,
      end_date,
      remarks,
      billing_company_uuid,
      billing_company_name,
      estimated_days,
      actual_days,
      budget,
      actual_cost,
      client_uuid,
      client_name,
      google_drive_folder_id,
      google_calendar_id,
      google_chat_space_id,
      tags,
      metadata,
      user_uuid,
      user_name,
      user_uuid,
      user_name,
    ];

    const result = await pool.query(query, values);

    console.log(`✅ [PROJECT SERVICE] Created project: ${project_name} (${project_id})`);

    res.status(201).json(
      createApiResponse(
        true,
        "Project created successfully",
        result.rows,
        1,
        1
      )
    );
  } catch (error) {
    console.error("❌ [PROJECT SERVICE] Create project error:", error);
    res.status(500).json(
      createApiResponse(false, "Internal server error", null)
    );
  }
});

// Update project
app.put("/api/v1/project/update-project", async (req, res) => {
  try {
    const {
      project_uuid,
      project_name,
      title,
      legal_entity,
      project_manager_uuid,
      project_manager_name,
      finance_manager_uuid,
      finance_manager_name,
      status,
      start_date,
      end_date,
      remarks,
      billing_company_uuid,
      billing_company_name,
      estimated_days,
      actual_days,
      budget,
      actual_cost,
      client_uuid,
      client_name,
      google_drive_folder_id,
      google_calendar_id,
      google_chat_space_id,
      tags,
      metadata,
    } = req.body;

    const user_uuid = req.headers["auth-user-uuid"] || req.headers["x-user-id"];
    const user_name = req.headers["auth-user-name"] || "System";

    if (!project_uuid) {
      return res.status(400).json(
        createApiResponse(false, "Project UUID is required", null)
      );
    }

    // Check if project exists
    const checkQuery = "SELECT project_uuid FROM project_fact WHERE project_uuid = $1";
    const checkResult = await pool.query(checkQuery, [project_uuid]);

    if (checkResult.rows.length === 0) {
      return res.status(404).json(
        createApiResponse(false, "Project not found", null)
      );
    }

    const query = `
      UPDATE project_fact
      SET
        project_name = COALESCE($1, project_name),
        title = COALESCE($2, title),
        legal_entity = COALESCE($3, legal_entity),
        project_manager_uuid = COALESCE($4, project_manager_uuid),
        project_manager_name = COALESCE($5, project_manager_name),
        finance_manager_uuid = COALESCE($6, finance_manager_uuid),
        finance_manager_name = COALESCE($7, finance_manager_name),
        status = COALESCE($8, status),
        start_date = COALESCE($9, start_date),
        end_date = COALESCE($10, end_date),
        remarks = COALESCE($11, remarks),
        billing_company_uuid = COALESCE($12, billing_company_uuid),
        billing_company_name = COALESCE($13, billing_company_name),
        estimated_days = COALESCE($14, estimated_days),
        actual_days = COALESCE($15, actual_days),
        budget = COALESCE($16, budget),
        actual_cost = COALESCE($17, actual_cost),
        client_uuid = COALESCE($18, client_uuid),
        client_name = COALESCE($19, client_name),
        google_drive_folder_id = COALESCE($20, google_drive_folder_id),
        google_calendar_id = COALESCE($21, google_calendar_id),
        google_chat_space_id = COALESCE($22, google_chat_space_id),
        tags = COALESCE($23, tags),
        metadata = COALESCE($24, metadata),
        modified_by_uuid = $25,
        modified_by_name = $26
      WHERE project_uuid = $27
      RETURNING *
    `;

    const values = [
      project_name,
      title,
      legal_entity,
      project_manager_uuid,
      project_manager_name,
      finance_manager_uuid,
      finance_manager_name,
      status,
      start_date,
      end_date,
      remarks,
      billing_company_uuid,
      billing_company_name,
      estimated_days,
      actual_days,
      budget,
      actual_cost,
      client_uuid,
      client_name,
      google_drive_folder_id,
      google_calendar_id,
      google_chat_space_id,
      tags,
      metadata,
      user_uuid,
      user_name,
      project_uuid,
    ];

    const result = await pool.query(query, values);

    console.log(`✅ [PROJECT SERVICE] Updated project: ${result.rows[0].project_name}`);

    res.json(
      createApiResponse(
        true,
        "Project updated successfully",
        result.rows,
        1,
        1
      )
    );
  } catch (error) {
    console.error("❌ [PROJECT SERVICE] Update project error:", error);
    res.status(500).json(
      createApiResponse(false, "Internal server error", null)
    );
  }
});

// Upsert project (Create or Update)
app.post("/api/v1/project/upsert-project", async (req, res) => {
  try {
    const {
      project_uuid,
      project_name,
      title,
      legal_entity,
      project_manager_uuid,
      project_manager_name,
      finance_manager_uuid,
      finance_manager_name,
      status = "ACTIVE",
      start_date,
      end_date,
      remarks,
      billing_company_uuid,
      billing_company_name,
      estimated_days,
      actual_days,
      budget,
      actual_cost,
      client_uuid,
      client_name,
      google_drive_folder_id,
      google_calendar_id,
      google_chat_space_id,
      tags,
      metadata,
    } = req.body;

    const user_uuid = req.headers["auth-user-uuid"] || req.headers["x-user-id"];
    const user_name = req.headers["auth-user-name"] || "System";

    // Validation
    if (!project_name) {
      return res.status(400).json(
        createApiResponse(false, "Project name is required", null)
      );
    }

    let isUpdate = false;
    let existingProject = null;

    // Check if project_uuid is provided and exists (not empty string)
    if (project_uuid && project_uuid.trim() !== "") {
      const checkQuery = "SELECT project_uuid, project_id FROM project_fact WHERE project_uuid = $1";
      const checkResult = await pool.query(checkQuery, [project_uuid]);
      
      if (checkResult.rows.length > 0) {
        isUpdate = true;
        existingProject = checkResult.rows[0];
      }
    }

    let result;

    if (isUpdate) {
      // UPDATE existing project
      console.log(`🔄 [PROJECT SERVICE] Upserting (UPDATE) project: ${project_uuid}`);
      
      const updateQuery = `
        UPDATE project_fact
        SET
          project_name = COALESCE($1, project_name),
          title = COALESCE($2, title),
          legal_entity = COALESCE($3, legal_entity),
          project_manager_uuid = COALESCE($4, project_manager_uuid),
          project_manager_name = COALESCE($5, project_manager_name),
          finance_manager_uuid = COALESCE($6, finance_manager_uuid),
          finance_manager_name = COALESCE($7, finance_manager_name),
          status = COALESCE($8, status),
          start_date = COALESCE($9, start_date),
          end_date = COALESCE($10, end_date),
          remarks = COALESCE($11, remarks),
          billing_company_uuid = COALESCE($12, billing_company_uuid),
          billing_company_name = COALESCE($13, billing_company_name),
          estimated_days = COALESCE($14, estimated_days),
          actual_days = COALESCE($15, actual_days),
          budget = COALESCE($16, budget),
          actual_cost = COALESCE($17, actual_cost),
          client_uuid = COALESCE($18, client_uuid),
          client_name = COALESCE($19, client_name),
          google_drive_folder_id = COALESCE($20, google_drive_folder_id),
          google_calendar_id = COALESCE($21, google_calendar_id),
          google_chat_space_id = COALESCE($22, google_chat_space_id),
          tags = COALESCE($23, tags),
          metadata = COALESCE($24, metadata),
          modified_by_uuid = $25,
          modified_by_name = $26
        WHERE project_uuid = $27
        RETURNING *
      `;

      const updateValues = [
        project_name,
        title,
        legal_entity,
        project_manager_uuid,
        project_manager_name,
        finance_manager_uuid,
        finance_manager_name,
        status,
        start_date,
        end_date,
        remarks,
        billing_company_uuid,
        billing_company_name,
        estimated_days,
        actual_days,
        budget,
        actual_cost,
        client_uuid,
        client_name,
        google_drive_folder_id,
        google_calendar_id,
        google_chat_space_id,
        tags,
        metadata,
        user_uuid,
        user_name,
        project_uuid,
      ];

      result = await pool.query(updateQuery, updateValues);
      console.log(`✅ [PROJECT SERVICE] Updated project: ${result.rows[0].project_name}`);

    } else {
      // CREATE new project
      console.log(`🆕 [PROJECT SERVICE] Upserting (CREATE) new project: ${project_name}`);
      
      // Generate project ID
      const project_id = await generateProjectId();

      const createQuery = `
        INSERT INTO project_fact (
          project_id,
          project_name,
          title,
          legal_entity,
          project_manager_uuid,
          project_manager_name,
          finance_manager_uuid,
          finance_manager_name,
          status,
          start_date,
          end_date,
          remarks,
          billing_company_uuid,
          billing_company_name,
          estimated_days,
          actual_days,
          budget,
          actual_cost,
          client_uuid,
          client_name,
          google_drive_folder_id,
          google_calendar_id,
          google_chat_space_id,
          tags,
          metadata,
          created_by_uuid,
          created_by_name,
          modified_by_uuid,
          modified_by_name
        )
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20, $21, $22, $23, $24, $25, $26, $27, $28, $29)
        RETURNING *
      `;

      const createValues = [
        project_id,
        project_name,
        title,
        legal_entity,
        project_manager_uuid,
        project_manager_name,
        finance_manager_uuid,
        finance_manager_name,
        status,
        start_date,
        end_date,
        remarks,
        billing_company_uuid,
        billing_company_name,
        estimated_days,
        actual_days,
        budget,
        actual_cost,
        client_uuid,
        client_name,
        google_drive_folder_id,
        google_calendar_id,
        google_chat_space_id,
        tags,
        metadata,
        user_uuid,
        user_name,
        user_uuid,
        user_name,
      ];

      result = await pool.query(createQuery, createValues);
      console.log(`✅ [PROJECT SERVICE] Created project: ${project_name} (${project_id})`);
    }

    res.status(isUpdate ? 200 : 201).json(
      createApiResponse(
        true,
        isUpdate ? "Project updated successfully" : "Project created successfully",
        result.rows,
        1,
        1
      )
    );
  } catch (error) {
    console.error("❌ [PROJECT SERVICE] Upsert project error:", error);
    res.status(500).json(
      createApiResponse(false, "Internal server error", null)
    );
  }
});

// Delete project (soft delete - set status to INACTIVE)
app.delete("/api/v1/project/delete-project", async (req, res) => {
  try {
    const { project_uuid } = req.query;

    const user_uuid = req.headers["auth-user-uuid"] || req.headers["x-user-id"];
    const user_name = req.headers["auth-user-name"] || "System";

    if (!project_uuid) {
      return res.status(400).json(
        createApiResponse(false, "Project UUID is required", null)
      );
    }

    const query = `
      UPDATE project_fact
      SET
        status = 'INACTIVE',
        modified_by_uuid = $1,
        modified_by_name = $2
      WHERE project_uuid = $3
      RETURNING project_name
    `;

    const result = await pool.query(query, [user_uuid, user_name, project_uuid]);

    if (result.rows.length === 0) {
      return res.status(404).json(
        createApiResponse(false, "Project not found", null)
      );
    }

    console.log(`✅ [PROJECT SERVICE] Deleted (inactivated) project: ${result.rows[0].project_name}`);

    res.json(
      createApiResponse(
        true,
        "Project deleted successfully",
        null,
        0,
        0
      )
    );
  } catch (error) {
    console.error("❌ [PROJECT SERVICE] Delete project error:", error);
    res.status(500).json(
      createApiResponse(false, "Internal server error", null)
    );
  }
});

// Start server
app.listen(PORT, () => {
  console.log(`🚀 [PROJECT SERVICE] Server running on port ${PORT}`);
  console.log(`🔗 [PROJECT SERVICE] Health check: http://localhost:${PORT}/health`);
  console.log(`📊 [PROJECT SERVICE] Database connected: ${process.env.DATABASE_URL ? "Yes" : "No"}`);
});

// Graceful shutdown
process.on("SIGINT", async () => {
  console.log("\n🛑 [PROJECT SERVICE] Shutting down gracefully...");
  await pool.end();
  process.exit(0);
});
