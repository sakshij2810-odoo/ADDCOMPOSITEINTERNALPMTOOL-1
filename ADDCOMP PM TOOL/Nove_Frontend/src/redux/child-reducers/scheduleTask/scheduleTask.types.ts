import { ILoadState as LoadState } from "../../constants/enums";

export interface IScheduleTaskState {
  list: IScheduleTask[];
  totalRecords: number;
  loading: LoadState;
  scheduleTask: IScheduleTask;
  scheduleTaskLoading: LoadState;
  error: string | null;
}

export interface IScheduleTask {
  task_definition_uuid: string | null;
  category_name: string | null;
  category_uuid: string | null;
  task_type:
    | "time"
    | "date"
    | "weekly"
    | "weekdays"
    | "monthly"
    | "yearly"
    | "daily"
    | "interval";
  task_time: string | null;
  task_date: string | null;
  task_day_of_week: string | null;
  task_day_of_month: string | null;
  task_weekdays: number[];
  task_month: string | null;
  task_year: string | null;
  task_interval: string | null;
  type: "Project";
  type_name: string;
  type_uuid: string;
  project_manager_uuid: string | null;
  project_manager: string | null;
  title: string;
  description: string | null;
  upload_file: string | null;
  priority: "HIGH" | "MEDIUM" | "LOW";
  assigned_to_name: string;
  assigned_to_uuid: string;
  status: "TODO" | "ARCHIVE";

  // read only
  create_ts?: string;
  insert_ts?: string;
  rowId?: string;
  task_details?: string;
}
