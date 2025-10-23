import { lazy } from 'react';
import { main_app_routes } from 'src/routes/paths';
import { TaskDashboard } from './TaskDashboard/TaskDashboard';
import { TaskGanttView } from './TaskGanttView/TaskGanttView';

const TaskList = lazy(() =>
  import('./taskList/TaskList').then((module) => ({ default: module.TaskList }))
);
const TaskBoard = lazy(() =>
  import('./TaskBoard/TasksBoard').then((module) => ({ default: module.TaskBoard }))
);
const ScheduleTaskList = lazy(() =>
  import('./scheduleTask/ScheduleTaskList').then((module) => ({ default: module.ScheduleTaskList }))
);
const TaskCategoryList = lazy(() =>
  import('./taskCategory/TaskCategoryList').then((module) => ({ default: module.TaskCategoryList }))
);
const TaskCalender = lazy(() =>
  import('./TaskCalender/TaskCalender').then((module) => ({ default: module.TaskCalender }))
);

export const tasksRoutes = [
  {
    path: main_app_routes.app.tasks.taskList,
    element: <TaskList />,
  },
  {
    path: main_app_routes.app.tasks.board,
    element: <TaskBoard />,
  },
  {
    path: main_app_routes.app.tasks.create,
    element: <ScheduleTaskList />,
  },
  {
    path: main_app_routes.app.tasks.management,
    element: <TaskCategoryList />,
  },
  {
    path: main_app_routes.app.tasks.calendar,
    element: <TaskCalender />,
  },

  {
    path: main_app_routes.app.tasks.dashboard,
    element: <TaskDashboard />,
  },

  {
    path: main_app_routes.app.tasks.gantt,
    element: <TaskGanttView />,
  },
];
