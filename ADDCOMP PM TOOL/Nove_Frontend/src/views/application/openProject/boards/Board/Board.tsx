import { Box, Grid, Stack, Typography, Menu, MenuItem as MuiMenuItem, ListItemIcon, ListItemText, Divider } from '@mui/material';
import { Visibility as ViewIcon, Edit as EditIcon, Delete as DeleteIcon, Share as ShareIcon } from '@mui/icons-material';
import React, { useState, useCallback } from 'react';
import { DragDropContext, Draggable, Droppable } from 'react-beautiful-dnd';
import { useParams } from 'react-router-dom';

import { PageContainer } from 'src/components/container/PageContainer';
import { Dialog } from 'src/mui-components/Dialogs/Dialog';
import { PageLoader } from 'src/mui-components/PageLoader/PageLoader';
import { MuiStandardCard } from 'src/mui-components/MuiStandardCard';
import { RefreshPlugin } from 'src/mui-components/TableV1/plugins';
import { ShareResourceDialog, getShareResourceType } from 'src/components/client-portal';

import { useWorkPackageBoard, BoardColumn } from '../hooks/useWorkPackageBoard';
import { WorkPackageCard } from '../components/WorkPackageCard/WorkPackageCard';
import { BoardColumnHeader } from '../components/BoardColumnHeader/BoardColumnHeader';
import { WorkPackageDrawer } from '../../projects/drawer/WorkPackageDrawer';
import { WorkPackageDialog } from '../../projects/dialogs/WorkPackageDialog';

import { WorkPackage, Project } from 'src/services/openProjectService';
import { useDispatchWrapper } from 'src/hooks';
import { showMessage } from 'src/redux/child-reducers/messages/messages.actions';

export interface BoardProps {
  projectUuid?: string;
  isGlobalView?: boolean;
  selectedProjectUuid?: string;
  selectedProject?: Project | null;
  allProjects?: Project[];
  searchByProject?: string;
  searchByWorkPackage?: string;
  searchByTask?: string;
  searchBySubTask?: string;
  filterValues?: {
    status?: string[];
    priority?: string[];
    owner?: string[];
    collaborator?: string[];
    dateRange?: { startDate?: string; endDate?: string };
  };
}

export const Board: React.FC<BoardProps> = ({ 
  projectUuid: propProjectUuid, 
  isGlobalView = false,
  selectedProjectUuid,
  selectedProject: propSelectedProject,
  allProjects = [],
  searchByProject = '',
  searchByWorkPackage = '',
  searchByTask = '',
  searchBySubTask = '',
  filterValues = {},
}) => {
  const params = useParams<{ projectUuid: string }>();
  const dispatch = useDispatchWrapper();
  
  const projectUuid = propProjectUuid || params.projectUuid;

  const {
    columns,
    loading,
    error,
    project,
    handleDragStart,
    handleDragEnd,
    loadBoard,
    deleteWorkPackage,
  } = useWorkPackageBoard({ 
    projectUuid, 
    isGlobalView,
    filterProjectUuid: selectedProjectUuid,
  });

  const applyFiltersToColumns = (cols: BoardColumn[]): BoardColumn[] => {
    return cols.map(column => ({
      ...column,
      workPackages: column.workPackages.filter(wp => {
        const projectName = wp.project_name || '';
        const wpName = wp.subject || '';
        const wpType = (wp.type_name || '').toLowerCase();
        const priority = wp.priority_name || '';
        const status = wp.status_name || '';
        const assigneeUuid = wp.assigned_to_uuid || '';
        const collaborators = (wp as any).collaborator_uuids || [];
        const startDate = wp.start_date;
        const dueDate = wp.due_date;

        if (searchByProject && !projectName.toLowerCase().includes(searchByProject.toLowerCase())) {
          return false;
        }
        if (searchByWorkPackage && wpType !== 'task' && wpType !== 'sub-task' && !wpName.toLowerCase().includes(searchByWorkPackage.toLowerCase())) {
          return false;
        }
        if (searchByTask && wpType === 'task' && !wpName.toLowerCase().includes(searchByTask.toLowerCase())) {
          return false;
        }
        if (searchBySubTask && wpType === 'sub-task' && !wpName.toLowerCase().includes(searchBySubTask.toLowerCase())) {
          return false;
        }
        if (filterValues.status?.length && !filterValues.status.some(s => 
          status.toLowerCase().includes(s.toLowerCase())
        )) {
          return false;
        }
        if (filterValues.priority?.length && !filterValues.priority.some(p => 
          priority.toLowerCase().includes(p.toLowerCase())
        )) {
          return false;
        }
        if (filterValues.owner?.length && !filterValues.owner.includes(assigneeUuid)) {
          return false;
        }
        if (filterValues.collaborator?.length && !filterValues.collaborator.some(c => 
          collaborators.includes(c) || assigneeUuid === c || (wp as any).member_uuids?.includes(c)
        )) {
          return false;
        }
        if (filterValues.dateRange?.startDate && dueDate) {
          const filterStart = new Date(filterValues.dateRange.startDate);
          const wpDue = new Date(dueDate);
          if (wpDue < filterStart) return false;
        }
        if (filterValues.dateRange?.endDate && startDate) {
          const filterEnd = new Date(filterValues.dateRange.endDate);
          const wpStart = new Date(startDate);
          if (wpStart > filterEnd) return false;
        }
        return true;
      }),
    }));
  };

  const filteredColumns = applyFiltersToColumns(columns);

  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [editWorkPackage, setEditWorkPackage] = useState<WorkPackage | null>(null);
  const [defaultStatusId, setDefaultStatusId] = useState<number | undefined>(undefined);
  const [deleteConfirmWp, setDeleteConfirmWp] = useState<WorkPackage | null>(null);
  const [detailsDrawerOpen, setDetailsDrawerOpen] = useState(false);
  const [selectedWP, setSelectedWP] = useState<WorkPackage | null>(null);
  const [contextMenu, setContextMenu] = useState<{
    anchorEl: HTMLElement | null;
    workPackage: WorkPackage | null;
  }>({ anchorEl: null, workPackage: null });
  
  const [shareDialogOpen, setShareDialogOpen] = useState(false);
  const [shareWorkPackage, setShareWorkPackage] = useState<WorkPackage | null>(null);

  const handleAddClick = useCallback((column: BoardColumn) => {
    setEditWorkPackage(null);
    setDefaultStatusId(column.statusId);
    setCreateDialogOpen(true);
  }, []);

  const handleCardClick = useCallback((workPackage: WorkPackage) => {
    setSelectedWP(workPackage);
    setDetailsDrawerOpen(true);
  }, []);

  const handleMenuClick = useCallback((event: React.MouseEvent<HTMLElement>, workPackage: WorkPackage) => {
    event.stopPropagation();
    setContextMenu({ anchorEl: event.currentTarget, workPackage });
  }, []);

  const handleMenuClose = useCallback(() => {
    setContextMenu({ anchorEl: null, workPackage: null });
  }, []);

  const handleEditClick = useCallback(() => {
    if (contextMenu.workPackage) {
      setEditWorkPackage(contextMenu.workPackage);
      setCreateDialogOpen(true);
    }
    handleMenuClose();
  }, [contextMenu.workPackage, handleMenuClose]);

  const handleDeleteClick = useCallback(() => {
    if (contextMenu.workPackage) {
      setDeleteConfirmWp(contextMenu.workPackage);
    }
    handleMenuClose();
  }, [contextMenu.workPackage, handleMenuClose]);

  const handleViewDetails = useCallback(() => {
    if (contextMenu.workPackage) {
      setSelectedWP(contextMenu.workPackage);
      setDetailsDrawerOpen(true);
    }
    handleMenuClose();
  }, [contextMenu.workPackage, handleMenuClose]);
  
  const handleShareClick = useCallback(() => {
    if (contextMenu.workPackage) {
      setShareWorkPackage(contextMenu.workPackage);
      setShareDialogOpen(true);
    }
    handleMenuClose();
  }, [contextMenu.workPackage, handleMenuClose]);

  const handleConfirmDelete = useCallback(async () => {
    if (!deleteConfirmWp?.wp_uuid) return;
    
    try {
      await deleteWorkPackage(deleteConfirmWp.wp_uuid);
      dispatch(showMessage({
        type: 'success',
        message: 'Work package deleted successfully',
        displayAs: 'snackbar',
      }));
    } catch (err: any) {
      dispatch(showMessage({
        type: 'error',
        message: err.message || 'Failed to delete work package',
        displayAs: 'snackbar',
      }));
    } finally {
      setDeleteConfirmWp(null);
    }
  }, [deleteConfirmWp, deleteWorkPackage, dispatch]);

  const handleDialogClose = useCallback((success?: boolean) => {
    setCreateDialogOpen(false);
    setEditWorkPackage(null);
    setDefaultStatusId(undefined);
    if (success) {
      loadBoard();
    }
  }, [loadBoard]);

  const canAddWorkPackage = projectUuid || (isGlobalView && allProjects.length > 0);

  if (error) {
    return (
      <Box sx={{ p: 3, textAlign: 'center' }}>
        <Typography color="error">{error}</Typography>
      </Box>
    );
  }

  return (
    <PageLoader loading={loading}>
      <PageContainer title="Board" description="Kanban board view">
        <Stack direction="row" justifyContent="flex-end" mb={2}>
          <RefreshPlugin onClick={loadBoard} />
        </Stack>
        
        <MuiStandardCard sx={{ minHeight: '80vh', overflowX: 'auto' }}>
          <DragDropContext onDragStart={handleDragStart} onDragEnd={handleDragEnd}>
            <Grid container sx={{ flexWrap: 'nowrap', minWidth: filteredColumns.length * 310, gap: 2 }}>
              {filteredColumns.map((column) => (
                <Grid
                  key={column.id}
                  item
                  sx={{
                    width: 290,
                    minWidth: 290,
                    bgcolor: '#f5f5f5',
                    borderRadius: 1,
                    p: 1.5,
                  }}
                >
                  <BoardColumnHeader
                    title={column.name}
                    color={column.color}
                    count={column.workPackages.length}
                    onAddClick={canAddWorkPackage ? () => handleAddClick(column) : undefined}
                  />
                  <Droppable droppableId={column.id}>
                    {(provided: any, snapshot: any) => (
                      <Box
                        ref={provided.innerRef}
                        {...provided.droppableProps}
                        sx={{
                          minHeight: 100,
                          bgcolor: snapshot.isDraggingOver ? 'action.hover' : 'transparent',
                          borderRadius: 1,
                          transition: 'background-color 0.2s',
                        }}
                      >
                        {column.workPackages.map((wp, index) => (
                          <Draggable
                            key={wp.wp_uuid || wp.id.toString()}
                            draggableId={wp.wp_uuid || wp.id.toString()}
                            index={index}
                          >
                            {(provided: any) => (
                              <Box
                                ref={provided.innerRef}
                                {...provided.draggableProps}
                                {...provided.dragHandleProps}
                              >
                                <WorkPackageCard
                                  workPackage={wp}
                                  onClick={() => handleCardClick(wp)}
                                  onMenuClick={(e) => handleMenuClick(e as React.MouseEvent<HTMLElement>, wp)}
                                />
                              </Box>
                            )}
                          </Draggable>
                        ))}
                        {provided.placeholder}
                      </Box>
                    )}
                  </Droppable>
                </Grid>
              ))}
            </Grid>
          </DragDropContext>
        </MuiStandardCard>

        <Menu
          anchorEl={contextMenu.anchorEl}
          open={Boolean(contextMenu.anchorEl)}
          onClose={handleMenuClose}
        >
          <MuiMenuItem onClick={handleViewDetails}>
            <ListItemIcon><ViewIcon fontSize="small" /></ListItemIcon>
            <ListItemText>View Details</ListItemText>
          </MuiMenuItem>
          <MuiMenuItem onClick={handleEditClick}>
            <ListItemIcon><EditIcon fontSize="small" /></ListItemIcon>
            <ListItemText>Edit</ListItemText>
          </MuiMenuItem>
          <MuiMenuItem onClick={handleShareClick}>
            <ListItemIcon><ShareIcon fontSize="small" /></ListItemIcon>
            <ListItemText>Share with Client</ListItemText>
          </MuiMenuItem>
          <Divider />
          <MuiMenuItem onClick={handleDeleteClick} sx={{ color: 'error.main' }}>
            <ListItemIcon><DeleteIcon fontSize="small" color="error" /></ListItemIcon>
            <ListItemText>Delete</ListItemText>
          </MuiMenuItem>
        </Menu>

        {createDialogOpen && (
          <WorkPackageDialog
            open={createDialogOpen}
            project={project || propSelectedProject || undefined}
            workPackage={editWorkPackage}
            defaultStatusId={defaultStatusId}
            onClose={handleDialogClose}
            isGlobalView={isGlobalView && !projectUuid}
            availableProjects={allProjects}
          />
        )}

        <Dialog
          title="Delete Work Package"
          size="sm"
          open={!!deleteConfirmWp}
          onClose={() => setDeleteConfirmWp(null)}
          actions={[
            {
              type: 'button',
              label: 'Cancel',
              variant: 'text',
              onClick: () => setDeleteConfirmWp(null),
            },
            {
              type: 'button',
              label: 'Delete',
              variant: 'contained',
              onClick: handleConfirmDelete,
            },
          ]}
        >
          <Typography>
            Are you sure you want to delete "{deleteConfirmWp?.subject}"? This action cannot be undone.
          </Typography>
        </Dialog>

        <WorkPackageDrawer
          open={detailsDrawerOpen}
          onClose={() => setDetailsDrawerOpen(false)}
          workPackage={selectedWP}
          projectId={isGlobalView ? selectedWP?.project_uuid || '' : projectUuid || ''}
          onDelete={() => {
            loadBoard();
          }}
          onRefresh={() => {
            loadBoard();
          }}
          onEdit={() => {
            if (selectedWP) {
              setEditWorkPackage(selectedWP);
              setDetailsDrawerOpen(false);
              setCreateDialogOpen(true);
            }
          }}
        />
        
        {/* Share Resource Dialog */}
        <ShareResourceDialog
          open={shareDialogOpen}
          onClose={() => {
            setShareDialogOpen(false);
            setShareWorkPackage(null);
          }}
          resourceType={getShareResourceType(shareWorkPackage)}
          resourceUuid={shareWorkPackage?.wp_uuid || ''}
          resourceName={shareWorkPackage?.subject || ''}
          onSuccess={() => {
            dispatch(showMessage({
              type: 'success',
              message: 'Resource shared successfully with client',
              displayAs: 'snackbar',
            }));
          }}
        />
      </PageContainer>
    </PageLoader>
  );
};
