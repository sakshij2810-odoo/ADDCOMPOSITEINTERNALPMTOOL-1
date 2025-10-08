import { Avatar, Box, Button, MenuItem, Typography } from "@mui/material";
import moment from "moment";
import React, { useEffect, useState } from "react";
import { useSelector } from "react-redux";
import { useNavigate, useParams } from "react-router-dom";
import { TaskStatusRenderer } from "../../../components/ActiveInActiveStatus/ActiveInActiveStatus";
import { StandardCard } from "../../../components/Cards";
import { CustomChip } from "../../../components/CustomChip";
import LoadingDialog from "../../../components/Dialogs/LoadingDialog";
import { StandardTableActions } from "../../../components/StandardTableActions/StandardTableActions";
import { DataTable } from "../../../components/Table/DataTable";
import { DateFilterDropdown } from "../../../components/Table/components/DateFilterDropdown/DateFilterDropdown";
import { useDateFilter } from "../../../components/Table/hooks/useDateFilter";
import {
  IDataTableProps,
  MobileLogoRenderType,
  RenderType,
} from "../../../components/Table/interfaces/IDataTableProps";
import {
  CSVExportPlugin,
  RefreshPlugin,
  SearchPlugin,
} from "../../../components/Table/plugins";
import { PageContainer } from "../../../components/container/PageContainer";
import { CustomSelect } from "../../../components/formsComponents";
import { CustomDatePicker } from "../../../components/formsComponents/CustomDatePicker";
import { LoadState, MODULE_IDS } from "../../../constants/enums";
import { useDispatchWrapper, useLoggedInUserInfo } from "../../../hooks";
import { IStoreState } from "../../../redux/initialStoreState";
import { showMessage } from "../../../redux/messages/messagesActions";
import { clearScheduleTaskState } from "../../../redux/scheduleTask/scheduleTaskActions";
import { initialTaksListItem } from "../../../redux/taskList/defaultState";
import { ITaskListItem } from "../../../redux/taskList/taskList.types";
import {
  clearTaskListItem,
  fetchProjectTaskListAsync,
  fetchTaskListAsync,
  upsertTaskListItemAsync,
} from "../../../redux/taskList/taskListActions";
import { CommentFieldRightPanel } from "../../Comments";
import { UsersAutoSearch } from "../../../components/AutoCompleteSearches/UsersAutoSearch";
import { toggleSidebar } from "../../../redux/customizer/action";

import { useBillingCompanyContext } from "../../../providers";
import { RoleBasedCustomButton } from "../../../security/RoleBasedComponents/RoleBasedCustomButton/RoleBasedCustomButton";
import { formatDate } from "../../../helpers";
import ScrumBoard from "../../project/components/ScrumBoard";
import { ManageTaskListItem } from "../../tasks/taskList/ManageTaskListItem";
import { TaskCategoryDetailsDialog } from "../../tasks/TaskCategoryDetails/TaskCategoryDetails";
interface ITaskProps {
  taskId: string;
}
export const ProjectTaskList: React.FC<ITaskProps> = ({ taskId }) => {
  const navigate = useNavigate();

  const dispatch = useDispatchWrapper();

  // const { comapny } = useBillingCompanyContext();

  const [selectedTask, setSelectedTask] = React.useState<ITaskListItem | null>(
    null,
  );
  const [saveLoading, setSaveLoading] = React.useState<boolean>(false);
  const [openCommentDialog, setOpenCommentDialog] = useState<{
    moduleUUID: string;
    contentName: string;
  } | null>(null);
  const [openTaskCategoryDetailsDialog, setOpenTaskCategoryDetailsDialog] =
    useState<string | null>(null);

  const {
    list: projectTaskList,
    totalRecords,
    loading,
  } = useSelector((storeState: IStoreState) => storeState.taskList);

  const customer = useBillingCompanyContext();

  const [status, setStatus] = useState<ITaskListItem["status"] | "-1">("-1");
  const [searchColumns, setSearchColumns] = React.useState<string[]>([""]);
  const [search, setSearch] = React.useState<string>("");
  const [assignTo, setAssignTo] = React.useState({
    name: "",
    uuid: "",
  });
  const [pagination, setPagination] = useState<{
    pageNumber: number;
    rowsPerPage: number;
  }>({ pageNumber: 1, rowsPerPage: 10 });
  const {
    date,
    type,
    handleDateSelectChange,
    dateDropdownList,
    setDate,
    setType,
  } = useDateFilter({ defaultType: "allTimes" });

  const { role_value } = useLoggedInUserInfo();

  const handleToggleScheduleTask = () => {
    setSelectedTask(initialTaksListItem);
  };
  const handleAddTask = () => {
    setSelectedTask(null);
    fetchList();
  };
  // handle delete/ active an item from list
  // const handleActiveInactiveItem = (data: ITaskListItem) => {
  //   if (role_value !== "USER") {
  //     dispatch(
  //       upsertTaskListItemAsync({ ...data, type: "project" }, (isSuccess) => {
  //         if (isSuccess) {
  //           fetchList();
  //         }
  //         setSelectedTask(null);
  //         setSaveLoading(false);
  //       })
  //     );
  //   } else {
  //     dispatch(
  //       showMessage({
  //         displayAs: "snackbar",
  //         message: "You are not authorized to perform this action.",
  //         type: "error",
  //       })
  //     );
  //   }
  // };

  React.useEffect(() => {
    dispatch(toggleSidebar(false));
  }, []);

  // React.useEffect(() => {
  //   if (assignTo.name.length > 0) {
  //     setSearchColumns([...searchColumns, "assigned_to_name"]);
  //     setSearch(assignTo.name);
  //   } else {
  //     setSearchColumns(
  //       searchColumns.filter((col) => col !== "assigned_to_name"),
  //     );
  //     setSearch("");
  //   }
  // }, [assignTo.name]);

  const fetchList = () => {
    if (customer.comapny.customer_uuid) {
      dispatch(
        fetchProjectTaskListAsync(
          {
            status: status,
            page: pagination.pageNumber,
            rowsPerPage: pagination.rowsPerPage,
            columns: searchColumns,
            value: search,
            fromDate: date.fromDate,
            toDate: date.toDate,
          },
          customer.comapny.customer_uuid,
          taskId,
        ),
      );
    }
  };

  useEffect(() => {
    fetchList();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pagination, date, status, date, taskId]);

  useEffect(() => {
    return () => {
      dispatch(clearTaskListItem());
    };
  }, []);

  return (
    <PageContainer title="Task list" description="this is inner page">
      <Box
        display={"flex"}
        justifyContent={"flex-end"}
        sx={{
          mx: 5,
          my: 2,
        }}
      >
        <RoleBasedCustomButton
          moduleId={MODULE_IDS.TASK_LIST}
          variant="contained"
          onClick={handleToggleScheduleTask}
        >
          Add New Task
        </RoleBasedCustomButton>
      </Box>
      <ScrumBoard taskList={projectTaskList} />
      {/* <DataTable {...taskListProps} /> */}

      {selectedTask && (
        <ManageTaskListItem
          task={selectedTask}
          onAdd={handleAddTask}
          onClose={() => setSelectedTask(null)}
          setLoading={setSaveLoading}
        />
      )}
      {/* {openCommentDialog && (
        <CommentFieldRightPanel
          open={true}
          moduleUUID={openCommentDialog.moduleUUID}
          contentName={openCommentDialog.contentName}
          moduleName="TASK"
          onClose={() => setOpenCommentDialog(null)}
        />
      )}
      {openTaskCategoryDetailsDialog && (
        <TaskCategoryDetailsDialog
          open={true}
          categoryUUID={openTaskCategoryDetailsDialog}
          onClose={() => setOpenTaskCategoryDetailsDialog(null)}
        />
      )} */}

      {saveLoading && <LoadingDialog open={saveLoading} />}
      <LoadingDialog open={saveLoading} />
    </PageContainer>
  );
};
