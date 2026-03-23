import axiosInstance from 'src/utils/axios';

export interface TodayTask {
  id: number;
  wp_uuid: string;
  project_id: number;
  subject: string;
  description: string | null;
  start_date: string | null;
  due_date: string | null;
  estimated_hours: number | null;
  done_ratio: number;
  create_ts: string;
  update_ts: string;
  type_id: number;
  type_name: string;
  type_color: string;
  status_id: number;
  status_name: string;
  status_color: string;
  status_is_closed: boolean;
  priority_id: number;
  priority_name: string;
  priority_color: string;
  assigned_to_uuid: string;
  assigned_to_name: string;
  assigned_to_photo: string | null;
  project_uuid: string;
  project_name: string;
  project_identifier: string;
}

export interface TodayStats {
  total: number;
  completed: number;
  pending: number;
  overdue: number;
  percentComplete: number;
}

export interface TodayActivity {
  activity_type: 'work_package' | 'time_entry';
  entity_uuid: string;
  title: string;
  action: 'created' | 'updated' | 'logged';
  timestamp: string;
  user_name: string;
  user_photo: string | null;
  project_name: string;
}

export interface StatusDistribution {
  status_name: string;
  status_color: string;
  count: number;
}

export interface WeeklyHour {
  date: string;
  hours: number;
}

export interface UpcomingDeadline {
  id: number;
  wp_uuid: string;
  subject: string;
  due_date: string;
  priority_name: string;
  priority_color: string;
  project_name: string;
}

export interface TodaySummaryData {
  todaysTasks: TodayTask[];
  topPriorityTasks: TodayTask[];
  overdueTasks: TodayTask[];
  stats: TodayStats;
  todaysActivities: TodayActivity[];
  timeLoggedToday: number;
  streak: number;
  statusDistribution: StatusDistribution[];
  weeklyHours: WeeklyHour[];
  upcomingDeadlines: UpcomingDeadline[];
  currentDate: string;
}

export interface QuickStats {
  activeTasks: number;
  dueToday: number;
  overdue: number;
  completedToday: number;
  activeProjects: number;
  hoursThisWeek: number;
}

export const fetchTodaySummary = async (): Promise<TodaySummaryData> => {
  const response = await axiosInstance.get('/api/v1/dashboard/today-summary');
  if (response.data.success) {
    return response.data.data;
  }
  throw new Error(response.data.error?.message || 'Failed to fetch today summary');
};

export const fetchQuickStats = async (): Promise<QuickStats> => {
  const response = await axiosInstance.get('/api/v1/dashboard/quick-stats');
  if (response.data.success) {
    return response.data.data;
  }
  throw new Error(response.data.error?.message || 'Failed to fetch quick stats');
};
