export type GanttViewMode = 'assignee' | 'project';

export type TimePeriod = 'today' | 'week' | 'month' | 'quarter' | 'year';

export interface DateRange {
  start: Date;
  end: Date;
  label: string;
}

export interface GanttViewOption {
  value: GanttViewMode;
  label: string;
  description: string;
}

export const GANTT_VIEW_OPTIONS: GanttViewOption[] = [
  {
    value: 'assignee',
    label: 'Assignee Wise',
    description: 'View tasks grouped by team member',
  },
  {
    value: 'project',
    label: 'Project Wise',
    description: 'View tasks grouped by project and work package',
  },
];
