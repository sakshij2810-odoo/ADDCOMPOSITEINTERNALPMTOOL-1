import {
  Avatar,
  AvatarGroup,
  Box,
  Button,
  MenuItem,
  Typography,
} from "@mui/material";
import moment from "moment";
import React, { useEffect, useState } from "react";
import { useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import {
  StatusRenderer,
  TaskStatus,
} from "../../../components/ActiveInActiveStatus/ActiveInActiveStatus";
import { StandardCard } from "../../../components/Cards";
import { DateRenderer } from "../../../components/DateRenderer/DateRenderer";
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
import { useDispatchWrapper } from "../../../hooks";
import { IStoreState } from "../../../redux/initialStoreState";
import { IProject } from "../../../redux/projects/project.types";
import {
  clearProjectState,
  upsertProjectAsync,
} from "../../../redux/projects/projectActions";
import { CommentFieldRightPanel } from "../../Comments";
import { HistoryRightPanel } from "../../history/HistoryRightPanel";
import { RoleBasedCustomButton } from "../../../security/RoleBasedComponents/RoleBasedCustomButton/RoleBasedCustomButton";
import { useBillingCompanyContext } from "../../../providers";
import ImageCard from "../../../components/ImageCard/ImageCard";
import s1 from "../../../assets/images/users/user.jpg";
import s2 from "../../../assets/images/users/user2.jpg";
import { CustomAvatarGroup } from "../../../components/CustomAvatar/CustomAvatar";

interface ProjectListProps {
  list: IProject[];
  totalRecords: number;
  loading: LoadState;
  handleFetchList: () => void;

  // Filters
  status: IProject["status"] | "-1";
  setStatus: React.Dispatch<React.SetStateAction<IProject["status"] | "-1">>;

  search: string;
  setSearch: React.Dispatch<React.SetStateAction<string>>;

  searchColumns: string[];
  setSearchColumns: React.Dispatch<React.SetStateAction<string[]>>;

  // Pagination
  pagination: { pageNumber: number; rowsPerPage: number };
  setPagination: React.Dispatch<
    React.SetStateAction<{ pageNumber: number; rowsPerPage: number }>
  >;

  // Date Filter
  date: {
    fromDate: string;
    toDate: string;
  };
  setDate: React.Dispatch<
    React.SetStateAction<{
      fromDate: string;
      toDate: string;
    }>
  >;
  type: string;
  handleDateSelectChange: (event: any) => void;
  dateDropdownList: { value: string; label: string }[];

  // Save state
  saveLoading: boolean;
  setSaveLoading: React.Dispatch<React.SetStateAction<boolean>>;
}

export const ProjectList: React.FC<ProjectListProps> = ({
  list,
  totalRecords,
  loading,
  handleFetchList,

  // Lifted states
  status,
  setStatus,
  search,
  setSearch,
  searchColumns,
  setSearchColumns,
  pagination,
  setPagination,

  date,
  setDate,
  type,
  handleDateSelectChange,
  dateDropdownList,

  saveLoading,
  setSaveLoading,
}) => {
  const navigate = useNavigate();

  const dispatch = useDispatchWrapper();

  const [openCommentDialog, setOpenCommentDialog] = useState<{
    moduleUUID: string;
    contentName?: string;
  } | null>(null);

  const [openHistoryDialog, setOpenHistoryDialog] = useState<{
    moduleUUID: string;
    contentName?: string;
  } | null>(null);

  // const [status, setStatus] = useState<IProject["status"] | "-1">("ACTIVE");

  // const [searchColumns, setSearchColumns] = React.useState<string[]>([
  //   "project_name",
  // ]);

  // const [search, setSearch] = React.useState<string>("");
  // const [pagination, setPagination] = useState<{
  //   pageNumber: number;
  //   rowsPerPage: number;
  // }>({ pageNumber: 1, rowsPerPage: 12 });
  // const { date, type, handleDateSelectChange, dateDropdownList, setDate } =
  //   useDateFilter({ defaultType: "allTimes" });
  // const [saveLoading, setSaveLoading] = React.useState(false);

  // handle delete/ active an item from list
  // const handleActiveInactiveItem = (data: IProject) => {
  //   dispatch(
  //     upsertProjectAsync(data, (isSuccess) => {
  //       if (isSuccess) {
  //         fetchList();
  //       }
  //       setSaveLoading(false);
  //     })
  //   );
  // };

  const projectListProps: IDataTableProps = {
    isPagination: true,
    totalRecords: totalRecords,
    rowsPerPageOptions: pagination.rowsPerPage,
    isDataLoading: loading !== LoadState.Loaded,
    uniqueRowKeyName: "id",
    tableCommandBarProps: {
      leftItems: {
        customPlugins: [
          {
            key: "status",
            onRender: () => (
              <CustomSelect
                sx={{ minWidth: "120px" }}
                value={status}
                onChange={(e: any) => setStatus(e.target.value as "ACTIVE")}
              >
                <MenuItem value="-1">All Status</MenuItem>
                <MenuItem value="ACTIVE">Active</MenuItem>
                <MenuItem value="INACTIVE">Inactive</MenuItem>
              </CustomSelect>
            ),
          },
          {
            key: "byDate",
            onRender: () => (
              <DateFilterDropdown
                value={type}
                options={dateDropdownList}
                onChange={handleDateSelectChange}
              />
            ),
          },
          {
            key: "fromDate",
            onRender: () =>
              type === "custom" ? (
                <CustomDatePicker
                  sx={{ minWidth: "150px" }}
                  value={date.fromDate}
                  onChange={(newValue) => {
                    const newDate = moment(newValue).format("YYYY-MM-DD");
                    setDate({ ...date, fromDate: newDate });
                  }}
                />
              ) : (
                <></>
              ),
          },
          {
            key: "toDate",
            onRender: () =>
              type === "custom" ? (
                <CustomDatePicker
                  sx={{ minWidth: "150px" }}
                  value={date.toDate}
                  onChange={(newValue) => {
                    const newDate = moment(newValue).format("YYYY-MM-DD");
                    setDate({ ...date, toDate: newDate });
                  }}
                />
              ) : (
                <></>
              ),
          },
          {
            key: "csvExport",
            onRender: (columns, items) => (
              <CSVExportPlugin
                columns={columns}
                items={items}
                filePrefixName="Report"
              />
            ),
          },
          {
            key: "refresh",
            onRender: () => <RefreshPlugin onClick={handleFetchList} />,
          },
        ],
      },
      rightItems: {
        plugins: {},
        customPlugins: [
          {
            key: "search",
            onRender: () => {
              return (
                <SearchPlugin
                  selectedDropdownValue={searchColumns}
                  dropdownOptions={[
                    { label: "Project Name", value: "project_name" },
                    {
                      label: "Project Manager Name",
                      value: "project_manager_name",
                    },
                  ]}
                  onDropdownChange={(value) => setSearchColumns(value)}
                  onChange={(newValue) => {
                    setSearch(newValue);
                  }}
                />
              );
            },
          },
        ],
      },
    },
    mobileLogo: {
      type: MobileLogoRenderType.reactNode,
      onMobileLogoRender: (data: any) => {
        return (
          <Avatar
            sx={{
              width: 45,
              height: 45,
              color: "#fff",
              ml: "-8px",
              mr: 2,
            }}
          ></Avatar>
        );
      },
    },
    columns: [
      {
        key: "view",
        headerName: "Actions",
        fieldName: "",
        headingAlign: "center",
        renderType: RenderType.CUSTOM_RENDER,
        onRowCellRender: (value, row: IProject) => {
          return (
            <StandardTableActions
              status={row.status}
              // onDeleteClick={() => {
              //   setSaveLoading(true);
              //   handleActiveInactiveItem({ ...row, status: "INACTIVE" });
              // }}
              // onReactiveClick={() => {
              //   handleActiveInactiveItem({ ...row, status: "ACTIVE" });
              // }}
              onEditClick={() => {
                navigate(`/project/task/${row.project_uuid}`);
              }}
              // onCommentClick={() =>
              //   setOpenCommentDialog({
              //     moduleUUID: row.project_uuid as string,
              //     contentName: row.project_name as string,
              //   })
              // }
              // onViewHistoryClick={() => {
              //   setOpenHistoryDialog({
              //     moduleUUID: row.project_uuid as string,
              //     contentName: row.project_name as string,
              //   });
              // }}
            />
          );
        },
      },

      // {
      //   key: "project_manager_avatar",
      //   headerName: "Name",
      //   fieldName: "project_manager_avatar",
      //   renderType: RenderType.TEXT,
      // },
      {
        key: "project_name",
        headerName: "Name",
        fieldName: "project_name",
        renderType: RenderType.TEXT,
      },
      {
        key: "project_manager_avatar",
        headerName: "Avatar",
        // headingAlign: "center",
        fieldName: "project_manager_avatar", // adjust this field if needed
        exportCellWidth: 10,
        renderType: RenderType.CUSTOM_RENDER,
        onRowCellRender: (value, row: IProject) => {
          return (
            <Box
              sx={{
                display: "flex",
                justifyContent: "flex-start",
                width: "100%",
              }}
            >
              <AvatarGroup
                max={4}
                sx={{
                  "& .MuiAvatar-root": {
                    fontSize: 12,
                    width: 36,
                    height: 36,
                    border: "2px solid #fff",
                  },
                }}
              >
                <Avatar alt="Remy Sharp" src={s1} />
                <Avatar alt="Travis Howard" src={s2} />
                <Avatar alt="Cindy Baker" src="/static/images/avatar/3.jpg" />
                <Avatar alt="Agnes Walker" src="/static/images/avatar/4.jpg" />
                <Avatar
                  alt="Trevor Henderson"
                  src="/static/images/avatar/5.jpg"
                />
              </AvatarGroup>
            </Box>
          );
        },
      },
      {
        key: "project_manager_name",
        headerName: "Manager",
        fieldName: "project_manager_name",
        exportCellWidth: 40,
        renderType: RenderType.CUSTOM_RENDER,
      },
      {
        key: "status",
        headerName: "Status",
        fieldName: "status",
        exportCellWidth: 30,
        renderType: RenderType.CHIP_WARNING,
        onRowCellRender: (value, row: IProject) => {
          return <TaskStatus status={row.status} />;
        },
      },
      {
        key: "start_date",
        headerName: "Start Date",
        fieldName: "start_date",
        exportCellWidth: 40,
        renderType: RenderType.CUSTOM_RENDER,
        onRowCellRender: (value, row: IProject) => {
          return (
            moment(row.start_date).format("DD-MM-YYYY").replace(/\//g, "-") ||
            "--"
          );
        },
      },
      {
        key: "end_date",
        headerName: "End Date",
        fieldName: "end_date",
        exportCellWidth: 40,
        renderType: RenderType.CUSTOM_RENDER,
        onRowCellRender: (value, row: IProject) => {
          return row.end_date
            ? moment(row.end_date).format("DD-MM-YYYY").replace(/\//g, "-")
            : "---";
        },
      },
    ],
    items: list,
    onPageChange: (newPageNumber: number) => {
      setPagination({ ...pagination, pageNumber: newPageNumber });
    },
    onRowsPerPageChange: (pageNumber: number, rowsPerPage: number) => {
      setPagination({
        pageNumber: pageNumber,
        rowsPerPage: rowsPerPage,
      });
    },
  };

  return (
    <PageContainer title="Project List" description="this is inner page">
      {/* <StandardCard> */}

      {/* <Box
          sx={{
            display: "flex",
            justifyContent: "center",
            flexWrap: "wrap",
            gap: 2,
            px: 3,
            pb: 4,
          }}
        >
          {list.map((project: IProject) => (
            <ImageCard
              key={project.project_uuid}
              image={s1}
              title={project.project_name}
              date={moment(project.start_date).format("MMM DD, YYYY")}
              onClick={() =>
                navigate(`/project/manage/${project.project_uuid}`)
              }
            />
          ))}
        </Box> */}

      <DataTable {...projectListProps} />
      {openCommentDialog && (
        <CommentFieldRightPanel
          open={true}
          moduleUUID={openCommentDialog.moduleUUID}
          contentName={openCommentDialog.contentName}
          moduleName="PROJECT"
          onClose={() => setOpenCommentDialog(null)}
        />
      )}
      {openHistoryDialog && (
        <HistoryRightPanel
          open={true}
          moduleUUID={openHistoryDialog.moduleUUID}
          contentName={openHistoryDialog.contentName}
          moduleName="PROJECT"
          onClose={() => setOpenHistoryDialog(null)}
        />
      )}

      {saveLoading && <LoadingDialog open={saveLoading} />}
      {/* </StandardCard> */}
    </PageContainer>
  );
};
