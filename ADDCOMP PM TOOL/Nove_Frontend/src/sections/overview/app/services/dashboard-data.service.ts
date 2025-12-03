import axios_base_api, { server_base_endpoints } from "src/utils/axios-base-api";
import moment from "moment";

export interface DashboardStats {
  workPackages: {
    total: number;
    open: number;
    closed: number;
    overdue: number;
    growth: number;
  };
  projects: {
    total: number;
    active: number;
    completed: number;
    onHold: number;
    growth: number;
  };
  users: {
    total: number;
    active: number;
    inactive: number;
    growth: number;
  };
  branches: {
    total: number;
    list: Array<{
      branch_uuid: string;
      branch_name: string;
      city: string;
      country: string;
      status: string;
      user_count: number;
      project_count: number;
      workpackage_count: number;
    }>;
  };
}

export interface WorkPackageStats {
  workPackagesByStatus: Array<{
    status: string;
    count: number;
  }>;
  recentWorkPackages: Array<any>;
}

export interface ProjectStats {
  projectsByMonth: Array<{
    month: string;
    count: number;
  }>;
  recentProjects: Array<any>;
}

export interface UserDistribution {
  byRole: Array<{
    role: string;
    count: number;
  }>;
  byBranch: Array<{
    branch: string;
    count: number;
  }>;
}

export const fetchDashboardStats = async (): Promise<DashboardStats> => {
  try {
    const [workPackagesRes, projectsRes, usersRes, branchesRes] = await Promise.allSettled([
      axios_base_api.get('/api/v1/openproject/work-packages?limit=1000'),
      axios_base_api.get('/api/v1/openproject/projects?limit=1000'),
      axios_base_api.get('/api/v1/user/get-user'),
      axios_base_api.get('/api/v1/branch/get-branches?pageNo=1&itemPerPage=100'),
    ]);

    const workPackagesData = workPackagesRes.status === 'fulfilled' ? workPackagesRes.value.data.data : [];
    const projectsData = projectsRes.status === 'fulfilled' ? projectsRes.value.data.data : [];
    const usersData = usersRes.status === 'fulfilled' ? usersRes.value.data.data : [];
    const branchesData = branchesRes.status === 'fulfilled' ? branchesRes.value.data.data : [];

    const workPackageStats = calculateWorkPackageStats(workPackagesData);
    const projectStats = calculateProjectStats(projectsData);
    const userStats = calculateUserStats(usersData);

    return {
      workPackages: workPackageStats,
      projects: projectStats,
      users: userStats,
      branches: {
        total: branchesData.length,
        list: branchesData.map((branch: any) => {
          const branchUuid = branch.branch_uuid;
          const userCount = usersData.filter((u: any) => u.branch_uuid === branchUuid).length;
          
          return {
            branch_uuid: branch.branch_uuid,
            branch_name: branch.branch_name,
            city: branch.city,
            country: branch.country,
            status: branch.status,
            user_count: userCount,
            project_count: 0,
            workpackage_count: 0,
          };
        }),
      },
    };
  } catch (error) {
    console.error('❌ [DASHBOARD] Error fetching dashboard stats:', error);
    return getDefaultStats();
  }
};

const calculateWorkPackageStats = (workPackages: any[]) => {
  const total = workPackages.length;
  const closed = workPackages.filter((wp) => wp.status_is_closed === true).length;
  const open = total - closed;
  const overdue = workPackages.filter((wp) => {
    if (!wp.due_date || wp.status_is_closed) return false;
    return new Date(wp.due_date) < new Date();
  }).length;

  const lastWeekWP = workPackages.filter((wp) => {
    if (!wp.create_ts) return false;
    return moment(wp.create_ts).isAfter(moment().subtract(7, 'days'));
  }).length;

  const growth = total > 0 ? ((lastWeekWP / total) * 100) : 0;

  return {
    total,
    open,
    closed,
    overdue,
    growth: Math.round(growth),
  };
};

const calculateProjectStats = (projects: any[]) => {
  const total = projects.length;
  const active = projects.filter((p) => p.status === 'active' || p.status === 'ACTIVE' || p.status === 'IN_PROGRESS').length;
  const completed = projects.filter((p) => p.status === 'archived' || p.status === 'COMPLETED' || p.status === 'DONE').length;
  const onHold = projects.filter((p) => p.status === 'on_hold' || p.status === 'ON_HOLD' || p.status === 'PAUSED').length;

  const lastWeekProjects = projects.filter((p) => {
    if (!p.create_ts) return false;
    return moment(p.create_ts).isAfter(moment().subtract(7, 'days'));
  }).length;

  const growth = total > 0 ? ((lastWeekProjects / total) * 100) : 0;

  return {
    total,
    active,
    completed,
    onHold,
    growth: Math.round(growth),
  };
};

const calculateUserStats = (users: any[]) => {
  const total = users.length;
  const active = users.filter((u) => u.status === 'ACTIVE').length;
  const inactive = users.filter((u) => u.status === 'INACTIVE').length;

  const lastWeekUsers = users.filter((u) => {
    if (!u.create_ts) return false;
    return moment(u.create_ts).isAfter(moment().subtract(7, 'days'));
  }).length;

  const growth = total > 0 ? ((lastWeekUsers / total) * 100) : 0;

  return {
    total,
    active,
    inactive,
    growth: Math.round(growth),
  };
};

export const fetchWorkPackageDistribution = async (): Promise<WorkPackageStats> => {
  try {
    const response = await axios_base_api.get('/api/v1/openproject/work-packages?limit=1000');
    const workPackages = response.data.data || [];

    const statusGroups: Record<string, number> = {};
    workPackages.forEach((wp: any) => {
      const status = wp.status_name || 'Unknown';
      statusGroups[status] = (statusGroups[status] || 0) + 1;
    });

    const workPackagesByStatus = Object.entries(statusGroups).map(([status, count]) => ({
      status,
      count,
    }));

    const recentWorkPackages = workPackages
      .sort((a: any, b: any) => new Date(b.create_ts).getTime() - new Date(a.create_ts).getTime())
      .slice(0, 5);

    return {
      workPackagesByStatus,
      recentWorkPackages,
    };
  } catch (error) {
    console.error('❌ [DASHBOARD] Error fetching work package distribution:', error);
    return {
      workPackagesByStatus: [],
      recentWorkPackages: [],
    };
  }
};

export const fetchProjectDistribution = async (): Promise<ProjectStats> => {
  try {
    const response = await axios_base_api.get('/api/v1/openproject/projects?limit=1000');
    const projects = response.data.data || [];

    const monthlyGroups: Record<string, number> = {};
    projects.forEach((project: any) => {
      if (project.create_ts) {
        const month = moment(project.create_ts).format('MMM YYYY');
        monthlyGroups[month] = (monthlyGroups[month] || 0) + 1;
      }
    });

    const projectsByMonth = Object.entries(monthlyGroups)
      .map(([month, count]) => ({
        month,
        count,
      }))
      .sort((a, b) => moment(a.month, 'MMM YYYY').valueOf() - moment(b.month, 'MMM YYYY').valueOf())
      .slice(-12);

    const recentProjects = projects
      .sort((a: any, b: any) => new Date(b.create_ts).getTime() - new Date(a.create_ts).getTime())
      .slice(0, 5);

    return {
      projectsByMonth,
      recentProjects,
    };
  } catch (error) {
    console.error('❌ [DASHBOARD] Error fetching project distribution:', error);
    return {
      projectsByMonth: [],
      recentProjects: [],
    };
  }
};

export const fetchUserDistribution = async (): Promise<UserDistribution> => {
  try {
    const response = await axios_base_api.get('/api/v1/user/get-user');
    const users = response.data.data || [];

    const roleGroups: Record<string, number> = {};
    const branchGroups: Record<string, number> = {};

    users.forEach((user: any) => {
      const role = user.role_value || 'UNKNOWN';
      roleGroups[role] = (roleGroups[role] || 0) + 1;

      const branch = user.branch_name || 'Unassigned';
      branchGroups[branch] = (branchGroups[branch] || 0) + 1;
    });

    const byRole = Object.entries(roleGroups).map(([role, count]) => ({
      role,
      count,
    }));

    const byBranch = Object.entries(branchGroups).map(([branch, count]) => ({
      branch,
      count,
    }));

    return {
      byRole,
      byBranch,
    };
  } catch (error) {
    console.error('❌ [DASHBOARD] Error fetching user distribution:', error);
    return {
      byRole: [],
      byBranch: [],
    };
  }
};

export const fetchUserRolesCount = async (): Promise<number> => {
  try {
    const response = await axios_base_api.get('/api/v1/roles/get-count');
    return response.data.data.total || 0;
  } catch (error) {
    console.error('❌ [DASHBOARD] Error fetching user roles count:', error);
    return 0;
  }
};

export const fetchDepartmentsCount = async (): Promise<number> => {
  try {
    const response = await axios_base_api.get('/api/v1/departments/get-count');
    return response.data.data.total || 0;
  } catch (error) {
    console.error('❌ [DASHBOARD] Error fetching departments count:', error);
    return 0;
  }
};

export const fetchBranchesCount = async (): Promise<number> => {
  try {
    const response = await axios_base_api.get('/api/v1/branch/get-branches?pageNo=1&itemPerPage=1000');
    const branches = response.data.data || [];
    return branches.filter((b: any) => b.status === 'ACTIVE').length;
  } catch (error) {
    console.error('❌ [DASHBOARD] Error fetching branches count:', error);
    return 0;
  }
};

export interface Department {
  department_id: number;
  department_name: string;
  status: string;
  user_count: number;
}

export const fetchDepartmentsList = async (): Promise<Department[]> => {
  try {
    const response = await axios_base_api.get('/api/v1/departments/get-departments');
    return response.data.data || [];
  } catch (error) {
    console.error('❌ [DASHBOARD] Error fetching departments list:', error);
    return [];
  }
};

export interface DashboardUser {
  user_uuid: string;
  full_name: string;
  first_name: string;
  last_name: string;
  email: string;
  photo?: string;
  job_title?: string;
  department?: string;
  role_value: string;
}

export const fetchActiveUsersList = async (): Promise<DashboardUser[]> => {
  try {
    const response = await axios_base_api.get('/api/v1/user/get-user?status=ACTIVE');
    const users = response.data.data || [];
    
    return users.map((user: any) => ({
      user_uuid: user.user_uuid,
      full_name: user.full_name || `${user.first_name || ''} ${user.last_name || ''}`.trim(),
      first_name: user.first_name,
      last_name: user.last_name,
      email: user.email,
      photo: user.photo,
      job_title: user.job_title,
      department: user.department,
      role_value: user.role_value,
    }));
  } catch (error) {
    console.error('❌ [DASHBOARD] Error fetching users list:', error);
    return [];
  }
};

const getDefaultStats = (): DashboardStats => ({
  workPackages: {
    total: 0,
    open: 0,
    closed: 0,
    overdue: 0,
    growth: 0,
  },
  projects: {
    total: 0,
    active: 0,
    completed: 0,
    onHold: 0,
    growth: 0,
  },
  users: {
    total: 0,
    active: 0,
    inactive: 0,
    growth: 0,
  },
  branches: {
    total: 0,
    list: [],
  },
});
