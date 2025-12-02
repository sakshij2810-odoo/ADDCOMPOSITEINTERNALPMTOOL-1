import { lazy, Suspense } from 'react';
import { main_app_routes } from 'src/routes/paths';
import { LoadingScreen } from 'src/components/loading-screen';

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
  // All Projects (default view)
  {
    path: main_app_routes.app.openProjects.projectList,
    element: (
      <Suspense fallback={<LoadingScreen />}>
        <ProjectsListView viewType="all" />
      </Suspense>
    ),
  },
  // Active Projects
  {
    path: main_app_routes.app.openProjects.ActiveProjectList,
    element: (
      <Suspense fallback={<LoadingScreen />}>
        <ProjectsListView viewType="active" />
      </Suspense>
    ),
  },
  // My Projects
  {
    path: main_app_routes.app.openProjects.MyProjectList,
    element: (
      <Suspense fallback={<LoadingScreen />}>
        <ProjectsListView viewType="my" />
      </Suspense>
    ),
  },
  // Favourite Projects
  {
    path: main_app_routes.app.openProjects.FavouriteProjectList,
    element: (
      <Suspense fallback={<LoadingScreen />}>
        <ProjectsListView viewType="favourite" />
      </Suspense>
    ),
  },
  // Archived Projects
  {
    path: main_app_routes.app.openProjects.ArchivedProjectList,
    element: (
      <Suspense fallback={<LoadingScreen />}>
        <ProjectsListView viewType="archived" />
      </Suspense>
    ),
  },

  // Global navigation routes (all projects)
  {
    path: main_app_routes.app.openProjects.timeTracking,
    element: (
      <Suspense fallback={<LoadingScreen />}>
        <TimeTrackingView />
      </Suspense>
    ),
  },
  {
    path: main_app_routes.app.openProjects.workPackages,
    element: (
      <Suspense fallback={<LoadingScreen />}>
        <WorkPackagesView />
      </Suspense>
    ),
  },
  {
    path: main_app_routes.app.openProjects.workPackageDetail,
    element: (
      <Suspense fallback={<LoadingScreen />}>
        <WorkPackageDetailView />
      </Suspense>
    ),
  },
  {
    path: main_app_routes.app.openProjects.gantt,
    element: (
      <Suspense fallback={<LoadingScreen />}>
        <GanttView />
      </Suspense>
    ),
  },
  {
    path: main_app_routes.app.openProjects.teamPlanner,
    element: (
      <Suspense fallback={<LoadingScreen />}>
        <TeamPlannerView />
      </Suspense>
    ),
  },
  {
    path: main_app_routes.app.openProjects.board,
    element: (
      <Suspense fallback={<LoadingScreen />}>
        <BoardsView />
      </Suspense>
    ),
  },
  {
    path: main_app_routes.app.openProjects.meetings,
    element: (
      <Suspense fallback={<LoadingScreen />}>
        <MeetingsView />
      </Suspense>
    ),
  },
  {
    path: main_app_routes.app.openProjects.news,
    element: (
      <Suspense fallback={<LoadingScreen />}>
        <NewsView />
      </Suspense>
    ),
  },
  {
    path: main_app_routes.app.openProjects.cost,
    element: (
      <Suspense fallback={<LoadingScreen />}>
        <CostsView />
      </Suspense>
    ),
  },

  // Project-specific navigation routes (single project)
  {
    path: main_app_routes.app.openProjects.projectDetail.overview,
    element: (
      <Suspense fallback={<LoadingScreen />}>
        <ProjectDetailsView />
      </Suspense>
    ),
  },
  {
    path: main_app_routes.app.openProjects.projectDetail.workPackages,
    element: (
      <Suspense fallback={<LoadingScreen />}>
        <ProjectDetailsView />
      </Suspense>
    ),
  },
  {
    path: '/openProjects/:uuid/workpackages/:wpUuid',
    element: (
      <Suspense fallback={<LoadingScreen />}>
        <WorkPackageDetailView />
      </Suspense>
    ),
  },
  {
    path: main_app_routes.app.openProjects.projectDetail.gantt,
    element: (
      <Suspense fallback={<LoadingScreen />}>
        <ProjectDetailsView />
      </Suspense>
    ),
  },
  {
    path: main_app_routes.app.openProjects.projectDetail.board,
    element: (
      <Suspense fallback={<LoadingScreen />}>
        <ProjectDetailsView />
      </Suspense>
    ),
  },
  {
    path: main_app_routes.app.openProjects.projectDetail.teamPlanner,
    element: (
      <Suspense fallback={<LoadingScreen />}>
        <ProjectDetailsView />
      </Suspense>
    ),
  },
  {
    path: main_app_routes.app.openProjects.projectDetail.meetings,
    element: (
      <Suspense fallback={<LoadingScreen />}>
        <ProjectDetailsView />
      </Suspense>
    ),
  },
  {
    path: main_app_routes.app.openProjects.projectDetail.news,
    element: (
      <Suspense fallback={<LoadingScreen />}>
        <ProjectDetailsView />
      </Suspense>
    ),
  },
  {
    path: main_app_routes.app.openProjects.projectDetail.wiki,
    element: (
      <Suspense fallback={<LoadingScreen />}>
        <ProjectDetailsView />
      </Suspense>
    ),
  },
  {
    path: main_app_routes.app.openProjects.projectDetail.members,
    element: (
      <Suspense fallback={<LoadingScreen />}>
        <ProjectDetailsView />
      </Suspense>
    ),
  },
  {
    path: main_app_routes.app.openProjects.projectDetail.settings,
    element: (
      <Suspense fallback={<LoadingScreen />}>
        <ProjectDetailsView />
      </Suspense>
    ),
  },

  // Legacy route - redirect to overview
  {
    path: main_app_routes.app.openProjects.detail,
    element: (
      <Suspense fallback={<LoadingScreen />}>
        <ProjectDetailsView />
      </Suspense>
    ),
  },
];
