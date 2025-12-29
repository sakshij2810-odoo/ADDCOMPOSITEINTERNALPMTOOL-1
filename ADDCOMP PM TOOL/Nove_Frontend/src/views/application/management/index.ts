import { appSecurityRoutes } from './security/Security.router';
import { userProfilesRoutes } from './user-profiles/UserProfiles.router';
import { clientManagementRoutes } from './clients';

export const managementRoutes = [...appSecurityRoutes, ...userProfilesRoutes, ...clientManagementRoutes];
