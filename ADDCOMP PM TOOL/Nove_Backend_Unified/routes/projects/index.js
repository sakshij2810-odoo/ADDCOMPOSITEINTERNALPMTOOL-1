const express = require("express");
const { getPool } = require("../../config/pgPool");
const { createApiResponse } = require("../../utils/apiResponse");

const router = express.Router();

const createProjectApiResponse = (success, message, data = null, totalRecords = 0, currentRecords = 0) => {
  return {
    success,
    message,
    data,
    totalRecords,
    currentRecords,
    timestamp: new Date().toISOString(),
  };
};

const generateProjectId = async (pool) => {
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
    
    const checkResult = await pool.query(
      "SELECT project_id FROM project_fact WHERE project_id = $1",
      [newProjectId]
    );
    
    if (checkResult.rows.length === 0) {
      return newProjectId;
    }
    
    attempts++;
  }
  
  const timestamp = Date.now().toString().slice(-5);
  return `${prefix}-${timestamp}`;
};

router.get("/health", (req, res) => {
  res.json(
    createProjectApiResponse(true, "Service healthy", {
      service: "project-service",
      status: "healthy",
    })
  );
});

router.get("/get-projects", async (req, res) => {
  try {
    const pool = getPool();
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

    const countQuery = `
      SELECT COUNT(*) as total
      FROM project_fact p
      ${whereClause}
    `;
    const countResult = await pool.query(countQuery, params);
    const totalRecords = parseInt(countResult.rows[0].total);

    const query = `
      SELECT 
        p.project_fact_id, p.project_uuid, p.project_id, p.project_name, p.title,
        p.legal_entity, p.project_manager_uuid, p.project_manager_name,
        p.finance_manager_uuid, p.finance_manager_name, p.status, p.start_date,
        p.end_date, p.remarks, p.billing_company_uuid, p.billing_company_name,
        p.created_by_uuid, p.created_by_name, p.modified_by_uuid, p.modified_by_name,
        p.create_ts, p.insert_ts, p.estimated_days, p.actual_days, p.budget,
        p.actual_cost, p.client_uuid, p.client_name, p.google_drive_folder_id,
        p.google_calendar_id, p.google_chat_space_id, p.tags, p.metadata,
        p.create_ts::text as "rowId"
      FROM project_fact p
      ${whereClause}
      ORDER BY p.create_ts DESC
      LIMIT $${paramCount} OFFSET $${paramCount + 1}
    `;

    params.push(parseInt(itemPerPage), parseInt(offset));
    const result = await pool.query(query, params);

    console.log(`📋 [PROJECT] Retrieved ${result.rows.length} projects`);

    res.json(
      createProjectApiResponse(
        true,
        "Projects retrieved successfully",
        result.rows,
        totalRecords,
        result.rows.length
      )
    );
  } catch (error) {
    console.error("❌ [PROJECT] Get projects error:", error);
    res.status(500).json(
      createProjectApiResponse(false, "Internal server error", null)
    );
  }
});

router.get("/get-project", async (req, res) => {
  try {
    const pool = getPool();
    const { project_uuid } = req.query;

    if (!project_uuid) {
      return res.status(400).json(
        createProjectApiResponse(false, "Project UUID is required", null)
      );
    }

    const query = `
      SELECT 
        p.project_fact_id, p.project_uuid, p.project_id, p.project_name, p.title,
        p.legal_entity, p.project_manager_uuid, p.project_manager_name,
        p.finance_manager_uuid, p.finance_manager_name, p.status, p.start_date,
        p.end_date, p.remarks, p.billing_company_uuid, p.billing_company_name,
        p.created_by_uuid, p.created_by_name, p.modified_by_uuid, p.modified_by_name,
        p.create_ts, p.insert_ts, p.estimated_days, p.actual_days, p.budget,
        p.actual_cost, p.client_uuid, p.client_name, p.google_drive_folder_id,
        p.google_calendar_id, p.google_chat_space_id, p.tags, p.metadata,
        p.create_ts::text as "rowId"
      FROM project_fact p
      WHERE p.project_uuid = $1
    `;

    const result = await pool.query(query, [project_uuid]);

    if (result.rows.length === 0) {
      return res.status(404).json(
        createProjectApiResponse(false, "Project not found", null)
      );
    }

    console.log(`📋 [PROJECT] Retrieved project: ${result.rows[0].project_name}`);

    res.json(
      createProjectApiResponse(
        true,
        "Project retrieved successfully",
        result.rows,
        1,
        1
      )
    );
  } catch (error) {
    console.error("❌ [PROJECT] Get project error:", error);
    res.status(500).json(
      createProjectApiResponse(false, "Internal server error", null)
    );
  }
});

router.post("/create-project", async (req, res) => {
  try {
    const pool = getPool();
    const {
      project_name, title, legal_entity, project_manager_uuid, project_manager_name,
      finance_manager_uuid, finance_manager_name, status = "ACTIVE", start_date,
      end_date, remarks, billing_company_uuid, billing_company_name, estimated_days,
      actual_days, budget, actual_cost, client_uuid, client_name,
      google_drive_folder_id, google_calendar_id, google_chat_space_id, tags, metadata,
    } = req.body;

    const user_uuid = req.headers["auth-user-uuid"] || req.headers["x-user-id"];
    const user_name = req.headers["auth-user-name"] || "System";

    if (!project_name) {
      return res.status(400).json(
        createProjectApiResponse(false, "Project name is required", null)
      );
    }

    const project_id = await generateProjectId(pool);

    const query = `
      INSERT INTO project_fact (
        project_id, project_name, title, legal_entity, project_manager_uuid,
        project_manager_name, finance_manager_uuid, finance_manager_name, status,
        start_date, end_date, remarks, billing_company_uuid, billing_company_name,
        estimated_days, actual_days, budget, actual_cost, client_uuid, client_name,
        google_drive_folder_id, google_calendar_id, google_chat_space_id, tags,
        metadata, created_by_uuid, created_by_name, modified_by_uuid, modified_by_name
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20, $21, $22, $23, $24, $25, $26, $27, $28, $29)
      RETURNING *
    `;

    const values = [
      project_id, project_name, title, legal_entity, project_manager_uuid,
      project_manager_name, finance_manager_uuid, finance_manager_name, status,
      start_date, end_date, remarks, billing_company_uuid, billing_company_name,
      estimated_days, actual_days, budget, actual_cost, client_uuid, client_name,
      google_drive_folder_id, google_calendar_id, google_chat_space_id, tags,
      metadata, user_uuid, user_name, user_uuid, user_name,
    ];

    const result = await pool.query(query, values);

    console.log(`✅ [PROJECT] Created project: ${project_name} (${project_id})`);

    res.status(201).json(
      createProjectApiResponse(
        true,
        "Project created successfully",
        result.rows,
        1,
        1
      )
    );
  } catch (error) {
    console.error("❌ [PROJECT] Create project error:", error);
    res.status(500).json(
      createProjectApiResponse(false, "Internal server error", null)
    );
  }
});

router.put("/update-project", async (req, res) => {
  try {
    const pool = getPool();
    const {
      project_uuid, project_name, title, legal_entity, project_manager_uuid,
      project_manager_name, finance_manager_uuid, finance_manager_name, status,
      start_date, end_date, remarks, billing_company_uuid, billing_company_name,
      estimated_days, actual_days, budget, actual_cost, client_uuid, client_name,
      google_drive_folder_id, google_calendar_id, google_chat_space_id, tags, metadata,
    } = req.body;

    const user_uuid = req.headers["auth-user-uuid"] || req.headers["x-user-id"];
    const user_name = req.headers["auth-user-name"] || "System";

    if (!project_uuid) {
      return res.status(400).json(
        createProjectApiResponse(false, "Project UUID is required", null)
      );
    }

    const checkQuery = "SELECT project_uuid FROM project_fact WHERE project_uuid = $1";
    const checkResult = await pool.query(checkQuery, [project_uuid]);

    if (checkResult.rows.length === 0) {
      return res.status(404).json(
        createProjectApiResponse(false, "Project not found", null)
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
      project_name, title, legal_entity, project_manager_uuid, project_manager_name,
      finance_manager_uuid, finance_manager_name, status, start_date, end_date,
      remarks, billing_company_uuid, billing_company_name, estimated_days,
      actual_days, budget, actual_cost, client_uuid, client_name,
      google_drive_folder_id, google_calendar_id, google_chat_space_id, tags,
      metadata, user_uuid, user_name, project_uuid,
    ];

    const result = await pool.query(query, values);

    console.log(`✅ [PROJECT] Updated project: ${result.rows[0].project_name}`);

    res.json(
      createProjectApiResponse(
        true,
        "Project updated successfully",
        result.rows,
        1,
        1
      )
    );
  } catch (error) {
    console.error("❌ [PROJECT] Update project error:", error);
    res.status(500).json(
      createProjectApiResponse(false, "Internal server error", null)
    );
  }
});

router.post("/upsert-project", async (req, res) => {
  try {
    const pool = getPool();
    const {
      project_uuid, project_name, title, legal_entity, project_manager_uuid,
      project_manager_name, finance_manager_uuid, finance_manager_name,
      status = "ACTIVE", start_date, end_date, remarks, billing_company_uuid,
      billing_company_name, estimated_days, actual_days, budget, actual_cost,
      client_uuid, client_name, google_drive_folder_id, google_calendar_id,
      google_chat_space_id, tags, metadata,
    } = req.body;

    const user_uuid = req.headers["auth-user-uuid"] || req.headers["x-user-id"];
    const user_name = req.headers["auth-user-name"] || "System";

    if (!project_name) {
      return res.status(400).json(
        createProjectApiResponse(false, "Project name is required", null)
      );
    }

    let isUpdate = false;

    if (project_uuid && project_uuid.trim() !== "") {
      const checkQuery = "SELECT project_uuid FROM project_fact WHERE project_uuid = $1";
      const checkResult = await pool.query(checkQuery, [project_uuid]);
      
      if (checkResult.rows.length > 0) {
        isUpdate = true;
      }
    }

    let result;

    if (isUpdate) {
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
        project_name, title, legal_entity, project_manager_uuid, project_manager_name,
        finance_manager_uuid, finance_manager_name, status, start_date, end_date,
        remarks, billing_company_uuid, billing_company_name, estimated_days,
        actual_days, budget, actual_cost, client_uuid, client_name,
        google_drive_folder_id, google_calendar_id, google_chat_space_id, tags,
        metadata, user_uuid, user_name, project_uuid,
      ];

      result = await pool.query(updateQuery, updateValues);
    } else {
      const project_id = await generateProjectId(pool);

      const createQuery = `
        INSERT INTO project_fact (
          project_id, project_name, title, legal_entity, project_manager_uuid,
          project_manager_name, finance_manager_uuid, finance_manager_name, status,
          start_date, end_date, remarks, billing_company_uuid, billing_company_name,
          estimated_days, actual_days, budget, actual_cost, client_uuid, client_name,
          google_drive_folder_id, google_calendar_id, google_chat_space_id, tags,
          metadata, created_by_uuid, created_by_name, modified_by_uuid, modified_by_name
        )
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20, $21, $22, $23, $24, $25, $26, $27, $28, $29)
        RETURNING *
      `;

      const createValues = [
        project_id, project_name, title, legal_entity, project_manager_uuid,
        project_manager_name, finance_manager_uuid, finance_manager_name, status,
        start_date, end_date, remarks, billing_company_uuid, billing_company_name,
        estimated_days, actual_days, budget, actual_cost, client_uuid, client_name,
        google_drive_folder_id, google_calendar_id, google_chat_space_id, tags,
        metadata, user_uuid, user_name, user_uuid, user_name,
      ];

      result = await pool.query(createQuery, createValues);
    }

    res.status(isUpdate ? 200 : 201).json(
      createProjectApiResponse(
        true,
        isUpdate ? "Project updated successfully" : "Project created successfully",
        result.rows,
        1,
        1
      )
    );
  } catch (error) {
    console.error("❌ [PROJECT] Upsert project error:", error);
    res.status(500).json(
      createProjectApiResponse(false, "Internal server error", null)
    );
  }
});

router.delete("/delete-project", async (req, res) => {
  try {
    const pool = getPool();
    const { project_uuid } = req.query;

    const user_uuid = req.headers["auth-user-uuid"] || req.headers["x-user-id"];
    const user_name = req.headers["auth-user-name"] || "System";

    if (!project_uuid) {
      return res.status(400).json(
        createProjectApiResponse(false, "Project UUID is required", null)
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
        createProjectApiResponse(false, "Project not found", null)
      );
    }

    console.log(`✅ [PROJECT] Deleted (inactivated) project: ${result.rows[0].project_name}`);

    res.json(
      createProjectApiResponse(
        true,
        "Project deleted successfully",
        null,
        0,
        0
      )
    );
  } catch (error) {
    console.error("❌ [PROJECT] Delete project error:", error);
    res.status(500).json(
      createProjectApiResponse(false, "Internal server error", null)
    );
  }
});

module.exports = router;
