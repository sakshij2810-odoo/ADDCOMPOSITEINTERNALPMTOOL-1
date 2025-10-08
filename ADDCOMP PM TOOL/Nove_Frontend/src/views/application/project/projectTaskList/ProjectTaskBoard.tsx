import {
  Avatar,
  Box,
  Card,
  CardContent,
  Chip,
  Divider,
  Grid,
  IconButton,
  MenuItem,
  Stack,
  Typography,
  useTheme,
} from "@mui/material";
import React, { useState } from "react";
import { DragDropContext, Draggable, Droppable } from "react-beautiful-dnd";
import { useSelector } from "react-redux";
import { useLocation } from "react-router-dom";
import { IStoreState } from "../../../redux/initialStoreState";
import {
  initialTaskBoardState,
  ITaskBaord,
  ITaskBoardItem,
} from "../../../redux/taskBoard/taskBoard.types";
import { useDispatchWrapper } from "../../../hooks";
import { CustomSelect } from "../../../components/formsComponents";
import { PageLoader } from "../../../components/PageLoader/PageLoader";
import { LoadState } from "../../../constants/enums";
import { Add, MoreVert, Refresh } from "@mui/icons-material";
import { UsersAutoSearch } from "../../../components/AutoCompleteSearches/UsersAutoSearch";
import {
  fetchTaskbaordAsync,
  fetchTaskboardSuccess,
  upsertTaskBoardAsync,
} from "../../../redux/taskBoard/taskBoardActions";
import { useBillingCompanyContext } from "../../../providers";
import { useDateFilter } from "../../../components/Table/hooks/useDateFilter";
import TaskBoardColumns from "../components/TaskBoardColumns";
import { showMessage } from "../../../redux/messages/messagesActions";
// You'll need to create this component

export type TaskStatus =
  | "TODO"
  | "PROGRESS"
  | "HOLD"
  | "COMPLETED"
  | "ARCHIVE"
  | "CANCELLED";

export interface Column {
  id: TaskStatus;
  title: string;
  color: string;
}

const statusColumns: Column[] = [
  { id: "TODO", title: "To Do", color: "primary" },
  { id: "PROGRESS", title: "In Progress", color: "warning" },
  { id: "HOLD", title: "On Hold", color: "info" },
  { id: "COMPLETED", title: "Completed", color: "success" },
  { id: "CANCELLED", title: "Cancelled", color: "info" },
];
interface IProjectTaskBoardProps {
  taskId: string;
}

export const ProjectTaskBoard: React.FC<IProjectTaskBoardProps> = ({
  taskId,
}) => {
  const { data: tasksBoardData, loading } = useSelector(
    (storeState: IStoreState) => storeState.taskBoard,
  );
  const [taskBoardState, setTaskBoardState] = useState<ITaskBaord>(
    initialTaskBoardState["data"],
  );
  const customer = useBillingCompanyContext();

  const dispatch = useDispatchWrapper();
  const [searchColumns, setSearchColumns] = useState<string[]>([
    "assigned_to_name",
  ]);

  const [status, setStatus] = React.useState<ITaskBaord["status"] | "-1">("-1");
  const [assignTo, setAssignTo] = React.useState({
    name: "",
    uuid: "",
  });
  const {
    date,
    type,
    handleDateSelectChange,
    dateDropdownList,
    setDate,
    setType,
  } = useDateFilter({ defaultType: "allTimes" });
  const theme = useTheme();
  const location = useLocation();

  const taskStatus = location.state?.status || "-1";
  React.useEffect(() => {
    setStatus(taskStatus);
  }, [taskStatus]);

  const handleDragEnd = (result: any) => {
    const { source, destination } = result;
    if (!destination) return;

    if (source.droppableId === destination.droppableId) {
      // Reorder within same column
      const column = destination.droppableId;
      const newTasks = [...(taskBoardState[column as "TODO"] || [])];
      const [movedTask] = newTasks.splice(source.index, 1);
      newTasks.splice(destination.index, 0, movedTask);
      dispatch(
        fetchTaskboardSuccess({ ...taskBoardState, [column]: newTasks }),
      );
      dispatch(upsertTaskBoardAsync(movedTask, "update", () => {}));
    } else {
      // Move between columns
      const sourceColumn = source.droppableId;
      const destColumn = destination.droppableId;
      const sourceTasks = [...(taskBoardState[sourceColumn as "TODO"] || [])];
      const destTasks = [...(taskBoardState[destColumn as "TODO"] || [])];
      const [movedTask] = sourceTasks.splice(source.index, 1);
      destTasks.splice(destination.index, 0, movedTask);

      dispatch(
        fetchTaskboardSuccess({
          ...taskBoardState,
          [sourceColumn]: sourceTasks,
          [destColumn]: destTasks,
        }),
      );

      dispatch(
        upsertTaskBoardAsync(
          { ...movedTask, status: destColumn },
          "update",
          () => {},
        ),
      );
    }
  };

  const fetchList = () => {
    if (customer.comapny.customer_uuid) {
      dispatch(
        fetchTaskbaordAsync(
          {
            status: status,
            columns: searchColumns,
            value: assignTo.name,
            fromDate: date.fromDate,
            toDate: date.toDate,
          },
          customer.comapny.customer_uuid,
          taskId,
        ),
      );
    }
  };

  React.useEffect(() => {
    fetchList();
  }, [status, assignTo, taskId]);

  React.useEffect(() => {
    setTaskBoardState(tasksBoardData);
  }, [tasksBoardData]);

  return (
    <PageLoader loading={loading === LoadState.InProgress}>
      <Box sx={{ p: 2 }}>
        {/* Filters */}
        <Box
          sx={{
            mb: 3,
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          <Stack direction="row" spacing={2}>
            <CustomSelect
              sx={{ minWidth: "150px" }}
              value={status}
              onChange={(e: any) => setStatus(e.target.value as "TODO")}
            >
              <MenuItem value="-1">All Status</MenuItem>
              <MenuItem value="TODO">Todo</MenuItem>
              <MenuItem value="PROGRESS">In Progress</MenuItem>
              <MenuItem value="HOLD">In Review</MenuItem>
              <MenuItem value="COMPLETED">Done</MenuItem>
              <MenuItem value="CANCELLED">Cancelled</MenuItem>
            </CustomSelect>

            <Box sx={{ minWidth: "200px" }}>
              <UsersAutoSearch
                value={{
                  name: assignTo.name,
                  uuid: assignTo.uuid,
                }}
                onSelect={(newValue) => {
                  setAssignTo({
                    name: `${newValue.first_name} ${newValue.last_name || ""}`.trim(),
                    uuid: newValue.user_uuid as string,
                  });
                }}
                placeholder="Filter by assignee"
              />
            </Box>
          </Stack>

          <IconButton onClick={fetchList} color="primary">
            <Refresh />
          </IconButton>
        </Box>

        {/* Kanban Board */}
        <Box sx={{ height: "100vh", display: "flex", flexDirection: "column" }}>
          <DragDropContext onDragEnd={handleDragEnd}>
            <Box sx={{ flex: 1 }}>
              <Box sx={{ height: "100%" }}>
                <Box
                  sx={{
                    display: "flex",
                    // justifyContent: "flex-start",
                    overflowX: "auto",
                    gap: 3,
                    p: 2,
                    mx: "auto",
                    minWidth: "100%",
                    height: "100%",
                  }}
                >
                  {statusColumns.map((column) => {
                    const tasks = taskBoardState[column.id as "TODO"] || [];
                    const taskCount = tasks.length;
                    return (
                      <TaskBoardColumns
                        key={column.id}
                        column={column}
                        tasks={tasks}
                        taskCount={taskCount}
                        taskId={taskId}
                      />
                    );
                  })}
                </Box>
              </Box>
            </Box>
          </DragDropContext>
        </Box>
      </Box>
    </PageLoader>
  );
};
