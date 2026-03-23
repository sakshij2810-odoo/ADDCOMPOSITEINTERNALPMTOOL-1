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
  "state",
  "priority",
  "create_uid",
  "active",
  "create_date",
  "progress",
  "effective_hours",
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

// Maps Odoo state/stage names to NOVE op_statuses names.
// op_statuses contains: New, In Progress, On Hold, In Review, Testing, Resolved, Closed, Rejected, Reopened
function mapStateToStatusName(state, stageName) {
  const s = String(state || "").toLowerCase();
  const st = String(stageName || "").toLowerCase();
  // Closed/done states
  if (s === "1_done" || s === "done" || s === "03_approved" || s === "approved") return "Closed";
  if (["done", "completed", "finished", "closed", "complete", "waiting for next step"].some(x => st.includes(x))) return "Closed";
  // Rejected/cancelled states
  if (s === "1_canceled" || s === "cancelled" || s === "canceled") return "Rejected";
  if (st.includes("cancel")) return "Rejected";
  // On hold / blocked
  if (st.includes("stuck") || st.includes("blocked") || st.includes("on hold") || st === "hold") return "On Hold";
  // In review
  if (s === "02_changes_requested" || st.includes("review") || st.includes("qa") || st.includes("testing")) return "In Review";
  // In progress
  if (s === "01_in_progress" || s === "in_progress") return "In Progress";
  if (["working on", "doing", "ongoing", "development", "in dev", "in progress"].some(x => st.includes(x))) return "In Progress";
  if (st.includes("assigned")) return "In Progress";
  // New / unstarted
  if (s === "04_waiting_normal" || s === "waiting") return "New";
  if (st.includes("not assigned") || st === "to do" || st === "todo" || st.includes("backlog") || st.includes("new task") || st === "new") return "New";
  return "New";
}

async function resolveOdooTaskStatus(pool, state, stageName) {
  const statusName = mapStateToStatusName(state, stageName);
  const r = await pool.query(`SELECT id FROM op_statuses WHERE name ILIKE $1 LIMIT 1`, [statusName]);
  if (r.rows.length > 0) return r.rows[0].id;
  // Fallback to "New" which always exists
  const fallback = await pool.query(`SELECT id FROM op_statuses WHERE name = 'New' LIMIT 1`);
  return fallback.rows.length > 0 ? fallback.rows[0].id : null;
}

async function resolveOdooPriority(pool, priority) {
  const name = priority === "1" ? "Urgent" : "Normal";
  const r = await pool.query(`SELECT id FROM op_priorities WHERE name = $1 LIMIT 1`, [name]);
  return r.rows.length > 0 ? r.rows[0].id : null;
}

async function resolveOdooAssignee(pool, odooUserIds, odooUserNameMap) {
  if (!odooUserIds || !Array.isArray(odooUserIds) || odooUserIds.length === 0) return null;
  const firstId = odooUserIds[0];
  const fullName = odooUserNameMap[firstId];
  if (!fullName) return null;
  const r = await pool.query(
    `SELECT user_uuid FROM users WHERE full_name ILIKE $1 AND status = 'ACTIVE' LIMIT 1`,
    [fullName]
  );
  return r.rows.length > 0 ? r.rows[0].user_uuid : null;
}

// Returns the id of the "Odoo Tasks" work package group for a project,
// creating it if it doesn't exist yet.
async function getOrCreateOdooTasksGroup(pool, projectDbId) {
  const existing = await pool.query(
    `SELECT id FROM op_work_package_groups
     WHERE project_id = $1 AND name = 'Odoo Tasks' LIMIT 1`,
    [projectDbId]
  );
  if (existing.rows.length > 0) return existing.rows[0].id;
  const result = await pool.query(
    `INSERT INTO op_work_package_groups
       (project_id, name, description, status, created_by_name)
     VALUES ($1, 'Odoo Tasks', 'Automatically created by Odoo sync', 'open', 'Odoo Sync')
     RETURNING id`,
    [projectDbId]
  );
  console.log(`  📁 [ODOO SYNC] Created "Odoo Tasks" work package group for project ${projectDbId}`);
  return result.rows[0].id;
}

async function getOrCreateOrphanProject(pool) {
  const existing = await pool.query(
    `SELECT id FROM op_projects WHERE identifier = 'odoo-orphaned-tasks' LIMIT 1`
  );
  if (existing.rows.length > 0) return existing.rows[0].id;
  const result = await pool.query(
    `INSERT INTO op_projects
       (name, identifier, description, status, created_by_name)
     VALUES (
       'Orphaned Odoo Tasks',
       'odoo-orphaned-tasks',
       'Automatically created by Odoo sync. Holds tasks and sub-tasks that could not be linked to their original Odoo project or parent task.',
       'active',
       'Odoo Sync'
     )
     RETURNING id`
  );
  console.log(`  📦 [ODOO SYNC] Created "Orphaned Odoo Tasks" holding project`);
  return result.rows[0].id;
}

async function buildOdooUserNameMap(client, allUserIds) {
  if (!allUserIds || allUserIds.length === 0) return {};
  const uniqueIds = [...new Set(allUserIds)];
  try {
    const users = await client.searchRead("res.users", [["id", "in", uniqueIds]], ["id", "name"], { limit: 500 });
    const map = {};
    for (const u of users) map[u.id] = u.name;
    return map;
  } catch (e) {
    console.log(`  ⚠️ Could not fetch Odoo user names: ${e.message}`);
    return {};
  }
}

function extractTaskFields(task) {
  const subject = truncate(task.name || `Odoo Task ${task.id}`);
  const description = typeof task.description === "string"
    ? task.description.replace(/<[^>]*>/g, "").trim() || null
    : null;
  const startDate = task.date_assign && task.date_assign !== false
    ? String(task.date_assign).split(" ")[0]
    : null;
  const dueDate = task.date_deadline && task.date_deadline !== false ? task.date_deadline : null;
  const createdByName = truncate(extractName(task.create_uid) || null);
  const rawProgress = (task.progress != null && task.progress !== false) ? task.progress : 0;
  const doneRatio = Math.round(Number(rawProgress));
  const spentHours = (task.effective_hours != null && task.effective_hours !== false)
    ? Number(task.effective_hours) : 0;
  return { subject, description, startDate, dueDate, createdByName, doneRatio, spentHours };
}

function buildTaskResponseObj(task, { subject, description: rawDesc, startDate, dueDate, createdByName, doneRatio, spentHours }, stageName, assigneeName, action, orphanReason) {
  return {
    odoo_task_id: task.id,
    subject,
    description: rawDesc,
    odoo_project_id: Array.isArray(task.project_id) ? task.project_id[0] : (task.project_id || null),
    project_name: extractName(task.project_id),
    odoo_parent_task_id: task.parent_id && task.parent_id !== false
      ? (Array.isArray(task.parent_id) ? task.parent_id[0] : task.parent_id)
      : null,
    parent_task_name: task.parent_id && task.parent_id !== false
      ? extractName(task.parent_id)
      : null,
    start_date: startDate,
    due_date: dueDate,
    status: mapStateToStatusName(task.state, stageName),
    odoo_state: task.state || null,
    stage: stageName,
    priority: task.priority === "1" ? "Urgent" : "Normal",
    assignee: assigneeName,
    assignee_odoo_ids: Array.isArray(task.user_ids) ? task.user_ids : [],
    created_by: createdByName,
    progress: doneRatio,
    spent_hours: spentHours,
    active: task.active !== false,
    create_date: task.create_date || null,
    action,
    is_orphan: !!orphanReason,
    orphan_reason: orphanReason || null,
    sub_tasks: [],
  };
}

async function syncOdooTasks(pool, client) {
  const odooProjectsResult = await pool.query(
    `SELECT id, odoo_id FROM op_projects WHERE odoo_id IS NOT NULL`
  );
  const odooProjects = odooProjectsResult.rows;
  if (odooProjects.length === 0) {
    return { tasksFetched: 0, tasksCreated: 0, tasksUpdated: 0, tasksOrphaned: 0, projectTaskTree: {}, orphanedItems: [] };
  }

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
    { limit: 5000 }
  );

  const tasksFetched = allTasks.length;
  let tasksCreated = 0;
  let tasksUpdated = 0;

  const allUserIds = allTasks.flatMap(t => Array.isArray(t.user_ids) ? t.user_ids : []).filter(Boolean);
  const odooUserNameMap = await buildOdooUserNameMap(client, allUserIds);
  console.log(`  👤 Fetched ${Object.keys(odooUserNameMap).length} Odoo user names for assignee matching`);

  const topLevelTasks = allTasks.filter(t => !t.parent_id || t.parent_id === false);
  const subTasks = allTasks.filter(t => t.parent_id && t.parent_id !== false);
  console.log(`  📋 Top-level tasks: ${topLevelTasks.length}, Sub-tasks: ${subTasks.length}`);

  // Pre-create "Odoo Tasks" work package group for every project being synced
  const projectGroupIdMap = {};
  for (const p of odooProjects) {
    projectGroupIdMap[p.odoo_id] = await getOrCreateOdooTasksGroup(pool, p.id);
  }

  const odooTaskIdToWpUuid = {};
  const odooTaskIdToTaskObj = {};
  const projectTaskTree = {};
  const orphanedItems = [];
  let orphanProjectId = null;
  let tasksOrphaned = 0;

  for (const task of topLevelTasks) {
    const odooProjectId = task.project_id && task.project_id !== false
      ? (Array.isArray(task.project_id) ? task.project_id[0] : task.project_id)
      : null;
    let projectDbId = odooProjectId ? projectIdMap[odooProjectId] : null;

    let orphanReason = null;
    if (!projectDbId) {
      const odooProjectName = extractName(task.project_id) || `Odoo Project #${odooProjectId}`;
      orphanReason = `Orphaned: Odoo project "${odooProjectName}" has not been synced.`;
      if (!orphanProjectId) orphanProjectId = await getOrCreateOrphanProject(pool);
      projectDbId = orphanProjectId;
    }

    const fields = extractTaskFields(task);
    let description = fields.description;
    if (orphanReason) {
      description = description ? `${orphanReason}\n\n${description}` : orphanReason;
    }
    const stageName = extractName(task.stage_id);
    const statusId = await resolveOdooTaskStatus(pool, task.state, stageName);
    const priorityId = await resolveOdooPriority(pool, task.priority || "0");
    const assignedToUuid = await resolveOdooAssignee(pool, task.user_ids, odooUserNameMap);
    const assigneeName = Array.isArray(task.user_ids) && task.user_ids.length > 0
      ? (odooUserNameMap[task.user_ids[0]] || null)
      : null;

    const existing = await pool.query(
      `SELECT id, wp_uuid FROM op_work_packages WHERE odoo_task_id = $1`,
      [task.id]
    );

    // Get the work package group for this project (null for orphans)
    const groupId = odooProjectId ? (projectGroupIdMap[odooProjectId] || null) : null;

    let action;
    if (existing.rows.length > 0) {
      const row = existing.rows[0];
      odooTaskIdToWpUuid[task.id] = row.wp_uuid;
      await pool.query(
        `UPDATE op_work_packages SET
           subject = $1, description = $2, start_date = $3, due_date = $4,
           status_id = $5, priority_id = $6, created_by_name = $7,
           assigned_to_uuid = $8, done_ratio = $9, spent_hours = $10,
           work_package_group_id = COALESCE(work_package_group_id, $11),
           update_ts = NOW()
         WHERE odoo_task_id = $12`,
        [fields.subject, description, fields.startDate, fields.dueDate, statusId, priorityId, fields.createdByName,
         assignedToUuid, fields.doneRatio, fields.spentHours, groupId, task.id]
      );
      tasksUpdated++;
      action = "updated";
      if (orphanReason) tasksOrphaned++;
    } else {
      const insertResult = await pool.query(
        `INSERT INTO op_work_packages
           (project_id, type_id, status_id, priority_id, subject, description,
            start_date, due_date, created_by_name, assigned_to_uuid,
            done_ratio, spent_hours, odoo_task_id, work_package_group_id)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14)
         RETURNING id, wp_uuid`,
        [projectDbId, taskTypeId, statusId, priorityId, fields.subject, description,
         fields.startDate, fields.dueDate, fields.createdByName, assignedToUuid,
         fields.doneRatio, fields.spentHours, task.id, groupId]
      );
      odooTaskIdToWpUuid[task.id] = insertResult.rows[0].wp_uuid;
      tasksCreated++;
      action = "created";
      if (orphanReason) {
        tasksOrphaned++;
        console.log(`  📦 Orphaned task: "${fields.subject}" (Odoo #${task.id}) — ${orphanReason}`);
      }
    }

    const taskObj = buildTaskResponseObj(task, { ...fields, description }, stageName, assigneeName, action, orphanReason);
    odooTaskIdToTaskObj[task.id] = taskObj;

    if (orphanReason) {
      orphanedItems.push(taskObj);
    } else {
      if (!projectTaskTree[odooProjectId]) projectTaskTree[odooProjectId] = [];
      projectTaskTree[odooProjectId].push(taskObj);
    }
  }

  for (const task of subTasks) {
    const odooProjectId = task.project_id && task.project_id !== false
      ? (Array.isArray(task.project_id) ? task.project_id[0] : task.project_id)
      : null;
    let projectDbId = odooProjectId ? projectIdMap[odooProjectId] : null;

    const parentOdooId = Array.isArray(task.parent_id) ? task.parent_id[0] : task.parent_id;
    let parentWpUuid = odooTaskIdToWpUuid[parentOdooId];

    let orphanReason = null;
    if (!projectDbId) {
      const odooProjectName = extractName(task.project_id) || `Odoo Project #${odooProjectId}`;
      orphanReason = `Orphaned sub-task: Odoo project "${odooProjectName}" has not been synced. Original parent Odoo task #${parentOdooId}.`;
      if (!orphanProjectId) orphanProjectId = await getOrCreateOrphanProject(pool);
      projectDbId = orphanProjectId;
      parentWpUuid = null;
    } else if (!parentWpUuid) {
      const parentName = Array.isArray(task.parent_id) && task.parent_id[1] ? task.parent_id[1] : `#${parentOdooId}`;
      orphanReason = `Orphaned sub-task: parent task "${parentName}" (Odoo #${parentOdooId}) was not found in this sync batch.`;
      if (!orphanProjectId) orphanProjectId = await getOrCreateOrphanProject(pool);
      projectDbId = orphanProjectId;
      parentWpUuid = null;
    }

    const fields = extractTaskFields(task);
    let description = fields.description;
    if (orphanReason) {
      description = description ? `${orphanReason}\n\n${description}` : orphanReason;
    }
    const stageName = extractName(task.stage_id);
    const statusId = await resolveOdooTaskStatus(pool, task.state, stageName);
    const priorityId = await resolveOdooPriority(pool, task.priority || "0");
    const assignedToUuid = await resolveOdooAssignee(pool, task.user_ids, odooUserNameMap);
    const assigneeName = Array.isArray(task.user_ids) && task.user_ids.length > 0
      ? (odooUserNameMap[task.user_ids[0]] || null)
      : null;

    const existing = await pool.query(
      `SELECT id FROM op_work_packages WHERE odoo_task_id = $1`,
      [task.id]
    );

    let action;
    if (existing.rows.length > 0) {
      await pool.query(
        `UPDATE op_work_packages SET
           subject = $1, description = $2, start_date = $3, due_date = $4,
           status_id = $5, priority_id = $6, parent_task_uuid = $7,
           created_by_name = $8, assigned_to_uuid = $9,
           done_ratio = $10, spent_hours = $11, update_ts = NOW()
         WHERE odoo_task_id = $12`,
        [fields.subject, description, fields.startDate, fields.dueDate, statusId, priorityId, parentWpUuid,
         fields.createdByName, assignedToUuid, fields.doneRatio, fields.spentHours, task.id]
      );
      tasksUpdated++;
      action = "updated";
      if (orphanReason) tasksOrphaned++;
    } else {
      await pool.query(
        `INSERT INTO op_work_packages
           (project_id, type_id, status_id, priority_id, subject, description,
            start_date, due_date, parent_task_uuid, created_by_name,
            assigned_to_uuid, done_ratio, spent_hours, odoo_task_id)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14)`,
        [projectDbId, taskTypeId, statusId, priorityId, fields.subject, description,
         fields.startDate, fields.dueDate, parentWpUuid, fields.createdByName,
         assignedToUuid, fields.doneRatio, fields.spentHours, task.id]
      );
      tasksCreated++;
      action = "created";
      if (orphanReason) {
        tasksOrphaned++;
        console.log(`  📦 Orphaned sub-task: "${fields.subject}" (Odoo #${task.id}) — ${orphanReason}`);
      }
    }

    const subTaskObj = buildTaskResponseObj(task, { ...fields, description }, stageName, assigneeName, action, orphanReason);

    if (orphanReason) {
      orphanedItems.push(subTaskObj);
    } else {
      const parentTaskObj = odooTaskIdToTaskObj[parentOdooId];
      if (parentTaskObj) {
        parentTaskObj.sub_tasks.push(subTaskObj);
      } else if (odooProjectId && projectTaskTree[odooProjectId]) {
        projectTaskTree[odooProjectId].push(subTaskObj);
      }
    }
  }

  if (tasksOrphaned > 0) {
    console.log(`  ⚠️ [ODOO SYNC] ${tasksOrphaned} orphaned task(s) saved to "Orphaned Odoo Tasks" project`);
  }
  console.log(`✅ [ODOO SYNC] Tasks done — fetched ${tasksFetched}, created ${tasksCreated}, updated ${tasksUpdated}, orphaned ${tasksOrphaned}`);
  return { tasksFetched, tasksCreated, tasksUpdated, tasksOrphaned, projectTaskTree, orphanedItems };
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
         tasks_orphaned = $7,
         details = $8,
         completed_at = NOW()
       WHERE id = $9`,
      [
        projectsFetched,
        projectsCreated,
        projectsSkipped,
        taskStats.tasksFetched,
        taskStats.tasksCreated,
        taskStats.tasksUpdated,
        taskStats.tasksOrphaned,
        JSON.stringify(details),
        logId,
      ],
    );

    console.log(
      `✅ [ODOO SYNC] Done — projects: created ${projectsCreated}, updated ${projectsUpdated} | tasks: created ${taskStats.tasksCreated}, updated ${taskStats.tasksUpdated}, orphaned ${taskStats.tasksOrphaned}`,
    );

    const changedProjectMap = {};
    for (const proj of details) changedProjectMap[proj.odoo_id] = proj.action;

    const allOdooProjectsResult = await pool.query(
      `SELECT odoo_id, name, description, start_date, due_date, status, project_manager_name, created_by_name
       FROM op_projects WHERE odoo_id IS NOT NULL ORDER BY odoo_id`
    );

    const syncedProjects = allOdooProjectsResult.rows.map(proj => {
      const projTasks = taskStats.projectTaskTree[proj.odoo_id] || [];
      const subTaskCount = projTasks.reduce((sum, t) => sum + (t.sub_tasks ? t.sub_tasks.length : 0), 0);
      return {
        odoo_id: proj.odoo_id,
        name: proj.name,
        description: proj.description,
        start_date: proj.start_date,
        due_date: proj.due_date,
        status: proj.status,
        project_manager: proj.project_manager_name,
        created_by: proj.created_by_name,
        action: changedProjectMap[proj.odoo_id] || "unchanged",
        tasks_count: projTasks.length,
        sub_tasks_count: subTaskCount,
        tasks: projTasks,
      };
    });

    return {
      projectsFetched,
      projectsCreated,
      projectsUpdated,
      projectsSkipped,
      tasksFetched: taskStats.tasksFetched,
      tasksCreated: taskStats.tasksCreated,
      tasksUpdated: taskStats.tasksUpdated,
      tasksOrphaned: taskStats.tasksOrphaned,
      syncedData: {
        projects: syncedProjects,
        orphaned_tasks: taskStats.orphanedItems,
      },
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
