import { appSecurityRoutes } from './security/Security.router';
import { userProfilesRoutes } from './user-profiles/UserProfiles.router';
import { clientManagementRoutes } from './clients';
import { odooConnectorRoutes } from './odoo';

export const managementRoutes = [
  ...appSecurityRoutes,
  ...userProfilesRoutes,
  ...clientManagementRoutes,
  ...odooConnectorRoutes,
];
