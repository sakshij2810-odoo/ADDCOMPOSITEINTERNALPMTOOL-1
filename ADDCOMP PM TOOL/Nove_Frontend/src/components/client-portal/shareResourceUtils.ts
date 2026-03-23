export type ShareResourceType = 'project' | 'work_package_group' | 'work_package' | 'task' | 'sub_task';

interface WorkPackageLike {
  type_id?: number;
  parent_task_uuid?: string | null;
}

export function getShareResourceType(workPackage: WorkPackageLike | null | undefined): ShareResourceType {
  if (!workPackage) return 'task';
  
  if (workPackage.parent_task_uuid) {
    return 'sub_task';
  }
  
  if (workPackage.type_id === 1) {
    return 'work_package';
  }
  
  return 'task';
}
