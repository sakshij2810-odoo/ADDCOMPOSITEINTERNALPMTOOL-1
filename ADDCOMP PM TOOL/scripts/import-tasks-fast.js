const fs = require('fs');
const path = require('path');
const { Pool } = require('pg');
const { parse } = require('csv-parse/sync');

const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
});

async function importTasksFast() {
    const client = await pool.connect();
    
    try {
        console.log('📖 Reading CSV file...');
        const csvPath = path.join(__dirname, '../../attached_assets/Task (project.task)_1761291608769.csv');
        const csvContent = fs.readFileSync(csvPath, 'utf-8');
        
        console.log('🔍 Parsing CSV...');
        const records = parse(csvContent, {
            columns: true,
            skip_empty_lines: true,
            trim: true,
            relax_quotes: true
        });
        
        console.log(`📊 Found ${records.length} records`);
        
        await client.query('BEGIN');
        
        // Step 1: Create staging table
        console.log('🔨 Creating staging table...');
        await client.query(`
            DROP TABLE IF EXISTS task_staging CASCADE;
            CREATE TEMP TABLE task_staging (
                row_id SERIAL PRIMARY KEY,
                parent_row_id INTEGER,
                assignees TEXT,
                priority TEXT,
                project TEXT,
                stage TEXT,
                state TEXT,
                time_spent NUMERIC,
                title TEXT,
                start_date TEXT,
                deadline_date TEXT,
                subtasks TEXT
            );
        `);
        
        // Step 2: Prepare staging data with row IDs and parent tracking
        console.log('🔧 Preparing staging data...');
        const stagingRows = [];
        let currentParentRowId = null;
        
        for (let i = 0; i < records.length; i++) {
            const row = records[i];
            
            // Skip rows without a title
            if (!row.Title || row.Title.trim() === '') {
                continue;
            }
            
            const isSubtask = row.Assignees.trim() === '' && row['Sub-tasks'] !== '';
            const rowId = i + 1;
            
            if (!isSubtask) {
                currentParentRowId = rowId;
            }
            
            stagingRows.push([
                rowId,
                isSubtask ? currentParentRowId : null,
                row.Assignees || '',
                row.Priority || '',
                row.Project || 'Unknown',
                row.Stage || '',
                row.State || row['New State'] || '',
                parseFloat(row['Time Spent']) || 0,
                row.Title.trim(),
                row['Start date'] || '',
                row['Deadline Date'] || '',
                row['Sub-tasks'] || ''
            ]);
        }
        
        console.log(`✅ Prepared ${stagingRows.length} rows for staging`);
        
        // Step 3: Batch insert into staging table
        console.log('📥 Bulk loading into staging table...');
        const batchSize = 500;
        for (let i = 0; i < stagingRows.length; i += batchSize) {
            const batch = stagingRows.slice(i, i + batchSize);
            const values = batch.map((row, idx) => {
                const params = row.map((_, colIdx) => `$${idx * 12 + colIdx + 1}`).join(',');
                return `(${params})`;
            }).join(',');
            
            const allParams = batch.flat();
            
            await client.query(`
                INSERT INTO task_staging (
                    row_id, parent_row_id, assignees, priority, project,
                    stage, state, time_spent, title, start_date, deadline_date, subtasks
                ) VALUES ${values}
            `, allParams);
            
            console.log(`   Loaded ${Math.min(i + batchSize, stagingRows.length)}/${stagingRows.length} rows`);
        }
        
        console.log('✅ Staging data loaded');
        
        // Step 4: Create user mapping temp table
        console.log('👥 Creating user mapping...');
        await client.query(`
            DROP TABLE IF EXISTS user_mapping_temp CASCADE;
            CREATE TEMP TABLE user_mapping_temp AS
            SELECT 
                user_uuid,
                full_name,
                email,
                LOWER(full_name) as name_lower,
                LOWER(CASE 
                    WHEN full_name = 'James Li-Kuligoski' THEN 'James Kuligoski'
                    ELSE full_name
                END) as alt_name_lower
            FROM users
            WHERE status = 'ACTIVE';
        `);
        
        // Step 5: Transform and insert using set-based SQL
        console.log('🔄 Transforming and inserting data...');
        
        const result = await client.query(`
            WITH uuid_assignments AS (
                SELECT 
                    row_id,
                    parent_row_id,
                    gen_random_uuid() as task_uuid,
                    assignees,
                    priority,
                    project,
                    stage,
                    state,
                    time_spent,
                    title,
                    start_date,
                    deadline_date,
                    subtasks
                FROM task_staging
            ),
            parent_uuids AS (
                SELECT 
                    ua.row_id,
                    ua.task_uuid,
                    parent_ua.task_uuid as parent_uuid,
                    ua.assignees,
                    ua.priority,
                    ua.project,
                    ua.stage,
                    ua.state,
                    ua.time_spent,
                    ua.title,
                    ua.start_date,
                    ua.deadline_date,
                    ua.subtasks,
                    CASE 
                        WHEN ua.priority = 'High' THEN 'HIGH'
                        WHEN ua.priority = 'Low' THEN 'LOW'
                        ELSE 'MEDIUM'
                    END as mapped_priority,
                    CASE 
                        WHEN ua.state = 'Done' THEN 'DONE'
                        WHEN ua.state = 'In Progress' THEN 'WORKING_ON_IT'
                        WHEN ua.state = 'Assigned' THEN 'ASSIGNED'
                        WHEN ua.state = 'Working on it' THEN 'WORKING_ON_IT'
                        WHEN ua.state = 'Not Assigned' THEN 'NOT_ASSIGNED'
                        WHEN ua.state = 'Cancelled' THEN 'CANCELLED'
                        WHEN ua.state = 'Stuck' THEN 'STUCK'
                        ELSE 'NOT_ASSIGNED'
                    END as mapped_status
                FROM uuid_assignments ua
                LEFT JOIN uuid_assignments parent_ua ON ua.parent_row_id = parent_ua.row_id
            ),
            insert_taskboard AS (
                INSERT INTO task_user_taskboard (
                    task_uuid,
                    parent_uuid,
                    title,
                    description,
                    priority,
                    status,
                    due_date,
                    schedule_date,
                    task_type,
                    billing_company_name,
                    category_name,
                    created_by_uuid
                )
                SELECT 
                    task_uuid,
                    parent_uuid,
                    title,
                    subtasks as description,
                    mapped_priority as priority,
                    mapped_status as status,
                    CASE 
                        WHEN deadline_date ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}' 
                        THEN deadline_date::timestamp 
                        ELSE NULL 
                    END as due_date,
                    CASE 
                        WHEN start_date ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}' 
                        THEN start_date::timestamp 
                        ELSE NULL 
                    END as schedule_date,
                    'TASK' as task_type,
                    'Addcomposites oy' as billing_company_name,
                    project as category_name,
                    'system' as created_by_uuid
                FROM parent_uuids
                RETURNING task_uuid
            ),
            first_assignee_lookup AS (
                SELECT 
                    pu.*,
                    TRIM(SPLIT_PART(pu.assignees, ',', 1)) as first_assignee_name
                FROM parent_uuids pu
            ),
            assignee_matched AS (
                SELECT 
                    fal.*,
                    u.user_uuid as first_assignee_uuid,
                    u.full_name as first_assignee_full_name
                FROM first_assignee_lookup fal
                LEFT JOIN user_mapping_temp u 
                    ON (LOWER(fal.first_assignee_name) = u.name_lower 
                        OR LOWER(fal.first_assignee_name) = u.alt_name_lower)
            ),
            insert_module_wise AS (
                INSERT INTO task_module_wise (
                    task_module_wise_uuid,
                    task_module_wise_code,
                    module_name,
                    sub_module_name,
                    title,
                    description,
                    task_priority,
                    status,
                    task_type,
                    due_date,
                    schedule_date,
                    parent_uuid,
                    assigned_to_uuid,
                    assigned_to_name,
                    created_by_uuid,
                    created_by_name
                )
                SELECT 
                    task_uuid,
                    'TASK-' || LPAD(row_id::text, 5, '0') as task_module_wise_code,
                    'PROJECT' as module_name,
                    project as sub_module_name,
                    title,
                    subtasks as description,
                    mapped_priority as task_priority,
                    mapped_status as status,
                    'TASK' as task_type,
                    CASE 
                        WHEN deadline_date ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}' 
                        THEN deadline_date::timestamp 
                        ELSE NULL 
                    END as due_date,
                    CASE 
                        WHEN start_date ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}' 
                        THEN start_date::timestamp 
                        ELSE NULL 
                    END as schedule_date,
                    parent_uuid,
                    first_assignee_uuid as assigned_to_uuid,
                    first_assignee_full_name as assigned_to_name,
                    'system' as created_by_uuid,
                    'CSV Import' as created_by_name
                FROM assignee_matched
                RETURNING task_module_wise_uuid
            ),
            assignee_rows AS (
                SELECT 
                    pu.task_uuid,
                    TRIM(regexp_split_to_table(pu.assignees, ',')) as assignee_name
                FROM parent_uuids pu
                WHERE pu.assignees IS NOT NULL AND pu.assignees != ''
            ),
            insert_assignees AS (
                INSERT INTO task_assignees (
                    task_uuid,
                    assignee_uuid,
                    assignee_name,
                    assignee_email
                )
                SELECT DISTINCT
                    ar.task_uuid,
                    u.user_uuid as assignee_uuid,
                    u.full_name as assignee_name,
                    u.email as assignee_email
                FROM assignee_rows ar
                JOIN user_mapping_temp u 
                    ON (LOWER(ar.assignee_name) = u.name_lower 
                        OR LOWER(ar.assignee_name) = u.alt_name_lower)
                RETURNING task_uuid
            )
            SELECT 
                (SELECT COUNT(*) FROM insert_taskboard) as taskboard_count,
                (SELECT COUNT(*) FROM insert_module_wise) as module_wise_count,
                (SELECT COUNT(*) FROM insert_assignees) as assignees_count;
        `);
        
        await client.query('COMMIT');
        
        console.log('\n✅ Import completed successfully!');
        console.log(`📊 Statistics:`);
        console.log(`   - Tasks in taskboard: ${result.rows[0].taskboard_count}`);
        console.log(`   - Tasks in module_wise: ${result.rows[0].module_wise_count}`);
        console.log(`   - Assignee links created: ${result.rows[0].assignees_count}`);
        
        // Show sample of imported data
        const sample = await client.query(`
            SELECT title, priority, status, due_date
            FROM task_user_taskboard
            ORDER BY create_ts DESC
            LIMIT 5
        `);
        
        console.log('\n📝 Sample of imported tasks:');
        sample.rows.forEach((task, idx) => {
            console.log(`   ${idx + 1}. ${task.title} [${task.priority}] - ${task.status}`);
        });
        
    } catch (error) {
        await client.query('ROLLBACK');
        console.error('❌ Error importing tasks:', error);
        throw error;
    } finally {
        client.release();
        await pool.end();
    }
}

// Run the import
importTasksFast().catch(err => {
    console.error('Fatal error:', err);
    process.exit(1);
});
