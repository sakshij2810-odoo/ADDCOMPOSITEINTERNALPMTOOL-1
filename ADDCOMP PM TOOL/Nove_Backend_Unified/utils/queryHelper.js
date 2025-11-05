const { getPool } = require('../config/pgPool');

/**
 * Query helper module for pg Pool
 * Provides standardized database access patterns with parameterization and error handling
 */

/**
 * Execute a parameterized query
 * @param {string} sql - SQL query with $1, $2, etc placeholders
 * @param {Array} params - Array of parameters
 * @returns {Promise<Object>} Query result with rows array
 */
async function query(sql, params = []) {
  const pool = getPool();
  try {
    const result = await pool.query(sql, params);
    return result;
  } catch (error) {
    console.error('❌ Database query error:', error.message);
    console.error('   SQL:', sql);
    console.error('   Params:', params);
    throw error;
  }
}

/**
 * Find one record by column value
 * @param {string} table - Table name
 * @param {string} column - Column name
 * @param {any} value - Value to match
 * @param {Array<string>} selectColumns - Columns to select (default: *)
 * @returns {Promise<Object|null>} First matching row or null
 */
async function findOne(table, column, value, selectColumns = ['*']) {
  const columns = selectColumns.join(', ');
  const result = await query(
    `SELECT ${columns} FROM ${table} WHERE ${column} = $1 LIMIT 1`,
    [value]
  );
  return result.rows[0] || null;
}

/**
 * Find many records with optional where clause
 * @param {string} table - Table name
 * @param {Object} where - Where conditions {column: value, ...}
 * @param {Array<string>} selectColumns - Columns to select
 * @returns {Promise<Array>} Array of matching rows
 */
async function findMany(table, where = {}, selectColumns = ['*']) {
  const columns = selectColumns.join(', ');
  const whereKeys = Object.keys(where);
  
  if (whereKeys.length === 0) {
    const result = await query(`SELECT ${columns} FROM ${table}`);
    return result.rows;
  }
  
  const whereClauses = whereKeys.map((key, idx) => `${key} = $${idx + 1}`);
  const whereClause = whereClauses.join(' AND ');
  const params = whereKeys.map(key => where[key]);
  
  const result = await query(
    `SELECT ${columns} FROM ${table} WHERE ${whereClause}`,
    params
  );
  return result.rows;
}

/**
 * Insert a record
 * @param {string} table - Table name
 * @param {Object} data - Data to insert {column: value, ...}
 * @param {Array<string>} returningColumns - Columns to return
 * @returns {Promise<Object>} Inserted row
 */
async function insert(table, data, returningColumns = ['*']) {
  const keys = Object.keys(data);
  const values = keys.map(key => data[key]);
  const placeholders = keys.map((_, idx) => `$${idx + 1}`);
  const returning = returningColumns.join(', ');
  
  const result = await query(
    `INSERT INTO ${table} (${keys.join(', ')}) 
     VALUES (${placeholders.join(', ')}) 
     RETURNING ${returning}`,
    values
  );
  return result.rows[0];
}

/**
 * Update records
 * @param {string} table - Table name
 * @param {Object} data - Data to update {column: value, ...}
 * @param {Object} where - Where conditions {column: value, ...}
 * @param {Array<string>} returningColumns - Columns to return
 * @returns {Promise<Array>} Updated rows
 */
async function update(table, data, where, returningColumns = ['*']) {
  const dataKeys = Object.keys(data);
  const whereKeys = Object.keys(where);
  
  const setClauses = dataKeys.map((key, idx) => `${key} = $${idx + 1}`);
  const whereClauses = whereKeys.map((key, idx) => `${key} = $${dataKeys.length + idx + 1}`);
  
  const params = [...dataKeys.map(key => data[key]), ...whereKeys.map(key => where[key])];
  const returning = returningColumns.join(', ');
  
  const result = await query(
    `UPDATE ${table} 
     SET ${setClauses.join(', ')} 
     WHERE ${whereClauses.join(' AND ')} 
     RETURNING ${returning}`,
    params
  );
  return result.rows;
}

/**
 * Delete records
 * @param {string} table - Table name
 * @param {Object} where - Where conditions {column: value, ...}
 * @returns {Promise<number>} Number of deleted rows
 */
async function deleteRecords(table, where) {
  const whereKeys = Object.keys(where);
  const whereClauses = whereKeys.map((key, idx) => `${key} = $${idx + 1}`);
  const params = whereKeys.map(key => where[key]);
  
  const result = await query(
    `DELETE FROM ${table} WHERE ${whereClauses.join(' AND ')}`,
    params
  );
  return result.rowCount;
}

/**
 * Execute a transaction
 * @param {Function} callback - Async function that receives client
 * @returns {Promise<any>} Result of callback
 */
async function transaction(callback) {
  const pool = getPool();
  const client = await pool.connect();
  
  try {
    await client.query('BEGIN');
    const result = await callback(client);
    await client.query('COMMIT');
    return result;
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('❌ Transaction rolled back:', error.message);
    throw error;
  } finally {
    client.release();
  }
}

module.exports = {
  query,
  findOne,
  findMany,
  insert,
  update,
  deleteRecords,
  transaction,
};
