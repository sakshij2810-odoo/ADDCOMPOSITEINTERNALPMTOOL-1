const { Pool } = require('pg');
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

// Database connection
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

// Generate UUID v5 based on email (consistent)
function generateUUID(email) {
  const namespace = '6ba7b810-9dad-11d1-80b4-00c04fd430c8'; // DNS namespace
  return crypto
    .createHash('sha1')
    .update(namespace + email.toLowerCase())
    .digest('hex')
    .replace(/(.{8})(.{4})(.{4})(.{4})(.{12})/, '$1-$2-$3-$4-$5');
}

// Parse CSV data
const csvData = [
  {
    company: "Addcomposites Oy",
    department: "Marketing",
    full_name: "Aditya Verma",
    hire_date: "2024-02-15",
    job_title: "Designer",
    manager_name: "Pravin Luthada",
    next_activity_deadline: null,
    email: "aditya.verma@addcomposites.com",
    mobile: "'+91 9034728970",
    coach_name: "Pravin Luthada",
    tags: ""
  },
  {
    company: "Addcomposites Oy",
    department: "Software",
    full_name: "Bovas Benny",
    hire_date: "2024-06-27",
    job_title: "Software Developer",
    manager_name: "Vaibhav Shah",
    next_activity_deadline: null,
    email: "bovas.benny@addcomposites.com",
    mobile: "'+91 9846169560",
    coach_name: "Vaibhav Shah",
    tags: ""
  },
  {
    company: "Addcomposites Oy",
    department: "Operations",
    full_name: "Cagatay Akturk",
    hire_date: "2024-12-03",
    job_title: "Application & Installation Engineer",
    manager_name: "Pravin Luthada",
    next_activity_deadline: null,
    email: "cagatay.akturk@addcomposites.com",
    mobile: "",
    coach_name: "Pravin Luthada",
    tags: ""
  },
  {
    company: "Addcomposites Oy",
    department: "Operations",
    full_name: "Charles Whipp",
    hire_date: "2022-08-08",
    job_title: "Mechanical Engineer",
    manager_name: "Emir Goletic",
    next_activity_deadline: null,
    email: "charles.whipp@addcomposites.com",
    mobile: "'+358413159270",
    coach_name: "Emir Goletic",
    tags: ""
  },
  {
    company: "Addcomposites Oy",
    department: "Administration",
    full_name: "Emir Goletic",
    hire_date: "2017-12-12",
    job_title: "CTO",
    manager_name: "",
    next_activity_deadline: null,
    email: "emir.goletic@addcomposites.com",
    mobile: "'+358415163491",
    coach_name: "",
    tags: ""
  },
  {
    company: "Addcomposites Oy",
    department: "Software",
    full_name: "George Henri",
    hire_date: "2025-07-01",
    job_title: "Software Engineer",
    manager_name: "Vaibhav Shah",
    next_activity_deadline: null,
    email: "george.henri@addcomposites.com",
    mobile: "",
    coach_name: "Vaibhav Shah",
    tags: ""
  },
  {
    company: "Addcomposites Oy",
    department: "Software",
    full_name: "Himanshu Magar",
    hire_date: "2024-01-15",
    job_title: "Software Trainer",
    manager_name: "Pravin Luthada",
    next_activity_deadline: null,
    email: "h.magar@addcomposites.com",
    mobile: "'+917387532399",
    coach_name: "Pravin Luthada",
    tags: ""
  },
  {
    company: "Addcomposites Oy",
    department: "Administration",
    full_name: "James Li-Kuligoski",
    hire_date: "2018-11-26",
    job_title: "Manager",
    manager_name: "",
    next_activity_deadline: null,
    email: "james.kuligoski@addcomposites.com",
    mobile: "",
    coach_name: "",
    tags: ""
  },
  {
    company: "Addcomposites Oy",
    department: "Manufacturing",
    full_name: "Jesse Holm",
    hire_date: "2025-01-02",
    job_title: "CNC Machinist",
    manager_name: "Emir Goletic",
    next_activity_deadline: null,
    email: "jesse.holm@addcomposites.com",
    mobile: "",
    coach_name: "Emir Goletic",
    tags: ""
  },
  {
    company: "Addcomposites Oy",
    department: "Software",
    full_name: "Kevin Ly",
    hire_date: "2022-04-09",
    job_title: "Software Developer",
    manager_name: "Vaibhav Shah",
    next_activity_deadline: null,
    email: "kevin.ly@addcomposites.com",
    mobile: "'+61424795865",
    coach_name: "Vaibhav Shah",
    tags: ""
  },
  {
    company: "Addcomposites Oy",
    department: "Customer Success",
    full_name: "Khang Nguyen",
    hire_date: "2025-04-15",
    job_title: "",
    manager_name: "Pravin Luthada",
    next_activity_deadline: null,
    email: "khang.nguyen@addcomposites.com",
    mobile: "",
    coach_name: "Pravin Luthada",
    tags: ""
  },
  {
    company: "Addcomposites Oy",
    department: "Operations",
    full_name: "Lalith Priyantha",
    hire_date: "2022-02-13",
    job_title: "Electrical Engineer",
    manager_name: "Pravin Luthada",
    next_activity_deadline: null,
    email: "lalith.priyantha@addcomposites.com",
    mobile: "'+358442367343",
    coach_name: "Pravin Luthada",
    tags: ""
  },
  {
    company: "Addcomposites Oy",
    department: "Sales",
    full_name: "Malav Thacker",
    hire_date: "2024-01-15",
    job_title: "Engineer",
    manager_name: "James Li-Kuligoski",
    next_activity_deadline: null,
    email: "malav@addcomposites.com",
    mobile: "'+91-9925802090",
    coach_name: "Pravin Luthada",
    tags: ""
  },
  {
    company: "Addcomposites Oy",
    department: "",
    full_name: "Niilo Viheriaranta",
    hire_date: null,
    job_title: "",
    manager_name: "",
    next_activity_deadline: null,
    email: "niilo.viheriaranta@addcomposites.com",
    mobile: "'+358 50 3350201",
    coach_name: "",
    tags: ""
  },
  {
    company: "Addcomposites Oy",
    department: "Sales",
    full_name: "Nikhil KN",
    hire_date: "2025-04-04",
    job_title: "Business Development Representative",
    manager_name: "Malav Thacker",
    next_activity_deadline: null,
    email: "nikhil.k@addcomposites.com",
    mobile: "",
    coach_name: "Malav Thacker",
    tags: ""
  },
  {
    company: "Addcomposites Oy",
    department: "Administration",
    full_name: "Pravin Luthada",
    hire_date: "2017-12-12",
    job_title: "CEO",
    manager_name: "",
    next_activity_deadline: null,
    email: "pravin.luthada@addcomposites.com",
    mobile: "'+358503305201",
    coach_name: "",
    tags: ""
  },
  {
    company: "Addcomposites Oy",
    department: "Software",
    full_name: "Sakshi Jadhav",
    hire_date: "2024-07-29",
    job_title: "Developer",
    manager_name: "",
    next_activity_deadline: null,
    email: "sakshi.jadhav@addcomposites.com",
    mobile: "8767552325",
    coach_name: "",
    tags: ""
  },
  {
    company: "Addcomposites Oy",
    department: "Operations",
    full_name: "Shishir Pathak",
    hire_date: "2024-11-04",
    job_title: "Application & Installation Engineer",
    manager_name: "Pravin Luthada",
    next_activity_deadline: null,
    email: "Shishir.pathak@addcomposites.com",
    mobile: "'+358452700170",
    coach_name: "Pravin Luthada",
    tags: ""
  },
  {
    company: "Addcomposites Oy",
    department: "Software",
    full_name: "Shubham Jain",
    hire_date: "2023-10-02",
    job_title: "Software Developer",
    manager_name: "Vaibhav Shah",
    next_activity_deadline: null,
    email: "shubham.jain@addcomposites.com",
    mobile: "'+91 89529 04785",
    coach_name: "Vaibhav Shah",
    tags: ""
  },
  {
    company: "Addcomposites Oy",
    department: "",
    full_name: "Sunil Saravanan",
    hire_date: null,
    job_title: "",
    manager_name: "",
    next_activity_deadline: null,
    email: "sunil.saravanan@addcomposites.com",
    mobile: "'+358 50 3350201",
    coach_name: "",
    tags: ""
  },
  {
    company: "Addcomposites Oy",
    department: "",
    full_name: "Suraj Jha",
    hire_date: null,
    job_title: "",
    manager_name: "Vaibhav Shah",
    next_activity_deadline: null,
    email: "suraj.jha@addcomposites.com",
    mobile: "'+91 8285046994",
    coach_name: "Vaibhav Shah",
    tags: ""
  },
  {
    company: "Addcomposites Oy",
    department: "Administration",
    full_name: "Vaibhav Shah",
    hire_date: "2017-12-12",
    job_title: "Manager",
    manager_name: "",
    next_activity_deadline: null,
    email: "vaibhav.shah@addcomposites.com",
    mobile: "'+358503299045",
    coach_name: "",
    tags: ""
  },
  {
    company: "Addcomposites Oy",
    department: "Operations",
    full_name: "Vikram Mallya",
    hire_date: "2023-09-20",
    job_title: "Manager",
    manager_name: "Pravin Luthada",
    next_activity_deadline: null,
    email: "vikram.mallya@addcomposites.com",
    mobile: "'+919008417434",
    coach_name: "Pravin Luthada",
    tags: ""
  }
];

async function importEmployees() {
  const client = await pool.connect();
  
  try {
    await client.query('BEGIN');

    console.log('🚀 Starting employee import...\n');

    // Get the current max user_fact_unique_id
    const maxIdResult = await client.query('SELECT COALESCE(MAX(user_fact_unique_id), 0) as max_id FROM users');
    let nextUniqueId = maxIdResult.rows[0].max_id + 1;
    console.log(`📊 Starting from user_fact_unique_id: ${nextUniqueId}\n`);

    // First pass: Create all employees with basic info
    const employeeMap = new Map();
    
    for (const emp of csvData) {
      // Split name into first and last
      const nameParts = emp.full_name.split(' ');
      const firstName = nameParts[0];
      const lastName = nameParts.slice(1).join(' ');

      console.log(`📝 Processing: ${emp.full_name} (${emp.email})`);

      // Check if user already exists
      const existing = await client.query(
        'SELECT user_uuid FROM users WHERE email = $1',
        [emp.email]
      );

      let actualUserUuid;

      if (existing.rows.length > 0) {
        console.log(`   ⚠️  User already exists, updating...`);
        actualUserUuid = existing.rows[0].user_uuid;
        
        await client.query(`
          UPDATE users SET
            company = $1,
            department = $2,
            full_name = $3,
            first_name = $4,
            last_name = $5,
            hire_date = $6,
            job_title = $7,
            mobile = $8,
            tags = $9
          WHERE email = $10
        `, [
          emp.company || null,
          emp.department || null,
          emp.full_name,
          firstName,
          lastName,
          emp.hire_date || null,
          emp.job_title || null,
          emp.mobile || null,
          emp.tags || null,
          emp.email
        ]);
      } else {
        console.log(`   ✅ Creating new user with ID ${nextUniqueId}...`);
        const userUuid = generateUUID(emp.email);
        
        const insertResult = await client.query(`
          INSERT INTO users (
            user_fact_unique_id,
            user_uuid,
            email,
            password_hash,
            status,
            role_value,
            company,
            department,
            full_name,
            first_name,
            last_name,
            hire_date,
            job_title,
            mobile,
            tags,
            created_by_uuid,
            created_by_name
          ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17)
          RETURNING user_uuid
        `, [
          nextUniqueId++,
          userUuid,
          emp.email,
          '$2b$10$defaulthash', // Default password hash, should be changed on first login
          'ACTIVE',
          'EMPLOYEE',
          emp.company || null,
          emp.department || null,
          emp.full_name,
          firstName,
          lastName,
          emp.hire_date || null,
          emp.job_title || null,
          emp.mobile || null,
          emp.tags || null,
          'system',
          'System Import'
        ]);
        actualUserUuid = insertResult.rows[0].user_uuid;
      }
      
      // Store the ACTUAL UUID (from database) in the map
      employeeMap.set(emp.full_name, actualUserUuid);
      console.log(`   🔑 UUID: ${actualUserUuid}`);
    }

    console.log('\n🔗 Updating manager and coach relationships...\n');

    // Second pass: Update manager and coach UUIDs
    for (const emp of csvData) {
      const managerUuid = emp.manager_name ? employeeMap.get(emp.manager_name) : null;
      const coachUuid = emp.coach_name ? employeeMap.get(emp.coach_name) : null;

      await client.query(`
        UPDATE users SET
          manager_uuid = $1,
          manager_name = $2,
          coach_uuid = $3,
          coach_name = $4
        WHERE email = $5
      `, [
        managerUuid,
        emp.manager_name || null,
        coachUuid,
        emp.coach_name || null,
        emp.email
      ]);

      if (emp.manager_name || emp.coach_name) {
        console.log(`   👥 ${emp.full_name}:`);
        if (emp.manager_name) console.log(`      Manager: ${emp.manager_name}`);
        if (emp.coach_name) console.log(`      Coach: ${emp.coach_name}`);
      }
    }

    await client.query('COMMIT');
    console.log('\n✅ Employee import completed successfully!');
    console.log(`📊 Total employees processed: ${csvData.length}`);

  } catch (error) {
    await client.query('ROLLBACK');
    console.error('❌ Error importing employees:', error);
    throw error;
  } finally {
    client.release();
    await pool.end();
  }
}

importEmployees();
