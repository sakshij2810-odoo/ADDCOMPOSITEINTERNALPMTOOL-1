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
    
    const schemaSQL = await fs.readFile(schemaPath, 'utf-8');
    console.log('✅ [OPENPROJECT] Schema SQL loaded');
    
    await pool.query(schemaSQL);
    console.log('✅ [OPENPROJECT] Schema created successfully');
    
    const seedSQL = await fs.readFile(seedPath, 'utf-8');
    console.log('✅ [OPENPROJECT] Seed SQL loaded');
    
    await pool.query(seedSQL);
    console.log('✅ [OPENPROJECT] Seed data loaded successfully');
    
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
