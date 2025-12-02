import { Box, Grid, Stack, Typography, Menu, MenuItem as MuiMenuItem } from '@mui/material';
import React, { useState, useCallback } from 'react';
import { DragDropContext, Draggable, Droppable } from 'react-beautiful-dnd';
import { useParams } from 'react-router-dom';

import { PageContainer } from 'src/components/container/PageContainer';
import { Dialog } from 'src/mui-components/Dialogs/Dialog';
import { PageLoader } from 'src/mui-components/PageLoader/PageLoader';
import { MuiStandardCard } from 'src/mui-components/MuiStandardCard';
import { RefreshPlugin } from 'src/mui-components/TableV1/plugins';

import { useWorkPackageBoard, BoardColumn } from '../hooks/useWorkPackageBoard';
import { WorkPackageCard } from '../components/WorkPackageCard/WorkPackageCard';
import { WorkPackageQuickDialog } from '../dialogs/WorkPackageQuickDialog';
import { BoardColumnHeader } from '../components/BoardColumnHeader/BoardColumnHeader';
import { WorkPackageDrawer } from '../../projects/drawer/WorkPackageDrawer';

import { WorkPackage } from 'src/services/openProjectService';
import { useDispatchWrapper } from 'src/hooks';
import { showMessage } from 'src/redux/child-reducers/messages/messages.actions';

export interface BoardProps {
  projectUuid?: string;
  isGlobalView?: boolean;
}

export const Board: React.FC<BoardProps> = ({ projectUuid: propProjectUuid, isGlobalView = false }) => {
  const params = useParams<{ projectUuid: string }>();
  const dispatch = useDispatchWrapper();
  
  const projectUuid = propProjectUuid || params.projectUuid;

  const {
    columns,
    loading,
    error,
    statuses,
    types,
    priorities,
    handleDragStart,
    handleDragEnd,
    loadBoard,
    createWorkPackage,
    updateWorkPackage,
    deleteWorkPackage,
  } = useWorkPackageBoard({ projectUuid, isGlobalView });

  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [defaultStatusId, setDefaultStatusId] = useState<number | undefined>(undefined);
  const [editWorkPackage, setEditWorkPackage] = useState<WorkPackage | null>(null);
  const [deleteConfirmWp, setDeleteConfirmWp] = useState<WorkPackage | null>(null);
  const [detailsDrawerOpen, setDetailsDrawerOpen] = useState(false);
  const [selectedWP, setSelectedWP] = useState<WorkPackage | null>(null);
  const [contextMenu, setContextMenu] = useState<{
    anchorEl: HTMLElement | null;
    workPackage: WorkPackage | null;
  }>({ anchorEl: null, workPackage: null });

  const handleAddClick = useCallback((column: BoardColumn) => {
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

  const handleCreateSave = useCallback(async (data: any) => {
    try {
      if (editWorkPackage?.wp_uuid) {
        await updateWorkPackage(editWorkPackage.wp_uuid, data);
        dispatch(showMessage({
          type: 'success',
          message: 'Work package updated successfully',
          displayAs: 'snackbar',
        }));
      } else {
        await createWorkPackage(data);
        dispatch(showMessage({
          type: 'success',
          message: 'Work package created successfully',
          displayAs: 'snackbar',
        }));
      }
      setCreateDialogOpen(false);
      setEditWorkPackage(null);
    } catch (err: any) {
      dispatch(showMessage({
        type: 'error',
        message: err.message || (editWorkPackage ? 'Failed to update work package' : 'Failed to create work package'),
        displayAs: 'snackbar',
      }));
    }
  }, [editWorkPackage, createWorkPackage, updateWorkPackage, dispatch]);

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

  const handleDialogClose = useCallback(() => {
    setCreateDialogOpen(false);
    setEditWorkPackage(null);
    setDefaultStatusId(undefined);
  }, []);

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
            <Grid container spacing={2} sx={{ flexWrap: 'nowrap', minWidth: columns.length * 300 }}>
              {columns.map((column) => (
                <Grid
                  key={column.id}
                  item
                  sx={{
                    width: 300,
                    minWidth: 300,
                    bgcolor: '#f5f5f5',
                    borderRadius: 1,
                    p: 1.5,
                  }}
                >
                  <BoardColumnHeader
                    title={column.name}
                    color={column.color}
                    count={column.workPackages.length}
                    onAddClick={projectUuid ? () => handleAddClick(column) : undefined}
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
                                  onMenuClick={(e) => handleMenuClick(e, wp)}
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
          <MuiMenuItem onClick={handleViewDetails}>View Details</MuiMenuItem>
          <MuiMenuItem onClick={handleEditClick}>Edit</MuiMenuItem>
          <MuiMenuItem onClick={handleDeleteClick} sx={{ color: 'error.main' }}>
            Delete
          </MuiMenuItem>
        </Menu>

        <WorkPackageQuickDialog
          open={createDialogOpen}
          projectUuid={projectUuid}
          defaultStatusId={defaultStatusId}
          statuses={statuses}
          types={types}
          priorities={priorities}
          workPackage={editWorkPackage}
          onSave={handleCreateSave}
          onClose={handleDialogClose}
        />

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
              color: 'error',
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
      </PageContainer>
    </PageLoader>
  );
};
