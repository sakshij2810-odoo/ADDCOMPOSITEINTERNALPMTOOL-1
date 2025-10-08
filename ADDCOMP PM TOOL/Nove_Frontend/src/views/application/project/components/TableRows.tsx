import React, { useRef } from "react";
import {
  TableRow,
  TableCell,
  Chip,
  Avatar,
  IconButton,
  Typography,
  Box,
} from "@mui/material";
import {
  DragIndicator,
  Delete,
  Edit,
  KeyboardArrowDown,
  KeyboardArrowRight,
  Add,
} from "@mui/icons-material";
import { useDrag, useDrop } from "react-dnd";
import {
  getPriorityColor,
  getPriorityIcon,
  getStatusColor,
} from "../../../helpers/taskUtils";
import moment from "moment";
import { ITaskListItem } from "../../../redux/taskList/taskList.types";

// Define ItemTypes for react-dnd
const ItemTypes = {
  TASK: "task",
};

interface SortableRowProps {
  index: number;
  task: ITaskListItem;
  // onDelete: (id: string) => void;
  onToggleExpand: (id: string) => void;
  onAddSubtask: (task: ITaskListItem) => void;
  moveTask: (dragId: string, hoverId: string) => void;
  level?: number;
}

const SortableRow: React.FC<SortableRowProps> = ({
  task,
  // onDelete,
  onToggleExpand,
  onAddSubtask,
  level = 0,
  index,
  moveTask,
}) => {
  const ref = useRef<HTMLTableRowElement>(null);

  const [{ isDragging }, drag] = useDrag(
    () => ({
      type: ItemTypes.TASK,
      item: { id: task.task_uuid, index },
      collect: (monitor) => ({
        isDragging: monitor.isDragging(),
      }),
    }),
    [task],
  );

  const [, drop] = useDrop({
    accept: ItemTypes.TASK,
    drop(item: { id: string; index: number }, monitor) {
      if (monitor.didDrop()) return; // ✅ prevent nested double drop
      if (!ref.current || !task.task_uuid || item.id === task.task_uuid) return;
      moveTask(item.id, task.task_uuid);
    },
  });
  drag(drop(ref)); // combine both refs

  const PriorityIcon = getPriorityIcon(task.priority);
  const hasSubtasks = task.subtasks && task.subtasks.length > 0;
  const isSubtask = task.parent_uuid !== undefined;

  console.log("subtask", task.subtasks);

  return (
    <TableRow
      ref={ref}
      style={{ opacity: isDragging ? 0.5 : 1 }}
      sx={{
        cursor: isDragging ? "grabbing" : "grab",
        backgroundColor: isSubtask ? "rgba(0, 0, 0, 0.02)" : "inherit",
        "&:hover": {
          backgroundColor: isSubtask
            ? "rgba(0, 0, 0, 0.06)"
            : "rgba(0, 0, 0, 0.04)",
        },
      }}
    >
      <TableCell>
        <IconButton size="small" sx={{ cursor: "grab" }}>
          <DragIndicator />
        </IconButton>
      </TableCell>
      <TableCell>
        <Box display="flex" alignItems="center" gap={1}>
          <Box sx={{ ml: level * 4 }}>
            {hasSubtasks ? (
              <IconButton
                size="small"
                onClick={() => task.task_uuid && onToggleExpand(task.task_uuid)}
                sx={{ p: 0.5 }}
              >
                {task.is_expanded ? (
                  <KeyboardArrowDown />
                ) : (
                  <KeyboardArrowRight />
                )}
              </IconButton>
            ) : (
              <Box sx={{ width: 32 }} />
            )}
          </Box>
          <Box>
            <Typography variant="subtitle2" fontWeight="bold">
              {task.title}
            </Typography>
            <Typography variant="body2" color="text.secondary" noWrap>
              {task.description}
            </Typography>
          </Box>
        </Box>
      </TableCell>
      <TableCell>
        <Chip
          icon={<PriorityIcon />}
          label={task.priority}
          color={getPriorityColor(task.priority) as any}
          size="small"
          variant="outlined"
        />
      </TableCell>
      {/* <TableCell>
        <Box display="flex" alignItems="center" gap={1}>
          <Avatar sx={{ width: 32, height: 32, fontSize: "0.875rem" }}>
            {task.assigned_to_name
              ?.split(" ")
              .map((n) => n[0])
              .join("")
              .toUpperCase()}
          </Avatar>
          <Typography variant="body2">{task.assigned_to_name}</Typography>
        </Box>
      </TableCell> */}
      <TableCell>
        <Chip
          label={task.status}
          color={getStatusColor(task.status) as any}
          size="small"
        />
      </TableCell>
      <TableCell>
        <Typography variant="body2">
          {moment(task.due_date).format("YYYY-MM-DD")}
        </Typography>
      </TableCell>
      {/* <TableCell>
        <Box display="flex" gap={0.5} flexWrap="wrap">
          {task.tags.map((tag, index) => (
            <Chip
              key={index}
              label={tag}
              size="small"
              variant="outlined"
              color="primary"
            />
          ))}
        </Box>
      </TableCell> */}
      <TableCell>
        <Box display="flex" gap={1}>
          <IconButton
            size="small"
            color="primary"
            onClick={() => onAddSubtask(task)}
            title="Add Subtask"
          >
            <Add />
          </IconButton>
          <IconButton size="small" color="primary">
            <Edit />
          </IconButton>
          {/* <IconButton
            size="small"
            color="error"
            onClick={() => {
              if (task.task_uuid) {
                onDelete(task.task_uuid);
              }
            }}
          >
            <Delete />
          </IconButton> */}
        </Box>
      </TableCell>
    </TableRow>
  );
};

export default SortableRow;
