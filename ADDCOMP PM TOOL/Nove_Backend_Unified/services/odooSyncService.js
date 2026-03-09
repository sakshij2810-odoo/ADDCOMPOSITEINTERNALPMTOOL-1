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

    await pool.query(
      `UPDATE odoo_sync_log SET 
         status = 'success', 
         projects_fetched = $1, 
         projects_created = $2, 
         projects_skipped = $3,
         details = $4,
         completed_at = NOW()
       WHERE id = $5`,
      [
        projectsFetched,
        projectsCreated,
        projectsSkipped,
        JSON.stringify(details),
        logId,
      ],
    );

    console.log(
      `✅ [ODOO SYNC] Done — created ${projectsCreated}, updated ${projectsUpdated}, skipped ${projectsSkipped}`,
    );
    return {
      projectsFetched,
      projectsCreated,
      projectsUpdated,
      projectsSkipped,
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
