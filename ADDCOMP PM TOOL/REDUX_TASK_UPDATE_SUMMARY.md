# Redux Task Module Update Summary

## Overview
Updated the Redux task module to align with the new backend `dailyTask` API structure, replacing the old `task_activities` pattern.

## Changes Made

### 1. New Type Definitions (`tasks.types.ts`)
Completely redesigned the task type structure to match the backend API:

#### New Interfaces:
- **`IDailyTask`**: Represents daily tasks assigned to users
  - `id`: Unique identifier
  - `taskId`: Reference to the task
  - `userId`: User assigned to the task
  - `date`: Date for which the task is scheduled
  - `status`: PENDING | IN_PROGRESS | COMPLETED | CANCELLED
  - `startedAt`: When the task was started
  - `completedAt`: When the task was completed
  - `timeSpentMinutes`: Time tracking
  - `notes`: Additional notes
  - `task`: Nested task object with full details

- **`ITask`**: Represents the main task definition
  - `id`, `title`, `description`
  - `status`: TODO | IN_PROGRESS | COMPLETED | ON_HOLD | CANCELLED
  - `priority`: LOW | MEDIUM | HIGH | URGENT
  - `taskType`: DEVELOPMENT | DESIGN | RESEARCH | BUG_FIX | etc.
  - `dueDate`, `projectId`, `assignedTo`
  - `project`: Nested project details

- **`IProject`**: Project information
  - `id`, `name`, `status`

#### New State Structure:
```typescript
{
  dailyTasks: {
    loading: ILoadState;
    data: IDailyTask[];
    total: number;
    error: string | null;
  };
  tasks: {
    loading: ILoadState;
    data: ITask[];
    total: number;
    error: string | null;
  };
  selectedDailyTask: {
    loading: ILoadState;
    data: IDailyTask | null;
    error: string | null;
  };
  selectedTask: {
    loading: ILoadState;
    data: ITask | null;
    error: string | null;
  };
}
```

### 2. New Actions (`tasks.actions.ts`)
Created comprehensive actions for daily task management:

#### Fetch Actions:
- `fetchDailyTasks(params)` - Get daily tasks with filtering
- `fetchDailyTaskById(id)` - Get single daily task
- `fetchTasks(params)` - Get available tasks

#### CRUD Actions:
- `createDailyTask(data, onSuccess?)` - Create new daily task
- `updateDailyTask(id, data, onSuccess?)` - Update daily task
- `deleteDailyTask(id, onSuccess?)` - Delete daily task

#### Workflow Actions:
- `startDailyTask(id, onSuccess?)` - Start working on a task
- `completeDailyTask(id, timeSpent?, notes?, onSuccess?)` - Complete a task

#### Utility Actions:
- `clearSelectedDailyTask()` - Clear selected task
- `clearSelectedTask()` - Clear selected task

### 3. New Reducer (`tasks.reducer.ts`)
Implements all the state management logic for:
- Loading states (idle, loading, loaded, error)
- CRUD operations on daily tasks
- Task workflow (start, complete)
- Error handling
- Optimistic updates

### 4. Updated Root Reducer
Integrated the new `tasksReducer` into the Redux store:
```typescript
tasks: combineReducers({
  taskActivities: taskActivitiesReducer,  // Old structure (kept for backward compatibility)
  dailyTasks: tasksReducer,               // New structure
})
```

## How to Use the New Redux Structure

### 1. In Components - Fetching Daily Tasks
```typescript
import { useDispatch, useSelector } from 'react-redux';
import { fetchDailyTasks } from 'src/redux/child-reducers/tasks';
import { IStoreState } from 'src/redux/store.types';

function MyTaskComponent() {
  const dispatch = useDispatch();
  const { dailyTasks } = useSelector((state: IStoreState) => state.tasks.dailyTasks);

  useEffect(() => {
    dispatch(fetchDailyTasks({
      page: 1,
      limit: 10,
      date: '2025-10-01',
      status: 'PENDING'
    }));
  }, []);

  return (
    <div>
      {dailyTasks.data.map(task => (
        <div key={task.id}>
          <h3>{task.task?.title}</h3>
          <p>Status: {task.status}</p>
          <p>Priority: {task.task?.priority}</p>
        </div>
      ))}
    </div>
  );
}
```

### 2. Creating a Daily Task
```typescript
import { createDailyTask } from 'src/redux/child-reducers/tasks';

function CreateTaskButton() {
  const dispatch = useDispatch();

  const handleCreate = () => {
    dispatch(createDailyTask({
      taskId: 'task-123',
      date: '2025-10-01',
      notes: 'Work on feature X'
    }, () => {
      console.log('Task created successfully!');
    }));
  };

  return <button onClick={handleCreate}>Create Task</button>;
}
```

### 3. Starting and Completing Tasks
```typescript
import { startDailyTask, completeDailyTask } from 'src/redux/child-reducers/tasks';

function TaskActions({ taskId }: { taskId: string }) {
  const dispatch = useDispatch();

  const handleStart = () => {
    dispatch(startDailyTask(taskId, () => {
      console.log('Task started!');
    }));
  };

  const handleComplete = () => {
    dispatch(completeDailyTask(taskId, 120, 'Completed successfully', () => {
      console.log('Task completed!');
    }));
  };

  return (
    <div>
      <button onClick={handleStart}>Start</button>
      <button onClick={handleComplete}>Complete</button>
    </div>
  );
}
```

### 4. Accessing Loading States
```typescript
function TaskList() {
  const { dailyTasks } = useSelector((state: IStoreState) => state.tasks.dailyTasks);

  if (dailyTasks.loading === ILoadState.loading) {
    return <div>Loading tasks...</div>;
  }

  if (dailyTasks.loading === ILoadState.error) {
    return <div>Error: {dailyTasks.error}</div>;
  }

  return (
    <div>
      {dailyTasks.data.map(task => (
        <TaskCard key={task.id} task={task} />
      ))}
    </div>
  );
}
```

## API Endpoints Used

The Redux actions call these backend endpoints:

| Action | Endpoint | Method |
|--------|----------|--------|
| `fetchDailyTasks` | `/task/daily-tasks` | GET |
| `fetchDailyTaskById` | `/task/daily-tasks/:id` | GET |
| `createDailyTask` | `/task/daily-tasks` | POST |
| `updateDailyTask` | `/task/daily-tasks/:id` | PUT |
| `deleteDailyTask` | `/task/daily-tasks/:id` | DELETE |
| `startDailyTask` | `/task/daily-tasks/:id/start` | POST |
| `completeDailyTask` | `/task/daily-tasks/:id/complete` | POST |
| `fetchTasks` | `/task/tasks` | GET |

## Migration Guide

### Old Structure (task_activities)
```typescript
{
  task_module_wise_uuid: string;
  task_module_wise_code: string;
  module_name: string;
  sub_module_name: string;
  task_name: string;
  assigned_to_uuid: string;
  status: string;
}
```

### New Structure (dailyTask)
```typescript
{
  id: string;
  taskId: string;
  userId: string;
  date: string;
  status: 'PENDING' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED';
  task: {
    id: string;
    title: string;
    description: string;
    priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';
    taskType: string;
    project: {
      id: string;
      name: string;
    }
  }
}
```

## Benefits of the New Structure

1. **Type Safety**: Strong typing with enums for status, priority, and task types
2. **Better Organization**: Clear separation between tasks and daily task assignments
3. **Project Context**: Tasks are now linked to projects with full relationship data
4. **Workflow Support**: Built-in support for task lifecycle (start, in-progress, complete)
5. **Time Tracking**: Native support for time tracking with `timeSpentMinutes`
6. **Error Handling**: Comprehensive error states and messages
7. **Loading States**: Proper loading indicators for better UX
8. **Optimistic Updates**: Immediate UI updates with backend sync

## Next Steps

1. Update components that use `taskActivities` to use the new `dailyTasks` structure
2. Update preview/view components to display the new task structure
3. Create UI components that leverage the new workflow actions (start, complete)
4. Add time tracking UI using `timeSpentMinutes`
5. Implement filtering by project, status, and priority
6. Consider removing old `task_activities` structure once migration is complete

## Files Modified

- `ADDCOMP PM TOOL/Nove_Frontend/src/redux/child-reducers/tasks/tasks.types.ts` ✅
- `ADDCOMP PM TOOL/Nove_Frontend/src/redux/child-reducers/tasks/tasks.state.ts` ✅
- `ADDCOMP PM TOOL/Nove_Frontend/src/redux/child-reducers/tasks/tasks.actions.ts` ✅ (NEW)
- `ADDCOMP PM TOOL/Nove_Frontend/src/redux/child-reducers/tasks/tasks.reducer.ts` ✅ (NEW)
- `ADDCOMP PM TOOL/Nove_Frontend/src/redux/child-reducers/tasks/index.ts` ✅
- `ADDCOMP PM TOOL/Nove_Frontend/src/redux/root.reducer.ts` ✅

## Status

✅ **Redux structure updated and integrated**
✅ **No TypeScript errors**
⚠️ **Components need to be updated to use new structure**
⚠️ **Preview/view components need to display new task fields**
