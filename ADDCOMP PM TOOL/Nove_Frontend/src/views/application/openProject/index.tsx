import { lazy } from 'react';
import { main_app_routes } from 'src/routes/paths';

export { OpenProjectLayout } from './OpenProjectLayout';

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

const WorkPackageDetailView = lazy(() =>
  import('./work-packages/WorkPackageDetailView').then((module) => ({
    default: module.WorkPackageDetailView,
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

export const openProjectRoutes = [
  {
    path: main_app_routes.app.openProjects.projectList,
    element: <ProjectsListView />,
  },
  
  // Global navigation routes (all projects)
  {
    path: main_app_routes.app.openProjects.timeTracking,
    element: <TimeTrackingView />,
  },
  {
    path: main_app_routes.app.openProjects.workPackages,
    element: <WorkPackagesView />,
  },
  {
    path: main_app_routes.app.openProjects.workPackageDetail,
    element: <WorkPackageDetailView />,
  },
  {
    path: main_app_routes.app.openProjects.gantt,
    element: <GanttView />,
  },
  {
    path: main_app_routes.app.openProjects.teamPlanner,
    element: <TeamPlannerView />,
  },
  {
    path: main_app_routes.app.openProjects.board,
    element: <BoardsView />,
  },
  {
    path: main_app_routes.app.openProjects.meetings,
    element: <MeetingsView />,
  },
  {
    path: main_app_routes.app.openProjects.news,
    element: <NewsView />,
  },
  {
    path: main_app_routes.app.openProjects.cost,
    element: <CostsView />,
  },
  
  // Project-specific navigation routes (single project)
  {
    path: main_app_routes.app.openProjects.projectDetail.overview,
    element: <ProjectDetailsView />,
  },
  {
    path: main_app_routes.app.openProjects.projectDetail.workPackages,
    element: <ProjectDetailsView />,
  },
  {
    path: main_app_routes.app.openProjects.projectDetail.gantt,
    element: <ProjectDetailsView />,
  },
  {
    path: main_app_routes.app.openProjects.projectDetail.board,
    element: <ProjectDetailsView />,
  },
  {
    path: main_app_routes.app.openProjects.projectDetail.teamPlanner,
    element: <ProjectDetailsView />,
  },
  {
    path: main_app_routes.app.openProjects.projectDetail.meetings,
    element: <ProjectDetailsView />,
  },
  {
    path: main_app_routes.app.openProjects.projectDetail.news,
    element: <ProjectDetailsView />,
  },
  {
    path: main_app_routes.app.openProjects.projectDetail.wiki,
    element: <ProjectDetailsView />,
  },
  {
    path: main_app_routes.app.openProjects.projectDetail.members,
    element: <ProjectDetailsView />,
  },
  {
    path: main_app_routes.app.openProjects.projectDetail.settings,
    element: <ProjectDetailsView />,
  },
  
  // Legacy route - redirect to overview
  {
    path: main_app_routes.app.openProjects.detail,
    element: <ProjectDetailsView />,
  },
];
