import { lazy } from 'react';
import { main_app_routes } from 'src/routes/paths';

const ProjectsListView = lazy(() =>
  import('./projects/ProjectsListView').then((module) => ({ default: module.ProjectsListView }))
);
const ProjectDetailsView = lazy(() =>
  import('./projects/ProjectDetailsView').then((module) => ({ default: module.ProjectDetailsView }))
);
const TimeTrackingView = lazy(() =>
  import('./time-tracking/TimeTrackingView').then((module) => ({
    default: module.TimeTrackingView,
  }))
);
const WorkPackagesView = lazy(() =>
  import('./work-packages/WorkPackagesView').then((module) => ({
    default: module.WorkPackagesView,
  }))
);
const GanttView = lazy(() =>
  import('./gantt/GanttView').then((module) => ({ default: module.GanttView }))
);
const TeamPlannerView = lazy(() =>
  import('./team-planner/TeamPlannerView').then((module) => ({ default: module.TeamPlannerView }))
);
const BoardsView = lazy(() =>
  import('./boards/BoardsView').then((module) => ({ default: module.BoardsView }))
);
const MeetingsView = lazy(() =>
  import('./meetings/MeetingsView').then((module) => ({ default: module.MeetingsView }))
);
const NewsView = lazy(() =>
  import('./news/NewsView').then((module) => ({ default: module.NewsView }))
);
const CostsView = lazy(() =>
  import('./costs/CostsView').then((module) => ({ default: module.CostsView }))
);

export const tasksRoutes = [
  {
    path: main_app_routes.app.openProjects.taskList,
    element: <ProjectsListView />,
  },
  {
    path: main_app_routes.app.openProjects.board,
    element: <ProjectDetailsView />,
  },
  {
    path: main_app_routes.app.openProjects.create,
    element: <TimeTrackingView />,
  },
  {
    path: main_app_routes.app.openProjects.management,
    element: <WorkPackagesView />,
  },
  {
    path: main_app_routes.app.openProjects.calendar,
    element: <GanttView />,
  },

  {
    path: main_app_routes.app.openProjects.dashboard,
    element: <TeamPlannerView />,
  },

  {
    path: main_app_routes.app.openProjects.gantt,
    element: <BoardsView />,
  },
  {
    path: main_app_routes.app.openProjects.calendar,
    element: <MeetingsView />,
  },

  {
    path: main_app_routes.app.openProjects.dashboard,
    element: <NewsView />,
  },

  {
    path: main_app_routes.app.openProjects.gantt,
    element: <CostsView />,
  },
];
