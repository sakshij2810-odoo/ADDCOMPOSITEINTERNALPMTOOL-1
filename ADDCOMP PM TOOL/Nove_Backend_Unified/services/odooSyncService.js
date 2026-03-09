const { getPool } = require("../config/pgPool");
const OdooClient = require("../utils/odooClient");

const ODOO_PROJECT_FIELDS = [
  "id",
  "name",
  "description",
  "date_start",
  "date",
  "active",
  "user_id",
  "create_uid",
  "stage_id",
];

const ODOO_TASK_FIELDS = [
  "id",
  "name",
  "description",
  "project_id",
  "parent_id",
  "date_deadline",
  "date_assign",
  "user_ids",
  "stage_id",
  "priority",
  "create_uid",
  "active",
];

function extractName(field) {
  if (!field || field === false) return null;
  if (Array.isArray(field) && field.length >= 2) return field[1];
  return null;
}

function mapOdooStatus(lastStageId, active) {
  if (!active) return "archived";
  if (!lastStageId || lastStageId === false) return "active";
  const stageName = Array.isArray(lastStageId)
    ? (lastStageId[1] || "").toLowerCase()
    : "";
  if (
    ["done", "completed", "finished", "closed", "cancelled", "canceled"].some(
      (s) => stageName.includes(s),
    )
  ) {
    return "archived";
  }
  if (
    ["hold", "paused", "blocked", "waiting"].some((s) => stageName.includes(s))
  ) {
    return "on_hold";
  }
  return "active";
}

async function syncOdooProjectMembers(pool, projectDbId, projectManagerName, createdByName) {
  const namesToLookup = [projectManagerName, createdByName].filter(Boolean);
  if (!namesToLookup.length) return;

  for (const fullName of namesToLookup) {
    const userResult = await pool.query(
      `SELECT user_uuid FROM users WHERE full_name ILIKE $1 AND status = 'ACTIVE' LIMIT 1`,
      [fullName],
    );
    if (userResult.rows.length > 0) {
      const userUuid = userResult.rows[0].user_uuid;
      await pool.query(
        `INSERT INTO op_members (project_id, user_uuid) VALUES ($1, $2) ON CONFLICT (project_id, user_uuid) DO NOTHING`,
        [projectDbId, userUuid],
      );
      console.log(`  👤 Added member "${fullName}" to project #${projectDbId}`);
    }
  }
}

function truncate(str, max = 250) {
  if (!str) return str;
  return str.length > max ? str.substring(0, max) + '…' : str;
}

async function resolveOdooTaskStatus(pool, stageName) {
  if (!stageName) return null;
  const lower = stageName.toLowerCase();
  let mapped = stageName;
  if (["done", "completed", "finished", "closed", "cancelled", "canceled"].some(s => lower.includes(s))) {
    mapped = "Closed";
  } else if (["in progress", "in_progress", "doing", "ongoing"].some(s => lower.includes(s))) {
    mapped = "In Progress";
  } else if (["hold", "paused", "blocked", "waiting", "on hold"].some(s => lower.includes(s))) {
    mapped = "On Hold";
  } else if (["review", "testing"].some(s => lower.includes(s))) {
    mapped = "In Review";
  }
  const r = await pool.query(`SELECT id FROM op_statuses WHERE name ILIKE $1 LIMIT 1`, [mapped]);
  if (r.rows.length > 0) return r.rows[0].id;
  const fallback = await pool.query(`SELECT id FROM op_statuses WHERE is_default = true LIMIT 1`);
  return fallback.rows.length > 0 ? fallback.rows[0].id : null;
}

async function resolveOdooPriority(pool, priority) {
  const name = priority === "1" ? "Urgent" : "Normal";
  const r = await pool.query(`SELECT id FROM op_priorities WHERE name = $1 LIMIT 1`, [name]);
  return r.rows.length > 0 ? r.rows[0].id : null;
}

async function resolveOdooAssignee(pool, userIds) {
  if (!userIds || !Array.isArray(userIds) || userIds.length === 0) return null;
  return null;
}

async function syncOdooTasks(pool, client) {
  const odooProjectsResult = await pool.query(
    `SELECT id, odoo_id FROM op_projects WHERE odoo_id IS NOT NULL`
  );
  const odooProjects = odooProjectsResult.rows;
  if (odooProjects.length === 0) return { tasksFetched: 0, tasksCreated: 0, tasksUpdated: 0 };

  const typeResult = await pool.query(`SELECT id FROM op_types WHERE name = 'Task' LIMIT 1`);
  const taskTypeId = typeResult.rows.length > 0 ? typeResult.rows[0].id : null;

  const odooProjectIds = odooProjects.map(p => p.odoo_id);
  const projectIdMap = {};
  for (const p of odooProjects) projectIdMap[p.odoo_id] = p.id;

  console.log(`🔄 [ODOO SYNC] Fetching tasks for ${odooProjects.length} projects...`);

  const allTasks = await client.searchRead(
    "project.task",
    [["project_id", "in", odooProjectIds], ["active", "in", [true, false]]],
    ODOO_TASK_FIELDS,
    { limit: 2000 }
  );

  const tasksFetched = allTasks.length;
  let tasksCreated = 0;
  let tasksUpdated = 0;

  const topLevelTasks = allTasks.filter(t => !t.parent_id || t.parent_id === false);
  const subTasks = allTasks.filter(t => t.parent_id && t.parent_id !== false);

  console.log(`  📋 Top-level tasks: ${topLevelTasks.length}, Sub-tasks: ${subTasks.length}`);

  const odooTaskIdToWpUuid = {};

  for (const task of topLevelTasks) {
    const projectDbId = task.project_id && task.project_id !== false
      ? projectIdMap[Array.isArray(task.project_id) ? task.project_id[0] : task.project_id]
      : null;
    if (!projectDbId) continue;

    const subject = truncate(task.name || `Odoo Task ${task.id}`);
    const description = typeof task.description === "string"
      ? task.description.replace(/<[^>]*>/g, "").trim() || null
      : null;
    const startDate = task.date_assign && task.date_assign !== false
      ? task.date_assign.split(" ")[0]
      : null;
    const dueDate = task.date_deadline && task.date_deadline !== false ? task.date_deadline : null;
    const stageName = extractName(task.stage_id);
    const statusId = await resolveOdooTaskStatus(pool, stageName);
    const priorityId = await resolveOdooPriority(pool, task.priority || "0");
    const createdByName = truncate(extractName(task.create_uid) || null);

    const existing = await pool.query(
      `SELECT id, wp_uuid FROM op_work_packages WHERE odoo_task_id = $1`,
      [task.id]
    );

    if (existing.rows.length > 0) {
      const row = existing.rows[0];
      odooTaskIdToWpUuid[task.id] = row.wp_uuid;
      await pool.query(
        `UPDATE op_work_packages SET
           subject = $1, description = $2, start_date = $3, due_date = $4,
           status_id = $5, priority_id = $6, created_by_name = $7, update_ts = NOW()
         WHERE odoo_task_id = $8`,
        [subject, description, startDate, dueDate, statusId, priorityId, createdByName, task.id]
      );
      tasksUpdated++;
    } else {
      const insertResult = await pool.query(
        `INSERT INTO op_work_packages
           (project_id, type_id, status_id, priority_id, subject, description,
            start_date, due_date, created_by_name, odoo_task_id)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
         RETURNING id, wp_uuid`,
        [projectDbId, taskTypeId, statusId, priorityId, subject, description,
         startDate, dueDate, createdByName, task.id]
      );
      odooTaskIdToWpUuid[task.id] = insertResult.rows[0].wp_uuid;
      tasksCreated++;
      console.log(`  ✅ Task: "${subject}" (Odoo #${task.id})`);
    }
  }

  for (const task of subTasks) {
    const projectDbId = task.project_id && task.project_id !== false
      ? projectIdMap[Array.isArray(task.project_id) ? task.project_id[0] : task.project_id]
      : null;
    if (!projectDbId) continue;

    const parentOdooId = Array.isArray(task.parent_id) ? task.parent_id[0] : task.parent_id;
    const parentWpUuid = odooTaskIdToWpUuid[parentOdooId];
    if (!parentWpUuid) {
      console.log(`  ⚠️ Skipping sub-task "${task.name}" — parent Odoo task #${parentOdooId} not found in this sync`);
      continue;
    }

    const subject = truncate(task.name || `Odoo Sub-task ${task.id}`);
    const description = typeof task.description === "string"
      ? task.description.replace(/<[^>]*>/g, "").trim() || null
      : null;
    const startDate = task.date_assign && task.date_assign !== false
      ? task.date_assign.split(" ")[0]
      : null;
    const dueDate = task.date_deadline && task.date_deadline !== false ? task.date_deadline : null;
    const stageName = extractName(task.stage_id);
    const statusId = await resolveOdooTaskStatus(pool, stageName);
    const priorityId = await resolveOdooPriority(pool, task.priority || "0");
    const createdByName = truncate(extractName(task.create_uid) || null);

    const existing = await pool.query(
      `SELECT id FROM op_work_packages WHERE odoo_task_id = $1`,
      [task.id]
    );

    if (existing.rows.length > 0) {
      await pool.query(
        `UPDATE op_work_packages SET
           subject = $1, description = $2, start_date = $3, due_date = $4,
           status_id = $5, priority_id = $6, parent_task_uuid = $7, created_by_name = $8, update_ts = NOW()
         WHERE odoo_task_id = $9`,
        [subject, description, startDate, dueDate, statusId, priorityId, parentWpUuid, createdByName, task.id]
      );
      tasksUpdated++;
    } else {
      await pool.query(
        `INSERT INTO op_work_packages
           (project_id, type_id, status_id, priority_id, subject, description,
            start_date, due_date, parent_task_uuid, created_by_name, odoo_task_id)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)`,
        [projectDbId, taskTypeId, statusId, priorityId, subject, description,
         startDate, dueDate, parentWpUuid, createdByName, task.id]
      );
      tasksCreated++;
      console.log(`  ✅ Sub-task: "${subject}" under "${parentWpUuid.substring(0,8)}..." (Odoo #${task.id})`);
    }
  }

  console.log(`✅ [ODOO SYNC] Tasks done — fetched ${tasksFetched}, created ${tasksCreated}, updated ${tasksUpdated}`);
  return { tasksFetched, tasksCreated, tasksUpdated };
}

async function getConfig(pool) {
  const result = await pool.query(`SELECT * FROM odoo_sync_config LIMIT 1`);
  return result.rows[0] || null;
}

async function runSync(syncType = "manual") {
  const pool = getPool();
  const config = await getConfig(pool);

  if (!config) {
    throw new Error("Odoo connector is not configured yet.");
  }

  const logResult = await pool.query(
    `INSERT INTO odoo_sync_log (sync_type, status) VALUES ($1, 'running') RETURNING id`,
    [syncType],
  );
  const logId = logResult.rows[0].id;

  let projectsFetched = 0;
  let projectsCreated = 0;
  let projectsSkipped = 0;
  let projectsUpdated = 0;
  const details = [];

  try {
    const client = new OdooClient({
      url: config.odoo_url,
      db: config.odoo_db,
      email: config.odoo_email,
      apiKey: config.odoo_api_key,
    });

    await client.authenticate();
    console.log(`🔄 [ODOO SYNC] Authenticated as UID ${client.uid}`);

    const domain = [["active", "in", [true, false]]];
    if (config.last_synced_odoo_id > 0) {
      domain.push(["id", ">", config.last_synced_odoo_id]);
    }

    const odooProjects = await client.searchRead(
      "project.project",
      domain,
      ODOO_PROJECT_FIELDS,
    );

    projectsFetched = odooProjects.length;
    console.log(`🔄 [ODOO SYNC] Fetched ${projectsFetched} project(s) from Odoo`);
    console.log(`📦 [ODOO SYNC] Raw Odoo data (first project sample):`);
    if (odooProjects.length > 0) {
      console.log(JSON.stringify(odooProjects[0], null, 2));
    }
    console.log(`📦 [ODOO SYNC] All projects raw data:`);
    console.log(JSON.stringify(odooProjects, null, 2));

    let maxOdooId = config.last_synced_odoo_id || 0;

    for (const op of odooProjects) {
      if (op.id > maxOdooId) maxOdooId = op.id;

      const name = op.name || `Odoo Project ${op.id}`;
      const description =
        typeof op.description === "string"
          ? op.description.replace(/<[^>]*>/g, "").trim() || null
          : null;
      const startDate =
        op.date_start && op.date_start !== false ? op.date_start : null;
      const dueDate = op.date && op.date !== false ? op.date : null;
      const projectManagerName = extractName(op.user_id);
      const createdByName = extractName(op.create_uid) || "Odoo Import";
      const status = mapOdooStatus(op.stage_id, op.active !== false);

      const existing = await pool.query(
        `SELECT id FROM op_projects WHERE odoo_id = $1`,
        [op.id],
      );

      if (existing.rows.length > 0) {
        const projectDbId = existing.rows[0].id;
        await pool.query(
          `UPDATE op_projects SET
             name = $1,
             description = $2,
             start_date = $3,
             due_date = $4,
             status = $5,
             project_manager_name = $6,
             created_by_name = $7,
             update_ts = NOW()
           WHERE odoo_id = $8`,
          [
            name,
            description,
            startDate,
            dueDate,
            status,
            projectManagerName,
            createdByName,
            op.id,
          ],
        );
        await syncOdooProjectMembers(pool, projectDbId, projectManagerName, createdByName);
        projectsUpdated++;
        details.push({ odoo_id: op.id, name, description, startDate, dueDate, status, projectManagerName, createdByName, action: "updated" });
        console.log(`  🔄 Updated project: "${name}" | manager: ${projectManagerName} | start: ${startDate} | end: ${dueDate} | status: ${status} (Odoo ID: ${op.id})`);
        continue;
      }

      const identifier = await buildUniqueIdentifier(pool, name);

      const insertResult = await pool.query(
        `INSERT INTO op_projects 
           (name, identifier, description, start_date, due_date, status,
            project_manager_name, created_by_name, odoo_id)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
         RETURNING id`,
        [
          name,
          identifier,
          description,
          startDate,
          dueDate,
          status,
          projectManagerName,
          createdByName,
          op.id,
        ],
      );

      const newProjectDbId = insertResult.rows[0].id;
      await syncOdooProjectMembers(pool, newProjectDbId, projectManagerName, createdByName);
      projectsCreated++;
      details.push({ odoo_id: op.id, name, description, startDate, dueDate, status, projectManagerName, createdByName, action: "created" });
      console.log(`  ✅ Created project: "${name}" | manager: ${projectManagerName} | start: ${startDate} | end: ${dueDate} | status: ${status} (Odoo ID: ${op.id})`);
    }

    await pool.query(
      `UPDATE odoo_sync_config SET last_sync_at = NOW(), last_synced_odoo_id = $1, updated_at = NOW() WHERE id = $2`,
      [maxOdooId, config.id],
    );

    const taskStats = await syncOdooTasks(pool, client);

    await pool.query(
      `UPDATE odoo_sync_log SET 
         status = 'success', 
         projects_fetched = $1, 
         projects_created = $2, 
         projects_skipped = $3,
         tasks_fetched = $4,
         tasks_created = $5,
         tasks_updated = $6,
         details = $7,
         completed_at = NOW()
       WHERE id = $8`,
      [
        projectsFetched,
        projectsCreated,
        projectsSkipped,
        taskStats.tasksFetched,
        taskStats.tasksCreated,
        taskStats.tasksUpdated,
        JSON.stringify(details),
        logId,
      ],
    );

    console.log(
      `✅ [ODOO SYNC] Done — projects: created ${projectsCreated}, updated ${projectsUpdated} | tasks: created ${taskStats.tasksCreated}, updated ${taskStats.tasksUpdated}`,
    );
    return {
      projectsFetched,
      projectsCreated,
      projectsUpdated,
      projectsSkipped,
      tasksFetched: taskStats.tasksFetched,
      tasksCreated: taskStats.tasksCreated,
      tasksUpdated: taskStats.tasksUpdated,
      details,
    };
  } catch (err) {
    await pool.query(
      `UPDATE odoo_sync_log SET status = 'error', error_message = $1, completed_at = NOW() WHERE id = $2`,
      [err.message, logId],
    );
    console.error("❌ [ODOO SYNC] Error:", err.message);
    throw err;
  }
}

async function buildUniqueIdentifier(pool, name) {
  let base = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);

  if (!base) base = "project";

  let identifier = base;
  let counter = 1;

  while (true) {
    const check = await pool.query(
      `SELECT id FROM op_projects WHERE identifier = $1`,
      [identifier],
    );
    if (check.rows.length === 0) break;
    identifier = `${base}-${counter++}`;
  }
  return identifier;
}

async function testConnection(url, db, email, apiKey) {
  const client = new OdooClient({ url, db, email, apiKey });
  const uid = await client.authenticate();
  const version = await client.getServerVersion();
  return { uid, version };
}

module.exports = { runSync, testConnection, getConfig };
