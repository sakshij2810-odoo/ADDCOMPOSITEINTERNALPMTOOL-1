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
    subheader: 'Google Services',
    items: [
      {
        title: 'Google Chat',
        path: main_app_routes.app.googleServices.chat,
        icon: ICONS.chat,
        allowFullAccess: true,
        modules: [],
      },
      {
        title: 'Google Calendar',
        path: main_app_routes.app.googleServices.calendar,
        icon: ICONS.calendar,
        allowFullAccess: true,
        modules: [],
      },
    ],
  },

  {
    subheader: 'Dashboards Management',
    items: [
      {
        title: 'Main',
        path: main_app_routes.app.dashboardManagement.main,
        icon: ICONS.projects,
        // allowFullAccess: true,
        modules: [MODULE_KEYS.DASHBOARD_PROJECTS],
      },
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
        modules: [MODULE_KEYS.MY_TIME_TRACKING],
      },
      {
        title: 'Projects',
        path: main_app_routes.app.openProjects.projects.root,
        icon: ICONS.projects,
        modules: [MODULE_KEYS.OPENPROJECT_PROJECTS],
        children: [
          {
            title: 'All Projects',
            path: main_app_routes.app.openProjects.projects.AllProjects,
            modules: [MODULE_KEYS.OPENPROJECT_PROJECTS],
          },
          {
            title: 'Active Projects',
            path: main_app_routes.app.openProjects.projects.ActiveProjectList,
            modules: [MODULE_KEYS.OPENPROJECT_PROJECTS],
          },
          {
            title: 'My Projects',
            path: main_app_routes.app.openProjects.projects.MyProjectList,
            modules: [MODULE_KEYS.OPENPROJECT_PROJECTS],
          },
          {
            title: 'Favourite Projects',
            path: main_app_routes.app.openProjects.projects.FavouriteProjectList,
            modules: [MODULE_KEYS.OPENPROJECT_PROJECTS],
          },
          {
            title: 'Archived Projects',
            path: main_app_routes.app.openProjects.projects.ArchivedProjectList,
            modules: [MODULE_KEYS.OPENPROJECT_PROJECTS],
          },
        ],
      },
      {
        title: 'Work Package Groups',
        icon: ICONS.projects,
        path: main_app_routes.app.openProjects.workPackageGroups.root,
        modules: [MODULE_KEYS.OPENPROJECT_WORK_PACKAGES],
        children: [
          {
            title: 'All Groups',
            path: main_app_routes.app.openProjects.workPackageGroups.all,
            modules: [MODULE_KEYS.OPENPROJECT_WORK_PACKAGES],
          },
        ],
      },
      {
        title: 'Tasks',
        icon: ICONS.course,
        path: main_app_routes.app.openProjects.workpackages.root,
        modules: [MODULE_KEYS.OPENPROJECT_WORK_PACKAGES],
        children: [
          {
            title: 'All Open',
            path: main_app_routes.app.openProjects.workpackages.AllWorkPackages,
            modules: [MODULE_KEYS.OPENPROJECT_WORK_PACKAGES],
          },
          {
            title: 'Recently Created',
            path: main_app_routes.app.openProjects.workpackages.RecentlyCreatedWorkPackages,
            modules: [MODULE_KEYS.OPENPROJECT_WORK_PACKAGES],
          },
          {
            title: 'Overdue',
            path: main_app_routes.app.openProjects.workpackages.OverdueWorkPackages,
            modules: [MODULE_KEYS.OPENPROJECT_WORK_PACKAGES],
          },
          {
            title: 'Created by me',
            path: main_app_routes.app.openProjects.workpackages.CreatedbyMeWorkPackages,
            modules: [MODULE_KEYS.OPENPROJECT_WORK_PACKAGES],
          },
          {
            title: 'Assigned to me',
            path: main_app_routes.app.openProjects.workpackages.AssignedtoMeWorkPackages,
            modules: [MODULE_KEYS.OPENPROJECT_WORK_PACKAGES],
          },
          {
            title: 'Shared with users',
            path: main_app_routes.app.openProjects.workpackages.SharedwithUsersWorkPackages,
            modules: [MODULE_KEYS.OPENPROJECT_WORK_PACKAGES],
          },
          {
            title: 'Shared with me',
            path: main_app_routes.app.openProjects.workpackages.SharedwithMeWorkPackages,
            modules: [MODULE_KEYS.OPENPROJECT_WORK_PACKAGES],
          },
        ],
      },
      {
        title: 'Gantt Charts',
        icon: ICONS.projects,
        path: main_app_routes.app.openProjects.gantt.root,
        modules: [MODULE_KEYS.OPENPROJECT_GANTT],
        children: [
          {
            title: 'All Open',
            path: main_app_routes.app.openProjects.gantt.AllOpen,
            modules: [MODULE_KEYS.OPENPROJECT_GANTT],
          },
          {
            title: 'Milestones',
            path: main_app_routes.app.openProjects.gantt.Milestones,
            modules: [MODULE_KEYS.OPENPROJECT_GANTT],
          },
        ],
      },

      {
        title: 'Main Table',
        icon: ICONS.kanban,
        path: main_app_routes.app.openProjects.mainTable.root,
        modules: [MODULE_KEYS.OPENPROJECT_MAIN_TABLE],
        children: [
          {
            title: 'All Open',
            path: main_app_routes.app.openProjects.mainTable.AllOpen,
            modules: [MODULE_KEYS.OPENPROJECT_MAIN_TABLE],
          },
        ],
      },

      {
        title: 'Boards',
        icon: ICONS.projects,
        path: main_app_routes.app.openProjects.board,
        modules: [MODULE_KEYS.OPENPROJECT_BOARDS],
      },

      {
        title: 'Time & Costs',
        icon: ICONS.projects,
        path: main_app_routes.app.openProjects.cost,
        modules: [MODULE_KEYS.OPENPROJECT_TIME_COSTS],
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
