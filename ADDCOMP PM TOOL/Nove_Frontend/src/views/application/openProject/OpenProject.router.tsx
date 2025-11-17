import { RouteObject } from 'react-router-dom';
import { OpenProjectLayout, ProjectsListView } from './index';
import { ProjectDetailsView } from './projects/ProjectDetailsView';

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
        element: <div>Time Tracking - Coming Soon</div>
      },
      {
        path: 'work-packages',
        element: <div>Work Packages - Coming Soon</div>
      },
      {
        path: 'gantt',
        element: <div>Gantt Charts - Coming Soon</div>
      },
      {
        path: 'teams',
        element: <div>Team Planner - Coming Soon</div>
      },
      {
        path: 'boards',
        element: <div>Boards - Coming Soon</div>
      },
      {
        path: 'meetings',
        element: <div>Meetings - Coming Soon</div>
      },
      {
        path: 'news',
        element: <div>News - Coming Soon</div>
      },
      {
        path: 'costs',
        element: <div>Time & Costs - Coming Soon</div>
      }
    ]
  }
];
