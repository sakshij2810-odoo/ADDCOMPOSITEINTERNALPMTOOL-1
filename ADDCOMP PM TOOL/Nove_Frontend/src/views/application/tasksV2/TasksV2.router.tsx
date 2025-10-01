import { lazy } from 'react';
import { main_app_routes } from 'src/routes/paths';

const DailyTasksTable = lazy(() => import('./DailyTasksTable'));
const SingleDailyTaskWithTabs = lazy(() => import('./SingleDailyTaskWithTabs'));
const ManageSingleDailyTask = lazy(() => import('./ManageSingleDailyTask'));

export const tasksV2Routes = [
  { path: main_app_routes.app.tasks.root, element: <DailyTasksTable /> },
  { path: `${main_app_routes.app.tasks.root}/manage`, element: <ManageSingleDailyTask fullView /> },
  { path: `${main_app_routes.app.tasks.root}/manage/:taskId`, element: <SingleDailyTaskWithTabs /> },
];
