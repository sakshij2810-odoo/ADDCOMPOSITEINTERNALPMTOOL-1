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

const MilestonesView = lazy(() =>
  import('./gantt/Milestones').then((module) => ({ default: module.Milestones }))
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

const WorkPackageGroupsView = lazy(() =>
  import('./work-package-groups/WorkPackageGroupsView').then((module) => ({
    default: module.WorkPackageGroupsView,
  }))
);

const MainTableView = lazy(() =>
  import('./main-table/MainTableView').then((module) => ({
    default: module.MainTableView,
  }))
);

export const openProjectRoutes = [
  // All Projects (default view)
  {
    path: main_app_routes.app.openProjects.projects.AllProjects,
    element: (
      <Suspense fallback={<LoadingScreen />}>
        <ProjectsListView viewType="all" />
      </Suspense>
    ),
  },
  // Active Projects
  {
    path: main_app_routes.app.openProjects.projects.ActiveProjectList,
    element: (
      <Suspense fallback={<LoadingScreen />}>
        <ProjectsListView viewType="active" />
      </Suspense>
    ),
  },
  // My Projects
  {
    path: main_app_routes.app.openProjects.projects.MyProjectList,
    element: (
      <Suspense fallback={<LoadingScreen />}>
        <ProjectsListView viewType="my" />
      </Suspense>
    ),
  },
  // Favourite Projects
  {
    path: main_app_routes.app.openProjects.projects.FavouriteProjectList,
    element: (
      <Suspense fallback={<LoadingScreen />}>
        <ProjectsListView viewType="favourite" />
      </Suspense>
    ),
  },
  // Archived Projects
  {
    path: main_app_routes.app.openProjects.projects.ArchivedProjectList,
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
    path: main_app_routes.app.openProjects.workpackages.AllWorkPackages,
    element: (
      <Suspense fallback={<LoadingScreen />}>
        <WorkPackagesView viewType="all" />
      </Suspense>
    ),
  },
  {
    path: main_app_routes.app.openProjects.workpackages.AllWorkPackages,
    element: (
      <Suspense fallback={<LoadingScreen />}>
        <WorkPackagesView viewType="all_open" />
      </Suspense>
    ),
  },

  {
    path: main_app_routes.app.openProjects.workpackages.RecentlyCreatedWorkPackages,
    element: (
      <Suspense fallback={<LoadingScreen />}>
        <WorkPackagesView viewType="recently_created" />
      </Suspense>
    ),
  },
  {
    path: main_app_routes.app.openProjects.workpackages.OverdueWorkPackages,
    element: (
      <Suspense fallback={<LoadingScreen />}>
        <WorkPackagesView viewType="overdue" />
      </Suspense>
    ),
  },
  {
    path: main_app_routes.app.openProjects.workpackages.CreatedbyMeWorkPackages,
    element: (
      <Suspense fallback={<LoadingScreen />}>
        <WorkPackagesView viewType="created_by_me" />
      </Suspense>
    ),
  },
  {
    path: main_app_routes.app.openProjects.workpackages.AssignedtoMeWorkPackages,
    element: (
      <Suspense fallback={<LoadingScreen />}>
        <WorkPackagesView viewType="assigned_to_me" />
      </Suspense>
    ),
  },
  {
    path: main_app_routes.app.openProjects.workpackages.SharedwithUsersWorkPackages,
    element: (
      <Suspense fallback={<LoadingScreen />}>
        <WorkPackagesView viewType="shared_with_users" />
      </Suspense>
    ),
  },
  {
    path: main_app_routes.app.openProjects.workpackages.SharedwithMeWorkPackages,
    element: (
      <Suspense fallback={<LoadingScreen />}>
        <WorkPackagesView viewType="shared_with_me" />
      </Suspense>
    ),
  },
  {
    path: main_app_routes.app.openProjects.workpackageDetail.workPackageDetail,
    element: (
      <Suspense fallback={<LoadingScreen />}>
        <WorkPackageDetailView />
      </Suspense>
    ),
  },
  {
    path: main_app_routes.app.openProjects.gantt.AllOpen,
    element: (
      <Suspense fallback={<LoadingScreen />}>
        <GanttView />
      </Suspense>
    ),
  },

  {
    path: main_app_routes.app.openProjects.gantt.Milestones,
    element: (
      <Suspense fallback={<LoadingScreen />}>
        <MilestonesView />
      </Suspense>
    ),
  },

  // Main Table routes
  {
    path: main_app_routes.app.openProjects.mainTable.root,
    element: (
      <Suspense fallback={<LoadingScreen />}>
        <MainTableView viewType="all_open" />
      </Suspense>
    ),
  },
  {
    path: main_app_routes.app.openProjects.mainTable.AllOpen,
    element: (
      <Suspense fallback={<LoadingScreen />}>
        <MainTableView viewType="all_open" />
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
  {
    path: main_app_routes.app.openProjects.workPackageGroups.root,
    element: (
      <Suspense fallback={<LoadingScreen />}>
        <WorkPackageGroupsView />
      </Suspense>
    ),
  },
  {
    path: main_app_routes.app.openProjects.workPackageGroups.all,
    element: (
      <Suspense fallback={<LoadingScreen />}>
        <WorkPackageGroupsView />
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
    path: main_app_routes.app.openProjects.projectDetail.workPackageGroups,
    element: (
      <Suspense fallback={<LoadingScreen />}>
        <ProjectDetailsView />
      </Suspense>
    ),
  },
  {
    path: main_app_routes.app.openProjects.projectDetail.tasks,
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
