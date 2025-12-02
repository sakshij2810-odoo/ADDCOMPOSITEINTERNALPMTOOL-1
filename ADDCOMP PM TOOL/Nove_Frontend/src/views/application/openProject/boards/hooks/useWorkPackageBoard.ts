import { useState, useEffect, useCallback } from 'react';
import { openProjectService, WorkPackage, Project } from 'src/services/openProjectService';

export interface BoardColumn {
  id: string;
  name: string;
  color?: string;
  statusId: number;
  isClosed: boolean;
  workPackages: WorkPackage[];
}

export interface BoardState {
  columns: BoardColumn[];
  loading: boolean;
  error: string | null;
  statuses: any[];
  types: any[];
  priorities: any[];
  project: Project | null;
}

interface UseWorkPackageBoardOptions {
  projectUuid?: string;
  isGlobalView?: boolean;
  filterProjectUuid?: string;
}

export const useWorkPackageBoard = (options: UseWorkPackageBoardOptions = {}) => {
  const { projectUuid, isGlobalView = false, filterProjectUuid } = options;
  
  const [boardState, setBoardState] = useState<BoardState>({
    columns: [],
    loading: true,
    error: null,
    statuses: [],
    types: [],
    priorities: [],
    project: null,
  });

  const [isDragging, setIsDragging] = useState(false);

  const fetchMetadata = useCallback(async () => {
    try {
      const [statusesRes, typesRes, prioritiesRes] = await Promise.all([
        openProjectService.getStatuses(),
        openProjectService.getTypes(),
        openProjectService.getPriorities(),
      ]);

      const statuses = statusesRes.success ? statusesRes.data : [];
      const types = typesRes.success ? typesRes.data : [];
      const priorities = prioritiesRes.success ? prioritiesRes.data : [];

      return { statuses, types, priorities };
    } catch (error) {
      console.error('Failed to fetch metadata:', error);
      return { statuses: [], types: [], priorities: [] };
    }
  }, []);

  const fetchWorkPackages = useCallback(async () => {
    try {
      const params: any = {
        limit: 500,
        sort_by: 'id',
        sort_order: 'desc' as const,
      };

      const targetProjectUuid = filterProjectUuid || projectUuid;

      if (targetProjectUuid) {
        params.project_uuid = targetProjectUuid;
      }

      const response = (isGlobalView && !filterProjectUuid) || !targetProjectUuid
        ? await openProjectService.getAllWorkPackages(params)
        : await openProjectService.getWorkPackages(targetProjectUuid, params);

      return response.success ? response.data : [];
    } catch (error) {
      console.error('Failed to fetch work packages:', error);
      return [];
    }
  }, [projectUuid, isGlobalView, filterProjectUuid]);

  const organizeIntoColumns = useCallback((workPackages: WorkPackage[], statuses: any[]): BoardColumn[] => {
    const sortedStatuses = [...statuses].sort((a, b) => (a.position || 0) - (b.position || 0));

    const columns: BoardColumn[] = sortedStatuses.map(status => ({
      id: status.id.toString(),
      name: status.name,
      color: status.color || (status.is_closed ? '#4caf50' : '#2196f3'),
      statusId: status.id,
      isClosed: status.is_closed || false,
      workPackages: workPackages.filter(wp => wp.status_id === status.id),
    }));

    return columns;
  }, []);

  const fetchProject = useCallback(async (): Promise<Project | null> => {
    const targetUuid = projectUuid || filterProjectUuid;
    if (!targetUuid) return null;
    try {
      const response = await openProjectService.getProjectByUuid(targetUuid);
      return response.success ? response.data : null;
    } catch (error) {
      console.error('Failed to fetch project:', error);
      return null;
    }
  }, [projectUuid, filterProjectUuid]);

  const loadBoard = useCallback(async () => {
    if (isDragging) return;

    setBoardState(prev => ({ ...prev, loading: true, error: null }));

    try {
      const [metadata, workPackages, project] = await Promise.all([
        fetchMetadata(),
        fetchWorkPackages(),
        fetchProject(),
      ]);

      const columns = organizeIntoColumns(workPackages, metadata.statuses);

      setBoardState({
        columns,
        loading: false,
        error: null,
        statuses: metadata.statuses,
        types: metadata.types,
        priorities: metadata.priorities,
        project,
      });
    } catch (error: any) {
      setBoardState(prev => ({
        ...prev,
        loading: false,
        error: error.message || 'Failed to load board',
      }));
    }
  }, [isDragging, fetchMetadata, fetchWorkPackages, fetchProject, organizeIntoColumns]);

  useEffect(() => {
    loadBoard();
  }, [projectUuid, isGlobalView, filterProjectUuid]);

  const handleDragStart = useCallback(() => {
    setIsDragging(true);
  }, []);

  const handleDragEnd = useCallback(async (result: any) => {
    const { source, destination, draggableId } = result;

    setTimeout(() => setIsDragging(false), 100);

    if (!destination) return;
    if (source.droppableId === destination.droppableId && source.index === destination.index) return;

    const sourceColumnId = source.droppableId;
    const destColumnId = destination.droppableId;

    const newColumns = [...boardState.columns];
    const sourceColumn = newColumns.find(c => c.id === sourceColumnId);
    const destColumn = newColumns.find(c => c.id === destColumnId);

    if (!sourceColumn || !destColumn) return;

    const sourceWps = [...sourceColumn.workPackages];
    const [movedWp] = sourceWps.splice(source.index, 1);
    sourceColumn.workPackages = sourceWps;
    
    if (sourceColumnId === destColumnId) {
      sourceColumn.workPackages.splice(destination.index, 0, movedWp);
    } else {
      const updatedWp = {
        ...movedWp,
        status_id: destColumn.statusId,
        status_name: destColumn.name,
        status_is_closed: destColumn.isClosed,
      };
      const destWps = [...destColumn.workPackages];
      destWps.splice(destination.index, 0, updatedWp);
      destColumn.workPackages = destWps;
    }

    setBoardState(prev => ({ ...prev, columns: newColumns }));

    if (sourceColumnId !== destColumnId) {
      try {
        const wpIdentifier = movedWp.wp_uuid || movedWp.id.toString();
        await openProjectService.updateWorkPackage(wpIdentifier, {
          status_id: destColumn.statusId,
        });
        console.log('Work package status updated successfully');
      } catch (error) {
        console.error('Failed to update work package status:', error);
        loadBoard();
      }
    }
  }, [boardState.columns, loadBoard]);

  const createWorkPackage = useCallback(async (data: {
    subject: string;
    description?: string;
    type_id?: number;
    status_id?: number;
    priority_id?: number;
    assigned_to_uuid?: string;
    start_date?: string;
    due_date?: string;
  }) => {
    try {
      if (!projectUuid) {
        throw new Error('Project UUID is required to create a work package');
      }

      const response = await openProjectService.createWorkPackage(projectUuid, data);
      if (response.success) {
        await loadBoard();
        return response.data;
      }
      throw new Error(response.message || 'Failed to create work package');
    } catch (error: any) {
      console.error('Failed to create work package:', error);
      throw error;
    }
  }, [projectUuid, loadBoard]);

  const updateWorkPackage = useCallback(async (wpUuid: string, data: {
    subject?: string;
    description?: string;
    type_id?: number;
    status_id?: number;
    priority_id?: number;
    assigned_to_uuid?: string;
    start_date?: string;
    due_date?: string;
  }) => {
    try {
      const response = await openProjectService.updateWorkPackage(wpUuid, data);
      if (response.success) {
        await loadBoard();
        return response.data;
      }
      throw new Error(response.message || 'Failed to update work package');
    } catch (error: any) {
      console.error('Failed to update work package:', error);
      throw error;
    }
  }, [loadBoard]);

  const deleteWorkPackage = useCallback(async (wpUuid: string) => {
    try {
      const response = await openProjectService.deleteWorkPackage(wpUuid);
      if (response.success) {
        await loadBoard();
        return true;
      }
      throw new Error(response.message || 'Failed to delete work package');
    } catch (error: any) {
      console.error('Failed to delete work package:', error);
      throw error;
    }
  }, [loadBoard]);

  return {
    ...boardState,
    isDragging,
    handleDragStart,
    handleDragEnd,
    loadBoard,
    createWorkPackage,
    updateWorkPackage,
    deleteWorkPackage,
  };
};
