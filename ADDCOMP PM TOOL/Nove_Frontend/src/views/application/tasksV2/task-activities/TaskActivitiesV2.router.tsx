import { lazy } from 'react';
import { main_app_routes } from 'src/routes/paths';

const TaskActivitiesTableViewV2 = lazy(() => import('./TaskActivitiesTableViewV2'));

export const taskActivitiesRoutesV2 = [
    { path: main_app_routes.app.tasks.taskActivities, element: <TaskActivitiesTableViewV2 /> },
];
