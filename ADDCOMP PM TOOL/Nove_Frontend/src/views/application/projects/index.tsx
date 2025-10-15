import { lazy } from 'react';
import { main_app_routes } from 'src/routes/paths';
import { ProjectBoard } from './ProjectBoard/ProjectBoard';
import { ProjectDashboard } from './ProjectDashboard/ProjectDashboard';

const ProjectList = lazy(() =>
  import('./ProjectList/ProjectList').then((module) => ({ default: module.ProjectList }))
);

const ManageProjects = lazy(() =>
  import('./ProjectList/ManageProjects').then((module) => ({ default: module.ManageProjects }))
);

// const TaskBoard = lazy(() => import('./TaskBoard/TasksBoard').then(module => ({ default: module.TaskBoard })));
// const ScheduleTaskList = lazy(() => import('./scheduleTask/ScheduleTaskList').then(module => ({ default: module.ScheduleTaskList })));
// const TaskCategoryList = lazy(() => import('./taskCategory/TaskCategoryList').then(module => ({ default: module.TaskCategoryList })));
// const TaskCalender = lazy(() => import('./TaskCalender/TaskCalender').then(module => ({ default: module.TaskCalender })));

export const projectsRoutes = [
  {
    path: main_app_routes.app.projects.projectList,
    element: <ProjectList />,
  },

  // {
  //   path: main_app_routes.app.projects.create,
  //   element: <ManageProjects />,
  // },

  {
    path: main_app_routes.app.projects.board,
    element: <ProjectBoard />,
  },

  {
    path: main_app_routes.app.projects.dashboard,
    element: <ProjectDashboard />,
  },
  // {
  //   path: main_app_routes.app.tasks.create,
  //   element: <ScheduleTaskList />,
  // },
  // {
  //   path: main_app_routes.app.tasks.management,
  //   element: <TaskCategoryList />,
  // },
  // {
  //   path: main_app_routes.app.tasks.calendar,
  //   element: <TaskCalender />,
  // },
];
