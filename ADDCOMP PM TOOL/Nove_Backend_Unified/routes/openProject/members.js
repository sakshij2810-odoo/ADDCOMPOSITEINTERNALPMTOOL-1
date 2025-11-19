const express = require('express');
const router = express.Router();
const { getPool } = require('../../config/pgPool');
const { authenticateToken } = require('../../middleware/auth');
const { createApiResponse, createApiError } = require('../../utils/apiResponse');

router.get('/:project_uuid/members', authenticateToken, async (req, res) => {
  console.log('👥 [OPENPROJECT] Get project members request received');
  console.log('👥 [OPENPROJECT] Project UUID:', req.params.project_uuid);
  
  const pool = getPool();
  const { project_uuid } = req.params;
  
  try {
    const result = await pool.query(`
      SELECT 
        m.id,
        m.project_id,
        m.user_uuid,
        m.created_at,
        u.full_name,
        u.email,
        u.photo,
        u.job_title,
        u.department,
        u.role_value,
        COALESCE(
          json_agg(
            json_build_object(
              'role_id', mr.role_id,
              'role_name', r.name
            )
          ) FILTER (WHERE mr.role_id IS NOT NULL),
          '[]'
        ) as roles
      FROM op_members m
      LEFT JOIN users u ON m.user_uuid = u.user_uuid
      LEFT JOIN op_member_roles mr ON m.id = mr.member_id
      LEFT JOIN op_roles r ON mr.role_id = r.id
      WHERE m.project_id = (SELECT id FROM op_projects WHERE project_uuid = $1)
      GROUP BY m.id, m.project_id, m.user_uuid, m.created_at, u.full_name, u.email, u.photo, u.job_title, u.department, u.role_value
      ORDER BY m.created_at DESC
    `, [project_uuid]);
    
    console.log(`✅ [OPENPROJECT] Retrieved ${result.rows.length} project members`);
    res.json({
      success: true,
      data: result.rows
    });
  } catch (error) {
    console.error('❌ [OPENPROJECT] Error fetching project members:', error);
    res.status(500).json(createApiResponse(false, null, createApiError('FETCH_ERROR', error.message)));
  }
});

router.post('/:project_uuid/members', authenticateToken, async (req, res) => {
  console.log('👥 [OPENPROJECT] Add project member request received');
  console.log('👥 [OPENPROJECT] Project UUID:', req.params.project_uuid);
  console.log('👥 [OPENPROJECT] Request body:', req.body);
  
  const pool = getPool();
  const { project_uuid } = req.params;
  const { user_uuid, role_ids = [] } = req.body;
  
  if (!user_uuid) {
    console.log('❌ [OPENPROJECT] Validation error: user_uuid is required');
    return res.status(400).json(createApiResponse(false, null, createApiError('VALIDATION_ERROR', 'user_uuid is required')));
  }
  
  try {
    const projectResult = await pool.query('SELECT id FROM op_projects WHERE project_uuid = $1', [project_uuid]);
    if (projectResult.rows.length === 0) {
      console.log('❌ [OPENPROJECT] Project not found');
      return res.status(404).json(createApiResponse(false, null, createApiError('NOT_FOUND', 'Project not found')));
    }
    const project_id = projectResult.rows[0].id;
    
    const existingMember = await pool.query(
      'SELECT id FROM op_members WHERE project_id = $1 AND user_uuid = $2',
      [project_id, user_uuid]
    );
    
    if (existingMember.rows.length > 0) {
      console.log('❌ [OPENPROJECT] Member already exists in project');
      return res.status(400).json(createApiResponse(false, null, createApiError('DUPLICATE_MEMBER', 'User is already a member of this project')));
    }
    
    const memberResult = await pool.query(`
      INSERT INTO op_members (project_id, user_uuid)
      VALUES ($1, $2)
      RETURNING *
    `, [project_id, user_uuid]);
    
    const member = memberResult.rows[0];
    
    if (Array.isArray(role_ids) && role_ids.length > 0) {
      for (const role_id of role_ids) {
        await pool.query(`
          INSERT INTO op_member_roles (member_id, role_id)
          VALUES ($1, $2)
        `, [member.id, role_id]);
      }
    }
    
    const userResult = await pool.query('SELECT full_name, email FROM users WHERE user_uuid = $1', [user_uuid]);
    const user = userResult.rows[0];
    
    console.log(`✅ [OPENPROJECT] Member added successfully: ${user?.full_name || user_uuid}`);
    res.status(201).json({
      success: true,
      data: { ...member, user },
      message: 'Member added successfully'
    });
  } catch (error) {
    console.error('❌ [OPENPROJECT] Error adding project member:', error);
    res.status(500).json(createApiResponse(false, null, createApiError('CREATE_ERROR', error.message)));
  }
});

router.put('/:project_uuid/members/:member_id/roles', authenticateToken, async (req, res) => {
  console.log('👥 [OPENPROJECT] Update member roles request received');
  console.log('👥 [OPENPROJECT] Project UUID:', req.params.project_uuid);
  console.log('👥 [OPENPROJECT] Member ID:', req.params.member_id);
  console.log('👥 [OPENPROJECT] Request body:', req.body);
  
  const pool = getPool();
  const { project_uuid, member_id } = req.params;
  const { role_ids = [] } = req.body;
  
  try {
    const projectResult = await pool.query('SELECT id FROM op_projects WHERE project_uuid = $1', [project_uuid]);
    if (projectResult.rows.length === 0) {
      console.log('❌ [OPENPROJECT] Project not found');
      return res.status(404).json(createApiResponse(false, null, createApiError('NOT_FOUND', 'Project not found')));
    }
    
    const memberResult = await pool.query('SELECT id FROM op_members WHERE id = $1', [member_id]);
    if (memberResult.rows.length === 0) {
      console.log('❌ [OPENPROJECT] Member not found');
      return res.status(404).json(createApiResponse(false, null, createApiError('NOT_FOUND', 'Member not found')));
    }
    
    await pool.query('DELETE FROM op_member_roles WHERE member_id = $1', [member_id]);
    
    if (Array.isArray(role_ids) && role_ids.length > 0) {
      for (const role_id of role_ids) {
        await pool.query(`
          INSERT INTO op_member_roles (member_id, role_id)
          VALUES ($1, $2)
        `, [member_id, role_id]);
      }
    }
    
    console.log(`✅ [OPENPROJECT] Member roles updated successfully`);
    res.json({
      success: true,
      message: 'Member roles updated successfully',
      data: { member_id, role_ids }
    });
  } catch (error) {
    console.error('❌ [OPENPROJECT] Error updating member roles:', error);
    res.status(500).json(createApiResponse(false, null, createApiError('UPDATE_ERROR', error.message)));
  }
});

router.delete('/:project_uuid/members/:member_id', authenticateToken, async (req, res) => {
  console.log('👥 [OPENPROJECT] Remove project member request received');
  console.log('👥 [OPENPROJECT] Project UUID:', req.params.project_uuid);
  console.log('👥 [OPENPROJECT] Member ID:', req.params.member_id);
  
  const pool = getPool();
  const { project_uuid, member_id } = req.params;
  
  try {
    const projectResult = await pool.query('SELECT id FROM op_projects WHERE project_uuid = $1', [project_uuid]);
    if (projectResult.rows.length === 0) {
      console.log('❌ [OPENPROJECT] Project not found');
      return res.status(404).json(createApiResponse(false, null, createApiError('NOT_FOUND', 'Project not found')));
    }
    
    const result = await pool.query(`
      DELETE FROM op_members
      WHERE id = $1
      RETURNING *
    `, [member_id]);
    
    if (result.rows.length === 0) {
      console.log('❌ [OPENPROJECT] Member not found');
      return res.status(404).json(createApiResponse(false, null, createApiError('NOT_FOUND', 'Member not found')));
    }
    
    console.log(`✅ [OPENPROJECT] Member removed successfully`);
    res.json({
      success: true,
      message: 'Member removed successfully',
      data: result.rows[0]
    });
  } catch (error) {
    console.error('❌ [OPENPROJECT] Error removing project member:', error);
    res.status(500).json(createApiResponse(false, null, createApiError('DELETE_ERROR', error.message)));
  }
});

module.exports = router;
