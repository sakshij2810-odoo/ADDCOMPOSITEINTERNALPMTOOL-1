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
        allowFullAccess: true,
        modules: [],
      },
      // {
      //   title: 'Leads',
      //   path: main_app_routes.app.leads.root,
      //   icon: ICONS.course,
      //   modules: [MODULE_KEYS.LEADS],

      // },

      // {
      //   title: 'Customers',
      //   path: main_app_routes.app.customers,
      //   icon: ICONS.user,

      //   modules: [MODULE_KEYS.CUSTOMERS],
      // },

      {
        title: 'Chats',
        path: main_app_routes.app.chats,
        icon: ICONS.chat,
        allowFullAccess: true,
        modules: [MODULE_KEYS.CONVERSATION],
      },
      {
        title: 'File Manager',
        path: main_app_routes.app.fileManager,
        icon: ICONS.folder,
        allowFullAccess: true,
        modules: [],
      },

      {
        title: 'Analytics',
        path: main_app_routes.app.analytics.root,
        icon: ICONS.analytics,
        allowFullAccess: true,
        modules: [],
      },

      // {
      //   title: 'Customers',
      //   path: main_app_routes.app.customers,
      //   icon: ICONS.user,
      //   modules: [MODULE_KEYS.CUSTOMERS],
      // },
    ],
  },
  {
    subheader: 'Project Management',
    items: [
      {
        title: 'Projects',
        path: main_app_routes.app.projects.root,
        icon: ICONS.projects,
        allowFullAccess: true,
        modules: [],
        children: [
          {
            title: 'Project Dashboard',
            path: main_app_routes.app.projects.dashboard,
            allowFullAccess: true,
            modules: [MODULE_KEYS.TASKBOARD],
          },
          {
            title: 'Project List',
            path: main_app_routes.app.projects.projectList,
            allowFullAccess: true,
            modules: [MODULE_KEYS.TASKBOARD],
          },
          {
            title: 'Project Board',
            path: main_app_routes.app.projects.board,
            allowFullAccess: true,
            modules: [MODULE_KEYS.TASKBOARD],
          },

          {
            title: 'Project Calender',
            path: main_app_routes.app.projects.calendar,
            allowFullAccess: true,
            modules: [MODULE_KEYS.TASKBOARD],
          },
        ],
      },
      {
        title: 'Tasks',
        path: main_app_routes.app.tasks.root,
        icon: ICONS.course,
        allowFullAccess: true,
        modules: [MODULE_KEYS.TASKBOARD],
        children: [
          {
            title: 'Task Dashboard',
            path: main_app_routes.app.tasks.dashboard,
            allowFullAccess: true,
            modules: [MODULE_KEYS.TASKBOARD],
          },
          {
            title: 'Task List',
            path: main_app_routes.app.tasks.taskList,
            allowFullAccess: true,
            modules: [MODULE_KEYS.TASKBOARD],
          },
          {
            title: 'Task Gantt',
            path: main_app_routes.app.tasks.gantt,
            allowFullAccess: true,
            modules: [MODULE_KEYS.TASKBOARD],
          },
          {
            title: 'Task Board',
            path: main_app_routes.app.tasks.board,
            allowFullAccess: true,
            modules: [MODULE_KEYS.TASKBOARD],
          },
          {
            title: 'Schedule Task',
            path: main_app_routes.app.tasks.create,
            allowFullAccess: true,
            modules: [MODULE_KEYS.TASKBOARD],
          },
          {
            title: 'Task Category',
            path: main_app_routes.app.tasks.management,
            allowFullAccess: true,
            modules: [MODULE_KEYS.TASKBOARD],
          },
          {
            title: 'Task Calender',
            path: main_app_routes.app.tasks.calendar,
            allowFullAccess: true,
            modules: [MODULE_KEYS.TASKBOARD],
          },
        ],
      },
    ],
  },

  {
    subheader: 'Open Project Management',
    items: [
      {
        title: 'My Time Tracking',
        path: main_app_routes.app.openProjects.timeTracking,
        icon: ICONS.projects,
        allowFullAccess: true,
        modules: [MODULE_KEYS.TASKBOARD],
      },
      {
        title: 'Projects',
        path: main_app_routes.app.openProjects.projectList,
        allowFullAccess: true,
        icon: ICONS.projects,
        modules: [MODULE_KEYS.TASKBOARD],
        children: [
          {
            title: 'Active Projects',
            path: main_app_routes.app.openProjects.projectList,
            allowFullAccess: true,
            modules: [MODULE_KEYS.TASKBOARD],
          },
          {
            title: 'My Projects',
            path: main_app_routes.app.openProjects.projectList,
            allowFullAccess: true,
            modules: [MODULE_KEYS.TASKBOARD],
          },
          {
            title: 'Favourite Projects',
            path: main_app_routes.app.openProjects.projectList,
            allowFullAccess: true,
            modules: [MODULE_KEYS.TASKBOARD],
          },
          {
            title: 'Archived Projects',
            path: main_app_routes.app.openProjects.projectList,
            allowFullAccess: true,
            modules: [MODULE_KEYS.TASKBOARD],
          },
          {
            title: 'Projects Status',
            path: main_app_routes.app.openProjects.projectList,
            allowFullAccess: true,
            modules: [MODULE_KEYS.TASKBOARD],
            children: [
              {
                title: 'On Track',
                path: main_app_routes.app.openProjects.gantt,
                allowFullAccess: true,
                modules: [MODULE_KEYS.TASKBOARD],
              },
              {
                title: 'Off Track',
                path: main_app_routes.app.openProjects.board,
                allowFullAccess: true,
                modules: [MODULE_KEYS.TASKBOARD],
              },
              {
                title: 'At Risk',
                path: main_app_routes.app.openProjects.projectList,
                allowFullAccess: true,
                modules: [MODULE_KEYS.TASKBOARD],
              },
            ],
          },
        ],
      },
      {
        title: 'Work Packages',
        icon: ICONS.projects,
        path: main_app_routes.app.openProjects.workPackages,
        allowFullAccess: true,
        modules: [MODULE_KEYS.TASKBOARD],
        children: [
          {
            title: 'All Open',
            path: main_app_routes.app.openProjects.workPackages,
            allowFullAccess: true,
            modules: [MODULE_KEYS.TASKBOARD],
          },
          {
            title: 'Latest Activity',
            path: main_app_routes.app.tasks.board,
            allowFullAccess: true,
            modules: [MODULE_KEYS.TASKBOARD],
          },
          {
            title: 'Recently Created',
            path: main_app_routes.app.tasks.create,
            allowFullAccess: true,
            modules: [MODULE_KEYS.TASKBOARD],
          },
          {
            title: 'Overdue',
            path: main_app_routes.app.tasks.gantt,
            allowFullAccess: true,
            modules: [MODULE_KEYS.TASKBOARD],
          },
          {
            title: 'Created by me',
            path: main_app_routes.app.tasks.board,
            allowFullAccess: true,
            modules: [MODULE_KEYS.TASKBOARD],
          },
          {
            title: 'Assigned to me',
            path: main_app_routes.app.tasks.create,
            allowFullAccess: true,
            modules: [MODULE_KEYS.TASKBOARD],
          },
          {
            title: 'Shared with users',
            path: main_app_routes.app.tasks.gantt,
            allowFullAccess: true,
            modules: [MODULE_KEYS.TASKBOARD],
          },
          {
            title: 'Shared with me',
            path: main_app_routes.app.tasks.board,
            allowFullAccess: true,
            modules: [MODULE_KEYS.TASKBOARD],
          },
        ],
      },
      {
        title: 'Gantt Charts',
        icon: ICONS.projects,
        path: main_app_routes.app.openProjects.gantt,
        allowFullAccess: true,
        modules: [MODULE_KEYS.TASKBOARD],
        children: [
          {
            title: 'All Open',
            path: main_app_routes.app.openProjects.gantt,
            allowFullAccess: true,
            modules: [MODULE_KEYS.TASKBOARD],
          },
          {
            title: 'Milestones',
            path: main_app_routes.app.openProjects.board,
            allowFullAccess: true,
            modules: [MODULE_KEYS.TASKBOARD],
          },
        ],
      },
      {
        title: 'Team Planner',
        icon: ICONS.projects,
        path: main_app_routes.app.openProjects.teamPlanner,
        allowFullAccess: true,
        modules: [MODULE_KEYS.TASKBOARD],
      },
      {
        title: 'Boards',
        icon: ICONS.projects,
        path: main_app_routes.app.openProjects.board,
        allowFullAccess: true,
        modules: [MODULE_KEYS.TASKBOARD],
      },
      {
        title: 'Meetings',
        icon: ICONS.projects,
        path: main_app_routes.app.openProjects.meetings,
        allowFullAccess: true,
        modules: [MODULE_KEYS.TASKBOARD],
        children: [
          {
            title: 'My meetings',
            path: main_app_routes.app.openProjects.meetings,
            allowFullAccess: true,
            modules: [MODULE_KEYS.TASKBOARD],
          },
          {
            title: 'Recurring meetings',
            path: main_app_routes.app.tasks.board,
            allowFullAccess: true,
            modules: [MODULE_KEYS.TASKBOARD],
          },
          {
            title: 'All Meetings',
            path: main_app_routes.app.tasks.create,
            allowFullAccess: true,
            modules: [MODULE_KEYS.TASKBOARD],
          },
          {
            title: 'Meeting Series',
            path: main_app_routes.app.tasks.gantt,
            allowFullAccess: true,
            modules: [MODULE_KEYS.TASKBOARD],
            children: [
              {
                title: 'Weekly',
                path: main_app_routes.app.tasks.gantt,
                allowFullAccess: true,
                modules: [MODULE_KEYS.TASKBOARD],
              },
            ],
          },
          {
            title: 'Involvement',
            path: main_app_routes.app.tasks.board,
            allowFullAccess: true,
            modules: [MODULE_KEYS.TASKBOARD],
            children: [
              {
                title: 'Invitations',
                path: main_app_routes.app.tasks.gantt,
                allowFullAccess: true,
                modules: [MODULE_KEYS.TASKBOARD],
              },
              {
                title: 'Attended',
                path: main_app_routes.app.tasks.board,
                allowFullAccess: true,
                modules: [MODULE_KEYS.TASKBOARD],
              },
              {
                title: 'Created by me',
                path: main_app_routes.app.tasks.create,
                allowFullAccess: true,
                modules: [MODULE_KEYS.TASKBOARD],
              },
            ],
          },
        ],
      },
      {
        title: 'News',
        icon: ICONS.projects,
        path: main_app_routes.app.openProjects.news,
        allowFullAccess: true,
        modules: [MODULE_KEYS.TASKBOARD],
      },
      {
        title: 'Time & Costs',
        icon: ICONS.projects,
        path: main_app_routes.app.openProjects.cost,
        allowFullAccess: true,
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
          // {
          //   title: 'Approvals',
          //   path: main_app_routes.app.security.approvals,
          //   modules: [MODULE_KEYS.SECURITY],
          // },
        ],
      },
      // {
      //   title: 'Settings',
      //   path: main_app_routes.app.settings.root,
      //   icon: ICONS.course,
      //   modules: [
      //     MODULE_KEYS.SETTING_CUSTOMER_AUTOMATION,
      //     MODULE_KEYS.SETTING_TEMPLATE,
      //     MODULE_KEYS.SETTING_AUTOMATION,
      //   ],
      //   children: [
      //     {
      //       title: 'Customer Management',
      //       path: main_app_routes.app.settings.customerManagement,
      //       modules: [MODULE_KEYS.SETTING_CUSTOMER_AUTOMATION],
      //     },

      //     {
      //       title: 'Automation',
      //       path: main_app_routes.app.settings.automation,
      //       modules: [MODULE_KEYS.SETTING_AUTOMATION],
      //     },
      //     {
      //       title: 'Templates',
      //       path: main_app_routes.app.settings.templates,
      //       modules: [MODULE_KEYS.SETTING_CUSTOMER_AUTOMATION],
      //     },
      //   ],
      // },
    ],
  },
  {
    subheader: 'Administration',
    items: [
      {
        title: 'Admin Panel',
        path: main_app_routes.app.admin.root,
        icon: ICONS.admin,
        allowFullAccess: true,
        modules: [],
      },
      {
        title: 'Mobile SDK',
        path: main_app_routes.app.mobile.root,
        icon: ICONS.mobile,
        allowFullAccess: true,
        modules: [],
      },
    ],
  },
];
