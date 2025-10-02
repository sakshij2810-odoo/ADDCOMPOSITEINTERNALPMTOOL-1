import { lazy } from 'react';
import { main_app_routes } from 'src/routes/paths';

const TaskListView = lazy(() => import('./TaskListView'));
const TaskBoardView = lazy(() => import('./TaskBoardView'));
const ScheduleTaskView = lazy(() => import('./ScheduleTaskView'));
const TaskCategoryView = lazy(() => import('./TaskCategoryView'));
const TaskCalendarView = lazy(() => import('./TaskCalendarView'));

export const tasksRoutes = [
  {
    path: main_app_routes.app.tasks.root,
    element: <TaskListView />,
  },
  {
    path: main_app_routes.app.tasks.board,
    element: <TaskBoardView />,
  },
  {
    path: main_app_routes.app.tasks.create,
    element: <ScheduleTaskView />,
  },
  {
    path: main_app_routes.app.tasks.management,
    element: <TaskCategoryView />,
  },
  {
    path: main_app_routes.app.tasks.calendar,
    element: <TaskCalendarView />,
  },
];
