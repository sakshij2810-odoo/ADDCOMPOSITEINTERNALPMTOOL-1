const { getPool } = require('../../config/pgPool');
const fs = require('fs').promises;
const path = require('path');

async function initializeOpenProjectDatabase() {
  const pool = getPool();
  
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.log('🔧 [OPENPROJECT] Initializing Database Schema');
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  
  try {
    const schemaPath = path.join(__dirname, '../../db/openproject_schema.sql');
    const seedPath = path.join(__dirname, '../../db/openproject_seed.sql');
    const availabilitySchemaPath = path.join(__dirname, '../../db/availability_schema.sql');
    
    const schemaSQL = await fs.readFile(schemaPath, 'utf-8');
    console.log('✅ [OPENPROJECT] Schema SQL loaded');
    
    await pool.query(schemaSQL);
    console.log('✅ [OPENPROJECT] Schema created successfully');
    
    const seedSQL = await fs.readFile(seedPath, 'utf-8');
    console.log('✅ [OPENPROJECT] Seed SQL loaded');
    
    await pool.query(seedSQL);
    console.log('✅ [OPENPROJECT] Seed data loaded successfully');

    try {
      const availabilitySQL = await fs.readFile(availabilitySchemaPath, 'utf-8');
      console.log('✅ [AVAILABILITY] Schema SQL loaded');
      await pool.query(availabilitySQL);
      console.log('✅ [AVAILABILITY] Schema created successfully');
    } catch (availErr) {
      if (availErr.code === 'ENOENT') {
        console.log('ℹ️  [AVAILABILITY] Schema file not found, skipping');
      } else if (availErr.message && availErr.message.includes('already exists')) {
        console.log('ℹ️  [AVAILABILITY] Schema already initialized');
      } else {
        console.error('⚠️  [AVAILABILITY] Schema initialization warning:', availErr.message);
      }
    }

    try {
      const clientPortalSchemaPath = path.join(__dirname, '../../db/client_portal_schema.sql');
      const clientPortalSQL = await fs.readFile(clientPortalSchemaPath, 'utf-8');
      console.log('✅ [CLIENT PORTAL] Schema SQL loaded');
      await pool.query(clientPortalSQL);
      console.log('✅ [CLIENT PORTAL] Schema created successfully');
    } catch (clientErr) {
      if (clientErr.code === 'ENOENT') {
        console.log('ℹ️  [CLIENT PORTAL] Schema file not found, skipping');
      } else if (clientErr.message && clientErr.message.includes('already exists')) {
        console.log('ℹ️  [CLIENT PORTAL] Schema already initialized');
      } else {
        console.error('⚠️  [CLIENT PORTAL] Schema initialization warning:', clientErr.message);
      }
    }

    try {
      const odooSchemaPath = path.join(__dirname, '../../db/odoo_sync_schema.sql');
      const odooSQL = await fs.readFile(odooSchemaPath, 'utf-8');
      console.log('✅ [ODOO SYNC] Schema SQL loaded');
      await pool.query(odooSQL);
      console.log('✅ [ODOO SYNC] Schema created successfully');
    } catch (odooErr) {
      if (odooErr.code === 'ENOENT') {
        console.log('ℹ️  [ODOO SYNC] Schema file not found, skipping');
      } else {
        console.error('⚠️  [ODOO SYNC] Schema initialization warning:', odooErr.message);
      }
    }
    
    const result = await pool.query(`
      SELECT 
        (SELECT COUNT(*) FROM op_projects) as projects,
        (SELECT COUNT(*) FROM op_types) as types,
        (SELECT COUNT(*) FROM op_statuses) as statuses,
        (SELECT COUNT(*) FROM op_priorities) as priorities,
        (SELECT COUNT(*) FROM op_roles) as roles
    `);
    
    console.log('✅ [OPENPROJECT] Database initialized with:');
    console.log(`   - Projects: ${result.rows[0].projects}`);
    console.log(`   - Types: ${result.rows[0].types}`);
    console.log(`   - Statuses: ${result.rows[0].statuses}`);
    console.log(`   - Priorities: ${result.rows[0].priorities}`);
    console.log(`   - Roles: ${result.rows[0].roles}`);
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    
  } catch (error) {
    if (error.message && error.message.includes('already exists')) {
      console.log('ℹ️  [OPENPROJECT] Database already initialized');
      console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    } else {
      console.error('❌ [OPENPROJECT] Database initialization failed:', error.message);
      console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    }
  }
}

module.exports = { initializeOpenProjectDatabase };
