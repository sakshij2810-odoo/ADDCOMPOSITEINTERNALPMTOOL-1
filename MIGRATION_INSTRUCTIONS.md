# Database Migration Instructions: Development to Production

## ⚠️ IMPORTANT - READ FIRST

**This migration will:**
- Create 6 new tables in production
- Add constraints and foreign keys
- Insert data from development database
- **This is a DESTRUCTIVE operation if not done correctly**

**Prerequisites:**
1. ✅ You have access to the production database through Replit's Database pane
2. ✅ You have verified the production database backup exists
3. ✅ You understand that I (the agent) cannot access production directly

---

## 📊 Migration Overview

### Missing Tables in Production:
1. `conversations` (0 rows to migrate)
2. `conversation_messages` (0 rows to migrate)
3. `conversation_participants` (0 rows to migrate)
4. `task_assignees` (13 rows to migrate)
5. `task_module_wise` (3 rows to migrate)
6. `task_user_taskboard` (12 rows to migrate)

### Total Data to Migrate:
- **28 rows** across 3 tables with data
- **3 empty tables** for chat functionality
- **Multiple constraints** and foreign keys

---

## 🚀 Step-by-Step Migration Process

### STEP 1: Backup Production Database
**CRITICAL: Do this first!**

1. Go to Replit Database pane
2. Switch to **Production Database**
3. Click on the "⋮" menu → "Export"
4. Download the backup file
5. **Save it in a safe location**

### STEP 2: Review Migration Script

1. Open `database_migration_to_production.sql`
2. Review the changes:
   - Tables to be created
   - Constraints to be added
   - Data to be inserted
3. Verify everything looks correct

### STEP 3: Execute Migration

**Option A: Using Database Pane (Recommended)**
1. Open Replit Database pane
2. Switch to **Production Database**
3. Click "Run SQL Query"
4. Copy and paste the **entire content** of `database_migration_to_production.sql`
5. Click "Execute"
6. Wait for completion (may take 30-60 seconds)

**Option B: Using psql CLI**
```bash
# If you have direct psql access
psql $PRODUCTION_DATABASE_URL -f database_migration_to_production.sql
```

### STEP 4: Verify Migration Success

Run these verification queries in Production:

```sql
-- Check all tables exist
SELECT table_name 
FROM information_schema.tables 
WHERE table_schema = 'public' 
ORDER BY table_name;

-- Check row counts
SELECT 'conversations' as table_name, COUNT(*) as row_count FROM conversations
UNION ALL
SELECT 'conversation_messages', COUNT(*) FROM conversation_messages
UNION ALL
SELECT 'conversation_participants', COUNT(*) FROM conversation_participants
UNION ALL
SELECT 'task_assignees', COUNT(*) FROM task_assignees
UNION ALL
SELECT 'task_module_wise', COUNT(*) FROM task_module_wise
UNION ALL
SELECT 'task_user_taskboard', COUNT(*) FROM task_user_taskboard;
```

**Expected Results:**
- conversations: 0 rows
- conversation_messages: 0 rows
- conversation_participants: 0 rows
- task_assignees: 13 rows
- task_module_wise: 3 rows
- task_user_taskboard: 12 rows

### STEP 5: Test Application

1. Restart your backend services
2. Test the following features:
   - Task list loads correctly
   - Chat functionality works (if implemented)
   - No errors in console
3. Verify data integrity

---

## 🔄 Rollback Procedure

**If migration fails or causes issues:**

1. Open `database_migration_rollback.sql`
2. Execute in Production database through Database pane
3. This will:
   - Drop all constraints
   - Drop all newly created tables
   - Return production to pre-migration state
4. Restore from backup if needed

**Rollback Command:**
```bash
psql $PRODUCTION_DATABASE_URL -f database_migration_rollback.sql
```

---

## 📝 Post-Migration Checklist

- [ ] All tables created successfully
- [ ] Row counts match expected values
- [ ] Constraints and foreign keys added
- [ ] Application loads without errors
- [ ] Task list displays correctly
- [ ] Chat functionality works (if applicable)
- [ ] No data loss or corruption
- [ ] Backend services restarted

---

## ⚠️ Troubleshooting

### Issue: Foreign Key Constraint Error
**Cause:** task_user_taskboard must be created before task_assignees
**Solution:** The migration script handles this correctly, but if error occurs:
1. Run rollback script
2. Re-execute migration script

### Issue: Duplicate Key Error
**Cause:** Data already exists in production
**Solution:** The migration uses `ON CONFLICT DO NOTHING` to handle this

### Issue: Sequence Out of Sync
**Cause:** Auto-increment sequences not updated
**Solution:** The migration resets sequences automatically

### Issue: Permission Denied
**Cause:** Insufficient database permissions
**Solution:** Ensure you're using production database credentials with write access

---

## 📞 Support

If you encounter issues:
1. Check the error message carefully
2. Run the rollback script if needed
3. Review the backup before making changes
4. Contact database administrator if persistent issues

---

## 🎯 Summary

**Files Created:**
1. `database_migration_to_production.sql` - Main migration script
2. `database_migration_rollback.sql` - Rollback/cleanup script
3. `MIGRATION_INSTRUCTIONS.md` - This guide

**What Gets Migrated:**
- 6 new tables with all constraints
- 28 rows of task and assignee data
- Foreign key relationships
- Indexes and sequences

**Safety Features:**
- `IF NOT EXISTS` on table creation
- `ON CONFLICT DO NOTHING` on data inserts
- Sequence reset after data load
- Complete rollback script provided

---

**Remember: Always backup before migration! 💾**
