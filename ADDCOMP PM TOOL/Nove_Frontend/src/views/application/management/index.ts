import { appSecurityRoutes } from './security/Security.router';
import { userProfilesRoutes } from './user-profiles/UserProfiles.router';

export const managementRoutes = [...appSecurityRoutes, ...userProfilesRoutes];
