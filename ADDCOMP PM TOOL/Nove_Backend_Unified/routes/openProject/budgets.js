const express = require('express');
const router = express.Router();
const { getPool } = require('../../config/pgPool');
const { authenticateToken } = require('../../middleware/auth');
const { createApiResponse, createApiError, formatPaginatedResponse } = require('../../utils/apiResponse');

const formatDateForResponse = (date) => {
  if (!date) return null;
  if (date instanceof Date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }
  if (typeof date === 'string') {
    return date.split('T')[0];
  }
  return null;
};

router.get('/cost-types', authenticateToken, async (req, res) => {
  const pool = getPool();
  try {
    const result = await pool.query(`
      SELECT id, name, unit, unit_plural, is_default, created_at
      FROM op_cost_types
      WHERE deleted_at IS NULL
      ORDER BY name ASC
    `);
    res.json(createApiResponse(result.rows, 'Cost types fetched successfully'));
  } catch (error) {
    console.error('Error fetching cost types:', error);
    res.status(500).json(createApiError('Failed to fetch cost types', error.message));
  }
});

router.post('/cost-types', authenticateToken, async (req, res) => {
  const pool = getPool();
  const { name, unit, unit_plural, is_default = false, default_rate } = req.body;
  
  if (!name) {
    return res.status(400).json(createApiError('Cost type name is required'));
  }
  
  try {
    const result = await pool.query(`
      INSERT INTO op_cost_types (name, unit, unit_plural, is_default)
      VALUES ($1, $2, $3, $4)
      RETURNING *
    `, [name, unit || 'unit', unit_plural || 'units', is_default]);
    
    const costTypeId = result.rows[0].id;
    
    if (default_rate) {
      await pool.query(`
        INSERT INTO op_cost_rates (cost_type_id, rate, valid_from)
        VALUES ($1, $2, CURRENT_DATE)
      `, [costTypeId, default_rate]);
    }
    
    res.status(201).json(createApiResponse(result.rows[0], 'Cost type created successfully'));
  } catch (error) {
    console.error('Error creating cost type:', error);
    res.status(500).json(createApiError('Failed to create cost type', error.message));
  }
});

router.put('/cost-types/:id', authenticateToken, async (req, res) => {
  const pool = getPool();
  const { id } = req.params;
  const { name, unit, unit_plural, is_default } = req.body;
  
  try {
    const updates = [];
    const params = [];
    let paramIndex = 1;
    
    if (name !== undefined) {
      updates.push(`name = $${paramIndex}`);
      params.push(name);
      paramIndex++;
    }
    if (unit !== undefined) {
      updates.push(`unit = $${paramIndex}`);
      params.push(unit);
      paramIndex++;
    }
    if (unit_plural !== undefined) {
      updates.push(`unit_plural = $${paramIndex}`);
      params.push(unit_plural);
      paramIndex++;
    }
    if (is_default !== undefined) {
      updates.push(`is_default = $${paramIndex}`);
      params.push(is_default);
      paramIndex++;
    }
    
    if (updates.length === 0) {
      return res.status(400).json(createApiError('No fields to update'));
    }
    
    params.push(id);
    const result = await pool.query(`
      UPDATE op_cost_types
      SET ${updates.join(', ')}
      WHERE id = $${paramIndex} AND deleted_at IS NULL
      RETURNING *
    `, params);
    
    if (result.rows.length === 0) {
      return res.status(404).json(createApiError('Cost type not found'));
    }
    
    res.json(createApiResponse(result.rows[0], 'Cost type updated successfully'));
  } catch (error) {
    console.error('Error updating cost type:', error);
    res.status(500).json(createApiError('Failed to update cost type', error.message));
  }
});

router.delete('/cost-types/:id', authenticateToken, async (req, res) => {
  const pool = getPool();
  const { id } = req.params;
  
  try {
    const result = await pool.query(`
      UPDATE op_cost_types
      SET deleted_at = NOW()
      WHERE id = $1 AND deleted_at IS NULL
      RETURNING *
    `, [id]);
    
    if (result.rows.length === 0) {
      return res.status(404).json(createApiError('Cost type not found'));
    }
    
    res.json(createApiResponse(null, 'Cost type deleted successfully'));
  } catch (error) {
    console.error('Error deleting cost type:', error);
    res.status(500).json(createApiError('Failed to delete cost type', error.message));
  }
});

router.get('/cost-rates/:cost_type_id', authenticateToken, async (req, res) => {
  const pool = getPool();
  const { cost_type_id } = req.params;
  
  try {
    const result = await pool.query(`
      SELECT cr.*, ct.name as cost_type_name
      FROM op_cost_rates cr
      LEFT JOIN op_cost_types ct ON cr.cost_type_id = ct.id
      WHERE cr.cost_type_id = $1
      ORDER BY cr.valid_from DESC
    `, [cost_type_id]);
    
    res.json(createApiResponse(result.rows, 'Cost rates fetched successfully'));
  } catch (error) {
    console.error('Error fetching cost rates:', error);
    res.status(500).json(createApiError('Failed to fetch cost rates', error.message));
  }
});

router.post('/cost-rates', authenticateToken, async (req, res) => {
  const pool = getPool();
  const { cost_type_id, rate, valid_from } = req.body;
  
  if (!cost_type_id || rate === undefined) {
    return res.status(400).json(createApiError('Cost type ID and rate are required'));
  }
  
  try {
    const result = await pool.query(`
      INSERT INTO op_cost_rates (cost_type_id, rate, valid_from)
      VALUES ($1, $2, $3)
      RETURNING *
    `, [cost_type_id, rate, valid_from || new Date().toISOString().split('T')[0]]);
    
    res.status(201).json(createApiResponse(result.rows[0], 'Cost rate created successfully'));
  } catch (error) {
    console.error('Error creating cost rate:', error);
    res.status(500).json(createApiError('Failed to create cost rate', error.message));
  }
});

router.get('/cost-entries', authenticateToken, async (req, res) => {
  const pool = getPool();
  const user_uuid = req.user.user_uuid;
  const {
    project_uuid,
    work_package_id,
    wp_uuid,
    cost_type_id,
    user_uuid: filter_user_uuid,
    from_date,
    to_date,
    limit = 100,
    offset = 0,
    sort_by = 'spent_on',
    sort_order = 'desc'
  } = req.query;
  
  try {
    const conditions = [];
    const params = [];
    let paramIndex = 1;
    
    if (filter_user_uuid) {
      conditions.push(`ce.user_uuid = $${paramIndex}`);
      params.push(filter_user_uuid);
      paramIndex++;
    }
    
    if (project_uuid) {
      conditions.push(`ce.project_id = (SELECT id FROM op_projects WHERE project_uuid = $${paramIndex})`);
      params.push(project_uuid);
      paramIndex++;
    }
    
    if (work_package_id) {
      conditions.push(`ce.work_package_id = $${paramIndex}`);
      params.push(work_package_id);
      paramIndex++;
    }
    
    if (wp_uuid) {
      conditions.push(`ce.work_package_id = (SELECT id FROM op_work_packages WHERE wp_uuid = $${paramIndex})`);
      params.push(wp_uuid);
      paramIndex++;
    }
    
    if (cost_type_id) {
      conditions.push(`ce.cost_type_id = $${paramIndex}`);
      params.push(cost_type_id);
      paramIndex++;
    }
    
    if (from_date) {
      conditions.push(`ce.spent_on >= $${paramIndex}`);
      params.push(from_date);
      paramIndex++;
    }
    
    if (to_date) {
      conditions.push(`ce.spent_on <= $${paramIndex}`);
      params.push(to_date);
      paramIndex++;
    }
    
    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    
    const countResult = await pool.query(`
      SELECT COUNT(*) as total FROM op_cost_entries ce ${whereClause}
    `, params);
    const total = parseInt(countResult.rows[0].total);
    
    const dataQuery = `
      SELECT 
        ce.id,
        ce.entry_uuid,
        ce.work_package_id,
        ce.project_id,
        ce.user_uuid,
        ce.cost_type_id,
        ce.units,
        ce.cost_per_unit,
        (ce.units * COALESCE(ce.cost_per_unit, 0)) as total_cost,
        ce.comments,
        ce.spent_on,
        ce.created_at,
        ce.updated_at,
        wp.wp_uuid,
        wp.subject as work_package_subject,
        wp.id as wp_number,
        p.project_uuid,
        p.name as project_name,
        ct.name as cost_type_name,
        ct.unit as cost_type_unit,
        u.full_name as user_name,
        u.photo as user_photo
      FROM op_cost_entries ce
      LEFT JOIN op_work_packages wp ON ce.work_package_id = wp.id
      LEFT JOIN op_projects p ON ce.project_id = p.id
      LEFT JOIN op_cost_types ct ON ce.cost_type_id = ct.id
      LEFT JOIN users u ON ce.user_uuid = u.user_uuid
      ${whereClause}
      ORDER BY ce.spent_on DESC, ce.id DESC
      LIMIT $${paramIndex} OFFSET $${paramIndex + 1}
    `;
    
    params.push(parseInt(limit), parseInt(offset));
    const result = await pool.query(dataQuery, params);
    
    res.json(formatPaginatedResponse(result.rows, total, parseInt(limit), parseInt(offset)));
  } catch (error) {
    console.error('Error fetching cost entries:', error);
    res.status(500).json(createApiError('Failed to fetch cost entries', error.message));
  }
});

router.post('/cost-entries', authenticateToken, async (req, res) => {
  const pool = getPool();
  const user_uuid = req.user.user_uuid;
  const {
    work_package_id,
    wp_uuid,
    project_id,
    project_uuid,
    cost_type_id,
    units,
    cost_per_unit,
    comments,
    spent_on
  } = req.body;
  
  if (!units || units <= 0) {
    return res.status(400).json(createApiError('Units must be greater than 0'));
  }
  
  if (!cost_type_id) {
    return res.status(400).json(createApiError('Cost type is required'));
  }
  
  if (!spent_on) {
    return res.status(400).json(createApiError('Spent on date is required'));
  }
  
  try {
    let resolvedWorkPackageId = work_package_id;
    let resolvedProjectId = project_id;
    
    if (wp_uuid && !work_package_id) {
      const wpResult = await pool.query(
        'SELECT id, project_id FROM op_work_packages WHERE wp_uuid = $1',
        [wp_uuid]
      );
      if (wpResult.rows.length > 0) {
        resolvedWorkPackageId = wpResult.rows[0].id;
        resolvedProjectId = wpResult.rows[0].project_id;
      }
    }
    
    if (project_uuid && !resolvedProjectId) {
      const projResult = await pool.query(
        'SELECT id FROM op_projects WHERE project_uuid = $1',
        [project_uuid]
      );
      if (projResult.rows.length > 0) {
        resolvedProjectId = projResult.rows[0].id;
      }
    }
    
    let finalCostPerUnit = cost_per_unit;
    if (finalCostPerUnit === undefined || finalCostPerUnit === null) {
      const rateResult = await pool.query(`
        SELECT rate FROM op_cost_rates
        WHERE cost_type_id = $1 AND valid_from <= $2
        ORDER BY valid_from DESC
        LIMIT 1
      `, [cost_type_id, spent_on]);
      
      if (rateResult.rows.length > 0) {
        finalCostPerUnit = rateResult.rows[0].rate;
      } else {
        finalCostPerUnit = 0;
      }
    }
    
    const result = await pool.query(`
      INSERT INTO op_cost_entries (
        work_package_id, project_id, user_uuid, cost_type_id,
        units, cost_per_unit, comments, spent_on
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
      RETURNING *
    `, [
      resolvedWorkPackageId,
      resolvedProjectId,
      user_uuid,
      cost_type_id,
      units,
      finalCostPerUnit,
      comments || null,
      spent_on
    ]);
    
    res.status(201).json(createApiResponse(result.rows[0], 'Cost entry created successfully'));
  } catch (error) {
    console.error('Error creating cost entry:', error);
    res.status(500).json(createApiError('Failed to create cost entry', error.message));
  }
});

router.put('/cost-entries/:entry_uuid', authenticateToken, async (req, res) => {
  const pool = getPool();
  const { entry_uuid } = req.params;
  const { cost_type_id, units, cost_per_unit, comments, spent_on } = req.body;
  
  try {
    const existingResult = await pool.query(
      'SELECT * FROM op_cost_entries WHERE entry_uuid = $1',
      [entry_uuid]
    );
    
    if (existingResult.rows.length === 0) {
      return res.status(404).json(createApiError('Cost entry not found'));
    }
    
    const updates = [];
    const params = [];
    let paramIndex = 1;
    
    if (cost_type_id !== undefined) {
      updates.push(`cost_type_id = $${paramIndex}`);
      params.push(cost_type_id);
      paramIndex++;
    }
    if (units !== undefined) {
      if (units <= 0) {
        return res.status(400).json(createApiError('Units must be greater than 0'));
      }
      updates.push(`units = $${paramIndex}`);
      params.push(units);
      paramIndex++;
    }
    if (cost_per_unit !== undefined) {
      updates.push(`cost_per_unit = $${paramIndex}`);
      params.push(cost_per_unit);
      paramIndex++;
    }
    if (comments !== undefined) {
      updates.push(`comments = $${paramIndex}`);
      params.push(comments);
      paramIndex++;
    }
    if (spent_on !== undefined) {
      updates.push(`spent_on = $${paramIndex}`);
      params.push(spent_on);
      paramIndex++;
    }
    
    if (updates.length === 0) {
      return res.status(400).json(createApiError('No fields to update'));
    }
    
    updates.push(`updated_at = NOW()`);
    params.push(entry_uuid);
    
    const result = await pool.query(`
      UPDATE op_cost_entries
      SET ${updates.join(', ')}
      WHERE entry_uuid = $${paramIndex}
      RETURNING *
    `, params);
    
    res.json(createApiResponse(result.rows[0], 'Cost entry updated successfully'));
  } catch (error) {
    console.error('Error updating cost entry:', error);
    res.status(500).json(createApiError('Failed to update cost entry', error.message));
  }
});

router.delete('/cost-entries/:entry_uuid', authenticateToken, async (req, res) => {
  const pool = getPool();
  const { entry_uuid } = req.params;
  
  try {
    const result = await pool.query(
      'DELETE FROM op_cost_entries WHERE entry_uuid = $1 RETURNING *',
      [entry_uuid]
    );
    
    if (result.rows.length === 0) {
      return res.status(404).json(createApiError('Cost entry not found'));
    }
    
    res.json(createApiResponse(null, 'Cost entry deleted successfully'));
  } catch (error) {
    console.error('Error deleting cost entry:', error);
    res.status(500).json(createApiError('Failed to delete cost entry', error.message));
  }
});

router.get('/budgets', authenticateToken, async (req, res) => {
  const pool = getPool();
  const { project_uuid, limit = 100, offset = 0 } = req.query;
  
  try {
    const conditions = [];
    const params = [];
    let paramIndex = 1;
    
    if (project_uuid) {
      conditions.push(`b.project_id = (SELECT id FROM op_projects WHERE project_uuid = $${paramIndex})`);
      params.push(project_uuid);
      paramIndex++;
    }
    
    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    
    const countResult = await pool.query(`
      SELECT COUNT(*) as total FROM op_budgets b ${whereClause}
    `, params);
    const total = parseInt(countResult.rows[0].total);
    
    const dataQuery = `
      SELECT 
        b.id,
        b.budget_uuid,
        b.project_id,
        b.subject,
        b.description,
        b.fixed_date,
        b.base_amount,
        b.created_by_uuid,
        b.created_at,
        b.updated_at,
        p.project_uuid,
        p.name as project_name,
        u.full_name as created_by_name,
        COALESCE(labor.planned_labor, 0) as planned_labor_cost,
        COALESCE(unit.planned_unit, 0) as planned_unit_cost,
        (COALESCE(b.base_amount, 0) + COALESCE(labor.planned_labor, 0) + COALESCE(unit.planned_unit, 0)) as total_planned,
        COALESCE(spent.spent_labor, 0) as spent_labor_cost,
        COALESCE(spent.spent_unit, 0) as spent_unit_cost,
        (COALESCE(spent.spent_labor, 0) + COALESCE(spent.spent_unit, 0)) as total_spent
      FROM op_budgets b
      LEFT JOIN op_projects p ON b.project_id = p.id
      LEFT JOIN users u ON b.created_by_uuid = u.user_uuid
      LEFT JOIN (
        SELECT budget_id, SUM(hours * COALESCE(hourly_rate, 0)) as planned_labor
        FROM op_budget_labor_costs
        GROUP BY budget_id
      ) labor ON b.id = labor.budget_id
      LEFT JOIN (
        SELECT budget_id, SUM(units * COALESCE(cost_per_unit, 0)) as planned_unit
        FROM op_budget_unit_costs
        GROUP BY budget_id
      ) unit ON b.id = unit.budget_id
      LEFT JOIN (
        SELECT 
          p.id as project_id,
          SUM(te.hours * COALESCE(
            (SELECT rate FROM op_cost_rates WHERE cost_type_id = 1 ORDER BY valid_from DESC LIMIT 1),
            50
          )) as spent_labor,
          COALESCE(SUM(ce.units * ce.cost_per_unit), 0) as spent_unit
        FROM op_projects p
        LEFT JOIN op_time_entries te ON te.project_id = p.id
        LEFT JOIN op_cost_entries ce ON ce.project_id = p.id
        GROUP BY p.id
      ) spent ON b.project_id = spent.project_id
      ${whereClause}
      ORDER BY b.created_at DESC
      LIMIT $${paramIndex} OFFSET $${paramIndex + 1}
    `;
    
    params.push(parseInt(limit), parseInt(offset));
    const result = await pool.query(dataQuery, params);
    
    const formattedBudgets = result.rows.map(b => ({
      ...b,
      fixed_date: formatDateForResponse(b.fixed_date)
    }));
    
    res.json(formatPaginatedResponse(formattedBudgets, total, parseInt(limit), parseInt(offset)));
  } catch (error) {
    console.error('Error fetching budgets:', error);
    res.status(500).json(createApiError('Failed to fetch budgets', error.message));
  }
});

router.get('/budgets/:budget_uuid', authenticateToken, async (req, res) => {
  const pool = getPool();
  const { budget_uuid } = req.params;
  
  try {
    const budgetResult = await pool.query(`
      SELECT 
        b.*,
        p.project_uuid,
        p.name as project_name,
        u.full_name as created_by_name
      FROM op_budgets b
      LEFT JOIN op_projects p ON b.project_id = p.id
      LEFT JOIN users u ON b.created_by_uuid = u.user_uuid
      WHERE b.budget_uuid = $1
    `, [budget_uuid]);
    
    if (budgetResult.rows.length === 0) {
      return res.status(404).json(createApiError('Budget not found'));
    }
    
    const budget = budgetResult.rows[0];
    
    const laborCostsResult = await pool.query(`
      SELECT lc.*, u.full_name as user_name
      FROM op_budget_labor_costs lc
      LEFT JOIN users u ON lc.user_uuid = u.user_uuid
      WHERE lc.budget_id = $1
    `, [budget.id]);
    
    const unitCostsResult = await pool.query(`
      SELECT uc.*, ct.name as cost_type_name, ct.unit as cost_type_unit
      FROM op_budget_unit_costs uc
      LEFT JOIN op_cost_types ct ON uc.cost_type_id = ct.id
      WHERE uc.budget_id = $1
    `, [budget.id]);
    
    res.json(createApiResponse({
      ...budget,
      fixed_date: formatDateForResponse(budget.fixed_date),
      labor_costs: laborCostsResult.rows,
      unit_costs: unitCostsResult.rows
    }, 'Budget fetched successfully'));
  } catch (error) {
    console.error('Error fetching budget:', error);
    res.status(500).json(createApiError('Failed to fetch budget', error.message));
  }
});

router.post('/budgets', authenticateToken, async (req, res) => {
  const pool = getPool();
  const user_uuid = req.user.user_uuid;
  const {
    project_id,
    project_uuid,
    subject,
    description,
    fixed_date,
    base_amount = 0,
    labor_costs = [],
    unit_costs = []
  } = req.body;
  
  if (!subject) {
    return res.status(400).json(createApiError('Budget subject is required'));
  }
  
  try {
    let resolvedProjectId = project_id;
    
    if (project_uuid && !project_id) {
      const projResult = await pool.query(
        'SELECT id FROM op_projects WHERE project_uuid = $1',
        [project_uuid]
      );
      if (projResult.rows.length > 0) {
        resolvedProjectId = projResult.rows[0].id;
      }
    }
    
    if (!resolvedProjectId) {
      return res.status(400).json(createApiError('Project is required'));
    }
    
    const budgetResult = await pool.query(`
      INSERT INTO op_budgets (project_id, subject, description, fixed_date, base_amount, created_by_uuid)
      VALUES ($1, $2, $3, $4, $5, $6)
      RETURNING *
    `, [resolvedProjectId, subject, description || null, fixed_date || null, base_amount, user_uuid]);
    
    const budget = budgetResult.rows[0];
    
    for (const lc of labor_costs) {
      await pool.query(`
        INSERT INTO op_budget_labor_costs (budget_id, user_uuid, hours, hourly_rate)
        VALUES ($1, $2, $3, $4)
      `, [budget.id, lc.user_uuid, lc.hours, lc.hourly_rate || 0]);
    }
    
    for (const uc of unit_costs) {
      await pool.query(`
        INSERT INTO op_budget_unit_costs (budget_id, cost_type_id, units, cost_per_unit)
        VALUES ($1, $2, $3, $4)
      `, [budget.id, uc.cost_type_id, uc.units, uc.cost_per_unit || 0]);
    }
    
    res.status(201).json(createApiResponse(budget, 'Budget created successfully'));
  } catch (error) {
    console.error('Error creating budget:', error);
    res.status(500).json(createApiError('Failed to create budget', error.message));
  }
});

router.put('/budgets/:budget_uuid', authenticateToken, async (req, res) => {
  const pool = getPool();
  const { budget_uuid } = req.params;
  const { subject, description, fixed_date, base_amount, labor_costs, unit_costs } = req.body;
  
  try {
    const existingResult = await pool.query(
      'SELECT * FROM op_budgets WHERE budget_uuid = $1',
      [budget_uuid]
    );
    
    if (existingResult.rows.length === 0) {
      return res.status(404).json(createApiError('Budget not found'));
    }
    
    const budget = existingResult.rows[0];
    
    const updates = [];
    const params = [];
    let paramIndex = 1;
    
    if (subject !== undefined) {
      updates.push(`subject = $${paramIndex}`);
      params.push(subject);
      paramIndex++;
    }
    if (description !== undefined) {
      updates.push(`description = $${paramIndex}`);
      params.push(description);
      paramIndex++;
    }
    if (fixed_date !== undefined) {
      updates.push(`fixed_date = $${paramIndex}`);
      params.push(fixed_date);
      paramIndex++;
    }
    if (base_amount !== undefined) {
      updates.push(`base_amount = $${paramIndex}`);
      params.push(base_amount);
      paramIndex++;
    }
    
    if (updates.length > 0) {
      updates.push(`updated_at = NOW()`);
      params.push(budget_uuid);
      
      await pool.query(`
        UPDATE op_budgets
        SET ${updates.join(', ')}
        WHERE budget_uuid = $${paramIndex}
      `, params);
    }
    
    if (labor_costs !== undefined) {
      await pool.query('DELETE FROM op_budget_labor_costs WHERE budget_id = $1', [budget.id]);
      for (const lc of labor_costs) {
        await pool.query(`
          INSERT INTO op_budget_labor_costs (budget_id, user_uuid, hours, hourly_rate)
          VALUES ($1, $2, $3, $4)
        `, [budget.id, lc.user_uuid, lc.hours, lc.hourly_rate || 0]);
      }
    }
    
    if (unit_costs !== undefined) {
      await pool.query('DELETE FROM op_budget_unit_costs WHERE budget_id = $1', [budget.id]);
      for (const uc of unit_costs) {
        await pool.query(`
          INSERT INTO op_budget_unit_costs (budget_id, cost_type_id, units, cost_per_unit)
          VALUES ($1, $2, $3, $4)
        `, [budget.id, uc.cost_type_id, uc.units, uc.cost_per_unit || 0]);
      }
    }
    
    const updatedResult = await pool.query(
      'SELECT * FROM op_budgets WHERE budget_uuid = $1',
      [budget_uuid]
    );
    
    res.json(createApiResponse(updatedResult.rows[0], 'Budget updated successfully'));
  } catch (error) {
    console.error('Error updating budget:', error);
    res.status(500).json(createApiError('Failed to update budget', error.message));
  }
});

router.delete('/budgets/:budget_uuid', authenticateToken, async (req, res) => {
  const pool = getPool();
  const { budget_uuid } = req.params;
  
  try {
    const existingResult = await pool.query(
      'SELECT * FROM op_budgets WHERE budget_uuid = $1',
      [budget_uuid]
    );
    
    if (existingResult.rows.length === 0) {
      return res.status(404).json(createApiError('Budget not found'));
    }
    
    const budget = existingResult.rows[0];
    
    await pool.query('DELETE FROM op_budget_labor_costs WHERE budget_id = $1', [budget.id]);
    await pool.query('DELETE FROM op_budget_unit_costs WHERE budget_id = $1', [budget.id]);
    await pool.query('DELETE FROM op_budgets WHERE budget_uuid = $1', [budget_uuid]);
    
    res.json(createApiResponse(null, 'Budget deleted successfully'));
  } catch (error) {
    console.error('Error deleting budget:', error);
    res.status(500).json(createApiError('Failed to delete budget', error.message));
  }
});

router.get('/cost-report', authenticateToken, async (req, res) => {
  const pool = getPool();
  const {
    project_uuid,
    from_date,
    to_date,
    group_by = 'project'
  } = req.query;
  
  try {
    const conditions = [];
    const params = [];
    let paramIndex = 1;
    
    if (project_uuid) {
      conditions.push(`p.project_uuid = $${paramIndex}`);
      params.push(project_uuid);
      paramIndex++;
    }
    
    if (from_date) {
      conditions.push(`(te.spent_on >= $${paramIndex} OR ce.spent_on >= $${paramIndex})`);
      params.push(from_date);
      paramIndex++;
    }
    
    if (to_date) {
      conditions.push(`(te.spent_on <= $${paramIndex} OR ce.spent_on <= $${paramIndex})`);
      params.push(to_date);
      paramIndex++;
    }
    
    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    
    let groupByClause = '';
    let selectFields = '';
    
    switch (group_by) {
      case 'user':
        groupByClause = 'GROUP BY u.user_uuid, u.full_name';
        selectFields = 'u.user_uuid, u.full_name as group_name';
        break;
      case 'work_package':
        groupByClause = 'GROUP BY wp.id, wp.wp_uuid, wp.subject';
        selectFields = 'wp.wp_uuid, wp.subject as group_name';
        break;
      default:
        groupByClause = 'GROUP BY p.id, p.project_uuid, p.name';
        selectFields = 'p.project_uuid, p.name as group_name';
    }
    
    const laborResult = await pool.query(`
      SELECT 
        ${selectFields},
        SUM(te.hours) as total_hours,
        SUM(te.hours * 50) as labor_cost
      FROM op_time_entries te
      LEFT JOIN op_projects p ON te.project_id = p.id
      LEFT JOIN op_work_packages wp ON te.work_package_id = wp.id
      LEFT JOIN users u ON te.user_uuid = u.user_uuid
      ${whereClause}
      ${groupByClause}
    `, params);
    
    const unitResult = await pool.query(`
      SELECT 
        ${selectFields},
        SUM(ce.units * COALESCE(ce.cost_per_unit, 0)) as unit_cost
      FROM op_cost_entries ce
      LEFT JOIN op_projects p ON ce.project_id = p.id
      LEFT JOIN op_work_packages wp ON ce.work_package_id = wp.id
      LEFT JOIN users u ON ce.user_uuid = u.user_uuid
      ${whereClause}
      ${groupByClause}
    `, params);
    
    const report = {
      group_by,
      labor_summary: laborResult.rows,
      unit_summary: unitResult.rows,
      totals: {
        total_hours: laborResult.rows.reduce((sum, r) => sum + parseFloat(r.total_hours || 0), 0),
        total_labor_cost: laborResult.rows.reduce((sum, r) => sum + parseFloat(r.labor_cost || 0), 0),
        total_unit_cost: unitResult.rows.reduce((sum, r) => sum + parseFloat(r.unit_cost || 0), 0)
      }
    };
    
    report.totals.grand_total = report.totals.total_labor_cost + report.totals.total_unit_cost;
    
    res.json(createApiResponse(report, 'Cost report generated successfully'));
  } catch (error) {
    console.error('Error generating cost report:', error);
    res.status(500).json(createApiError('Failed to generate cost report', error.message));
  }
});

module.exports = router;
