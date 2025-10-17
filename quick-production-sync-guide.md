# Quick Production Database Sync Guide

## ⚠️ CRITICAL: CREATE BACKUP FIRST! ⚠️

Before doing ANYTHING, backup your production database!

```bash
# Create production backup (run this command first!)
pg_dump -h <production_host> -U <username> -d <production_db> -F c -f production_backup_$(date +%Y%m%d_%H%M%S).dump
```

---

## 🎯 Recommended Approach: Using pg_dump and psql

This is the **safest and easiest** method to completely sync development to production.

### Step 1: Export Development Data

Run this command on your **development database**:

```bash
pg_dump -h <dev_host> -U <dev_user> -d <dev_database> \
  --data-only \
  --column-inserts \
  --no-owner \
  --no-privileges \
  -f development_data.sql
```

This creates a file `development_data.sql` with all INSERT statements.

### Step 2: Clear Production Data (SQL Console)

Connect to your **production SQL console** and run:

```sql
-- Disable triggers to avoid constraint issues
SET session_replication_role = 'replica';

-- Clear all tables (run in this order)
TRUNCATE TABLE task_module_wise RESTART IDENTITY CASCADE;
TRUNCATE TABLE module_security RESTART IDENTITY CASCADE;
TRUNCATE TABLE latest_role_group RESTART IDENTITY CASCADE;
TRUNCATE TABLE project_fact RESTART IDENTITY CASCADE;
TRUNCATE TABLE user_roles RESTART IDENTITY CASCADE;
TRUNCATE TABLE users RESTART IDENTITY CASCADE;

-- Re-enable triggers
SET session_replication_role = 'origin';
```

### Step 3: Import Development Data

Run this command to import into **production**:

```bash
psql -h <prod_host> -U <prod_user> -d <prod_database> -f development_data.sql
```

### Step 4: Validate

Run in production SQL console:

```sql
-- Check row counts
SELECT 'users' AS table_name, COUNT(*) FROM users
UNION ALL SELECT 'project_fact', COUNT(*) FROM project_fact
UNION ALL SELECT 'task_module_wise', COUNT(*) FROM task_module_wise
UNION ALL SELECT 'user_roles', COUNT(*) FROM user_roles;

-- Check for admin users
SELECT email, full_name, role_value FROM users WHERE role_value = 'ADMIN';

-- Verify departments exist
SELECT DISTINCT department FROM users WHERE department IS NOT NULL;
```

---

## 🚀 Alternative: Direct SQL Console Method (No Command Line Access)

If you **only have SQL console access**, use this approach:

### Step 1: Generate INSERT Statements from Development

Run this in **DEVELOPMENT** SQL console to generate INSERT statements:

```sql
-- For users table
SELECT 
    'INSERT INTO users (user_fact_id, user_uuid, email, status, created_by_uuid, created_by_name, create_ts, insert_ts, role_value, first_name, last_name, full_name, job_title, mobile, hire_date, department, branch_name, branch_uuid, company, manager_uuid, manager_name, coach_uuid, coach_name, next_activity_deadline, tags, referral_code) VALUES (' ||
    COALESCE(user_fact_id::text, 'NULL') || ',' ||
    COALESCE(quote_literal(user_uuid), 'NULL') || ',' ||
    COALESCE(quote_literal(email), 'NULL') || ',' ||
    COALESCE(quote_literal(status), 'NULL') || ',' ||
    COALESCE(quote_literal(created_by_uuid), 'NULL') || ',' ||
    COALESCE(quote_literal(created_by_name), 'NULL') || ',' ||
    COALESCE(quote_literal(create_ts::text), 'NULL') || ',' ||
    COALESCE(quote_literal(insert_ts::text), 'NULL') || ',' ||
    COALESCE(quote_literal(role_value), 'NULL') || ',' ||
    COALESCE(quote_literal(first_name), 'NULL') || ',' ||
    COALESCE(quote_literal(last_name), 'NULL') || ',' ||
    COALESCE(quote_literal(full_name), 'NULL') || ',' ||
    COALESCE(quote_literal(job_title), 'NULL') || ',' ||
    COALESCE(quote_literal(mobile), 'NULL') || ',' ||
    COALESCE(quote_literal(hire_date::text), 'NULL') || ',' ||
    COALESCE(quote_literal(department), 'NULL') || ',' ||
    COALESCE(quote_literal(branch_name), 'NULL') || ',' ||
    COALESCE(quote_literal(branch_uuid), 'NULL') || ',' ||
    COALESCE(quote_literal(company), 'NULL') || ',' ||
    COALESCE(quote_literal(manager_uuid), 'NULL') || ',' ||
    COALESCE(quote_literal(manager_name), 'NULL') || ',' ||
    COALESCE(quote_literal(coach_uuid), 'NULL') || ',' ||
    COALESCE(quote_literal(coach_name), 'NULL') || ',' ||
    COALESCE(quote_literal(next_activity_deadline::text), 'NULL') || ',' ||
    COALESCE(quote_literal(tags), 'NULL') || ',' ||
    COALESCE(quote_literal(referral_code), 'NULL') || 
    ');' AS insert_statement
FROM users
ORDER BY user_fact_id;
```

Copy the output and save it as `users_inserts.sql`.

### Step 2: Clear Production Data

Run in **PRODUCTION** SQL console:

```sql
-- Disable constraints temporarily
SET session_replication_role = 'replica';

-- Clear all data
TRUNCATE TABLE task_module_wise, module_security, latest_role_group, project_fact, user_roles, users RESTART IDENTITY CASCADE;
```

### Step 3: Run INSERT Statements

Paste and execute all the INSERT statements you copied from development into the **PRODUCTION** SQL console.

### Step 4: Re-enable Constraints

```sql
-- Re-enable constraints
SET session_replication_role = 'origin';

-- Validate
SELECT COUNT(*) FROM users;
SELECT COUNT(*) FROM project_fact;
```

---

## 📊 Quick Validation Checklist

After sync, run these queries in production to verify:

```sql
-- 1. Check all tables have data
SELECT 
    (SELECT COUNT(*) FROM users) AS users_count,
    (SELECT COUNT(*) FROM project_fact) AS projects_count,
    (SELECT COUNT(*) FROM user_roles) AS roles_count,
    (SELECT COUNT(*) FROM task_module_wise) AS tasks_count;

-- 2. Verify admin users exist
SELECT email, full_name, role_value 
FROM users 
WHERE role_value = 'ADMIN' 
LIMIT 5;

-- 3. Check departments are populated
SELECT department, COUNT(*) AS employee_count
FROM users
WHERE department IS NOT NULL
GROUP BY department
ORDER BY employee_count DESC;

-- 4. Verify branch data
SELECT DISTINCT branch_name, branch_uuid
FROM users
WHERE branch_name IS NOT NULL;

-- 5. Check user relationships (manager/coach)
SELECT 
    COUNT(*) FILTER (WHERE manager_uuid IS NOT NULL) AS users_with_manager,
    COUNT(*) FILTER (WHERE coach_uuid IS NOT NULL) AS users_with_coach
FROM users;
```

All counts should match your development database!

---

## 🔄 If Something Goes Wrong - Rollback

```bash
# Restore from backup
pg_restore -h <prod_host> -U <prod_user> -d <prod_database> --clean production_backup_YYYYMMDD_HHMMSS.dump
```

---

## ⏱️ Estimated Time

- Small database (<1000 rows): 5-10 minutes
- Medium database (1000-10000 rows): 15-30 minutes  
- Large database (>10000 rows): 30-60 minutes

---

## 🎯 Success Criteria

✅ All table row counts match development  
✅ At least one ADMIN user can login  
✅ Department field is populated for users  
✅ Branch information exists  
✅ Manager/coach relationships are valid  
✅ Application loads without errors

