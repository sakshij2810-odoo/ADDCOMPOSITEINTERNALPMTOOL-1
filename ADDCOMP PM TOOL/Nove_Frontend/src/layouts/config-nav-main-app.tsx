import { MODULE_KEYS, FILE_UPLOAD_KEYS, TEMPLATE_RELATED_MODULE_ID } from 'src/constants/enums';
import { main_app_routes, paths } from 'src/routes/paths';

import { CONFIG } from 'src/config-global';

import { SvgColor } from 'src/components/svg-color';

// ----------------------------------------------------------------------

const icon = (name: string) => (
  <SvgColor src={`${CONFIG.assetsDir}/assets/icons/navbar/${name}.svg`} />
);

const ICONS = {
  job: icon('ic-job'),
  blog: icon('ic-blog'),
  chat: icon('ic-chat'),
  mail: icon('ic-mail'),
  user: icon('ic-user'),
  file: icon('ic-file'),
  lock: icon('ic-lock'),
  tour: icon('ic-tour'),
  order: icon('ic-order'),
  label: icon('ic-label'),
  blank: icon('ic-blank'),
  kanban: icon('ic-kanban'),
  folder: icon('ic-folder'),
  course: icon('ic-course'),
  banking: icon('ic-banking'),
  booking: icon('ic-booking'),
  invoice: icon('ic-invoice'),
  product: icon('ic-product'),
  calendar: icon('ic-calendar'),
  disabled: icon('ic-disabled'),
  external: icon('ic-external'),
  menuItem: icon('ic-menu-item'),
  ecommerce: icon('ic-ecommerce'),
  analytics: icon('ic-analytics'),
  dashboard: icon('ic-dashboard'),
  parameter: icon('ic-parameter'),
  company: icon('ic:company'),
  security: icon('solar:folder-security-bold'),
  projects: icon('ic-folder'),
  resources: icon('ic-user'),
  reports: icon('ic-analytics'),
  admin: icon('ic-lock'),
  mobile: icon('ic-phone'),
};

// ----------------------------------------------------------------------

export interface INavbarMenu {
  subheader: string;
  items: INavbarMenuItem[];
}

export interface INavbarMenuItem {
  title: string;
  path: string;
  icon?: React.ReactNode;
  modules: string[];
  allowFullAccess?: boolean;
  children?: INavbarMenuItem[];
}

export const appNavbarMenuData: INavbarMenu[] = [
  {
    subheader: 'Overview',
    items: [
      {
        title: 'Dashboard',
        path: main_app_routes.root,
        icon: ICONS.dashboard,
        // allowFullAccess: true,
        modules: [MODULE_KEYS.DASHBOARD],
      },

      {
        title: 'Chats',
        path: main_app_routes.app.chats,
        icon: ICONS.chat,
        // allowFullAccess: true,
        modules: [MODULE_KEYS.CONVERSATION],
      },
      {
        title: 'File Manager',
        path: main_app_routes.app.fileManager,
        icon: ICONS.folder,
        // allowFullAccess: true,
        modules: [MODULE_KEYS.FILE_MANAGER],
      },

      {
        title: 'Meetings',
        icon: ICONS.projects,
        path: main_app_routes.app.meetings.root,
        // allowFullAccess: true,
        modules: [MODULE_KEYS.TASKBOARD],
        children: [
          {
            title: 'My meetings',
            path: main_app_routes.app.meetings.MyMeetings,
            // allowFullAccess: true,
            modules: [MODULE_KEYS.TASKBOARD],
          },
          {
            title: 'Recurring meetings',
            path: main_app_routes.app.meetings.RecurringMeetings,
            // allowFullAccess: true,
            modules: [MODULE_KEYS.TASKBOARD],
          },
          {
            title: 'All Meetings',
            path: main_app_routes.app.meetings.AllMeetings,
            // allowFullAccess: true,
            modules: [MODULE_KEYS.TASKBOARD],
          },
          {
            title: 'Meeting Series',
            path: main_app_routes.app.meetings.MeetingSeries.root,
            // allowFullAccess: true,
            modules: [MODULE_KEYS.TASKBOARD],
            children: [
              {
                title: 'Weekly',
                path: main_app_routes.app.meetings.MeetingSeries.Weekly,
                // allowFullAccess: true,
                modules: [MODULE_KEYS.TASKBOARD],
              },
            ],
          },
          {
            title: 'Involvement',
            path: main_app_routes.app.meetings.Involvement.root,
            // allowFullAccess: true,
            modules: [MODULE_KEYS.TASKBOARD],
            children: [
              {
                title: 'Invitations',
                path: main_app_routes.app.meetings.Involvement.Invitations,
                // allowFullAccess: true,
                modules: [MODULE_KEYS.TASKBOARD],
              },
              {
                title: 'Attended',
                path: main_app_routes.app.meetings.Involvement.Attended,
                // allowFullAccess: true,
                modules: [MODULE_KEYS.TASKBOARD],
              },
              {
                title: 'Created by me',
                path: main_app_routes.app.meetings.Involvement.CreatedbyMe,
                // allowFullAccess: true,
                modules: [MODULE_KEYS.TASKBOARD],
              },
            ],
          },
        ],
      },
    ],
  },
  {
    subheader: 'Dashboards Management',
    items: [
      {
        title: 'Projects',
        path: main_app_routes.app.dashboardManagement.project,
        icon: ICONS.projects,
        // allowFullAccess: true,
        modules: [MODULE_KEYS.DASHBOARD_PROJECTS],
      },
      {
        title: 'Workpackages',
        path: main_app_routes.app.dashboardManagement.workpackage,
        icon: ICONS.course,
        // allowFullAccess: true,
        modules: [MODULE_KEYS.DASHBOARD_WORKPACKAGES],
      },
    ],
  },

  {
    subheader: 'Project Management',
    items: [
      {
        title: 'My Time Tracking',
        path: main_app_routes.app.openProjects.timeTracking,
        icon: ICONS.projects,
        // allowFullAccess: true,
        modules: [MODULE_KEYS.TASKBOARD],
      },
      {
        title: 'Projects',
        path: main_app_routes.app.openProjects.projects.root,
        // allowFullAccess: true,
        icon: ICONS.projects,
        modules: [MODULE_KEYS.TASKBOARD],
        children: [
          {
            title: 'All Projects',
            path: main_app_routes.app.openProjects.projects.AllProjects,
            // allowFullAccess: true,
            modules: [MODULE_KEYS.TASKBOARD],
          },
          {
            title: 'Active Projects',
            path: main_app_routes.app.openProjects.projects.ActiveProjectList,
            // allowFullAccess: true,
            modules: [MODULE_KEYS.TASKBOARD],
          },
          {
            title: 'My Projects',
            path: main_app_routes.app.openProjects.projects.MyProjectList,
            // allowFullAccess: true,
            modules: [MODULE_KEYS.TASKBOARD],
          },
          {
            title: 'Favourite Projects',
            path: main_app_routes.app.openProjects.projects.FavouriteProjectList,
            // allowFullAccess: true,
            modules: [MODULE_KEYS.TASKBOARD],
          },
          {
            title: 'Archived Projects',
            path: main_app_routes.app.openProjects.projects.ArchivedProjectList,
            // allowFullAccess: true,
            modules: [MODULE_KEYS.TASKBOARD],
          },
        ],
      },
      {
        title: 'Work Packages',
        icon: ICONS.projects,
        path: main_app_routes.app.openProjects.workpackages.root,
        // allowFullAccess: true,
        modules: [MODULE_KEYS.TASKBOARD],
        children: [
          {
            title: 'All Open',
            path: main_app_routes.app.openProjects.workpackages.AllWorkPackages,
            // allowFullAccess: true,
            modules: [MODULE_KEYS.TASKBOARD],
          },
          {
            title: 'Latest Activity',
            path: main_app_routes.app.openProjects.workpackages.LatestActivityWorkPackages,
            // allowFullAccess: true,
            modules: [MODULE_KEYS.TASKBOARD],
          },
          {
            title: 'Recently Created',
            path: main_app_routes.app.openProjects.workpackages.RecentlyCreatedWorkPackages,
            // allowFullAccess: true,
            modules: [MODULE_KEYS.TASKBOARD],
          },
          {
            title: 'Overdue',
            path: main_app_routes.app.openProjects.workpackages.OverdueWorkPackages,
            // allowFullAccess: true,
            modules: [MODULE_KEYS.TASKBOARD],
          },
          {
            title: 'Created by me',
            path: main_app_routes.app.openProjects.workpackages.CreatedbyMeWorkPackages,
            // allowFullAccess: true,
            modules: [MODULE_KEYS.TASKBOARD],
          },
          {
            title: 'Assigned to me',
            path: main_app_routes.app.openProjects.workpackages.AssignedtoMeWorkPackages,
            // allowFullAccess: true,
            modules: [MODULE_KEYS.TASKBOARD],
          },
          {
            title: 'Shared with users',
            path: main_app_routes.app.openProjects.workpackages.SharedwithUsersWorkPackages,
            // allowFullAccess: true,
            modules: [MODULE_KEYS.TASKBOARD],
          },
          {
            title: 'Shared with me',
            path: main_app_routes.app.openProjects.workpackages.SharedwithMeWorkPackages,
            // allowFullAccess: true,
            modules: [MODULE_KEYS.TASKBOARD],
          },
        ],
      },
      {
        title: 'Gantt Charts',
        icon: ICONS.projects,
        path: main_app_routes.app.openProjects.gantt.root,
        // allowFullAccess: true,
        modules: [MODULE_KEYS.TASKBOARD],
        children: [
          {
            title: 'All Open',
            path: main_app_routes.app.openProjects.gantt.AllOpen,
            // allowFullAccess: true,
            modules: [MODULE_KEYS.TASKBOARD],
          },
          {
            title: 'Milestones',
            path: main_app_routes.app.openProjects.gantt.Milestones,
            // allowFullAccess: true,
            modules: [MODULE_KEYS.TASKBOARD],
          },
        ],
      },
      {
        title: 'Team Planner',
        icon: ICONS.projects,
        path: main_app_routes.app.openProjects.teamPlanner,
        // allowFullAccess: true,
        modules: [MODULE_KEYS.TASKBOARD],
      },
      {
        title: 'Boards',
        icon: ICONS.projects,
        path: main_app_routes.app.openProjects.board,
        // allowFullAccess: true,
        modules: [MODULE_KEYS.TASKBOARD],
      },

      {
        title: 'Time & Costs',
        icon: ICONS.projects,
        path: main_app_routes.app.openProjects.cost,
        // allowFullAccess: true,
        modules: [MODULE_KEYS.TASKBOARD],
      },
    ],
  },

  {
    subheader: 'Company Information',
    items: [
      {
        title: 'Company Info',
        path: main_app_routes.app.company,
        icon: ICONS.banking,
        modules: [MODULE_KEYS.COMPANY_INFORMATION],
      },
      {
        title: 'Branch Office',
        path: main_app_routes.app.management.branch,
        icon: ICONS.course,
        modules: [MODULE_KEYS.BRANCH],
      },
      {
        title: 'Users and staff',
        path: main_app_routes.app.users.root,
        icon: ICONS.user,
        modules: [MODULE_KEYS.USERS],
      },

      {
        title: 'Security',
        path: main_app_routes.app.security.root,
        icon: ICONS.lock,
        modules: [MODULE_KEYS.SECURITY, MODULE_KEYS.ROLE_GROUP],
        children: [
          {
            title: 'Security',
            path: main_app_routes.app.security.securityGroups,
            modules: [MODULE_KEYS.SECURITY],
          },
          {
            title: 'Role Groups',
            path: main_app_routes.app.security.roleGroups,
            modules: [MODULE_KEYS.ROLE_GROUP],
          },
        ],
      },
    ],
  },
  {
    subheader: 'Administration',
    items: [
      {
        title: 'Admin Panel',
        path: main_app_routes.app.admin.root,
        icon: ICONS.admin,
        modules: [MODULE_KEYS.ADMIN_PANEL],
      },
      {
        title: 'Mobile SDK',
        path: main_app_routes.app.mobile.root,
        icon: ICONS.mobile,
        modules: [MODULE_KEYS.MOBILE_SDK],
      },
    ],
  },
];
