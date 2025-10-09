const XLSX = require('xlsx');
const { Pool } = require('pg');
const path = require('path');

// Database connection
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

// Helper function to convert Excel date to JS date
function excelDateToJSDate(excelDate) {
  if (!excelDate || typeof excelDate !== 'number') return null;
  const date = new Date((excelDate - 25569) * 86400 * 1000);
  return date.toISOString().split('T')[0]; // Format as YYYY-MM-DD
}

async function importProjectsFromExcel() {
  try {
    // Read the Excel file
    const excelFilePath = path.join(__dirname, '../../../attached_assets/Project (project.project)_1760004120250.xlsx');
    console.log('📁 Reading Excel file:', excelFilePath);
    
    const workbook = XLSX.readFile(excelFilePath);
    const sheetName = workbook.SheetNames[0];
    const worksheet = workbook.Sheets[sheetName];
    
    // Convert to JSON
    const rawData = XLSX.utils.sheet_to_json(worksheet);
    console.log(`📊 Found ${rawData.length} rows in Excel file`);
    
    if (rawData.length === 0) {
      console.log('⚠️ No data found in Excel file');
      return;
    }
    
    // Get existing projects to check for duplicates
    const existingProjects = await pool.query(
      'SELECT project_name, project_id FROM project_fact WHERE status != $1',
      ['INACTIVE']
    );
    const existingProjectNames = new Set(
      existingProjects.rows.map(p => p.project_name?.toLowerCase().trim())
    );
    const existingProjectIds = new Set(
      existingProjects.rows.map(p => p.project_id?.toLowerCase().trim())
    );
    
    console.log(`\n🔍 Found ${existingProjects.rows.length} existing projects in database`);
    
    // Process and import data
    let imported = 0;
    let skipped = 0;
    let errors = 0;
    
    for (let i = 0; i < rawData.length; i++) {
      const row = rawData[i];
      
      try {
        // Extract project data using actual Excel column names
        const displayName = row['Display Name'];
        const projectId = row['ID'];
        
        // Skip rows without project name
        if (!displayName || !displayName.trim()) {
          skipped++;
          continue;
        }
        
        // Skip summary rows (like "To Do (46)")
        if (displayName.includes('(') && displayName.includes(')') && !projectId) {
          console.log(`⏭️ Row ${i + 1}: Skipping summary row: "${displayName}"`);
          skipped++;
          continue;
        }
        
        // Check for duplicates
        const normalizedName = displayName.toLowerCase().trim();
        // Normalize project ID to match database format (PROJ-00086)
        const normalizedId = projectId ? 
          `proj-${String(projectId).padStart(5, '0')}`.toLowerCase() : 
          null;
        
        if (existingProjectNames.has(normalizedName)) {
          console.log(`⏭️ Row ${i + 1}: Skipping duplicate project name: "${displayName}"`);
          skipped++;
          continue;
        }
        
        if (normalizedId && existingProjectIds.has(normalizedId)) {
          console.log(`⏭️ Row ${i + 1}: Skipping duplicate project ID: "${projectId}" (normalized: ${normalizedId})`);
          skipped++;
          continue;
        }
        
        // Convert dates
        const startDate = excelDateToJSDate(row['Start Date']);
        const endDate = excelDateToJSDate(row['Expiration Date']);
        const createdOn = excelDateToJSDate(row['Created on']);
        
        // Map Status and Stage
        const status = row['Status'] || row['Stage'] || 'ACTIVE';
        
        // Prepare project data
        const projectData = {
          project_name: displayName.trim(),
          project_id: projectId ? `PROJ-${String(projectId).padStart(5, '0')}` : null,
          title: displayName.trim(),
          legal_entity: row['Company'] || null,
          status: status.toUpperCase() === 'DONE' ? 'COMPLETED' : 
                  status.toUpperCase() === 'TO DO' ? 'ACTIVE' : 
                  status.toUpperCase() || 'ACTIVE',
          start_date: startDate,
          end_date: endDate,
          remarks: row['Description'] || null,
          billing_company_name: row['Customer'] || row['Company'] || null,
          project_manager_name: row['Project Manager'] || row['Responsible User'] || null,
          finance_manager_name: null,
          created_by_name: row['Created by'] || 'Excel Import',
          modified_by_name: 'Excel Import',
        };
        
        // Insert into database
        const query = `
          INSERT INTO project_fact (
            project_name, 
            project_id,
            title,
            legal_entity,
            status,
            start_date,
            end_date,
            remarks,
            billing_company_name,
            project_manager_name,
            finance_manager_name,
            created_by_name,
            modified_by_name,
            create_ts
          )
          VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14)
          RETURNING project_uuid, project_name, project_id
        `;
        
        const values = [
          projectData.project_name,
          projectData.project_id,
          projectData.title,
          projectData.legal_entity,
          projectData.status,
          projectData.start_date,
          projectData.end_date,
          projectData.remarks,
          projectData.billing_company_name,
          projectData.project_manager_name,
          projectData.finance_manager_name,
          projectData.created_by_name,
          projectData.modified_by_name,
          createdOn || new Date().toISOString(),
        ];
        
        const result = await pool.query(query, values);
        console.log(`✅ Row ${i + 1}: Imported "${projectData.project_name}" (ID: ${result.rows[0].project_id})`);
        imported++;
        
        // Add to existing sets to prevent duplicates in the same import
        existingProjectNames.add(normalizedName);
        if (normalizedId) {
          existingProjectIds.add(normalizedId);
        }
        
      } catch (error) {
        console.error(`❌ Row ${i + 1}: Error -`, error.message);
        if (row['Display Name']) {
          console.error(`   Project: "${row['Display Name']}"`);
        }
        errors++;
      }
    }
    
    console.log('\n📊 Import Summary:');
    console.log(`   ✅ Imported: ${imported}`);
    console.log(`   ⏭️ Skipped: ${skipped}`);
    console.log(`   ❌ Errors: ${errors}`);
    console.log(`   📝 Total rows: ${rawData.length}`);
    
  } catch (error) {
    console.error('❌ Fatal error:', error);
    throw error;
  } finally {
    await pool.end();
  }
}

// Run the import
importProjectsFromExcel()
  .then(() => {
    console.log('\n✅ Import completed successfully');
    process.exit(0);
  })
  .catch((error) => {
    console.error('\n❌ Import failed:', error);
    process.exit(1);
  });
