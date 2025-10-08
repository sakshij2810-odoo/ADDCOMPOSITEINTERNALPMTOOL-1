import React, { useState } from "react";
import {
  Box,
  Paper,
  Typography,
  IconButton,
  Button,
  useTheme,
} from "@mui/material";
import { Add, MoreVert } from "@mui/icons-material";
import {
  ITaskBaord,
  ITaskBoardItem,
} from "../../../redux/taskBoard/taskBoard.types";
import { Draggable, Droppable } from "react-beautiful-dnd";
import TaskCard from "./TaskCard";
import AddTaskForm from "./AddTaskForm";
import { useDispatchWrapper } from "../../../hooks";
import { upsertTaskBoardAsync } from "../../../redux/taskBoard/taskBoardActions";
import { showMessage } from "../../../redux/messages/messagesActions";
import { useBillingCompanyContext } from "../../../providers";
import TaskDetailDialog from "../Dialog/TaskDetailDialog";
// import TaskCard from "./TaskCard";
// import AddTaskForm from "./AddTaskForm";
// import type { Column, Task } from "./KanbanBoard";

interface Column {
  id: "TODO" | "PROGRESS" | "HOLD" | "COMPLETED" | "ARCHIVE" | "CANCELLED";
  title: string;
  color: string;
}

interface KanbanColumnProps {
  column: Column;
  tasks: ITaskBoardItem[];
  taskCount: number;
  taskId: string;
}

const TaskBoardColumns: React.FC<KanbanColumnProps> = ({
  column,
  tasks,
  taskCount,
  taskId,
}) => {
  const [showAddForm, setShowAddForm] = useState(false);
  const [showAddFormOne, setShowAddFormOne] = useState(false);
  const { comapny } = useBillingCompanyContext();
  const [dialogOpen, setDialogOpen] = React.useState(false);
  const [selectedTask, setSelectedTask] = useState<ITaskBoardItem | null>(null);
  const billing_company_uuid = comapny.customer_uuid;
  const dispatch = useDispatchWrapper();
  const theme = useTheme();

  const handleAddNewTask =
    (key: ITaskBoardItem["status"]) => (newTask: ITaskBoardItem) => {
      dispatch(
        upsertTaskBoardAsync(
          {
            ...newTask,
            type: "project",
            type_name: "TASK",
            type_uuid: taskId,
            description: "test",
            billing_company_uuid: billing_company_uuid || "",
          },
          "new",
          (isSuccess: any) => {
            if (isSuccess) {
              dispatch(
                showMessage({
                  message: "Task created successfully.",
                  type: "success",
                  displayAs: "snackbar",
                }),
              );
              setSelectedTask((prev) => {
                if (prev && prev.task_uuid === newTask.task_uuid) {
                  return { ...prev, ...newTask };
                }
                return prev;
              });
              setShowAddForm(false);
              setShowAddFormOne(false);
            }
          },
        ),
      );
    };

  const handleTaskClick = (task: ITaskBoardItem) => {
    setSelectedTask(task);
    setDialogOpen(true);
  };

  const handleDialogClose = () => {
    setDialogOpen(false);
    setSelectedTask(null);
  };

  return (
    <>
      <Box
        sx={{
          width: 320,
          minWidth: 320,
          maxWidth: 320,
          display: "flex",
          justifyContent: "center",
          flexDirection: "column",
          background: theme.palette.secondary.light,
        }}
      >
        {/* Sticky Column Header */}
        <Paper
          elevation={3}
          sx={{
            position: "sticky",
            top: 0,
            zIndex: 10,
            bgcolor: "background.paper",
            borderTop: 3,
            borderTopColor: column.color,
          }}
        >
          <Box sx={{ p: 2 }}>
            <Box
              sx={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
              }}
            >
              <Box sx={{ display: "flex", alignItems: "center", gap: 1.5 }}>
                <Box
                  sx={{
                    width: 12,
                    height: 12,
                    borderRadius: "50%",
                    bgcolor: column.color,
                  }}
                />
                <Box>
                  <Typography
                    variant="h6"
                    fontWeight="semibold"
                    color="text.primary"
                  >
                    {column.title}
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    {taskCount} tasks
                  </Typography>
                </Box>
              </Box>
              <Box sx={{ display: "flex", alignItems: "center" }}>
                <IconButton
                  size="small"
                  onClick={() => setShowAddFormOne(true)}
                  sx={{ "&:hover": { bgcolor: "action.hover" } }}
                >
                  <Add fontSize="small" />
                </IconButton>
                <IconButton
                  size="small"
                  sx={{ "&:hover": { bgcolor: "action.hover" } }}
                >
                  <MoreVert fontSize="small" />
                </IconButton>
              </Box>
            </Box>
          </Box>
        </Paper>

        {/* Tasks Container */}
        <Box
          sx={{
            flex: 1,
            overflowY: "auto",
            mt: 2,
            px: 1,
            pb: 2,
            "&::-webkit-scrollbar": {
              width: "6px",
            },
            "&::-webkit-scrollbar-track": {
              backgroundColor: "transparent",
            },
            "&::-webkit-scrollbar-thumb": {
              backgroundColor: "rgba(0,0,0,0.2)",
              borderRadius: "3px",
            },
          }}
        >
          {/* Tasks */}
          {showAddFormOne && (
            <Box sx={{ mb: 2 }}>
              <AddTaskForm
                onAdd={handleAddNewTask(column.id)}
                id={column.id}
                onCancel={() => setShowAddFormOne(false)}
              />
            </Box>
          )}
          <Droppable droppableId={column.id}>
            {(provided, snapshot) => (
              <Box
                ref={provided.innerRef}
                {...provided.droppableProps}
                sx={{
                  display: "flex",
                  flexDirection: "column",
                  gap: 1.5,
                  minHeight: 80, // ✅ ensures the drop zone exists visually
                  borderRadius: 1,
                  transition: "background-color 0.2s ease",
                  backgroundColor: snapshot.isDraggingOver
                    ? "action.hover"
                    : "transparent",
                }}
              >
                {tasks.map((task, index) => (
                  <Draggable
                    key={task.task_uuid}
                    draggableId={task.task_uuid ?? `${column.id}-task-${index}`}
                    index={index}
                  >
                    {(provided) => (
                      <Box
                        ref={provided.innerRef}
                        {...provided.draggableProps}
                        {...provided.dragHandleProps}
                        sx={{ mb: 1.5 }}
                        onClick={() => handleTaskClick(task)}
                      >
                        <TaskCard key={task.task_uuid} task={task} />
                      </Box>
                    )}
                  </Draggable>
                ))}

                {/* ✅ Always include the placeholder */}
                {provided.placeholder}

                {/* ✅ Optionally show an empty state */}
                {tasks.length === 0 && (
                  <Typography
                    variant="body2"
                    color="text.secondary"
                    align="center"
                    sx={{ py: 2 }}
                  >
                    No tasks yet
                  </Typography>
                )}
              </Box>
            )}
          </Droppable>
          {/* Add Task Form */}
          {showAddForm && (
            <Box sx={{ mb: 2 }}>
              <AddTaskForm
                onAdd={handleAddNewTask(column.id)}
                id={column.id}
                onCancel={() => setShowAddForm(false)}
              />
            </Box>
          )}
          {/* <Box sx={{ display: "flex", flexDirection: "column", gap: 1.5 }}>
          {tasks.map((task) => (
            <TaskCard
              key={task.id}
              task={task}
              onDelete={() => onDeleteTask(column.id, task.id)}
            />
          ))}
        </Box> */}

          {/* Add Task Button (when no form is shown) */}
          {!showAddForm && (
            <Button
              variant="outlined"
              onClick={() => setShowAddForm(true)}
              sx={{
                width: "100%",
                border: "2px dashed",
                borderColor: "divider",
                color: "text.secondary",
                py: 1.5,
                mt: tasks.length > 0 ? 2 : 0,
                "&:hover": {
                  borderColor: "primary.main",
                  color: "primary.main",
                  bgcolor: "action.hover",
                },
              }}
              startIcon={<Add />}
            >
              Add Task
            </Button>
          )}
        </Box>
      </Box>
      <TaskDetailDialog
        task={selectedTask}
        open={dialogOpen}
        onClose={handleDialogClose}
        onAdd={handleAddNewTask(column.id)}
      />
    </>
  );
};

export default TaskBoardColumns;
