# Production Database Sync - Complete Instructions

## 📊 **What This Script Does:**

The SQL file `production-sync-from-json.sql` will:
1. **Delete ALL production data** (keeps table structure)
2. **Insert 164 records** from your JSON files
3. **Sync production to match development database**

---

## 📋 **Data Being Inserted:**

| Table | Records |
|-------|---------|
| company_information | 1 |
| branch_offices | 1 |
| departments | 7 |
| user_roles | 3 |
| latest_role_group | 4 |
| users | 26 |
| module_security | 13 |
| project_fact | 64 |
| task_module_wise | 20 |
| task_assignees | 13 |
| task_user_taskboard | 12 |
| **TOTAL** | **164 records** |

---

## ⚠️ **CRITICAL - Before You Begin:**

### **1. CREATE BACKUP (MANDATORY!)**
```bash
# Create production database backup
pg_dump -h <your_prod_host> -U <username> -d <prod_database> -F c -f production_backup_$(date +%Y%m%d_%H%M%S).dump
```

### **2. Schedule Maintenance Window**
- Notify all users - system will be unavailable
- Estimated downtime: 10-15 minutes
- All users must be logged out

### **3. Test Rollback Plan**
Know how to restore from backup:
```bash
pg_restore -h <prod_host> -U <username> -d <prod_database> --clean production_backup_YYYYMMDD_HHMMSS.dump
```

---

## 🚀 **How to Run the SQL Script:**

### **Option 1: Using Command Line (Recommended)**

```bash
# Connect to production database and run the script
psql -h <production_host> -U <username> -d <production_database> -f production-sync-from-json.sql
```

### **Option 2: Using SQL Console**

1. Open your production database SQL console
2. Copy the entire contents of `production-sync-from-json.sql`
3. Paste into the SQL console
4. Execute the script
5. Review the output for any errors

---

## ✅ **What Happens Step by Step:**

### **Step 1: Disable Constraints** (1 second)
```sql
SET session_replication_role = 'replica';
```

### **Step 2: Clear All Data** (5 seconds)
```sql
TRUNCATE TABLE task_assignees RESTART IDENTITY CASCADE;
TRUNCATE TABLE task_user_taskboard RESTART IDENTITY CASCADE;
-- ... (clears all 11 tables)
```

### **Step 3: Insert JSON Data** (5-8 seconds)
- Inserts 164 records across 11 tables
- Data inserted in proper dependency order

### **Step 4: Re-enable Constraints** (1 second)
```sql
SET session_replication_role = 'origin';
```

### **Step 5: Update Sequences** (2 seconds)
- Resets auto-increment counters

### **Step 6: Validation** (3 seconds)
- Checks row counts
- Validates admin users
- Verifies relationships

---

## 📊 **Expected Results:**

After successful execution, you should see:

```
Table                  | Row Count
-----------------------|----------
company_information    | 1
branch_offices         | 1
departments            | 7
user_roles             | 3
latest_role_group      | 4
users                  | 26
module_security        | 13
project_fact           | 64
task_module_wise       | 20
task_assignees         | 13
task_user_taskboard    | 12
```

---

## ✅ **Post-Sync Validation Checklist:**

After running the script, verify:

- [ ] All row counts match the expected values above
- [ ] At least one ADMIN user exists
- [ ] Department data is populated (7 departments)
- [ ] Branch information exists (Addcomposites oy)
- [ ] Users have manager/coach relationships
- [ ] Projects exist (64 total)
- [ ] No errors in the SQL output
- [ ] Application can connect and login works

---

## 🔍 **Quick Validation Queries:**

Run these in production after sync:

```sql
-- 1. Check all table counts
SELECT 'users' AS table_name, COUNT(*) FROM users
UNION ALL SELECT 'project_fact', COUNT(*) FROM project_fact
UNION ALL SELECT 'departments', COUNT(*) FROM departments;

-- 2. Check admin users
SELECT email, full_name, role_value 
FROM users 
WHERE role_value = 'ADMIN';

-- 3. Check departments
SELECT department_name 
FROM departments 
WHERE status = 'ACTIVE';

-- 4. Check company info
SELECT company_name, branch_name 
FROM company_information, branch_offices;
```

---

## 🆘 **If Something Goes Wrong:**

### **Immediate Actions:**

1. **STOP** - Don't proceed further
2. **Restore from backup** immediately:
   ```bash
   pg_restore -h <prod_host> -U <prod_user> -d <prod_database> --clean production_backup.dump
   ```
3. **Verify restoration** - Check row counts and sample data
4. **Analyze error** - Review SQL output for error messages
5. **Contact support** if needed

---

## 💡 **Common Issues:**

| Issue | Solution |
|-------|----------|
| "relation does not exist" | Table name mismatch - verify table names in production |
| "duplicate key value" | Sequence not reset - run the UPDATE SEQUENCES section |
| "foreign key violation" | Data dependency issue - check parent records exist |
| "permission denied" | User lacks necessary permissions - use superuser |

---

## ⏱️ **Estimated Timeline:**

- Backup creation: 2-5 minutes
- SQL execution: 10-15 seconds
- Validation: 1-2 minutes
- Total downtime: 10-15 minutes

---

## 📝 **Success Indicators:**

✅ Script runs without errors  
✅ All tables show expected row counts  
✅ Admin user can login (pravin.luthada@addcomposites.com)  
✅ Dashboard loads with 64 projects  
✅ Department dropdown shows 7 departments  
✅ Employee data includes manager/coach relationships  

---

## 🎯 **Next Steps After Success:**

1. Test application login
2. Verify dashboard displays correctly
3. Check user profiles and permissions
4. Confirm projects are visible
5. Test task assignments
6. Notify users that system is back online

---

## 📞 **Need Help?**

If you encounter any issues:
1. Save the SQL output/error messages
2. Check row counts in production
3. Verify backup is accessible
4. Don't panic - you have a backup!

---

**File Location:** `production-sync-from-json.sql` (162 KB)

**Generated:** October 17, 2025

**Total Records:** 164 across 11 tables
