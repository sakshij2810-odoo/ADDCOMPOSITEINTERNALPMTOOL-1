import {
  Avatar,
  Box,
  Button,
  Grid,
  IconButton,
  InputAdornment,
  MenuItem,
  Stack,
  Typography,
} from "@mui/material";
import moment from "moment";
import React, { useEffect, useState } from "react";
import { useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import { StatusRenderer } from "../../components/ActiveInActiveStatus/ActiveInActiveStatus";
import { StandardCard } from "../../components/Cards";
import { DateRenderer } from "../../components/DateRenderer/DateRenderer";
import LoadingDialog from "../../components/Dialogs/LoadingDialog";
import { StandardTableActions } from "../../components/StandardTableActions/StandardTableActions";
import { DataTable } from "../../components/Table/DataTable";
import { DateFilterDropdown } from "../../components/Table/components/DateFilterDropdown/DateFilterDropdown";
import { useDateFilter } from "../../components/Table/hooks/useDateFilter";
import {
  IDataTableProps,
  MobileLogoRenderType,
  RenderType,
} from "../../components/Table/interfaces/IDataTableProps";
import {
  CSVExportPlugin,
  RefreshPlugin,
  SearchPlugin,
} from "../../components/Table/plugins";
import { PageContainer } from "../../components/container/PageContainer";
import {
  ControlledCustomSelect,
  CustomFormLabel,
  CustomSelect,
  CustomTextField,
} from "../../components/formsComponents";
import { CustomDatePicker } from "../../components/formsComponents/CustomDatePicker";
import { LoadState, MODULE_IDS } from "../../constants/enums";
import { useDispatchWrapper } from "../../hooks";
import { IStoreState } from "../../redux/initialStoreState";
import { IProject } from "../../redux/projects/project.types";
import {
  clearProjectState,
  fetchNewProjectListAsync,
  fetchProjectListAsync,
  upsertProjectAsync,
} from "../../redux/projects/projectActions";
import { CommentFieldRightPanel } from "../Comments";
import { HistoryRightPanel } from "../history/HistoryRightPanel";
import { RoleBasedCustomButton } from "../../security/RoleBasedComponents/RoleBasedCustomButton/RoleBasedCustomButton";
import { useBillingCompanyContext } from "../../providers";
import { useTableV2State } from "../../components/TableV2/hooks/useTableV2State";
import {
  DataTableV2RowRenderType,
  IDataTableV2Props,
} from "../../components/TableV2/interfaces/IDataTableV2Props";
import { DataTableV2 } from "../../components/TableV2/DataTableV2";
import { PageTitleBar } from "../../components/PageTitleBar/PageTitleBar";
import {
  AddOutlined,
  Close,
  Comment,
  Delete,
  PublishedWithChanges,
  Visibility,
} from "@mui/icons-material";
import produce from "immer";
import { useDebounceForObject } from "../../hooks/useDebounce";
import { DataTableV2CustomFilterCommandBar } from "../../components/TableV2/components/DataTableV2CommandBar/DataTableV2CustomFilterCommandBar";
import { DataTableV2MobileFilter } from "../../components/TableV2/components/mobileDataTableV2CommandBar/MobileFilter";
import BorderColorIcon from "@mui/icons-material/BorderColor";
import HistoryIcon from "@mui/icons-material/History";

export const ProjectList: React.FC = () => {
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

  const { list, totalRecords, loading } = useSelector(
    (storeState: IStoreState) => storeState.projects,
  );

  const customer = useBillingCompanyContext();

  const [status, setStatus] = useState<IProject["status"] | "-1">("-1");

  const [searchColumns, setSearchColumns] = React.useState<string[]>([
    "project_name",
  ]);

  const [search, setSearch] = React.useState<string>("");
  // const [pagination, setPagination] = useState<{
  //   pageNumber: number;
  //   rowsPerPage: number;
  // }>({ pageNumber: 1, rowsPerPage: 10 });
  const { date, type, handleDateSelectChange, dateDropdownList, setDate } =
    useDateFilter({ defaultType: "allTimes" });
  const [saveLoading, setSaveLoading] = React.useState(false);

  // handle delete/ active an item from list
  const handleActiveInactiveItem = (data: IProject) => {
    dispatch(
      upsertProjectAsync(data, (isSuccess) => {
        if (isSuccess) {
          fetchList();
        }
        setSaveLoading(false);
      }),
    );
  };

  const {
    state,
    setDateState,
    setSelectedTab,
    setTableTabs,
    setSearchState,
    setColumnVisibility,
    onPageChange,
    onRowsPerPageChange,
    onResizeMasterColumns,
    setOtherCustomStateProperties,
    isOtherPropertiesContainsData,
    onMobileStateChange,
    resetState,
    setState,
  } = useTableV2State({
    filtersInitialState: {
      defaultDateRange: "today",
      selectedTab: "-1",
    },
    pagination: {
      pageNumber: 1,
      rowsInPerPage: 25,
      apiFetchRowCount: 26,
      extraFetchFactor: 1,
    },
    // cachingFilters: {
    //   uniqueKey: TABLE_CACHING_KEYS.LEADS,
    // },
    otherCustomStateProperties: {},
  });
  const {
    dateState,
    searchState,
    tabs,
    columnsConfig,
    pagination,
    masterColumnResize,
    otherCustomStateProperties,
  } = state;

  const debouncedSearchName = useDebounceForObject(
    otherCustomStateProperties,
    500,
  );

  const handleOtherProperties = (key: string) => (value: string) => {
    setOtherCustomStateProperties(key, value);
  };

  const handleResetFilter = () => {
    resetState();
    // setStatus("-1");
  };

  const projectListProps: IDataTableV2Props = {
    isPagination: true,
    totalRecords: totalRecords,
    rowsPerPageOptions: pagination.rowsInPerPage,
    isDataLoading: loading !== LoadState.Loaded,
    uniqueRowKeyName: "id",
    tableCommandBarProps: {
      customCommandBar: (
        <>
          <DataTableV2CustomFilterCommandBar
            hasFilterApplied={isOtherPropertiesContainsData}
            onClearFilterClick={handleResetFilter}
          >
            <Grid container spacing={2}>
              <Grid item xs={12} md={2}>
                <CustomTextField
                  variant="outlined"
                  fullWidth
                  label="Project Name"
                  placeholder="Project Name"
                  value={otherCustomStateProperties["project_name"] || ""}
                  onChange={(e) => {
                    handleOtherProperties("project_name")(
                      e.target.value as string,
                    );
                  }}
                  InputProps={{
                    endAdornment: otherCustomStateProperties[
                      "project_name"
                    ] && (
                      <InputAdornment position="end">
                        <IconButton
                          size="small"
                          onClick={() => {
                            handleOtherProperties("project_name")("");
                          }}
                        >
                          <Close fontSize="small" />
                        </IconButton>
                      </InputAdornment>
                    ),
                  }}
                />
              </Grid>
              <Grid item xs={12} md={2}>
                {/* <Typography variant="body1" pl={0.5}>
                  Status
                </Typography> */}

                <CustomSelect
                  fullWidth
                  sx={{ minWidth: "10%", ml: 1 }}
                  value={status}
                  onChange={(e) => {
                    const value = e.target.value as string;
                    setStatus(value as IProject["status"] | "-1");
                  }}
                  displayEmpty
                  placeholder="Select status"
                >
                  <MenuItem value="-1">All</MenuItem>
                  <MenuItem value="ACTIVE">ACTIVE</MenuItem>
                  <MenuItem value="Inactive">INACTIVE</MenuItem>
                </CustomSelect>
              </Grid>
            </Grid>
          </DataTableV2CustomFilterCommandBar>
        </>
      ),
      leftItems: {
        customPlugins: [],
      },
      rightItems: {
        customPlugins: [],
      },
      preDefinedPlugins: {
        // dateFilter: {
        // 	state: dateState,
        // 	onChange: setDateState,
        // },
        columnVisibility: {
          columnVisibility: columnsConfig.columnVisibility,
          onChange: setColumnVisibility,
        },

        search: {
          state: searchState,
          onChange: setSearchState,
          loadInitialFilterOncePopoverOpened: [
            {
              column: ["name_of_guest"],
              logicalOperator: "AND",
              operator: "CONTAINS",
              value: "",
            },
          ],
        },

        refresh: {
          onClick: () => {
            fetchList();
          },
        },
      },
    },

    mobileCommandBarProps: {
      filterComponent: (
        <DataTableV2MobileFilter
          state={state}
          onApply={(newState) => setState(newState)}
          onClear={resetState}
        >
          {(filterLocalState, setFilterlocalState) => {
            return (
              <Stack direction={"column"} spacing={1}>
                <Box>
                  <CustomFormLabel>Project Name</CustomFormLabel>
                  <CustomTextField
                    variant="outlined"
                    fullWidth
                    placeholder="Project Name"
                    value={
                      filterLocalState.otherCustomStateProperties.project_name
                    }
                    onChange={(e) => {
                      setFilterlocalState({
                        ...filterLocalState,
                        otherCustomStateProperties: {
                          ...filterLocalState.otherCustomStateProperties,
                          project_name: e.target.value,
                        },
                      });
                    }}
                  />
                </Box>
                <Box>
                  <CustomFormLabel>Status</CustomFormLabel>
                  <CustomSelect
                    fullWidth
                    value={filterLocalState.otherCustomStateProperties.status}
                    displayEmpty
                    onChange={(e) => {
                      setFilterlocalState({
                        ...filterLocalState,
                        otherCustomStateProperties: {
                          ...filterLocalState.otherCustomStateProperties,
                          status: e.target.value,
                        },
                      });
                    }}
                  >
                    <MenuItem value="-1">All</MenuItem>
                    <MenuItem value="ACTIVE">ACTIVE</MenuItem>
                    <MenuItem value="Inactive">INACTIVE</MenuItem>
                  </CustomSelect>
                </Box>
              </Stack>
            );
          }}
        </DataTableV2MobileFilter>
      ),
    },

    mobileColumns: [
      {
        variant: "template1",
        headingColumn: {
          key: "project_name",
          fieldName: "project_name",
        },
        rightHeadingColumn: {
          key: "status",
          fieldName: "status",
        },
        subSectionColumn: [],
        otherColumns: [
          {
            key: "project_name",
            fieldName: "project_name",
            headerName: "Project Name",
          },
          {
            key: "project_manager_name",
            fieldName: "project_manager_name",
            headerName: "Project Manager",
          },
          {
            key: "start_date",
            fieldName: "start_date",
            headerName: "Start Date",
            onRowCellRender: (value, row: IProject) => {
              return (
                moment(row.start_date)
                  .format("DD-MM-YYYY")
                  .replace(/\//g, "-") || "--"
              );
            },
          },
          {
            key: "end_date",
            fieldName: "end_date",
            headerName: "End Date",
            onRowCellRender: (value, row: IProject) => {
              return (
                moment(row.end_date).format("DD-MM-YYYY").replace(/\//g, "-") ||
                "--"
              );
            },
          },
        ],
        actions: [
          {
            name: "Reactive",
            icon: <PublishedWithChanges />,
            click: (rowData: IProject) => {
              handleActiveInactiveItem({ ...rowData, status: "ACTIVE" });
            },
          },
          {
            name: "Edit",
            icon: <BorderColorIcon />,
            click: (rowData: IProject) => {
              navigate(`/project/manage/${rowData.project_uuid}`);
            },
          },
          {
            name: "Delete",
            icon: <Delete />,
            click: (rowData: IProject) => {
              handleActiveInactiveItem({ ...rowData, status: "INACTIVE" });
            },
          },
          {
            name: "Comment",
            icon: <Comment />,
            click: (rowData: IProject) => {
              setOpenCommentDialog({
                moduleUUID: rowData.project_uuid as string,
                contentName: rowData.project_name as string,
              });
            },
          },
          {
            name: "History",
            icon: <HistoryIcon />,
            click: (rowData: IProject) => {
              setOpenHistoryDialog({
                moduleUUID: rowData.project_uuid as string,
                contentName: rowData.project_name as string,
              });
            },
          },
        ],
      },
    ],

    masterColumns: [
      {
        key: "view",
        headerName: "Actions",
        fieldName: "",
        renderType: DataTableV2RowRenderType.CUSTOM_RENDER,
        onRowCellRender: (value, row: IProject) => {
          return (
            <StandardTableActions
              status={row.status}
              onDeleteClick={() => {
                setSaveLoading(true);
                handleActiveInactiveItem({ ...row, status: "INACTIVE" });
              }}
              onReactiveClick={() => {
                handleActiveInactiveItem({ ...row, status: "ACTIVE" });
              }}
              onEditClick={() => {
                navigate(`/project/manage/${row.project_uuid}`);
              }}
              onCommentClick={() =>
                setOpenCommentDialog({
                  moduleUUID: row.project_uuid as string,
                  contentName: row.project_name as string,
                })
              }
              onViewHistoryClick={() => {
                setOpenHistoryDialog({
                  moduleUUID: row.project_uuid as string,
                  contentName: row.project_name as string,
                });
              }}
            />
          );
        },
      },
      {
        key: "status",
        headerName: "Status",
        fieldName: "status",
        renderType: DataTableV2RowRenderType.CHIP_WARNING,
        onRowCellRender: (value, row: IProject) => {
          return <StatusRenderer status={row.status} />;
        },
      },
      {
        key: "project_name",
        headerName: "Name",
        fieldName: "project_name",
        renderType: DataTableV2RowRenderType.CUSTOM_RENDER,
      },
      {
        key: "project_manager_name",
        headerName: "Manager",
        fieldName: "project_manager_name",
        renderType: DataTableV2RowRenderType.CUSTOM_RENDER,
      },
      {
        key: "start_date",
        headerName: "Start Date",
        fieldName: "start_date",
        renderType: DataTableV2RowRenderType.CUSTOM_RENDER,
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
        renderType: DataTableV2RowRenderType.CUSTOM_RENDER,
        onRowCellRender: (value, row: IProject) => {
          return row.end_date
            ? moment(row.end_date).format("DD-MM-YYYY").replace(/\//g, "-")
            : "---";
        },
      },
    ],
    rows: list,
    onPageChange: onPageChange,
    onRowsPerPageChange: onRowsPerPageChange,
  };

  const fetchList = () => {
    if (customer.comapny.customer_uuid) {
      console.log(
        "customer.comapny.customer_uuid",
        customer.comapny.customer_uuid,
      );
      dispatch(
        fetchNewProjectListAsync(
          pagination.pageNumber,
          pagination.rowsInPerPage,
          status,
          searchState,
          customer.comapny.customer_uuid,
          debouncedSearchName,
        ),
      );
    }
  };

  useEffect(() => {
    fetchList();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedSearchName, pagination, status]);

  useEffect(() => {
    return () => {
      dispatch(clearProjectState());
    };
  }, []);

  const handleCreate = () => {
    navigate("/project/manage");
  };

  return (
    <PageContainer title="Project List" description="this is inner page">
      <PageTitleBar
        heading="Projects"
        rightHeading={
          <Button
            variant="contained"
            onClick={handleCreate}
            startIcon={<AddOutlined />}
          >
            Create Project
          </Button>
        }
      />

      <DataTableV2 {...projectListProps} />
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
    </PageContainer>
  );
};
