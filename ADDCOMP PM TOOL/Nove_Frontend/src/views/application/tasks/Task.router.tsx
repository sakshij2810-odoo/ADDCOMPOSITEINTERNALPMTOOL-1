import { lazy } from 'react';
import { main_app_routes } from 'src/routes/paths';

const TaskList = lazy(() => import('./TaskList'));

export const taskActivitiesRoutesV2 = [
    { path: main_app_routes.app.tasks.taskActivities, element: <TaskList /> },
];
