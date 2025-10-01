import { IFileUpload } from "src/mui-components/FileUpload/FileUpload.type";
import { ILoadState } from "src/redux/store.enums";

export enum DailyTaskStatus {
  PENDING = "PENDING",
  IN_PROGRESS = "IN_PROGRESS",
  COMPLETED = "COMPLETED",
  CANCELLED = "CANCELLED",
}

export enum TaskStatus {
  TODO = "TODO",
  IN_PROGRESS = "IN_PROGRESS",
  COMPLETED = "COMPLETED",
  ON_HOLD = "ON_HOLD",
  CANCELLED = "CANCELLED",
}

export enum TaskPriority {
  LOW = "LOW",
  MEDIUM = "MEDIUM",
  HIGH = "HIGH",
  URGENT = "URGENT",
}

export enum TaskType {
  DEVELOPMENT = "DEVELOPMENT",
  DESIGN = "DESIGN",
  RESEARCH = "RESEARCH",
  BUG_FIX = "BUG_FIX",
  DOCUMENTATION = "DOCUMENTATION",
  MEETING = "MEETING",
  REVIEW = "REVIEW",
  OTHER = "OTHER",
}

export interface IProject {
  id: string;
  name: string;
  status: string;
}

export interface ITask {
  id: string;
  title: string;
  description: string | null;
  status: TaskStatus;
  priority: TaskPriority;
  taskType: TaskType;
  dueDate: string | null;
  project?: IProject;
  projectId?: string;
  assignedTo?: string;
  files?: IFileUpload[];
  createdAt?: string;
  updatedAt?: string;
}

export interface IDailyTask {
  id: string;
  taskId: string;
  userId: string;
  date: string;
  status: DailyTaskStatus;
  startedAt: string | null;
  completedAt: string | null;
  timeSpentMinutes: number | null;
  notes: string | null;
  task?: ITask;
  createdAt?: string;
  updatedAt?: string;
}

export interface ITaskState {
  dailyTasks: {
    loading: ILoadState;
    data: IDailyTask[];
    total: number;
    error: string | null;
  };
  tasks: {
    loading: ILoadState;
    data: ITask[];
    total: number;
    error: string | null;
  };
  selectedDailyTask: {
    loading: ILoadState;
    data: IDailyTask | null;
    error: string | null;
  };
  selectedTask: {
    loading: ILoadState;
    data: ITask | null;
    error: string | null;
  };
}
