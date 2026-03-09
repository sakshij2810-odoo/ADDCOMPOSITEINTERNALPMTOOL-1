const { getPool } = require('../config/pgPool');
const OdooClient = require('../utils/odooClient');

const ODOO_PROJECT_FIELDS = [
  'id', 'name', 'description', 'date_start', 'date',
  'active', 'tag_ids', 'user_id', 'partner_id',
];

async function getConfig(pool) {
  const result = await pool.query(`SELECT * FROM odoo_sync_config LIMIT 1`);
  return result.rows[0] || null;
}

async function runSync(syncType = 'manual') {
  const pool = getPool();
  const config = await getConfig(pool);

  if (!config) {
    throw new Error('Odoo connector is not configured yet.');
  }

  const logResult = await pool.query(
    `INSERT INTO odoo_sync_log (sync_type, status) VALUES ($1, 'running') RETURNING id`,
    [syncType]
  );
  const logId = logResult.rows[0].id;

  let projectsFetched = 0;
  let projectsCreated = 0;
  let projectsSkipped = 0;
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

    const domain = [['active', '=', true]];
    if (config.last_synced_odoo_id > 0) {
      domain.push(['id', '>', config.last_synced_odoo_id]);
    }

    const odooProjects = await client.searchRead(
      'project.project',
      domain,
      ODOO_PROJECT_FIELDS
    );

    projectsFetched = odooProjects.length;
    console.log(`🔄 [ODOO SYNC] Fetched ${projectsFetched} project(s) from Odoo`);

    let maxOdooId = config.last_synced_odoo_id || 0;

    for (const op of odooProjects) {
      if (op.id > maxOdooId) maxOdooId = op.id;

      const existing = await pool.query(
        `SELECT id FROM op_projects WHERE odoo_id = $1`,
        [op.id]
      );

      if (existing.rows.length > 0) {
        projectsSkipped++;
        details.push({ odoo_id: op.id, name: op.name, action: 'skipped', reason: 'already exists' });
        continue;
      }

      const name = op.name || `Odoo Project ${op.id}`;
      const description = typeof op.description === 'string' ? op.description.replace(/<[^>]*>/g, '') : null;
      const startDate = op.date_start && op.date_start !== false ? op.date_start : null;
      const dueDate = op.date && op.date !== false ? op.date : null;

      const identifier = await buildUniqueIdentifier(pool, name);

      await pool.query(
        `INSERT INTO op_projects 
           (name, identifier, description, start_date, due_date, status, odoo_id, created_by_name)
         VALUES ($1, $2, $3, $4, $5, 'active', $6, 'Odoo Import')`,
        [name, identifier, description, startDate, dueDate, op.id]
      );

      projectsCreated++;
      details.push({ odoo_id: op.id, name, action: 'created' });
      console.log(`  ✅ Created project: "${name}" (Odoo ID: ${op.id})`);
    }

    await pool.query(
      `UPDATE odoo_sync_config SET last_sync_at = NOW(), last_synced_odoo_id = $1, updated_at = NOW() WHERE id = $2`,
      [maxOdooId, config.id]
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
      [projectsFetched, projectsCreated, projectsSkipped, JSON.stringify(details), logId]
    );

    console.log(`✅ [ODOO SYNC] Done — created ${projectsCreated}, skipped ${projectsSkipped}`);
    return { projectsFetched, projectsCreated, projectsSkipped, details };

  } catch (err) {
    await pool.query(
      `UPDATE odoo_sync_log SET status = 'error', error_message = $1, completed_at = NOW() WHERE id = $2`,
      [err.message, logId]
    );
    console.error('❌ [ODOO SYNC] Error:', err.message);
    throw err;
  }
}

async function buildUniqueIdentifier(pool, name) {
  let base = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);

  if (!base) base = 'project';

  let identifier = base;
  let counter = 1;

  while (true) {
    const check = await pool.query(
      `SELECT id FROM op_projects WHERE identifier = $1`,
      [identifier]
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
