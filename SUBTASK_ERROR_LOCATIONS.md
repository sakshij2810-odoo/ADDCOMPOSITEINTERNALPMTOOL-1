# SubTask CRUD Errors - Exact File Locations

## 🔴 CRITICAL ISSUES

### 1. DELETE OPERATION NOT IMPLEMENTED
**File:** `ADDCOMP PM TOOL/Nove_Frontend/src/views/application/tasks/taskList/SubTaskModule.tsx`  
**Lines:** 192-196

```typescript
const handleDelete = (idx: number) => {
  const updated = [...subtasks];
  updated.splice(idx, 1);
  setSubtasks(updated);
}
```

**Missing Redux Action:**
- File: `ADDCOMP PM TOOL/Nove_Frontend/src/redux/child-reducers/taskList/taskList.actions.ts`
- Missing: `deleteSubTaskListItemAsync` action (not present in file)

**Backend Endpoint (EXISTS but NOT USED):**
- File: `ADDCOMP PM TOOL/Nove_Backend/microservices/task-service/working-task-server.js`
- Lines: 1272-1298
- Endpoint: `DELETE /api/v1/task/delete-task/:uuid`

---

### 2. RACE CONDITIONS IN UPDATE OPERATIONS
**File:** `ADDCOMP PM TOOL/Nove_Frontend/src/views/application/tasks/taskList/SubTaskModule.tsx`  
**Lines:** 140-163

```typescript
const handleRowUpdate = (index: number, field: string, value: any) => {
  const updated = [...subtasks];
  updated[index] = { ...updated[index], [field]: value };
  setSubtasks(updated);  // LINE 148: Updates BEFORE API call
  
  dispatch(
    upsertSubTaskListItemAsync({
      task: { ...updated[index], [field]: value },
      onSuccess: () => {
        // LINE 159: COMMENTED OUT - won't refresh from server
        // dispatch(fetchSubTaskListAsync({ parent_uuid: parentTaskUuid }));
      }
    })
  );
};
```

---

### 3. TOGGLE COMPLETE NOT PERSISTED
**File:** `ADDCOMP PM TOOL/Nove_Frontend/src/views/application/tasks/taskList/SubTaskModule.tsx`  
**Lines:** 200-204

```typescript
const onToggleComplete = (idx: number) => {
  const updated = [...subtasks];
  updated[idx].status = completedStatuses.includes(updated[idx].status) ? 'TODO' : 'COMPLETED';
  setSubtasks(updated);  // LINE 203: Only updates UI
}
```

**Related Commented Code:**
- Lines: 416-430 (Checkbox toggle commented out)

---

### 4. ERROR HANDLING GAPS
**File:** `ADDCOMP PM TOOL/Nove_Frontend/src/views/application/tasks/taskList/SubTaskModule.tsx`  
**Lines:** 114-136

```typescript
dispatch(
  upsertSubTaskListItemAsync({
    task: { ...values, ... },
    onSuccess: () => {
      // Line 125-134: onSuccess exists
      setSaveLoading(false);  // LINE 131
    }
    // MISSING: onError callback
  })
);
```

**Also affects:**
- Line 97: `saveLoading` state definition
- Line 151-162: `handleRowUpdate` - also missing onError

---

## 🟠 HIGH PRIORITY ISSUES

### 5. INCOMPLETE FORMIK VALIDATION
**File:** `ADDCOMP PM TOOL/Nove_Frontend/src/views/application/tasks/taskList/SubTaskModule.tsx`  
**Lines:** 106-110

```typescript
validate: (values) => {
  const errors: any = {};
  if (!values.title) errors.title = 'Title is required';
  return errors;  // LINE 109: Only validates title
}
```

**Missing validation for:**
- Line 582-598: assignee field (no validation)
- Line 600-607: priority field (no validation)
- Line 609-612: due_date field (no validation)

---

### 6. SUBTASK FETCH ERROR HANDLING
**File:** `ADDCOMP PM TOOL/Nove_Frontend/src/views/application/tasks/taskList/SubTaskModule.tsx`  
**Lines:** 180-188

```typescript
const fetchList = () => {
  if (parentTaskUuid) {  // LINE 181: Only checks existence
    dispatch(fetchSubTaskListAsync({ parent_uuid: parentTaskUuid }));
  }
};

React.useEffect(() => {
  fetchList();  // LINE 187: Runs on every parentTaskUuid change
}, [parentTaskUuid]);
```

**Cleanup Issue:**
- Lines: 206-210

```typescript
React.useEffect(() => {
  return () => {
    dispatch(clearSubTaskListItem());  // LINE 208: Might clear needed data
  };
}, []);
```

---

### 7. FILE UPLOAD MAPPING PROBLEM
**File:** `ADDCOMP PM TOOL/Nove_Frontend/src/views/application/tasks/taskList/SubTaskModule.tsx`  
**Problem:** No file upload UI in entire component (missing from lines 552-637 add form)

**Backend Mapping:**
- File: `ADDCOMP PM TOOL/Nove_Frontend/src/redux/child-reducers/taskList/taskList.actions.ts`
- Line 46: `upload_file: attachments,` (supports file upload)
- Line 87: `const uploadFilePaths = frontendTask.upload_file?.map((file) => file.path) || [];`

---

### 8. ASSIGNEE DATA STRUCTURE MISMATCH
**File:** `ADDCOMP PM TOOL/Nove_Frontend/src/views/application/tasks/taskList/SubTaskModule.tsx`  
**Lines:** 482-494

```typescript
<UserAutoSearchMultiSelectPopover
  value={(Array.isArray(row?.assignee) ? row.assignee : []).map((asgn: IAssignee) => ({
    user_uuid: asgn.assignee_uuid,
    user_name: asgn.assignee_name,
    user_email: asgn.assignee_email,
  }))}
  // ...
/>
```

**Also at:**
- Lines 582-598: Similar mapping in add form

---

## 🟡 MEDIUM PRIORITY ISSUES

### 9. PARENT-CHILD RELATIONSHIP ISSUES
**File:** `ADDCOMP PM TOOL/Nove_Frontend/src/views/application/tasks/taskList/SubTaskModule.tsx`  
**Lines:** 
- Line 104: `initialValues: { ...defaultSubtask, parent_uuid: parentTaskUuid }`
- Line 169: `setValues({ ...defaultSubtask, parent_uuid: parentTaskUuid });`

**Backend Validation (exists but frontend doesn't prevent):**
- File: `ADDCOMP PM TOOL/Nove_Backend/microservices/task-service/working-task-server.js`
- Lines 992-1003: Backend validates parent_uuid

---

### 10. DUPLICATE STATE MANAGEMENT
**File:** `ADDCOMP PM TOOL/Nove_Frontend/src/views/application/tasks/taskList/SubTaskModule.tsx`  
**Lines:**
- Line 87-88: Redux state `const { subTaskList: subTasks, subTaskListLoading: loading } = useSelector(...)`
- Line 90: Local state `const [subtasks, setSubtasks] = useState<ITaskListItem[]>([]);`
- Line 93-95: Temp state `const [tempTask, setTempTask] = useState<ITaskListItem>({...});`
- Lines 172-178: Sync effect

```typescript
React.useEffect(() => {
  if (Array.isArray(subTasks)) {
    setSubtasks(subTasks);  // LINE 174: Syncs Redux to local
  } else if (subTasks) {
    setSubtasks([subTasks]);  // LINE 176
  }
}, [subTasks]);
```

---

### 11. MISSING CRUD OPERATIONS IN REDUX
**File:** `ADDCOMP PM TOOL/Nove_Frontend/src/redux/child-reducers/taskList/taskList.actions.ts`  
**Missing Actions:**
- `deleteSubTaskListItemAsync` (not present in file)
- `createSubTaskListItemAsync` (not present in file)

**Existing Actions:**
- Line 239-263: `fetchSubTaskListAsync` ✅
- Line 354-386: `upsertSubTaskListItemAsync` ✅ (handles both create and update)

**File:** `ADDCOMP PM TOOL/Nove_Frontend/src/redux/child-reducers/taskList/taskList.reducer.ts`  
- Lines 25-28: `clearSubTaskListItem` reducer ✅
- Lines 120-132: `upsertSubTaskListItemAsync` reducers ✅
- Missing: Delete reducer cases ❌

---

### 12. LOADING STATE ISSUES
**File:** `ADDCOMP PM TOOL/Nove_Frontend/src/views/application/tasks/taskList/SubTaskModule.tsx`  
**Lines:**
- Line 87: `subTaskListLoading: loading` (from Redux, not used in UI)
- Line 97: `const [saveLoading, setSaveLoading] = React.useState<boolean>(false);` (only for form)
- Lines 299-668: Table container (no loading spinner shown)

---

### 13. TABLE HEADER CONDITIONAL RENDERING
**File:** `ADDCOMP PM TOOL/Nove_Frontend/src/views/application/tasks/taskList/SubTaskModule.tsx`  
**Lines:** 303-386

```typescript
{subtasks.length > 0 && (  // LINE 303: Conditional rendering
  <TableHead>
    {/* Lines 305-384: Header content */}
  </TableHead>
)}
```

---

### 14. COMPLETION PERCENTAGE CALCULATION
**File:** `ADDCOMP PM TOOL/Nove_Frontend/src/views/application/tasks/taskList/SubTaskModule.tsx`  
**Lines:** 218-221

```typescript
const safeSubTasks = Array.isArray(subTasks) ? subTasks : [];  // LINE 218: Uses Redux
const completedCount = safeSubTasks.filter((t) => t.status === 'COMPLETED').length;  // LINE 219
const totalCount = safeSubTasks.length;  // LINE 220
const completionPercentage = totalCount > 0 ? (completedCount / totalCount) * 100 : 0;  // LINE 221
```

**Related Definition:**
- Line 198: `const completedStatuses = ['COMPLETED', 'DEPLOYED', 'READY_TO_PUBLISH'];`
- Issue: Line 219 only checks 'COMPLETED', not all completed statuses

**Display Location:**
- Lines 280-295: Progress bar

---

### 15. FIELD MAPPING INCONSISTENCIES
**File:** `ADDCOMP PM TOOL/Nove_Frontend/src/redux/child-reducers/taskList/taskList.actions.ts`  
**Lines:**
- Line 39: `task_uuid: backendTask.task_module_wise_uuid || backendTask.task_uuid || '',`
- Line 40: `type: backendTask.module_name === 'PROJECT' ? 'project' : 'project',`
- Line 41: `type_name: backendTask.type_name || backendTask.module_name || '',`
- Line 42: `type_uuid: backendTask.module_reference_code_or_id || backendTask.type_uuid || '',`
- Line 90: `task_module_wise_uuid: frontendTask.task_uuid || null,`

---

## 🟢 LOW PRIORITY ISSUES

### 16. NO OPTIMISTIC UPDATES
**File:** `ADDCOMP PM TOOL/Nove_Frontend/src/views/application/tasks/taskList/SubTaskModule.tsx`  
**Affects:**
- Lines 140-163: `handleRowUpdate` function
- Lines 111-137: Form submission in `onSubmit`

---

### 17. SUBTASK DIALOG INTEGRATION
**File:** `ADDCOMP PM TOOL/Nove_Frontend/src/views/application/tasks/taskList/SubTaskModule.tsx`  
**Lines:**
- Line 96: `const [selectedTaskOne, setSelectedTaskOne] = React.useState<ITaskListItem | null>(null);`
- Lines 212-215: `handleAddTaskOne` callback
- Lines 670-678: `ManageTaskDialog` component usage

```typescript
<ManageTaskDialog
  task={selectedTaskOne}
  onAdd={handleAddTaskOne}
  onClose={() => setSelectedTaskOne(null)}
  setLoading={setSaveLoading}
  type="Subtask"  // LINE 676
/>
```

---

### 18. UNUSED/COMMENTED CODE
**File:** `ADDCOMP PM TOOL/Nove_Frontend/src/views/application/tasks/taskList/SubTaskModule.tsx`  
**Lines:**
- Lines 381-383: Actions column commented
- Lines 416-430: Checkbox completion toggle commented
- Lines 447-455: Overdue chip commented
- Lines 528-545: Menu actions commented

```typescript
// LINE 381-383
{/* <TableCell sx={{ fontWeight: 700, fontSize: "0.95rem", color: "primary.main", py: 1, width: 60 }}>
  Actions
</TableCell> */}

// LINE 416-430
{/* <IconButton
  size="small"
  onClick={(e) => {
    e.stopPropagation();
    onToggleComplete(index);
  }}
  ...
>
  {isCompleted ? <CheckCircleIcon /> : <RadioButtonUncheckedIcon />}
</IconButton> */}

// LINE 447-455
{/* {isOverdue && (
  <Chip
    label="Overdue"
    size="small"
    color="error"
    variant="outlined"
    sx={{ mt: 0.5, fontSize: "0.7rem" }}
  />
)} */}

// LINE 528-545
{/* <TableCell sx={{ py: 1, px: 1.5 }}>
  <IconButton
    size="small"
    onClick={(e) => {
      e.stopPropagation();
      // Add menu logic here
    }}
    ...
  >
    <MoreVertIcon />
  </IconButton>
</TableCell> */}
```

---

### 19. PROGRESS BAR TIMING
**File:** `ADDCOMP PM TOOL/Nove_Frontend/src/views/application/tasks/taskList/SubTaskModule.tsx`  
**Lines:** 280-295

```typescript
{totalCount > 0 && (  // LINE 280
  <Box sx={{ width: '100%', mt: 1 }}>
    <LinearProgress
      variant="determinate"
      value={completionPercentage}  // LINE 284: Calculated earlier at lines 218-221
      sx={{
        height: 8,
        borderRadius: 4,
        backgroundColor: 'grey.200',
        '& .MuiLinearProgress-bar': {
          borderRadius: 4,
        },
      }}
    />
  </Box>
)}
```

---

### 20. SEARCH/FILTER MISSING
**File:** `ADDCOMP PM TOOL/Nove_Frontend/src/views/application/tasks/taskList/SubTaskModule.tsx`  
**Problem:** Missing throughout entire component (lines 1-684)

**Features Present in Parent Task (for reference):**
- File: `ADDCOMP PM TOOL/Nove_Frontend/src/views/application/tasks/taskList/TaskList.tsx`
- Search/filter components exist there but not in SubTaskModule

---

## 📁 SUMMARY OF FILES WITH ISSUES

### Frontend Files
1. **`ADDCOMP PM TOOL/Nove_Frontend/src/views/application/tasks/taskList/SubTaskModule.tsx`**
   - Total Lines: 684
   - Issues: 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 12, 13, 14, 16, 17, 18, 19, 20

2. **`ADDCOMP PM TOOL/Nove_Frontend/src/redux/child-reducers/taskList/taskList.actions.ts`**
   - Total Lines: 514
   - Issues: 1, 7, 11, 15

3. **`ADDCOMP PM TOOL/Nove_Frontend/src/redux/child-reducers/taskList/taskList.reducer.ts`**
   - Total Lines: 178
   - Issues: 11

4. **`ADDCOMP PM TOOL/Nove_Frontend/src/redux/child-reducers/taskList/taskList.types.ts`**
   - Total Lines: 66
   - Issues: 8 (type definitions used)

### Backend Files
5. **`ADDCOMP PM TOOL/Nove_Backend/microservices/task-service/working-task-server.js`**
   - Total Lines: 1329
   - Issue: 1 (delete endpoint exists at lines 1272-1298 but not used)

---

## 🎯 QUICK REFERENCE TABLE

| # | Error | File | Lines |
|---|-------|------|-------|
| 1 | Delete not implemented | SubTaskModule.tsx | 192-196 |
| 2 | Race conditions | SubTaskModule.tsx | 140-163 |
| 3 | Toggle not persisted | SubTaskModule.tsx | 200-204 |
| 4 | Error handling gaps | SubTaskModule.tsx | 114-136 |
| 5 | Validation incomplete | SubTaskModule.tsx | 106-110 |
| 6 | Fetch error handling | SubTaskModule.tsx | 180-188 |
| 7 | File upload missing | SubTaskModule.tsx | 552-637 (form) |
| 8 | Assignee data fragility | SubTaskModule.tsx | 482-494 |
| 9 | Parent validation | SubTaskModule.tsx | 104, 169 |
| 10 | Duplicate state | SubTaskModule.tsx | 87-95, 172-178 |
| 11 | Missing delete action | taskList.actions.ts | (not present) |
| 12 | Loading UI gaps | SubTaskModule.tsx | 87, 97, 299-668 |
| 13 | Header conditional | SubTaskModule.tsx | 303-386 |
| 14 | Percentage calc | SubTaskModule.tsx | 218-221 |
| 15 | Field mapping | taskList.actions.ts | 39-42, 90 |
| 16 | No optimistic updates | SubTaskModule.tsx | 140-163 |
| 17 | Dialog integration | SubTaskModule.tsx | 96, 212-215, 670-678 |
| 18 | Dead code | SubTaskModule.tsx | 381-383, 416-430, 447-455, 528-545 |
| 19 | Progress timing | SubTaskModule.tsx | 280-295 |
| 20 | Search/filter missing | SubTaskModule.tsx | (entire file) |

