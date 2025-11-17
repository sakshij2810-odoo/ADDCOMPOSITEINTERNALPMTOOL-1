# Phase 0 & Phase 1 - Comprehensive Testing Checklist

**Testing Date**: November 17, 2025  
**Tested By**: _________________  
**Environment**: Development / Production

---

## 🏗️ PHASE 0: FOUNDATION & DATABASE SETUP

### Database Schema ✅ Auto-Verified

- [x] **Database Initialization**
  - Schema loads automatically on server startup
  - All 45 tables created with `op_*` prefix
  - Seed data loaded successfully
  - Foreign key constraints in place
  - All indexes created

**Verification**: Backend logs show successful initialization on startup

---

## 📁 PHASE 1: PROJECTS MODULE - TESTING CHECKLIST

### Test Environment Setup

**Pre-Testing Steps**:
1. Ensure both workflows are running (Frontend + Backend)
2. Login to the application
3. Navigate to OpenProject section
4. Access `/openproject/projects`

---

## 1️⃣ Core Project Features

### 1.1 Create Project ✅

**Test Steps**:
1. Click "Create Project" button
2. Fill in:
   - Name: "Test Project Alpha"
   - Description: "This is a test project for validation"
   - Identifier: (should auto-generate as "test-project-alpha")
   - Status: Active
   - Visibility: Public
   - Start Date: [Today]
   - Due Date: [One month from today]
3. Click "Create"

**Expected Results**:
- [ ] Project created successfully
- [ ] Toast notification shows success
- [ ] Project appears in the list
- [ ] Identifier auto-generated correctly
- [ ] All fields saved correctly

---

### 1.2 Edit Project ✅

**Test Steps**:
1. Click menu (⋮) on "Test Project Alpha"
2. Select "Edit"
3. Update:
   - Name: "Test Project Alpha - Updated"
   - Description: "Updated description"
   - Status: On Hold
4. Click "Save"

**Expected Results**:
- [ ] Project updated successfully
- [ ] Changes reflected immediately in list
- [ ] Status chip changes color
- [ ] Toast notification shows success

---

### 1.3 Archive Project ✅

**Test Steps**:
1. Click menu (⋮) on any project
2. Select "Archive"
3. Confirm the action

**Expected Results**:
- [ ] Confirmation dialog appears
- [ ] Project status changes to "archived"
- [ ] Project still visible with "Archived" status
- [ ] Can filter to hide archived projects

---

### 1.4 Delete Project ⚠️

**Test Steps**:
1. Click menu (⋮) on a test project
2. Select "Delete"
3. Confirm the action

**Expected Results**:
- [ ] Confirmation dialog appears
- [ ] Project removed from database
- [ ] Project no longer appears in list
- [ ] Toast notification confirms deletion

---

### 1.5 View Project Details ✅

**Test Steps**:
1. Click on any project name in the list
2. Verify all tabs load:
   - Overview
   - Members
   - Settings

**Expected Results**:
- [ ] Project details page loads
- [ ] Breadcrumb navigation shows: Home → Projects → [Project Name]
- [ ] Overview tab shows description and progress
- [ ] All project information displays correctly

---

### 1.9 Progress Tracking Widget ✅

**Test Steps**:
1. View project details (Overview tab)
2. Check the Progress card

**Expected Results**:
- [ ] Progress bar displays current percentage (0-100%)
- [ ] Percentage text shows below the bar
- [ ] Visual matches the value (e.g., 50% shows half-filled bar)

---

## 2️⃣ Project Members & Permissions

### 2.1 Add Member ✅

**Test Steps**:
1. Go to project details → Members tab
2. Click "Add Member"
3. Select a user from the dropdown
4. Select one or more roles (e.g., "Project Admin", "Member")
5. Click "Add"

**Expected Results**:
- [ ] User selector loads real company users
- [ ] User added successfully
- [ ] User appears in members table
- [ ] Role badges display correctly
- [ ] Toast notification confirms addition

---

### 2.2 Remove Member ✅

**Test Steps**:
1. Go to Members tab
2. Click "Remove" on a member
3. Confirm the action

**Expected Results**:
- [ ] Confirmation dialog appears
- [ ] Member removed from list
- [ ] Member count decreases
- [ ] Toast notification confirms removal

---

### 2.3 Assign Multiple Roles ✅

**Test Steps**:
1. Add a member with multiple roles (e.g., "Member" + "Developer")
2. Verify the member appears with both role badges

**Expected Results**:
- [ ] Multiple role selection works in dialog
- [ ] All assigned roles display as chips
- [ ] Backend stores all roles correctly

---

## 3️⃣ Project Lists & Filtering

### 3.1 Global Projects List ✅

**Test Steps**:
1. Navigate to `/openproject/projects`
2. Verify all projects display in table view

**Expected Results**:
- [ ] All projects load successfully
- [ ] Table shows: Name, Identifier, Status, Progress, Members, Work Packages, Created By, Dates
- [ ] No errors in console
- [ ] Loading state shows before data loads

---

### 3.2 My Projects Filter ✅ **NEW**

**Test Steps**:
1. Switch to "My Projects" tab
2. Verify only projects where you are creator or member appear

**Expected Results**:
- [ ] Tab switches successfully
- [ ] Projects filtered to only show your projects
- [ ] Count matches number of projects shown
- [ ] Can switch back to "All Projects" tab

---

### 3.3 Status Filter ✅ **NEW**

**Test Steps**:
1. Set status filter to "Active"
2. Verify only active projects appear
3. Set to "Archived"
4. Verify only archived projects appear
5. Set to "On Hold"
6. Verify only on-hold projects appear
7. Set to "All"

**Expected Results**:
- [ ] Status dropdown shows all options: All, Active, Archived, On Hold
- [ ] Filtering works correctly for each status
- [ ] Changing filter triggers re-fetch
- [ ] Results update immediately

---

### 3.4 Search Projects ✅

**Test Steps**:
1. Type "test" in search box
2. Wait 500ms (debounce delay)
3. Verify only matching projects appear

**Expected Results**:
- [ ] Search is debounced (doesn't search on every keystroke)
- [ ] Searches in name and description
- [ ] Results filter correctly
- [ ] Clearing search shows all projects again

---

### 3.5 Sort Projects ✅ **NEW**

**Test Steps**:
Test each sort option:
1. **Newest First** - Projects sorted by creation date (newest first)
2. **Oldest First** - Projects sorted by creation date (oldest first)
3. **Name (A-Z)** - Projects sorted alphabetically
4. **Name (Z-A)** - Projects sorted reverse alphabetically
5. **Identifier (A-Z)** - Projects sorted by identifier (or name if no identifier)
6. **Identifier (Z-A)** - Projects sorted by identifier descending
7. **Recently Updated** - Projects sorted by update timestamp (newest first)
8. **Least Recently Updated** - Projects sorted by update timestamp (oldest first)

**Expected Results**:
- [ ] Sort dropdown shows all 8 options
- [ ] Each sort option works correctly
- [ ] Identifier sort seamlessly blends projects with/without identifiers
- [ ] Projects without identifiers show name in filled chip (italic, reduced opacity)
- [ ] Projects with identifiers show identifier in outlined chip
- [ ] No errors in console

---

### 3.6 Combined Filters ✅ **NEW**

**Test Steps**:
1. Switch to "My Projects" tab
2. Set status to "Active"
3. Type "test" in search
4. Set sort to "Recently Updated"
5. Verify all filters work together

**Expected Results**:
- [ ] All filters apply simultaneously
- [ ] Results are filtered AND sorted correctly
- [ ] No conflicts between filters
- [ ] Performance is acceptable (fast queries)

---

## 4️⃣ Project Settings

### 4.1 Update Project Settings ✅

**Test Steps**:
1. Go to project details → Settings tab
2. Update:
   - Status (Active/Archived/On Hold)
   - Visibility (Public/Private)
   - Start Date
   - Due Date
3. Click "Save Changes"

**Expected Results**:
- [ ] Settings tab loads all current values
- [ ] All fields are editable
- [ ] Changes save successfully
- [ ] Toast notification confirms save
- [ ] Changes persist after page refresh

---

## 5️⃣ Navigation & UI

### 5.1 Breadcrumb Navigation ✅

**Test Steps**:
1. Navigate through: Projects List → Project Details
2. Click breadcrumb links to navigate back

**Expected Results**:
- [ ] Breadcrumbs show: Home → Projects → [Project Name]
- [ ] Each breadcrumb is clickable
- [ ] Navigation works correctly

---

### 5.2 Responsive UI ✅

**Test Steps**:
1. Test on different screen sizes (desktop, tablet, mobile)
2. Verify all elements are accessible

**Expected Results**:
- [ ] Layout adapts to screen size
- [ ] No horizontal scrolling on mobile
- [ ] Buttons and controls are accessible
- [ ] Tables are readable on all devices

---

## 6️⃣ Performance & Scalability

### 6.1 Database Indexes ✅

**Test Verification** (SQL Queries):
```sql
-- Verify all indexes exist
SELECT indexname, indexdef FROM pg_indexes 
WHERE tablename = 'op_projects' 
ORDER BY indexname;

SELECT indexname, indexdef FROM pg_indexes 
WHERE tablename = 'op_members' 
ORDER BY indexname;
```

**Expected Indexes on op_projects**:
- [ ] idx_op_projects_create_ts (create_ts DESC)
- [ ] idx_op_projects_created_by (created_by_uuid)
- [ ] idx_op_projects_identifier (identifier)
- [ ] idx_op_projects_identifier_name (COALESCE(identifier, name))
- [ ] idx_op_projects_parent_id (parent_id)
- [ ] idx_op_projects_status (status)
- [ ] idx_op_projects_status_create_ts (status, create_ts DESC)
- [ ] idx_op_projects_update_ts (update_ts DESC)

**Expected Indexes on op_members**:
- [ ] idx_op_members_project_id (project_id)
- [ ] idx_op_members_project_user (project_id, user_uuid)
- [ ] idx_op_members_user_uuid (user_uuid)

---

### 6.2 Query Performance ✅

**Test Steps**:
1. Create 20+ test projects
2. Test filtering, sorting, and search
3. Observe response times

**Expected Results**:
- [ ] List loads in < 500ms with 20+ projects
- [ ] Filters apply in < 300ms
- [ ] Search results appear in < 500ms (after debounce)
- [ ] No noticeable lag in UI

---

## 7️⃣ Error Handling

### 7.1 Validation Errors ⚠️

**Test Steps**:
1. Try to create project without name
2. Try to add duplicate identifier
3. Try to remove last member with critical role

**Expected Results**:
- [ ] Form validation prevents submission
- [ ] Clear error messages display
- [ ] User can correct and retry
- [ ] No data corruption

---

### 7.2 Network Errors ⚠️

**Test Steps**:
1. Stop backend server
2. Try to load projects list
3. Try to create/edit project

**Expected Results**:
- [ ] Error message displays
- [ ] No blank screens
- [ ] User can retry after backend restarts
- [ ] No unhandled exceptions

---

## 8️⃣ Edge Cases

### 8.1 Empty States ✅

**Test Steps**:
1. Filter to show 0 results
2. View project with 0 members

**Expected Results**:
- [ ] "No projects found" message displays
- [ ] Helpful text suggests creating first project
- [ ] No broken UI elements

---

### 8.2 Special Characters ⚠️

**Test Steps**:
1. Create project with name: "Test & <Project> #1"
2. Create project with description containing emojis
3. Search for special characters

**Expected Results**:
- [ ] Special characters handled correctly
- [ ] No HTML injection
- [ ] No XSS vulnerabilities
- [ ] Display renders correctly

---

## 📊 TESTING SUMMARY

### Completion Checklist

**Phase 0 - Foundation**:
- [ ] Database schema initialized successfully
- [ ] All 45 tables created
- [ ] Seed data loaded
- [ ] Indexes created

**Phase 1 - Projects Module**:
- [ ] Create project works
- [ ] Edit project works
- [ ] Archive project works
- [ ] Delete project works
- [ ] View project details works
- [ ] Add members works
- [ ] Remove members works
- [ ] Multiple roles per member works
- [ ] Global projects list works
- [ ] My Projects filter works ✨
- [ ] Status filter works ✨
- [ ] Search works
- [ ] All 8 sort options work ✨
- [ ] Combined filters work ✨
- [ ] Settings update works
- [ ] Progress widget displays
- [ ] Navigation works
- [ ] Performance is acceptable
- [ ] No console errors
- [ ] No LSP errors

### Issues Found

| # | Feature | Issue Description | Severity | Status |
|---|---------|-------------------|----------|--------|
| 1 |         |                   |          |        |
| 2 |         |                   |          |        |
| 3 |         |                   |          |        |

### Sign-Off

**Tested By**: _________________  
**Date**: _________________  
**Status**: [ ] PASS [ ] FAIL [ ] PARTIAL  

**Notes**:
_______________________________________________________________________
_______________________________________________________________________
_______________________________________________________________________

---

## 🎯 Next Steps After Testing

**If All Tests Pass**:
- ✅ Phase 0 and Phase 1 are production-ready
- ✅ Proceed to Phase 2: Work Packages Module
- ✅ Update deployment documentation

**If Issues Found**:
- Document all issues in the table above
- Prioritize fixes (Critical → High → Medium → Low)
- Retest after fixes applied
