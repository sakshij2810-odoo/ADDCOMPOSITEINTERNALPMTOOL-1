const express = require('express');
const router = express.Router();
const { getPool } = require('../../config/pgPool');
const { authenticateToken } = require('../../middleware/auth');
const bcrypt = require('bcryptjs');
const { generateClientPortalHtml } = require('../../utils/generateClientPortalHtml');

router.get('/clients', authenticateToken, async (req, res) => {
  try {
    const pool = getPool();
    const result = await pool.query(
      `SELECT 
        ca.id,
        ca.client_uuid,
        ca.email,
        ca.company_name,
        ca.contact_name,
        ca.phone,
        ca.is_active,
        ca.last_login,
        ca.created_at,
        u.first_name || ' ' || COALESCE(u.last_name, '') as created_by_name,
        (SELECT COUNT(*) FROM client_shared_resources csr WHERE csr.client_id = ca.id AND csr.is_active = true) as shared_resources_count
       FROM client_accounts ca
       LEFT JOIN users u ON ca.created_by_uuid = u.user_uuid
       ORDER BY ca.created_at DESC`
    );

    res.json({
      success: true,
      data: result.rows
    });
  } catch (error) {
    console.error('Error fetching clients:', error);
    res.status(500).json({
      success: false,
      error: { message: 'Failed to fetch clients' }
    });
  }
});

router.get('/clients/:clientUuid', authenticateToken, async (req, res) => {
  try {
    const { clientUuid } = req.params;
    const pool = getPool();
    
    const clientResult = await pool.query(
      `SELECT * FROM client_accounts WHERE client_uuid = $1`,
      [clientUuid]
    );

    if (clientResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: { message: 'Client not found' }
      });
    }

    const client = clientResult.rows[0];

    const sharesResult = await pool.query(
      `SELECT 
        csr.*,
        CASE 
          WHEN csr.resource_type = 'project' THEN p.name
          WHEN csr.resource_type = 'work_package_group' THEN wpg.name
          WHEN csr.resource_type = 'work_package' THEN wp.subject
        END as resource_name,
        u.first_name || ' ' || COALESCE(u.last_name, '') as shared_by_name
       FROM client_shared_resources csr
       LEFT JOIN op_projects p ON csr.resource_type = 'project' AND csr.resource_id = p.id
       LEFT JOIN op_work_package_groups wpg ON csr.resource_type = 'work_package_group' AND csr.resource_id = wpg.id
       LEFT JOIN op_work_packages wp ON csr.resource_type = 'work_package' AND csr.resource_id = wp.id
       LEFT JOIN users u ON csr.shared_by_uuid = u.user_uuid
       WHERE csr.client_id = $1
       ORDER BY csr.shared_at DESC`,
      [client.id]
    );

    res.json({
      success: true,
      data: {
        client: {
          client_uuid: client.client_uuid,
          email: client.email,
          company_name: client.company_name,
          contact_name: client.contact_name,
          phone: client.phone,
          is_active: client.is_active,
          last_login: client.last_login,
          created_at: client.created_at
        },
        shared_resources: sharesResult.rows
      }
    });
  } catch (error) {
    console.error('Error fetching client:', error);
    res.status(500).json({
      success: false,
      error: { message: 'Failed to fetch client' }
    });
  }
});

router.post('/clients', authenticateToken, async (req, res) => {
  try {
    const { email, password, company_name, contact_name, phone } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        error: { message: 'Email and password are required' }
      });
    }

    const pool = getPool();

    const existingResult = await pool.query(
      `SELECT id FROM client_accounts WHERE email = $1`,
      [email.toLowerCase()]
    );

    if (existingResult.rows.length > 0) {
      return res.status(400).json({
        success: false,
        error: { message: 'A client with this email already exists' }
      });
    }

    const saltRounds = 10;
    const password_hash = await bcrypt.hash(password, saltRounds);

    const result = await pool.query(
      `INSERT INTO client_accounts (email, password_hash, company_name, contact_name, phone, created_by_uuid)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING client_uuid, email, company_name, contact_name, phone, is_active, created_at`,
      [email.toLowerCase(), password_hash, company_name, contact_name, phone, req.user?.user_uuid]
    );

    res.status(201).json({
      success: true,
      data: result.rows[0]
    });
  } catch (error) {
    console.error('Error creating client:', error);
    res.status(500).json({
      success: false,
      error: { message: 'Failed to create client', details: error.message }
    });
  }
});

router.put('/clients/:clientUuid', authenticateToken, async (req, res) => {
  try {
    const { clientUuid } = req.params;
    const { email, password, company_name, contact_name, phone, is_active } = req.body;

    const pool = getPool();

    const existingResult = await pool.query(
      `SELECT id FROM client_accounts WHERE client_uuid = $1`,
      [clientUuid]
    );

    if (existingResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: { message: 'Client not found' }
      });
    }

    let updateFields = [];
    let values = [];
    let paramIndex = 1;

    if (email !== undefined) {
      updateFields.push(`email = $${paramIndex++}`);
      values.push(email.toLowerCase());
    }
    if (password) {
      const saltRounds = 10;
      const password_hash = await bcrypt.hash(password, saltRounds);
      updateFields.push(`password_hash = $${paramIndex++}`);
      values.push(password_hash);
    }
    if (company_name !== undefined) {
      updateFields.push(`company_name = $${paramIndex++}`);
      values.push(company_name);
    }
    if (contact_name !== undefined) {
      updateFields.push(`contact_name = $${paramIndex++}`);
      values.push(contact_name);
    }
    if (phone !== undefined) {
      updateFields.push(`phone = $${paramIndex++}`);
      values.push(phone);
    }
    if (is_active !== undefined) {
      updateFields.push(`is_active = $${paramIndex++}`);
      values.push(is_active);
    }

    updateFields.push(`updated_at = NOW()`);
    values.push(clientUuid);

    const result = await pool.query(
      `UPDATE client_accounts SET ${updateFields.join(', ')} WHERE client_uuid = $${paramIndex}
       RETURNING client_uuid, email, company_name, contact_name, phone, is_active, updated_at`,
      values
    );

    res.json({
      success: true,
      data: result.rows[0]
    });
  } catch (error) {
    console.error('Error updating client:', error);
    res.status(500).json({
      success: false,
      error: { message: 'Failed to update client' }
    });
  }
});

router.delete('/clients/:clientUuid', authenticateToken, async (req, res) => {
  try {
    const { clientUuid } = req.params;
    const pool = getPool();

    const result = await pool.query(
      `DELETE FROM client_accounts WHERE client_uuid = $1 RETURNING client_uuid`,
      [clientUuid]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: { message: 'Client not found' }
      });
    }

    res.json({
      success: true,
      message: 'Client deleted successfully'
    });
  } catch (error) {
    console.error('Error deleting client:', error);
    res.status(500).json({
      success: false,
      error: { message: 'Failed to delete client' }
    });
  }
});

router.post('/clients/:clientUuid/share', authenticateToken, async (req, res) => {
  try {
    const { clientUuid } = req.params;
    const {
      resource_type,
      resource_id,
      resource_uuid,
      view_type = 'gantt',
      show_progress = true,
      show_dates = true,
      show_milestones = true,
      show_task_names = true,
      show_assignees = false,
      show_subtasks = false,
      display_name,
      expires_at
    } = req.body;

    if (!resource_type || (!resource_id && !resource_uuid)) {
      return res.status(400).json({
        success: false,
        error: { message: 'resource_type and either resource_id or resource_uuid are required' }
      });
    }

    const pool = getPool();

    let actualResourceId = resource_id;
    if (!actualResourceId && resource_uuid) {
      let lookupQuery;
      if (resource_type === 'project') {
        lookupQuery = `SELECT id FROM op_projects WHERE project_uuid = $1`;
      } else if (resource_type === 'work_package_group') {
        lookupQuery = `SELECT id FROM op_work_package_groups WHERE group_uuid = $1`;
      } else if (resource_type === 'work_package') {
        lookupQuery = `SELECT id FROM op_work_packages WHERE wp_uuid = $1`;
      }
      
      if (lookupQuery) {
        const lookupResult = await pool.query(lookupQuery, [resource_uuid]);
        if (lookupResult.rows.length > 0) {
          actualResourceId = lookupResult.rows[0].id;
        } else {
          return res.status(404).json({
            success: false,
            error: { message: 'Resource not found' }
          });
        }
      }
    }

    const clientResult = await pool.query(
      `SELECT id FROM client_accounts WHERE client_uuid = $1`,
      [clientUuid]
    );

    if (clientResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: { message: 'Client not found' }
      });
    }

    const clientId = clientResult.rows[0].id;

    const result = await pool.query(
      `INSERT INTO client_shared_resources (
        client_id, resource_type, resource_id, resource_uuid, view_type,
        show_progress, show_dates, show_milestones, show_task_names,
        show_assignees, show_subtasks, display_name, expires_at, shared_by_uuid
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14)
      ON CONFLICT (client_id, resource_type, resource_id) 
      DO UPDATE SET
        view_type = EXCLUDED.view_type,
        show_progress = EXCLUDED.show_progress,
        show_dates = EXCLUDED.show_dates,
        show_milestones = EXCLUDED.show_milestones,
        show_task_names = EXCLUDED.show_task_names,
        show_assignees = EXCLUDED.show_assignees,
        show_subtasks = EXCLUDED.show_subtasks,
        display_name = EXCLUDED.display_name,
        expires_at = EXCLUDED.expires_at,
        is_active = true
      RETURNING *`,
      [
        clientId, resource_type, actualResourceId, resource_uuid, view_type,
        show_progress, show_dates, show_milestones, show_task_names,
        show_assignees, show_subtasks, display_name, expires_at, req.user?.user_uuid
      ]
    );

    res.status(201).json({
      success: true,
      data: result.rows[0]
    });
  } catch (error) {
    console.error('Error sharing resource:', error);
    res.status(500).json({
      success: false,
      error: { message: 'Failed to share resource', details: error.message }
    });
  }
});

router.delete('/shares/:shareUuid', authenticateToken, async (req, res) => {
  try {
    const { shareUuid } = req.params;
    const pool = getPool();

    const result = await pool.query(
      `DELETE FROM client_shared_resources WHERE share_uuid = $1 RETURNING share_uuid`,
      [shareUuid]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: { message: 'Share not found' }
      });
    }

    res.json({
      success: true,
      message: 'Share removed successfully'
    });
  } catch (error) {
    console.error('Error removing share:', error);
    res.status(500).json({
      success: false,
      error: { message: 'Failed to remove share' }
    });
  }
});

router.get('/clients/:clientUuid/export-html', authenticateToken, async (req, res) => {
  try {
    const { clientUuid } = req.params;
    const pool = getPool();

    const clientResult = await pool.query(
      `SELECT * FROM client_accounts WHERE client_uuid = $1`,
      [clientUuid]
    );
    if (clientResult.rows.length === 0) {
      return res.status(404).json({ success: false, error: { message: 'Client not found' } });
    }
    const client = clientResult.rows[0];

    const companyResult = await pool.query(
      `SELECT company_name, preview_logo FROM company_information LIMIT 1`
    );
    const companyInfo = companyResult.rows[0] || {};

    const sharesResult = await pool.query(
      `SELECT 
        csr.share_uuid,
        csr.resource_type,
        csr.resource_id,
        csr.resource_uuid,
        csr.view_type,
        csr.show_progress,
        csr.show_dates,
        csr.show_milestones,
        csr.show_task_names,
        csr.show_assignees,
        csr.show_subtasks,
        csr.shared_at,
        COALESCE(csr.display_name,
          CASE
            WHEN csr.resource_type = 'project' THEN p.name
            WHEN csr.resource_type = 'work_package_group' THEN wpg.name
            WHEN csr.resource_type = 'work_package' THEN wp.subject
          END
        ) as display_name,
        CASE
          WHEN csr.resource_type = 'project' THEN p.progress
          WHEN csr.resource_type = 'work_package_group' THEN wpg.progress
          WHEN csr.resource_type = 'work_package' THEN wp.done_ratio
        END as progress,
        CASE
          WHEN csr.resource_type = 'project' THEN p.status
          WHEN csr.resource_type = 'work_package_group' THEN wpg.status
          WHEN csr.resource_type = 'work_package' THEN s.name
        END as status,
        CASE
          WHEN csr.resource_type = 'project' THEN p.start_date
          WHEN csr.resource_type = 'work_package_group' THEN wpg.start_date
          WHEN csr.resource_type = 'work_package' THEN wp.start_date
        END as start_date,
        CASE
          WHEN csr.resource_type = 'project' THEN p.due_date
          WHEN csr.resource_type = 'work_package_group' THEN wpg.due_date
          WHEN csr.resource_type = 'work_package' THEN wp.due_date
        END as due_date
       FROM client_shared_resources csr
       LEFT JOIN op_projects p ON csr.resource_type = 'project' AND csr.resource_id = p.id
       LEFT JOIN op_work_package_groups wpg ON csr.resource_type = 'work_package_group' AND csr.resource_id = wpg.id
       LEFT JOIN op_work_packages wp ON csr.resource_type = 'work_package' AND csr.resource_id = wp.id
       LEFT JOIN op_statuses s ON wp.status_id = s.id
       WHERE csr.client_id = $1 AND csr.is_active = true
         AND (csr.expires_at IS NULL OR csr.expires_at > NOW())
       ORDER BY csr.shared_at DESC`,
      [client.id]
    );
    const resources = sharesResult.rows;

    const ganttDataMap = {};
    for (const share of resources) {
      let ganttData = [];
      if (share.resource_type === 'project') {
        ganttData = await getProjectGanttDataForExport(pool, share);
      } else if (share.resource_type === 'work_package_group') {
        ganttData = await getWPGGanttDataForExport(pool, share);
      } else if (share.resource_type === 'work_package') {
        ganttData = await getWPGanttDataForExport(pool, share);
      }
      ganttDataMap[share.share_uuid] = ganttData;
    }

    const html = generateClientPortalHtml({ client, resources, ganttDataMap, companyInfo });
    const safeName = (client.company_name || client.email || 'client').replace(/[^a-zA-Z0-9]/g, '_');
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="portal_${safeName}.html"`);
    res.send(html);
  } catch (error) {
    console.error('Error generating offline HTML:', error);
    res.status(500).json({ success: false, error: { message: 'Failed to generate offline portal', details: error.message } });
  }
});

async function getProjectGanttDataForExport(pool, share) {
  const projectResult = await pool.query(
    `SELECT id, project_uuid, name, start_date, due_date, progress, status FROM op_projects WHERE id = $1`,
    [share.resource_id]
  );
  if (projectResult.rows.length === 0) return [];
  const project = projectResult.rows[0];

  const wpgResult = await pool.query(
    `SELECT id, group_uuid, name, start_date, due_date, progress, status
     FROM op_work_package_groups WHERE project_id = $1 ORDER BY position, name`,
    [share.resource_id]
  );

  const root = {
    id: `project-${project.id}`, type: 'project',
    name: share.display_name || project.name,
    start: project.start_date, end: project.due_date,
    progress: share.show_progress ? project.progress : null,
    children: []
  };

  for (const wpg of wpgResult.rows) {
    const wpgItem = {
      id: `wpg-${wpg.id}`, type: 'work_package_group',
      name: share.show_task_names ? wpg.name : `Phase ${wpg.id}`,
      start: wpg.start_date, end: wpg.due_date,
      progress: share.show_progress ? wpg.progress : null,
      children: []
    };

    const tasksResult = await pool.query(
      `SELECT wp.id, wp.subject, wp.start_date, wp.due_date, wp.done_ratio,
        u.first_name || ' ' || COALESCE(u.last_name,'') as assignee_name
       FROM op_work_packages wp
       LEFT JOIN users u ON wp.assigned_to_uuid = u.user_uuid
       WHERE wp.work_package_group_id = $1 AND wp.parent_id IS NULL
       ORDER BY wp.start_date, wp.subject`,
      [wpg.id]
    );

    for (const task of tasksResult.rows) {
      const taskItem = {
        id: `task-${task.id}`, type: 'task',
        name: share.show_task_names ? task.subject : `Task ${task.id}`,
        start: task.start_date, end: task.due_date,
        progress: share.show_progress ? task.done_ratio : null,
        assignee: share.show_assignees ? task.assignee_name : null,
        children: []
      };
      if (share.show_subtasks) {
        const subResult = await pool.query(
          `SELECT wp.id, wp.subject, wp.start_date, wp.due_date, wp.done_ratio,
            u.first_name || ' ' || COALESCE(u.last_name,'') as assignee_name
           FROM op_work_packages wp
           LEFT JOIN users u ON wp.assigned_to_uuid = u.user_uuid
           WHERE wp.parent_id = $1 ORDER BY wp.start_date`,
          [task.id]
        );
        taskItem.children = subResult.rows.map(st => ({
          id: `subtask-${st.id}`, type: 'subtask',
          name: share.show_task_names ? st.subject : `Sub-Task ${st.id}`,
          start: st.start_date, end: st.due_date,
          progress: share.show_progress ? st.done_ratio : null,
          assignee: share.show_assignees ? st.assignee_name : null,
          children: []
        }));
      }
      wpgItem.children.push(taskItem);
    }
    root.children.push(wpgItem);
  }
  return [root];
}

async function getWPGGanttDataForExport(pool, share) {
  const wpgResult = await pool.query(
    `SELECT wpg.id, wpg.name, wpg.start_date, wpg.due_date, wpg.progress
     FROM op_work_package_groups wpg WHERE wpg.id = $1`,
    [share.resource_id]
  );
  if (wpgResult.rows.length === 0) return [];
  const wpg = wpgResult.rows[0];

  const tasksResult = await pool.query(
    `SELECT wp.id, wp.subject, wp.start_date, wp.due_date, wp.done_ratio,
      u.first_name || ' ' || COALESCE(u.last_name,'') as assignee_name
     FROM op_work_packages wp
     LEFT JOIN users u ON wp.assigned_to_uuid = u.user_uuid
     WHERE wp.work_package_group_id = $1 AND wp.parent_id IS NULL
     ORDER BY wp.start_date, wp.subject`,
    [wpg.id]
  );

  const children = [];
  for (const task of tasksResult.rows) {
    const taskItem = {
      id: `task-${task.id}`, type: 'task',
      name: share.show_task_names ? task.subject : `Task ${task.id}`,
      start: task.start_date, end: task.due_date,
      progress: share.show_progress ? task.done_ratio : null,
      assignee: share.show_assignees ? task.assignee_name : null,
      children: []
    };
    if (share.show_subtasks) {
      const subResult = await pool.query(
        `SELECT wp.id, wp.subject, wp.start_date, wp.due_date, wp.done_ratio,
          u.first_name || ' ' || COALESCE(u.last_name,'') as assignee_name
         FROM op_work_packages wp LEFT JOIN users u ON wp.assigned_to_uuid = u.user_uuid
         WHERE wp.parent_id = $1 ORDER BY wp.start_date`,
        [task.id]
      );
      taskItem.children = subResult.rows.map(st => ({
        id: `subtask-${st.id}`, type: 'subtask',
        name: share.show_task_names ? st.subject : `Sub-Task ${st.id}`,
        start: st.start_date, end: st.due_date,
        progress: share.show_progress ? st.done_ratio : null,
        assignee: share.show_assignees ? st.assignee_name : null,
        children: []
      }));
    }
    children.push(taskItem);
  }

  return [{ id: `wpg-${wpg.id}`, type: 'project', name: share.display_name || wpg.name, start: wpg.start_date, end: wpg.due_date, progress: share.show_progress ? wpg.progress : null, children }];
}

async function getWPGanttDataForExport(pool, share) {
  const wpResult = await pool.query(
    `SELECT wp.id, wp.subject, wp.start_date, wp.due_date, wp.done_ratio,
      u.first_name || ' ' || COALESCE(u.last_name,'') as assignee_name
     FROM op_work_packages wp LEFT JOIN users u ON wp.assigned_to_uuid = u.user_uuid
     WHERE wp.id = $1`,
    [share.resource_id]
  );
  if (wpResult.rows.length === 0) return [];
  const wp = wpResult.rows[0];
  return [{ id: `task-${wp.id}`, type: 'task', name: share.display_name || wp.subject, start: wp.start_date, end: wp.due_date, progress: share.show_progress ? wp.done_ratio : null, assignee: share.show_assignees ? wp.assignee_name : null, children: [] }];
}

module.exports = router;
