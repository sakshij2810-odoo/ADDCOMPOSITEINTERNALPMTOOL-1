import { PriorityHigh, LowPriority, Remove } from "@mui/icons-material";

export const getPriorityColor = (priority: string) => {
  switch (priority) {
    case "high":
      return "error";
    case "medium":
      return "warning";
    case "low":
      return "success";
    default:
      return "default";
  }
};

export const getPriorityIcon = (priority: string) => {
  switch (priority) {
    case "high":
      return PriorityHigh;
    case "medium":
      return Remove;
    case "low":
      return LowPriority;
    default:
      return Remove;
  }
};

export const getStatusColor = (status: string) => {
  switch (status) {
    case "Done":
      return "success";
    case "In Progress":
      return "primary";
    case "To Do":
      return "default";
    default:
      return "default";
  }
};
