const express = require("express");
const { getPool } = require("../../config/pgPool");
const { createApiResponse, createApiError } = require("../../utils/apiResponse");

const router = express.Router();

router.get("/health", (req, res) => {
  res.json({
    success: true,
    message: "Security service is running",
    timestamp: new Date().toISOString(),
  });
});

router.get("/get-user-roles", async (req, res) => {
  try {
    console.log("📋 [SECURITY SERVICE] Get user roles request received");

    const pool = getPool();
    const query = `
      SELECT 
        role_id,
        role_uuid,
        role_name,
        role_value,
        role_group,
        status,
        created_by_uuid,
        created_by_name,
        modified_by_uuid,
        modified_by_name,
        create_ts,
        insert_ts
      FROM user_roles
      ORDER BY role_id DESC
    `;

    const result = await pool.query(query);

    console.log(`📊 [SECURITY SERVICE] Found ${result.rows.length} user roles`);

    res.json(createApiResponse(true, result.rows));
  } catch (error) {
    console.error("❌ [SECURITY SERVICE] Error fetching user roles:", error);
    res
      .status(500)
      .json(createApiError("INTERNAL_ERROR", "Internal server error"));
  }
});

router.get("/get-role-group", async (req, res) => {
  try {
    console.log("📋 [SECURITY SERVICE] Get role groups request received");
    console.log("📋 [SECURITY SERVICE] Query params:", req.query);

    const pool = getPool();
    const pageNo = parseInt(req.query.pageNo) || 1;
    const itemPerPage = parseInt(req.query.itemPerPage) || 100;
    const offset = (pageNo - 1) * itemPerPage;

    const query = `
      SELECT 
        role_group_id,
        role_group_unique_id,
        role_group_uuid,
        role_group,
        status,
        created_by_uuid,
        create_ts,
        insert_ts
      FROM latest_role_group
      ORDER BY role_group_unique_id DESC
      LIMIT $1 OFFSET $2
    `;

    const result = await pool.query(query, [itemPerPage, offset]);

    const countQuery = "SELECT COUNT(*) as total FROM latest_role_group";
    const countResult = await pool.query(countQuery);
    const totalRecords = parseInt(countResult.rows[0].total);

    console.log(
      `📊 [SECURITY SERVICE] Found ${
        result.rows.length
      } role groups (page ${pageNo} of ${Math.ceil(
        totalRecords / itemPerPage
      )})`
    );

    const response = {
      success: true,
      data: result.rows,
      pagination: {
        pageNo,
        itemPerPage,
        totalRecords,
        totalPages: Math.ceil(totalRecords / itemPerPage),
      },
    };

    res.json(response);
  } catch (error) {
    console.error("❌ [SECURITY SERVICE] Error fetching role groups:", error);
    res
      .status(500)
      .json(createApiError("INTERNAL_ERROR", "Internal server error"));
  }
});

router.post("/upsert-roles", async (req, res) => {
  try {
    console.log("📝 [SECURITY SERVICE] Upsert roles request received");
    console.log("📝 [SECURITY SERVICE] Request body:", req.body);

    const pool = getPool();
    const {
      role_uuid,
      role_name,
      role_value,
      role_group,
      status = "ACTIVE",
      created_by_uuid,
      created_by_name,
      modified_by_uuid,
      modified_by_name,
    } = req.body;

    const checkQuery = "SELECT role_uuid FROM user_roles WHERE role_uuid = $1";
    const checkResult = await pool.query(checkQuery, [role_uuid]);

    let result;
    if (checkResult.rows.length > 0) {
      const updateQuery = `
        UPDATE user_roles SET
          role_name = $2,
          role_value = $3,
          role_group = $4,
          status = $5,
          modified_by_uuid = $6,
          modified_by_name = $7,
          insert_ts = NOW()
        WHERE role_uuid = $1
        RETURNING *
      `;
      result = await pool.query(updateQuery, [
        role_uuid,
        role_name,
        role_value,
        role_group,
        status,
        modified_by_uuid,
        modified_by_name,
      ]);
      console.log("✅ [SECURITY SERVICE] Role updated successfully");
    } else {
      const insertQuery = `
        INSERT INTO user_roles (
          role_uuid, role_name, role_value, role_group, status,
          created_by_uuid, created_by_name, create_ts, insert_ts
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, NOW(), NOW())
        RETURNING *
      `;
      result = await pool.query(insertQuery, [
        role_uuid,
        role_name,
        role_value,
        role_group,
        status,
        created_by_uuid,
        created_by_name,
      ]);
      console.log("✅ [SECURITY SERVICE] Role created successfully");
    }

    res.json(createApiResponse(true, result.rows[0]));
  } catch (error) {
    console.error("❌ [SECURITY SERVICE] Error upserting role:", error);
    res
      .status(500)
      .json(createApiError("INTERNAL_ERROR", "Internal server error"));
  }
});

router.post("/upsert-role-group", async (req, res) => {
  try {
    console.log("📝 [SECURITY SERVICE] Upsert role group request received");
    console.log("📝 [SECURITY SERVICE] Request body:", req.body);

    const pool = getPool();
    const {
      role_group_uuid,
      role_group,
      status = "ACTIVE",
      created_by_uuid,
    } = req.body;

    const checkQuery =
      "SELECT role_group_uuid FROM latest_role_group WHERE role_group_uuid = $1";
    const checkResult = await pool.query(checkQuery, [role_group_uuid]);

    let result;
    if (checkResult.rows.length > 0) {
      const updateQuery = `
        UPDATE latest_role_group SET
          role_group = $2,
          status = $3,
          insert_ts = NOW()
        WHERE role_group_uuid = $1
        RETURNING *
      `;
      result = await pool.query(updateQuery, [
        role_group_uuid,
        role_group,
        status,
      ]);
      console.log("✅ [SECURITY SERVICE] Role group updated successfully");
    } else {
      const insertQuery = `
        INSERT INTO latest_role_group (
          role_group_uuid, role_group, status, created_by_uuid, create_ts, insert_ts
        ) VALUES ($1, $2, $3, $4, NOW(), NOW())
        RETURNING *
      `;
      result = await pool.query(insertQuery, [
        role_group_uuid,
        role_group,
        status,
        created_by_uuid,
      ]);
      console.log("✅ [SECURITY SERVICE] Role group created successfully");
    }

    res.json(createApiResponse(true, result.rows[0]));
  } catch (error) {
    console.error("❌ [SECURITY SERVICE] Error upserting role group:", error);
    res
      .status(500)
      .json(createApiError("INTERNAL_ERROR", "Internal server error"));
  }
});

router.get("/get-role-module-content-access-permission", async (req, res) => {
  try {
    console.log(
      "📋 [SECURITY SERVICE] Get role module content access permission request received"
    );
    console.log("📋 [SECURITY SERVICE] Query params:", req.query);

    const pool = getPool();
    const { role_uuid } = req.query;

    if (!role_uuid) {
      return res
        .status(400)
        .json(createApiError("BAD_REQUEST", "role_uuid is required"));
    }

    const roleQuery = `
      SELECT 
        role_name,
        role_group,
        status
      FROM user_roles
      WHERE role_uuid = $1
    `;

    const roleResult = await pool.query(roleQuery, [role_uuid]);

    if (roleResult.rows.length === 0) {
      return res
        .status(404)
        .json(createApiError("NOT_FOUND", "Role not found"));
    }

    const role = roleResult.rows[0];

    const moduleQuery = `
      SELECT 
        role_module_uuid,
        module_uuid,
        module_name,
        submodule_name,
        table_name,
        map_column_user_uuid,
        column_relation_options,
        role_uuid,
        show_module,
        view_access,
        edit_access,
        send_sms,
        send_mail,
        send_whatsapp,
        send_call,
        filter_values,
        status
      FROM module_security
      WHERE role_uuid = $1
      ORDER BY module_name, submodule_name
    `;

    const moduleResult = await pool.query(moduleQuery, [role_uuid]);

    console.log(
      `📊 [SECURITY SERVICE] Found ${moduleResult.rows.length} module permissions for role ${role.role_name}`
    );

    const response = {
      message: "Record Access Permission",
      data: {
        role_name: role.role_name,
        role_group: role.role_group,
        status: role.status,
        data: moduleResult.rows.map((row) => ({
          role_module_uuid: row.role_module_uuid,
          module_uuid: row.module_uuid,
          module_name: row.module_name,
          submodule_name: row.submodule_name,
          table_name: row.table_name,
          map_column_user_uuid: row.map_column_user_uuid || [
            "created_by_uuid",
            "modified_by_uuid",
          ],
          column_relation_options: row.column_relation_options || [
            {
              api: "/user/get-user",
              field: "email",
              value: "user_uuid",
              column_key: "user_uuid",
              column_label: "User",
            },
            {
              api: "/user/get-branch",
              field: "branch_name",
              value: "branch_uuid",
              column_key: "branch_uuid",
              column_label: "Branch",
            },
          ],
          role_uuid: row.role_uuid,
          show_module: row.show_module,
          view_access: row.view_access,
          edit_access: row.edit_access,
          send_sms: row.send_sms,
          send_mail: row.send_mail,
          send_whatsapp: row.send_whatsapp,
          send_call: row.send_call,
          filter_values: row.filter_values || {},
          status: row.status,
        })),
      },
    };

    res.json(response);
  } catch (error) {
    console.error(
      "❌ [SECURITY SERVICE] Error fetching role module content access permission:",
      error
    );
    res
      .status(500)
      .json(createApiError("INTERNAL_ERROR", "Internal server error"));
  }
});

router.post("/upsert-role-module-content-access-permission", async (req, res) => {
  try {
    console.log("📝 [SECURITY SERVICE] Upsert RMCAP request received");
    console.log(`📝 [SECURITY SERVICE] Processing ${Array.isArray(req.body) ? req.body.length : 0} module permissions`);

    const pool = getPool();
    const permissions = Array.isArray(req.body) ? req.body : [req.body];

    if (permissions.length === 0) {
      return res
        .status(400)
        .json(createApiError("BAD_REQUEST", "No permissions provided"));
    }

    const results = [];
    const skipped = [];

    for (let i = 0; i < permissions.length; i++) {
      const permission = permissions[i];
      const {
        role_module_uuid,
        module_uuid,
        module_name,
        module_key,
        submodule_name,
        table_name,
        map_column_user_uuid,
        column_relation_options,
        role_uuid,
        role_name,
        role_id,
        show_module = 0,
        view_access = 0,
        edit_access = 0,
        send_sms = 0,
        send_mail = 0,
        send_whatsapp = 0,
        send_call = 0,
        filter_values = {},
        status = "ACTIVE",
      } = permission;

      if (!role_uuid || !module_uuid) {
        console.warn(`⚠️ [SECURITY SERVICE] Skipping permission ${i} - missing role_uuid or module_uuid`);
        skipped.push({
          index: i,
          module_name: module_name || "Unknown",
          reason: "Missing role_uuid or module_uuid"
        });
        continue;
      }

      const checkQuery = `
        SELECT role_module_uuid 
        FROM module_security 
        WHERE role_uuid = $1 AND module_uuid = $2 AND submodule_name = $3
      `;
      const checkResult = await pool.query(checkQuery, [
        role_uuid,
        module_uuid,
        submodule_name || "",
      ]);

      let result;
      if (checkResult.rows.length > 0) {
        const updateQuery = `
          UPDATE module_security SET
            module_name = $4,
            module_key = $5,
            table_name = $6,
            map_column_user_uuid = $7,
            column_relation_options = $8,
            show_module = $9,
            view_access = $10,
            edit_access = $11,
            send_sms = $12,
            send_mail = $13,
            send_whatsapp = $14,
            send_call = $15,
            filter_values = $16,
            status = $17,
            insert_ts = NOW()
          WHERE role_uuid = $1 AND module_uuid = $2 AND submodule_name = $3
          RETURNING *
        `;
        result = await pool.query(updateQuery, [
          role_uuid,
          module_uuid,
          submodule_name || "",
          module_name,
          module_key,
          table_name,
          map_column_user_uuid || ["created_by_uuid", "modified_by_uuid"],
          column_relation_options || [],
          show_module,
          view_access,
          edit_access,
          send_sms,
          send_mail,
          send_whatsapp,
          send_call,
          filter_values || {},
          status,
        ]);
      } else {
        const insertQuery = `
          INSERT INTO module_security (
            role_module_uuid, module_uuid, module_name, module_key, submodule_name,
            table_name, map_column_user_uuid, column_relation_options,
            role_uuid, show_module, view_access, edit_access,
            send_sms, send_mail, send_whatsapp, send_call,
            filter_values, status, create_ts, insert_ts
          ) VALUES (
            gen_random_uuid()::text, $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, NOW(), NOW()
          )
          RETURNING *
        `;
        result = await pool.query(insertQuery, [
          module_uuid,
          module_name,
          module_key,
          submodule_name || "",
          table_name,
          map_column_user_uuid || ["created_by_uuid", "modified_by_uuid"],
          column_relation_options || [],
          role_uuid,
          show_module,
          view_access,
          edit_access,
          send_sms,
          send_mail,
          send_whatsapp,
          send_call,
          filter_values || {},
          status,
        ]);
      }

      results.push(result.rows[0]);
    }

    console.log(`✅ [SECURITY SERVICE] Successfully processed ${results.length} module permissions`);

    if (skipped.length > 0) {
      console.warn(`⚠️ [SECURITY SERVICE] Skipped ${skipped.length} permissions`, skipped);
    }

    if (skipped.length > 0 && results.length === 0) {
      return res
        .status(400)
        .json(createApiError("BAD_REQUEST", `All permissions skipped. Missing required identifiers for ${skipped.length} items`, skipped));
    }

    res.json(createApiResponse(true, {
      message: "Module permissions saved successfully",
      count: results.length,
      skipped: skipped.length,
      skipped_details: skipped.length > 0 ? skipped : undefined,
      data: results,
    }));
  } catch (error) {
    console.error("❌ [SECURITY SERVICE] Error upserting RMCAP:", error);
    res
      .status(500)
      .json(createApiError("INTERNAL_ERROR", "Internal server error"));
  }
});

module.exports = router;
