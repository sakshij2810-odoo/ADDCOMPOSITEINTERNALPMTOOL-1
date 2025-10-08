import React from "react";
import {
  Paper,
  Typography,
  IconButton,
  Chip,
  Avatar,
  Box,
  Divider,
} from "@mui/material";
import { CalendarToday, Person, Delete, Flag } from "@mui/icons-material";
import { ITaskBoardItem } from "../../../redux/taskBoard/taskBoard.types";
import { formatDate } from "../../../helpers";
import { getPriorityColor } from "../../../helpers/taskUtils";
import { getBothInitials, getInitials } from "../../../helpers/formatText";
import { IAssignee } from "../../../redux/taskList/taskList.types";

interface TaskCardProps {
  task: ITaskBoardItem;
}

const TaskCard = ({ task }: TaskCardProps) => {
  return (
    <>
      <Paper
        elevation={1}
        sx={{
          p: 2,
          transition: "all 0.2s ease-in-out",
          "&:hover": {
            elevation: 3,
            transform: "translateY(-1px)",
          },
          position: "relative",
          borderLeft: 3,
          borderLeftColor:
            task.priority === "HIGH"
              ? "error.main"
              : task.priority === "MEDIUM"
                ? "warning.main"
                : task.priority === "LOW"
                  ? "success.main"
                  : "grey.300",
        }}
      >
        {/* Header with Priority and Delete */}
        <Box
          sx={{
            display: "flex",
            alignItems: "flex-start",
            justifyContent: "space-between",
            mb: 1.5,
          }}
        >
          <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
            {task.priority && (
              <Flag
                fontSize="small"
                color={getPriorityColor(task.priority) as any}
              />
            )}
            <Chip
              label={task.priority || "normal"}
              size="small"
              color={getPriorityColor(task.priority) as any}
              variant="outlined"
              sx={{ fontSize: "0.75rem", height: 20 }}
            />
          </Box>
        </Box>

        {/* Title */}
        <Typography
          variant="subtitle1"
          fontWeight="semibold"
          color="text.primary"
          sx={{
            mb: 1,
            lineHeight: 1.3,
            display: "-webkit-box",
            WebkitLineClamp: 2,
            WebkitBoxOrient: "vertical",
            overflow: "hidden",
          }}
        >
          {task.title}
        </Typography>

        {/* Description */}
        {task.description && (
          <Typography
            variant="body2"
            color="text.secondary"
            sx={{
              mb: 1.5,
              display: "-webkit-box",
              WebkitLineClamp: 2,
              WebkitBoxOrient: "vertical",
              overflow: "hidden",
            }}
          >
            {task.description}
          </Typography>
        )}

        {/* Tags */}
        {/* {task.tags && task.tags.length > 0 && (
        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5, mb: 1.5 }}>
          {task.tags.map((tag, index) => (
            <Chip
              key={index}
              label={tag}
              size="small"
              variant="filled"
              color="default"
              sx={{ 
                fontSize: '0.7rem',
                height: 18,
                bgcolor: 'grey.100',
                color: 'text.secondary',
                '&:hover': {
                  bgcolor: 'grey.200'
                }
              }}
            />
          ))}
        </Box>
      )} */}

        <Divider sx={{ my: 1.5 }} />

        {/* Footer */}
        <Box
          sx={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          {/* Assignee */}
          <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
            <Avatar
              sx={{
                width: 24,
                height: 24,
                fontSize: "0.75rem",
                bgcolor: "primary.main",
              }}
            >
              {getBothInitials(
                task.assignee && task.assignee.length > 0
                  ? task.assignee[0].assignee_name
                  : "",
              )}
            </Avatar>
            <Typography
              variant="caption"
              color="text.secondary"
              sx={{
                maxWidth: 80,
                overflow: "hidden",
                textOverflow: "ellipsis",
                whiteSpace: "nowrap",
              }}
            >
              {task.assignee && task.assignee.length > 0
                ? task.assignee[0].assignee_name
                : "Unassigned"}
            </Typography>
          </Box>

          {/* Due Date */}
          <Box sx={{ display: "flex", alignItems: "center", gap: 0.5 }}>
            <CalendarToday sx={{ fontSize: 14, color: "text.secondary" }} />
            <Typography variant="caption" color="text.secondary">
              {formatDate(task.due_date)}
            </Typography>
          </Box>
        </Box>
      </Paper>
    </>
  );
};

export default TaskCard;
