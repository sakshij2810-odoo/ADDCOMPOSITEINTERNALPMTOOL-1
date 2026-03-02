const express = require('express');
const router = express.Router();
const { getPool } = require('../../config/pgPool');
const { authenticateToken } = require('../../middleware/auth');
const { createApiResponse, createApiError } = require('../../utils/apiResponse');

const normalizeDateToISO = (dateStr) => {
  if (!dateStr) return null;
  if (/^\d{4}-\d{2}-\d{2}/.test(dateStr)) return dateStr.split('T')[0];
  if (/^\d{1,2}\/\d{1,2}\/\d{4}/.test(dateStr)) {
    const parts = dateStr.split('/');
    return `${parts[2]}-${String(parseInt(parts[0])).padStart(2, '0')}-${String(parseInt(parts[1])).padStart(2, '0')}`;
  }
  const date = new Date(dateStr);
  if (!isNaN(date.getTime())) return date.toISOString().split('T')[0];
  return null;
};

const slugify = (name) => {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .slice(0, 30)
    .replace(/^-|-$/g, '');
};

/**
 * POST /api/v1/openproject/import
 * Bulk import projects with work packages, tasks, and sub-tasks
 */
router.post('/import', authenticateToken, async (req, res) => {
  const pool = getPool();
  const user_uuid = req.user.user_uuid;
  const user_name = req.user.full_name;
  const { projects } = req.body;

  if (!Array.isArray(projects) || projects.length === 0) {
    return res.status(400).json(createApiResponse(false, null, createApiError('VALIDATION_ERROR', 'projects array is required')));
  }

  const results = { created: { projects: 0, workPackages: 0, tasks: 0, subTasks: 0 }, errors: [] };

  try {
    const statusRows = await pool.query('SELECT id, name FROM op_statuses ORDER BY position');
    const statusMap = {};
    statusRows.rows.forEach(s => { statusMap[s.name.toLowerCase()] = s.id; });
    const defaultStatusId = statusRows.rows.find(s => s.name === 'New')?.id || statusRows.rows[0]?.id;

    const priorityRows = await pool.query('SELECT id, name FROM op_priorities ORDER BY position');
    const priorityMap = {};
    priorityRows.rows.forEach(p => { priorityMap[p.name.toLowerCase()] = p.id; });
    const defaultPriorityId = priorityRows.rows.find(p => p.name === 'Normal')?.id || priorityRows.rows[0]?.id;

    const typeRows = await pool.query('SELECT id, name FROM op_types ORDER BY position');
    const typeMap = {};
    typeRows.rows.forEach(t => { typeMap[t.name.toLowerCase()] = t.id; });
    const defaultTypeId = typeRows.rows.find(t => t.name === 'Task')?.id || typeRows.rows[0]?.id;

    for (const projectData of projects) {
      console.log(`📦 [IMPORT] Processing project: "${projectData.name}" with ${(projectData.workPackages || []).length} work packages`);
    try {
        const name = projectData.name?.trim();
        if (!name) { results.errors.push('Skipped project with no name'); continue; }

        const baseIdentifier = slugify(projectData.identifier || name);
        let identifier = baseIdentifier;
        let suffix = 1;
        while (true) {
          const existing = await pool.query('SELECT id FROM op_projects WHERE identifier = $1', [identifier]);
          if (existing.rows.length === 0) break;
          identifier = `${baseIdentifier}-${suffix++}`;
        }

        const projResult = await pool.query(`
          INSERT INTO op_projects (name, identifier, description, status, start_date, due_date, created_by_uuid, modified_by_uuid, created_by_name, modified_by_name, assigned_to_uuid)
          VALUES ($1, $2, $3, $4, $5, $6, $7, $7, $8, $8, $7)
          RETURNING id, project_uuid
        `, [
          name,
          identifier,
          projectData.description || null,
          projectData.status || 'active',
          normalizeDateToISO(projectData.start_date),
          normalizeDateToISO(projectData.due_date),
          user_uuid,
          user_name,
        ]);

        const project = projResult.rows[0];
        await pool.query('INSERT INTO op_members (project_id, user_uuid) VALUES ($1, $2) ON CONFLICT DO NOTHING', [project.id, user_uuid]);
        results.created.projects++;

        const workPackages = projectData.workPackages || [];
        console.log(`   └─ Work packages to create: ${workPackages.length}`, workPackages.map(w => `"${w.name}" (${(w.tasks||[]).length} tasks)`));

        for (let wpIdx = 0; wpIdx < workPackages.length; wpIdx++) {
          const wpData = workPackages[wpIdx];
          try {
            const wpName = wpData.name?.trim();
            if (!wpName) { console.warn(`   ⚠️ Skipping WP with no name`); continue; }

            console.log(`   📂 Creating WP: "${wpName}"`);
            const wpResult = await pool.query(`
              INSERT INTO op_work_package_groups (
                project_id, name, description, status, start_date, due_date,
                position, created_by_uuid, modified_by_uuid, created_by_name, modified_by_name
              )
              VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $8, $9, $9)
              RETURNING *
            `, [
              project.id,
              wpName,
              wpData.description || null,
              wpData.status || 'open',
              normalizeDateToISO(wpData.start_date),
              normalizeDateToISO(wpData.due_date),
              wpIdx + 1,
              user_uuid,
              user_name || null,
            ]);

            const wpGroup = wpResult.rows[0];
            results.created.workPackages++;
            console.log(`   ✅ WP created: "${wpName}" (id=${wpGroup.id}, group_uuid=${wpGroup.group_uuid})`);

            const tasks = wpData.tasks || [];
            console.log(`      └─ Tasks to create: ${tasks.length}`);

            for (const taskData of tasks) {
              try {
                const subject = (taskData.subject || taskData.name || '').trim();
                if (!subject) { console.warn(`      ⚠️ Skipping task with no subject`); continue; }

                const statusId = statusMap[taskData.status?.toLowerCase()] || defaultStatusId;
                const priorityId = priorityMap[taskData.priority?.toLowerCase()] || defaultPriorityId;
                const typeId = typeMap[taskData.type?.toLowerCase()] || defaultTypeId;

                let assignedToUuid = null;
                if (taskData.assignee_email) {
                  const userRow = await pool.query('SELECT user_uuid FROM users WHERE email = $1', [taskData.assignee_email]);
                  if (userRow.rows.length > 0) assignedToUuid = userRow.rows[0].user_uuid;
                }

                console.log(`      📋 Creating task: "${subject}"`);
                const taskResult = await pool.query(`
                  INSERT INTO op_work_packages (
                    project_id, work_package_group_id, subject, description,
                    type_id, status_id, priority_id, assigned_to_uuid,
                    start_date, due_date, done_ratio, estimated_hours,
                    author_uuid, created_by_uuid, created_by_name
                  )
                  VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $13, $14)
                  RETURNING id, wp_uuid
                `, [
                  project.id,
                  wpGroup.id,
                  subject,
                  taskData.description || null,
                  typeId, statusId, priorityId,
                  assignedToUuid,
                  normalizeDateToISO(taskData.start_date),
                  normalizeDateToISO(taskData.due_date),
                  taskData.progress ?? taskData.done_ratio ?? 0,
                  taskData.estimated_hours || null,
                  user_uuid,
                  user_name || null,
                ]);

                const task = taskResult.rows[0];
                results.created.tasks++;
                console.log(`      ✅ Task created: "${subject}" (id=${task.id})`);

                const subTasks = taskData.subTasks || taskData.sub_tasks || [];
                for (const stData of subTasks) {
                  try {
                    const stSubject = (stData.subject || stData.name || '').trim();
                    if (!stSubject) continue;

                    const stStatusId = statusMap[stData.status?.toLowerCase()] || defaultStatusId;
                    const stPriorityId = priorityMap[stData.priority?.toLowerCase()] || defaultPriorityId;
                    const stTypeId = typeMap[stData.type?.toLowerCase()] || defaultTypeId;

                    let stAssignedToUuid = null;
                    if (stData.assignee_email) {
                      const stUserRow = await pool.query('SELECT user_uuid FROM users WHERE email = $1', [stData.assignee_email]);
                      if (stUserRow.rows.length > 0) stAssignedToUuid = stUserRow.rows[0].user_uuid;
                    }

                    console.log(`         📋 Creating sub-task: "${stSubject}"`);
                    await pool.query(`
                      INSERT INTO op_work_packages (
                        project_id, work_package_group_id, parent_id, parent_task_uuid,
                        subject, description, type_id, status_id, priority_id, assigned_to_uuid,
                        start_date, due_date, done_ratio, estimated_hours,
                        author_uuid, created_by_uuid, created_by_name
                      )
                      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $15, $16)
                    `, [
                      project.id,
                      wpGroup.id,
                      task.id,
                      task.wp_uuid,
                      stSubject,
                      stData.description || null,
                      stTypeId, stStatusId, stPriorityId,
                      stAssignedToUuid,
                      normalizeDateToISO(stData.start_date),
                      normalizeDateToISO(stData.due_date),
                      stData.progress ?? stData.done_ratio ?? 0,
                      stData.estimated_hours || null,
                      user_uuid,
                      user_name || null,
                    ]);

                    results.created.subTasks++;
                    console.log(`         ✅ Sub-task created: "${stSubject}"`);
                  } catch (stErr) {
                    console.error(`         ❌ Sub-task error:`, stErr.message);
                    results.errors.push(`Sub-task "${stData.subject || stData.name}" error: ${stErr.message}`);
                  }
                }
              } catch (taskErr) {
                console.error(`      ❌ Task error:`, taskErr.message);
                results.errors.push(`Task "${taskData.subject || taskData.name}" error: ${taskErr.message}`);
              }
            }
          } catch (wpErr) {
            console.error(`   ❌ Work package error:`, wpErr.message);
            results.errors.push(`Work package "${wpData.name}" error: ${wpErr.message}`);
          }
        }
      } catch (projErr) {
        results.errors.push(`Project "${projectData.name}" error: ${projErr.message}`);
      }
    }

    return res.json(createApiResponse(true, results, null, `Import completed: ${results.created.projects} projects, ${results.created.workPackages} work packages, ${results.created.tasks} tasks, ${results.created.subTasks} sub-tasks created`));
  } catch (err) {
    console.error('❌ [IMPORT] Error:', err);
    return res.status(500).json(createApiResponse(false, null, createApiError('IMPORT_ERROR', err.message)));
  }
});

/**
 * GET /api/v1/openproject/export
 * Export all projects with full hierarchy
 */
router.get('/export', authenticateToken, async (req, res) => {
  const pool = getPool();

  try {
    const projectsResult = await pool.query(`
      SELECT p.*, 
        (SELECT COUNT(*) FROM op_members m WHERE m.project_id = p.id)::int AS members_count
      FROM op_projects p
      WHERE p.status != 'archived'
      ORDER BY p.created_at DESC
    `);

    const output = [];

    for (const project of projectsResult.rows) {
      const wpGroupsResult = await pool.query(`
        SELECT * FROM op_work_package_groups WHERE project_id = $1 ORDER BY position, created_at
      `, [project.id]);

      const projectObj = {
        name: project.name,
        identifier: project.identifier,
        description: project.description || '',
        status: project.status || 'active',
        start_date: project.start_date ? project.start_date.toISOString?.()?.split('T')[0] : '',
        due_date: project.due_date ? project.due_date.toISOString?.()?.split('T')[0] : '',
        workPackages: [],
      };

      for (const wpGroup of wpGroupsResult.rows) {
        const tasksResult = await pool.query(`
          SELECT wp.*, 
            s.name AS status_name, p.name AS priority_name, t.name AS type_name,
            u.email AS assignee_email,
            CONCAT(u.first_name, ' ', u.last_name) AS assignee_name
          FROM op_work_packages wp
          LEFT JOIN op_statuses s ON wp.status_id = s.id
          LEFT JOIN op_priorities p ON wp.priority_id = p.id
          LEFT JOIN op_types t ON wp.type_id = t.id
          LEFT JOIN users u ON wp.assigned_to_uuid = u.user_uuid
          WHERE wp.work_package_group_id = $1 AND wp.parent_task_uuid IS NULL
          ORDER BY wp.id
        `, [wpGroup.id]);

        const wpObj = {
          name: wpGroup.name,
          description: wpGroup.description || '',
          status: wpGroup.status || 'On Track',
          start_date: wpGroup.start_date ? new Date(wpGroup.start_date).toISOString().split('T')[0] : '',
          due_date: wpGroup.due_date ? new Date(wpGroup.due_date).toISOString().split('T')[0] : '',
          tasks: [],
        };

        for (const task of tasksResult.rows) {
          const subTasksResult = await pool.query(`
            SELECT wp.*,
              s.name AS status_name, p.name AS priority_name, t.name AS type_name,
              u.email AS assignee_email
            FROM op_work_packages wp
            LEFT JOIN op_statuses s ON wp.status_id = s.id
            LEFT JOIN op_priorities p ON wp.priority_id = p.id
            LEFT JOIN op_types t ON wp.type_id = t.id
            LEFT JOIN users u ON wp.assigned_to_uuid = u.user_uuid
            WHERE wp.parent_task_uuid = $1
            ORDER BY wp.id
          `, [task.wp_uuid]);

          wpObj.tasks.push({
            subject: task.subject,
            description: task.description || '',
            type: task.type_name || 'Task',
            status: task.status_name || 'New',
            priority: task.priority_name || 'Normal',
            assignee_email: task.assignee_email || '',
            start_date: task.start_date ? new Date(task.start_date).toISOString().split('T')[0] : '',
            due_date: task.due_date ? new Date(task.due_date).toISOString().split('T')[0] : '',
            progress: task.done_ratio || 0,
            estimated_hours: task.estimated_hours || '',
            subTasks: subTasksResult.rows.map(st => ({
              subject: st.subject,
              description: st.description || '',
              type: st.type_name || 'Task',
              status: st.status_name || 'New',
              priority: st.priority_name || 'Normal',
              assignee_email: st.assignee_email || '',
              start_date: st.start_date ? new Date(st.start_date).toISOString().split('T')[0] : '',
              due_date: st.due_date ? new Date(st.due_date).toISOString().split('T')[0] : '',
              progress: st.done_ratio || 0,
              estimated_hours: st.estimated_hours || '',
            })),
          });
        }

        projectObj.workPackages.push(wpObj);
      }

      output.push(projectObj);
    }

    return res.json(createApiResponse(true, { projects: output }, null, `Exported ${output.length} projects`));
  } catch (err) {
    console.error('❌ [EXPORT] Error:', err);
    return res.status(500).json(createApiResponse(false, null, createApiError('EXPORT_ERROR', err.message)));
  }
});

module.exports = router;
