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

    // Generate new UUID if not provided (for new roles)
    const finalRoleUuid = role_uuid || require('crypto').randomUUID();
    // Generate role_value from role_name if not provided (lowercase, snake_case)
    const finalRoleValue = role_value || role_name.toLowerCase().replace(/\s+/g, '_');
    console.log("📝 [SECURITY SERVICE] Final role_uuid:", finalRoleUuid);
    console.log("📝 [SECURITY SERVICE] Final role_value:", finalRoleValue);

    const checkQuery = "SELECT role_uuid FROM user_roles WHERE role_uuid = $1";
    const checkResult = await pool.query(checkQuery, [finalRoleUuid]);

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
        finalRoleUuid,
        role_name,
        finalRoleValue,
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
        finalRoleUuid,
        role_name,
        finalRoleValue,
        role_group,
        status,
        created_by_uuid,
        created_by_name,
      ]);
      console.log("✅ [SECURITY SERVICE] Role created successfully with UUID:", finalRoleUuid);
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

const DEFAULT_MODULES = [
  { module_name: 'COMPANY INFORMATION', submodule_name: 'COMPANY INFORMATION', table_name: 'LATEST_COMPANY_INFORMATION', module_key: 'COMPANY_INFORMATION' },
  { module_name: 'Data Management', submodule_name: 'Branch', table_name: 'LATEST_BRANCH', module_key: 'BRANCH' },
  { module_name: 'Data Management', submodule_name: 'Zone', table_name: 'ZONE', module_key: 'ZONE' },
  { module_name: 'Users', submodule_name: 'Users', table_name: 'LATEST_USER', module_key: 'USERS' },
  { module_name: 'Users', submodule_name: 'Change Role', table_name: 'CHANGE_ROLE', module_key: 'USERS_CHANGE_ROLE' },
  { module_name: 'Security', submodule_name: 'Security', table_name: 'ROLE_MODULE', module_key: 'SECURITY' },
  { module_name: 'Security', submodule_name: 'Role Group', table_name: 'LATEST_ROLE_GROUP', module_key: 'ROLE_GROUP' },
  { module_name: 'Tasks', submodule_name: 'Taskboard', table_name: 'LATEST_TASKS', module_key: 'TASKBOARD' },
  { module_name: 'CUSTOMER', submodule_name: 'CUSTOMER', table_name: 'LATEST_CUSTOMER_PR', module_key: 'CUSTOMERS' },
  { module_name: 'CUSTOMER', submodule_name: 'Services', table_name: 'LATEST_CUSTOMER_SERVICE', module_key: 'CUSTOMER_SERVICES' },
  { module_name: 'CUSTOMER', submodule_name: 'Invoice and Payment', table_name: 'LATEST_CUSTOMER_INVOICE', module_key: 'CUSTOMER_INVOICE_AND_PAYMENT' },
  { module_name: 'Service', submodule_name: 'Service', table_name: 'LATEST_SERVICES', module_key: 'SERVICE' },
  { module_name: 'CONVERSATION', submodule_name: 'Conversation', table_name: 'LATEST_CONVERSATION', module_key: 'CONVERSATION' },
  { module_name: 'CONVERSATION', submodule_name: 'Chat Messages', table_name: 'LATEST_MESSAGES', module_key: 'CHAT_MESSAGES' },
  { module_name: 'Settings', submodule_name: 'Template', table_name: 'LATEST_TEMPLATES', module_key: 'SETTING_TEMPLATE' },
  { module_name: 'Settings', submodule_name: 'Workflow', table_name: 'LATEST_CUSTOMER_AUTOMATION', module_key: 'SETTING_CUSTOMER_AUTOMATION' },
  { module_name: 'Calendar', submodule_name: 'Calendar', table_name: 'LATEST_CALENDAR', module_key: 'CALENDAR' },
  { module_name: 'Files', submodule_name: 'Files', table_name: 'LATEST_FILES', module_key: 'FILES' },
  { module_name: 'Documents', submodule_name: 'Documents', table_name: 'LATEST_DOCUMENTS', module_key: 'DOCUMENTS' },
  { module_name: 'Notifications', submodule_name: 'Notifications', table_name: 'LATEST_NOTIFICATIONS', module_key: 'NOTIFICATIONS' },
  { module_name: 'OpenProject', submodule_name: 'Projects', table_name: 'OP_PROJECTS', module_key: 'OPENPROJECT_PROJECTS' },
  { module_name: 'OpenProject', submodule_name: 'Work Packages', table_name: 'OP_WORK_PACKAGES', module_key: 'OPENPROJECT_WORK_PACKAGES' },
  { module_name: 'OpenProject', submodule_name: 'Gantt Charts', table_name: 'OP_WORK_PACKAGES', module_key: 'OPENPROJECT_GANTT' },
  { module_name: 'OpenProject', submodule_name: 'Main Table', table_name: 'OP_WORK_PACKAGES', module_key: 'OPENPROJECT_MAIN_TABLE' },
  { module_name: 'OpenProject', submodule_name: 'Team Planner', table_name: 'OP_WORK_PACKAGES', module_key: 'OPENPROJECT_TEAM_PLANNER' },
  { module_name: 'OpenProject', submodule_name: 'Boards', table_name: 'OP_BOARDS', module_key: 'OPENPROJECT_BOARDS' },
  { module_name: 'OpenProject', submodule_name: 'Time & Costs', table_name: 'OP_TIME_ENTRIES', module_key: 'OPENPROJECT_TIME_COSTS' },
  { module_name: 'OpenProject', submodule_name: 'Members', table_name: 'OP_MEMBERS', module_key: 'OPENPROJECT_MEMBERS' },
  { module_name: 'OpenProject', submodule_name: 'Activity', table_name: 'OP_ACTIVITIES', module_key: 'OPENPROJECT_ACTIVITY' },
  { module_name: 'Meetings', submodule_name: 'Meetings', table_name: 'LATEST_MEETINGS', module_key: 'MEETINGS' },
  { module_name: 'Dashboard', submodule_name: 'Projects Dashboard', table_name: 'DASHBOARD_PROJECTS', module_key: 'DASHBOARD_PROJECTS' },
  { module_name: 'Dashboard', submodule_name: 'Workpackages Dashboard', table_name: 'DASHBOARD_WORKPACKAGES', module_key: 'DASHBOARD_WORKPACKAGES' },
  { module_name: 'My Time Tracking', submodule_name: 'Time Tracking', table_name: 'OP_TIME_ENTRIES', module_key: 'MY_TIME_TRACKING' },
];

function normalizeModuleKey(moduleName, submoduleName) {
  return `${moduleName.toLowerCase()}|${submoduleName.toLowerCase()}`;
}

function generateUUID() {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
    var r = Math.random() * 16 | 0, v = c === 'x' ? r : (r & 0x3 | 0x8);
    return v.toString(16);
  });
}

router.get("/get-role-module-content-access-permission", async (req, res) => {
  try {
    console.log(
      "📋 [SECURITY SERVICE] Get role module content access permission request received"
    );
    console.log("📋 [SECURITY SERVICE] Query params:", req.query);

    const pool = getPool();
    const { role_uuid } = req.query;

    if (!role_uuid) {
      console.log("📋 [SECURITY SERVICE] No role_uuid provided, returning default module structure for new role");
      const defaultModules = DEFAULT_MODULES.map(mod => ({
        role_module_uuid: null,
        module_uuid: generateUUID(),
        module_name: mod.module_name,
        submodule_name: mod.submodule_name,
        table_name: mod.table_name,
        module_key: mod.module_key,
        map_column_user_uuid: ["created_by_uuid", "modified_by_uuid"],
        column_relation_options: [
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
        role_uuid: null,
        show_module: 0,
        view_access: 0,
        edit_access: 0,
        send_sms: 0,
        send_mail: 0,
        send_whatsapp: 0,
        send_call: 0,
        filter_values: {},
        status: "ACTIVE",
      }));

      console.log(`📊 [SECURITY SERVICE] Returning ${defaultModules.length} default modules for new role creation`);
      const responseData = {
        role_name: null,
        role_group: null,
        status: "ACTIVE",
        data: defaultModules,
      };
      return res.json(createApiResponse(true, responseData));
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
        module_key,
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

    const existingModules = moduleResult.rows.map((row) => ({
      role_module_uuid: row.role_module_uuid,
      module_uuid: row.module_uuid,
      module_name: row.module_name,
      submodule_name: row.submodule_name,
      table_name: row.table_name,
      module_key: row.module_key,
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
    }));

    const existingKeys = new Set(existingModules.map(m => normalizeModuleKey(m.module_name, m.submodule_name)));
    const missingModules = DEFAULT_MODULES
      .filter(mod => !existingKeys.has(normalizeModuleKey(mod.module_name, mod.submodule_name)))
      .map(mod => ({
        role_module_uuid: null,
        module_uuid: generateUUID(),
        module_name: mod.module_name,
        submodule_name: mod.submodule_name,
        table_name: mod.table_name,
        module_key: mod.module_key,
        map_column_user_uuid: ["created_by_uuid", "modified_by_uuid"],
        column_relation_options: [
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
        role_uuid: role_uuid,
        show_module: 0,
        view_access: 0,
        edit_access: 0,
        send_sms: 0,
        send_mail: 0,
        send_whatsapp: 0,
        send_call: 0,
        filter_values: {},
        status: "ACTIVE",
      }));

    const allModules = [...existingModules, ...missingModules];

    if (missingModules.length > 0) {
      console.log(`📊 [SECURITY SERVICE] Added ${missingModules.length} missing modules to role permissions`);
    }

    const responseData = {
      role_name: role.role_name,
      role_group: role.role_group,
      status: role.status,
      data: allModules,
    };

    res.json(createApiResponse(true, responseData));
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
          JSON.stringify(map_column_user_uuid || ["created_by_uuid", "modified_by_uuid"]),
          JSON.stringify(column_relation_options || []),
          show_module,
          view_access,
          edit_access,
          send_sms,
          send_mail,
          send_whatsapp,
          send_call,
          JSON.stringify(filter_values || {}),
          status,
        ]);
      } else {
        const insertQuery = `
          INSERT INTO module_security (
            role_module_unique_id, role_module_uuid, module_uuid, module_name, module_key, submodule_name,
            table_name, map_column_user_uuid, column_relation_options,
            role_uuid, show_module, view_access, edit_access,
            send_sms, send_mail, send_whatsapp, send_call,
            filter_values, status, create_ts, insert_ts
          ) VALUES (
            COALESCE((SELECT MAX(role_module_unique_id) FROM module_security), 0) + 1,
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
          JSON.stringify(map_column_user_uuid || ["created_by_uuid", "modified_by_uuid"]),
          JSON.stringify(column_relation_options || []),
          role_uuid,
          show_module,
          view_access,
          edit_access,
          send_sms,
          send_mail,
          send_whatsapp,
          send_call,
          JSON.stringify(filter_values || {}),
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
