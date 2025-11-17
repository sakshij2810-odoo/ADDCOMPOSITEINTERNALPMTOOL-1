import { RouteObject } from 'react-router-dom';
import { OpenProjectLayout, ProjectsListView } from './index';
import { ProjectDetailsView } from './projects/ProjectDetailsView';
import { TimeTrackingView } from './time-tracking/TimeTrackingView';
import { WorkPackagesView } from './work-packages/WorkPackagesView';
import { GanttView } from './gantt/GanttView';
import { TeamPlannerView } from './team-planner/TeamPlannerView';
import { BoardsView } from './boards/BoardsView';
import { MeetingsView } from './meetings/MeetingsView';
import { NewsView } from './news/NewsView';
import { CostsView } from './costs/CostsView';

export const openProjectRoutes: RouteObject[] = [
  {
    path: 'openproject',
    element: <OpenProjectLayout />,
    children: [
      {
        index: true,
        element: <ProjectsListView />
      },
      {
        path: 'projects',
        element: <ProjectsListView />
      },
      {
        path: 'projects/:uuid',
        element: <ProjectDetailsView />
      },
      {
        path: 'time-tracking',
        element: <TimeTrackingView />
      },
      {
        path: 'work-packages',
        element: <WorkPackagesView />
      },
      {
        path: 'gantt',
        element: <GanttView />
      },
      {
        path: 'teams',
        element: <TeamPlannerView />
      },
      {
        path: 'boards',
        element: <BoardsView />
      },
      {
        path: 'meetings',
        element: <MeetingsView />
      },
      {
        path: 'news',
        element: <NewsView />
      },
      {
        path: 'costs',
        element: <CostsView />
      }
    ]
  }
];
