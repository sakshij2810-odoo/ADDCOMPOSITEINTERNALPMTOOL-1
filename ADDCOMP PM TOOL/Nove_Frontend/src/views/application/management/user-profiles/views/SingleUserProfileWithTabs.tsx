import { DashboardContent } from 'src/layouts/dashboard';
import { CustomBreadcrumbs } from 'src/components/custom-breadcrumbs';
import { main_app_routes } from 'src/routes/paths';
import AccountTabsView from './AccountTabsView';

const SingleUserProfileWithTabs = () => {
  return (
    <DashboardContent>
      <CustomBreadcrumbs
        heading="Account"
        links={[{ name: 'Users', href: main_app_routes.app.users.root }, { name: 'Account' }]}
        sx={{ mb: { xs: 3, md: 5 } }}
      />
      <AccountTabsView />
    </DashboardContent>
  );
};

export default SingleUserProfileWithTabs;
