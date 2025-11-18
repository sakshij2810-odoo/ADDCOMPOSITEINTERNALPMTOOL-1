import { lazy } from 'react';

export { OpenProjectLayout } from './OpenProjectLayout';

export const ProjectsListView = lazy(() =>
  import('./projects/ProjectsListView').then((module) => ({ default: module.ProjectsListView }))
);

export const ProjectDetailsView = lazy(() =>
  import('./projects/ProjectDetailsView').then((module) => ({ default: module.ProjectDetailsView }))
);

