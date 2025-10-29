/* eslint-disable import/extensions */
import { automationRoutes } from './automation';
import { customerManagementRoutes } from './customer-management';
import { templatesRoutes } from './templates';
import { googleIntegrationsRoutes } from './google-integrations';

export const settingsRoutes = [
  ...customerManagementRoutes,
  ...automationRoutes,
  ...templatesRoutes,
  ...googleIntegrationsRoutes,
];
