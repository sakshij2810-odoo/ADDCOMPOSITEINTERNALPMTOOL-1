// ScrumBoard.tsx
import React, { useState, useEffect } from "react";
import {
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  Typography,
  Box,
} from "@mui/material";
import { DndProvider } from "react-dnd";
import { HTML5Backend } from "react-dnd-html5-backend";
import { useDispatch } from "react-redux";
import { ITaskListItem } from "../../../redux/taskList/taskList.types";
import { upsertTaskListItemAsync } from "../../../redux/taskList/taskListActions";
import SortableRow from "./TableRows";
import { useDispatchWrapper } from "../../../hooks";

interface IScrumBoardProps {
  taskList: ITaskListItem[];
}

const ScrumBoard: React.FC<IScrumBoardProps> = ({ taskList }) => {
  const dispatch = useDispatchWrapper();

  const [tasks, setTasks] = useState<ITaskListItem[]>(taskList);
  const [addSubtaskDialog, setAddSubtaskDialog] = useState<{
    open: boolean;
    parentTask: ITaskListItem | null;
  }>({ open: false, parentTask: null });

  useEffect(() => {
    setTasks(taskList);
  }, [taskList]);

  const findTaskById = (
    taskList: ITaskListItem[],
    id: string,
  ): {
    task: ITaskListItem;
    parent: ITaskListItem | null;
    index: number;
    path: number[];
  } | null => {
    const findRecursive = (
      tasks: ITaskListItem[],
      parentTask: ITaskListItem | null = null,
      currentPath: number[] = [],
    ): ReturnType<typeof findTaskById> => {
      for (let i = 0; i < tasks.length; i++) {
        const task = tasks[i];
        const newPath = [...currentPath, i];
        if (task.task_uuid === id)
          return { task, parent: parentTask, index: i, path: currentPath };
        if (task.subtasks?.length) {
          const result = findRecursive(task.subtasks, task, newPath);
          if (result) return result;
        }
      }
      return null;
    };
    return findRecursive(taskList);
  };

  const getTaskAtPath = (
    tasks: ITaskListItem[],
    path: number[],
  ): ITaskListItem[] => {
    return path.reduce((acc, index) => acc[index]?.subtasks || [], tasks);
  };

  const moveTask = (dragId: string, hoverId: string) => {
    const dragResult = findTaskById(tasks, dragId);
    const hoverResult = findTaskById(tasks, hoverId);
    if (!dragResult || !hoverResult) return;

    const newTasks = JSON.parse(JSON.stringify(tasks));
    const dragParentArray = dragResult.path.length
      ? getTaskAtPath(newTasks, dragResult.path)
      : newTasks;
    const hoverParentArray = hoverResult.path.length
      ? getTaskAtPath(newTasks, hoverResult.path)
      : newTasks;
    const sameParent =
      JSON.stringify(dragResult.path) === JSON.stringify(hoverResult.path);

    const [movedTask] = dragParentArray.splice(dragResult.index, 1);
    if (!sameParent)
      movedTask.parent_uuid = hoverResult.parent?.task_uuid || null;
    hoverParentArray.splice(hoverResult.index, 0, movedTask);

    // Recalculate and persist the new order for the affected list
    const updatedTasks = hoverParentArray.map(
      (task: ITaskListItem, idx: number) => ({
        ...task,
        order: idx,
      }),
    );

    updatedTasks.forEach((task: ITaskListItem) => {
      dispatch(upsertTaskListItemAsync(task, () => {}));
    });

    setTasks(newTasks);
  };

  const handleToggleExpand = (id: string) => {
    const updateTaskExpansion = (taskList: ITaskListItem[]): ITaskListItem[] =>
      taskList.map((task) =>
        task.task_uuid === id
          ? { ...task, is_expanded: task.is_expanded === 1 ? 0 : 1 }
          : task.subtasks
            ? { ...task, subtasks: updateTaskExpansion(task.subtasks) }
            : task,
      );
    setTasks(updateTaskExpansion(tasks));
  };

  const handleAddSubtask = (parentTask: ITaskListItem) => {
    setAddSubtaskDialog({ open: true, parentTask });
  };

  const handleSubtaskAdded = (
    subtaskData: Omit<ITaskListItem, "task_uuid">,
  ) => {
    const parent = addSubtaskDialog.parentTask;
    if (!parent) return;

    const newSubtask: ITaskListItem = {
      ...subtaskData,
      task_uuid: "",
      parent_uuid: parent.task_uuid ?? undefined,
      billing_company_uuid: parent.billing_company_uuid,
      type: "project",
      status: "TODO",
      subtasks: [],
      is_expanded: 0,
    };

    dispatch(
      upsertTaskListItemAsync(newSubtask, (success, savedSubtask) => {
        if (success && savedSubtask) {
          const addSub = (list: ITaskListItem[]): ITaskListItem[] =>
            list.map((t) =>
              t.task_uuid === parent.task_uuid
                ? {
                    ...t,
                    is_expanded: 1,
                    subtasks: [...(t.subtasks || []), savedSubtask],
                  }
                : t.subtasks
                  ? { ...t, subtasks: addSub(t.subtasks) }
                  : t,
            );
          setTasks(addSub(tasks));
          setAddSubtaskDialog({ open: false, parentTask: null });
        }
      }),
    );
  };

  const renderTaskRows = (
    taskList: ITaskListItem[],
    level = 0,
  ): React.ReactNode[] => {
    const rows: React.ReactNode[] = [];

    taskList.forEach((task) => {
      rows.push(
        <SortableRow
          key={task.task_uuid}
          task={task}
          // onDelete={handleDelete}
          onToggleExpand={handleToggleExpand}
          onAddSubtask={handleAddSubtask}
          moveTask={moveTask}
          level={level}
          index={0}
        />,
      );

      if (task.is_expanded && task.subtasks) {
        rows.push(...renderTaskRows(task.subtasks, level + 1));
      }
    });

    return rows;
  };

  return (
    <DndProvider backend={HTML5Backend}>
      <Box sx={{ p: 3 }}>
        <Typography variant="h4" gutterBottom>
          Task Management
        </Typography>
        <TableContainer component={Paper} sx={{ mt: 2 }}>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell width="60px">Drag</TableCell>
                <TableCell>Task</TableCell>
                <TableCell width="120px">Priority</TableCell>
                <TableCell width="180px">Assignee</TableCell>
                <TableCell width="120px">Status</TableCell>
                <TableCell width="120px">Due Date</TableCell>
                <TableCell width="140px">Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>{renderTaskRows(tasks)}</TableBody>
          </Table>
        </TableContainer>
        {/* <AddSubtaskDialog
          open={addSubtaskDialog.open}
          onClose={() => setAddSubtaskDialog({ open: false, parentTask: null })}
          onAddSubtask={handleSubtaskAdded}
          parentTask={addSubtaskDialog.parentTask!}
        /> */}
      </Box>
    </DndProvider>
  );
};

export default ScrumBoard;
