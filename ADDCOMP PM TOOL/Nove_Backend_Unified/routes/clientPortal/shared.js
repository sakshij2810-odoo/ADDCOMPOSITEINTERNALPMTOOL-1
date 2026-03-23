const express = require('express');
const router = express.Router();
const { getPool } = require('../../config/pgPool');
const { authenticateClient } = require('./auth');

router.get('/resources', authenticateClient, async (req, res) => {
  try {
    const pool = getPool();
    const result = await pool.query(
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
        END as due_date,
        csr.shared_at
      FROM client_shared_resources csr
      LEFT JOIN op_projects p ON csr.resource_type = 'project' AND csr.resource_id = p.id
      LEFT JOIN op_work_package_groups wpg ON csr.resource_type = 'work_package_group' AND csr.resource_id = wpg.id
      LEFT JOIN op_work_packages wp ON csr.resource_type = 'work_package' AND csr.resource_id = wp.id
      LEFT JOIN op_statuses s ON wp.status_id = s.id
      WHERE csr.client_id = $1 
        AND csr.is_active = true
        AND (csr.expires_at IS NULL OR csr.expires_at > NOW())
      ORDER BY csr.shared_at DESC`,
      [req.client.client_id]
    );

    res.json({
      success: true,
      data: result.rows
    });
  } catch (error) {
    console.error('Error fetching shared resources:', error);
    res.status(500).json({
      success: false,
      error: { message: 'Failed to fetch shared resources' }
    });
  }
});

router.get('/gantt/:shareUuid', authenticateClient, async (req, res) => {
  try {
    const { shareUuid } = req.params;
    const pool = getPool();

    const shareResult = await pool.query(
      `SELECT * FROM client_shared_resources 
       WHERE share_uuid = $1 AND client_id = $2 AND is_active = true
       AND (expires_at IS NULL OR expires_at > NOW())`,
      [shareUuid, req.client.client_id]
    );

    if (shareResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: { message: 'Shared resource not found or access expired' }
      });
    }

    const share = shareResult.rows[0];
    let ganttData = [];

    if (share.resource_type === 'project') {
      ganttData = await getProjectGanttData(pool, share);
    } else if (share.resource_type === 'work_package_group') {
      ganttData = await getWorkPackageGroupGanttData(pool, share);
    } else if (share.resource_type === 'work_package') {
      ganttData = await getWorkPackageGanttData(pool, share);
    }

    await pool.query(
      `INSERT INTO client_activity_log (client_id, action, resource_type, resource_id)
       VALUES ($1, 'view_gantt', $2, $3)`,
      [req.client.client_id, share.resource_type, share.resource_id]
    );

    res.json({
      success: true,
      data: {
        share_config: {
          display_name: share.display_name,
          show_progress: share.show_progress,
          show_dates: share.show_dates,
          show_milestones: share.show_milestones,
          show_task_names: share.show_task_names,
          show_assignees: share.show_assignees,
          show_subtasks: share.show_subtasks
        },
        gantt_data: ganttData
      }
    });
  } catch (error) {
    console.error('Error fetching Gantt data:', error);
    res.status(500).json({
      success: false,
      error: { message: 'Failed to fetch Gantt data' }
    });
  }
});

async function getProjectGanttData(pool, share) {
  const projectResult = await pool.query(
    `SELECT id, project_uuid, name, start_date, due_date, progress, status
     FROM op_projects WHERE id = $1`,
    [share.resource_id]
  );

  if (projectResult.rows.length === 0) return [];

  const project = projectResult.rows[0];

  const workPackagesResult = await pool.query(
    `SELECT 
      wpg.id,
      wpg.group_uuid,
      wpg.name,
      wpg.start_date,
      wpg.due_date,
      wpg.progress,
      wpg.status
     FROM op_work_package_groups wpg
     WHERE wpg.project_id = $1
     ORDER BY wpg.position, wpg.name`,
    [share.resource_id]
  );

  const ganttItems = [{
    id: `project-${project.id}`,
    type: 'project',
    name: share.display_name || project.name,
    start: project.start_date,
    end: project.due_date,
    progress: share.show_progress ? project.progress : null,
    children: []
  }];

  for (const wpg of workPackagesResult.rows) {
    const wpgItem = {
      id: `wpg-${wpg.id}`,
      type: 'work_package_group',
      name: share.show_task_names ? wpg.name : `Phase ${wpg.id}`,
      start: wpg.start_date,
      end: wpg.due_date,
      progress: share.show_progress ? wpg.progress : null,
      parent: `project-${project.id}`,
      children: []
    };

    if (share.show_subtasks) {
      const tasksResult = await pool.query(
        `SELECT 
          wp.id,
          wp.wp_uuid,
          wp.subject,
          wp.start_date,
          wp.due_date,
          wp.done_ratio,
          u.first_name || ' ' || COALESCE(u.last_name, '') as assignee_name
         FROM op_work_packages wp
         LEFT JOIN users u ON wp.assigned_to_uuid = u.user_uuid
         WHERE wp.work_package_group_id = $1
         ORDER BY wp.start_date, wp.subject`,
        [wpg.id]
      );

      wpgItem.children = tasksResult.rows.map(task => ({
        id: `task-${task.id}`,
        type: 'task',
        name: share.show_task_names ? task.subject : `Task ${task.id}`,
        start: task.start_date,
        end: task.due_date,
        progress: share.show_progress ? task.done_ratio : null,
        assignee: share.show_assignees ? task.assignee_name : null,
        parent: `wpg-${wpg.id}`
      }));
    }

    ganttItems[0].children.push(wpgItem);
  }

  return ganttItems;
}

async function getWorkPackageGroupGanttData(pool, share) {
  const wpgResult = await pool.query(
    `SELECT 
      wpg.id,
      wpg.group_uuid,
      wpg.name,
      wpg.start_date,
      wpg.due_date,
      wpg.progress,
      wpg.status,
      p.name as project_name
     FROM op_work_package_groups wpg
     LEFT JOIN op_projects p ON wpg.project_id = p.id
     WHERE wpg.id = $1`,
    [share.resource_id]
  );

  if (wpgResult.rows.length === 0) return [];

  const wpg = wpgResult.rows[0];

  // Always fetch tasks — they are the direct content of a work package group,
  // not "subtasks". Only sub-tasks within tasks are gated by show_subtasks.
  const tasksResult = await pool.query(
    `SELECT 
      wp.id,
      wp.wp_uuid,
      wp.subject,
      wp.start_date,
      wp.due_date,
      wp.done_ratio,
      u.first_name || ' ' || COALESCE(u.last_name, '') as assignee_name
     FROM op_work_packages wp
     LEFT JOIN users u ON wp.assigned_to_uuid = u.user_uuid
     WHERE wp.work_package_group_id = $1
       AND wp.parent_id IS NULL
     ORDER BY wp.start_date, wp.subject`,
    [wpg.id]
  );

  const tasks = [];
  for (const task of tasksResult.rows) {
    const taskItem = {
      id: `task-${task.id}`,
      type: 'work_package_group',
      name: share.show_task_names ? task.subject : `Task ${task.id}`,
      start: task.start_date,
      end: task.due_date,
      progress: share.show_progress ? task.done_ratio : null,
      assignee: share.show_assignees ? task.assignee_name : null,
      children: []
    };

    if (share.show_subtasks) {
      const subTasksResult = await pool.query(
        `SELECT 
          wp.id,
          wp.subject,
          wp.start_date,
          wp.due_date,
          wp.done_ratio,
          u.first_name || ' ' || COALESCE(u.last_name, '') as assignee_name
         FROM op_work_packages wp
         LEFT JOIN users u ON wp.assigned_to_uuid = u.user_uuid
         WHERE wp.parent_id = $1
         ORDER BY wp.start_date, wp.subject`,
        [task.id]
      );
      taskItem.children = subTasksResult.rows.map(st => ({
        id: `task-${st.id}`,
        type: 'task',
        name: share.show_task_names ? st.subject : `Sub-Task ${st.id}`,
        start: st.start_date,
        end: st.due_date,
        progress: share.show_progress ? st.done_ratio : null,
        assignee: share.show_assignees ? st.assignee_name : null,
      }));
    }

    tasks.push(taskItem);
  }

  // Wrap the WPG as a project-type root so the existing frontend rendering works
  return [{
    id: `project-wpg-${wpg.id}`,
    type: 'project',
    name: share.display_name || wpg.name,
    start: wpg.start_date,
    end: wpg.due_date,
    progress: share.show_progress ? wpg.progress : null,
    children: tasks
  }];
}

async function getWorkPackageGanttData(pool, share) {
  const wpResult = await pool.query(
    `SELECT 
      wp.id,
      wp.wp_uuid,
      wp.subject,
      wp.start_date,
      wp.due_date,
      wp.done_ratio,
      u.first_name || ' ' || COALESCE(u.last_name, '') as assignee_name,
      s.name as status_name
     FROM op_work_packages wp
     LEFT JOIN users u ON wp.assigned_to_uuid = u.user_uuid
     LEFT JOIN op_statuses s ON wp.status_id = s.id
     WHERE wp.id = $1`,
    [share.resource_id]
  );

  if (wpResult.rows.length === 0) return [];

  const wp = wpResult.rows[0];

  return [{
    id: `task-${wp.id}`,
    type: 'task',
    name: share.display_name || wp.subject,
    start: wp.start_date,
    end: wp.due_date,
    progress: share.show_progress ? wp.done_ratio : null,
    assignee: share.show_assignees ? wp.assignee_name : null,
    status: wp.status_name
  }];
}

module.exports = router;
