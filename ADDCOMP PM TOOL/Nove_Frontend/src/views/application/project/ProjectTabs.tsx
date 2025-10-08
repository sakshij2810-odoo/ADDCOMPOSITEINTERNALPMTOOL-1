import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  AddOutlined,
  ContactPage,
  TrackChanges,
  Delete as DeleteIcon,
} from "@mui/icons-material";
import ApartmentIcon from "@mui/icons-material/Apartment";
import { useSelector } from "react-redux";
import { IStoreState } from "../../redux/initialStoreState";
import { useDispatchWrapper } from "../../hooks";
import {
  Box,
  Typography,
  IconButton,
  Tooltip,
  Drawer,
  List,
  ListItem,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Avatar,
  Chip,
  Divider,
} from "@mui/material";
import { AccountCircle, AdminPanelSettings } from "@mui/icons-material";
import { PageContainer } from "../../components/container/PageContainer";
import { IBreadcrumbProps } from "../../layout/fullLayout/breadcrumb/IBreadcrumbProps";
import { Breadcrumb } from "../../layout/fullLayout/breadcrumb/Breadcrumb";
import { StandardCard } from "../../components/Cards";
import { ProjectList } from "./components/ProjectList";
import { ProjectCard } from "./components/ProjectCard";
import { useDateFilter } from "../../components/Table/hooks/useDateFilter";
import LoadingDialog from "../../components/Dialogs/LoadingDialog";
import { useBillingCompanyContext } from "../../providers";
import { IProject } from "../../redux/projects/project.types";
import {
  clearProjectState,
  fetchProjectListAsync,
  upsertProjectAsync,
} from "../../redux/projects/projectActions";
import { RoleBasedCustomButton } from "../../security/RoleBasedComponents/RoleBasedCustomButton/RoleBasedCustomButton";
import { MODULE_IDS } from "../../constants/enums";
import GridViewIcon from "@mui/icons-material/GridView";
import ListIcon from "@mui/icons-material/List";
import { TabPanel } from "../../components/Tabs/TabPanel";
import { toggleSidebar } from "../../redux/customizer/action";
import moment from "moment";
import FolderIcon from "@mui/icons-material/Folder";
import AddIcon from "@mui/icons-material/Add";
import { SidebarWidth } from "../../assets/global/Theme-variable";
import { DeleteDialog } from "../../components/Dialogs/DeleteDialog";

export const ProjectTabs: React.FC = () => {
  const navigate = useNavigate();
  const [tab, setTab] = useState<number>(0); // 0 = Grid, 1 = List
  const dispatch = useDispatchWrapper();
  const { list, totalRecords, loading } = useSelector(
    (storeState: IStoreState) => storeState.projects,
  );

  const BCrumb: IBreadcrumbProps["items"] = [
    {
      to: "/dashboard",
      title: "dashboard",
    },
    {
      to: `/project-list`,
      title: "projects",
    },
    {
      title: tab === 0 ? "Board" : "List",
    },
  ];
  const customer = useBillingCompanyContext();

  const [status, setStatus] = useState<IProject["status"] | "-1">("ACTIVE");

  const [searchColumns, setSearchColumns] = React.useState<string[]>([
    "project_name",
  ]);
  const [search] = React.useState<string>("");
  const [pagination] = useState<{
    pageNumber: number;
    rowsPerPage: number;
  }>({ pageNumber: 1, rowsPerPage: 25 });

  const { date } = useDateFilter({ defaultType: "allTimes" });
  const [openDelete, setOpenDelete] = React.useState<IProject | null>(null);

  const fetchList = () => {
    if (customer.comapny.customer_uuid) {
      dispatch(
        fetchProjectListAsync(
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
        ),
      );
    }
  };

  const handleDeleteProject = () => {
    if (openDelete) {
      dispatch(
        upsertProjectAsync(
          { ...openDelete, status: "INACTIVE" },
          (isSuccess) => {
            if (isSuccess) {
              setOpenDelete(null);
              fetchList();
            }
          },
        ),
      );
    }
  };

  useEffect(() => {
    dispatch(toggleSidebar(false));
  }, []);

  useEffect(() => {
    fetchList();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pagination, date, status, search]);

  useEffect(() => {
    return () => {
      dispatch(clearProjectState());
    };
  }, []);

  // Projects Sidebar Component - Simplified & Attractive
  const ProjectsSidebar = () => (
    <Box
      sx={{
        width: 280,
        height: "100vh",
        backgroundColor: "#ffffff",
        borderRight: "1px solid #e0e0e0",
        display: "flex",
        flexDirection: "column",
        position: "fixed",
        left: "72px",
        top: 0,
        zIndex: 1000,
        overflow: "hidden",
      }}
    >
      {/* Header */}
      <Box
        sx={{
          p: 1.9,
          borderBottom: "1px solid #f0f0f0",
          backgroundColor: "#fafafa",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
        }}
      >
        <Typography
          variant="h6"
          fontWeight={600}
          color="text.primary"
          sx={{ fontSize: "1rem" }}
        >
          Projects
        </Typography>
        <IconButton
          size="small"
          sx={{
            color: "primary.main",
            "&:hover": {
              backgroundColor: "rgba(25, 118, 210, 0.08)",
            },
          }}
        >
          <AddIcon fontSize="small" />
        </IconButton>
      </Box>

      {/* Projects List */}
      <Box sx={{ flex: 1, overflow: "auto", p: 1.5 }}>
        <List sx={{ p: 0 }}>
          {list.map((project: IProject, index: number) => (
            <ListItem
              key={project.project_uuid}
              disablePadding
              sx={{
                mb: 0.5,
                position: "relative",
                "&:hover .delete-icon": { opacity: 1 },
              }}
            >
              <ListItemButton
                onClick={() => {
                  console.log(
                    "Project clicked:",
                    project.project_name,
                    project.project_uuid,
                  );
                  navigate(`/project/task/${project.project_uuid}`);
                }}
                sx={{
                  borderRadius: 1,
                  px: 2,
                  py: 1.5,
                  backgroundColor: "transparent",
                  transition: "background-color 0.15s ease",
                  "&:hover": {
                    backgroundColor: "#f5f5f5",
                  },
                }}
              >
                <ListItemIcon sx={{ minWidth: 36 }}>
                  <FolderIcon
                    sx={{
                      fontSize: 22,
                      color: "primary.main",
                    }}
                  />
                </ListItemIcon>
                <ListItemText
                  primary={
                    <Typography
                      variant="body2"
                      fontWeight={500}
                      sx={{
                        color: "text.primary",
                        fontSize: "0.9rem",
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                        whiteSpace: "nowrap",
                      }}
                    >
                      {project.project_name}
                    </Typography>
                  }
                />
                {/* Delete Icon on hover */}
                <IconButton
                  className="delete-icon"
                  size="small"
                  sx={{
                    position: "absolute",
                    right: 1,
                    top: "50%",
                    transform: "translateY(-50%)",
                    backgroundColor: "#fff",
                    borderRadius: "50%",
                    boxShadow: 1,
                    opacity: 0,
                    transition: "opacity 0.2s",
                    zIndex: 2,
                    "&:hover": {
                      backgroundColor: "#fff",
                    },
                  }}
                  onClick={(e) => {
                    e.stopPropagation();
                    setOpenDelete(project);
                  }}
                >
                  <DeleteIcon />
                </IconButton>
              </ListItemButton>
            </ListItem>
          ))}
        </List>
      </Box>

      {openDelete && (
        <DeleteDialog
          open={Boolean(openDelete)}
          onClose={() => setOpenDelete(null)}
          onDelete={handleDeleteProject}
          status={openDelete.status}
        />
      )}
    </Box>
  );

  return (
    <Box sx={{ display: "flex", height: "100vh" }}>
      <ProjectsSidebar />

      <Box
        sx={{
          flexGrow: 1,
          marginLeft: "352px",
          display: "flex",
          flexDirection: "column",
        }}
      >
        <PageContainer title="Read Messages" description="this is inner page">
          <Breadcrumb title="All application" items={BCrumb} />

          {/* <StandardCard>
      
        <Box
          display={"flex"}
          justifyContent={"space-between"}
          alignItems="center"
          sx={{ mx: 5, my: 2 }}
        >
          <Box display="flex" gap={1} alignItems="center">
            <Typography variant="h2" fontWeight={700}>
              View:
            </Typography>
            <Box
              display="flex"
              alignItems="center"
              gap={1}
              sx={{
                backgroundColor: "#f5f5f5",
                borderRadius: "25px",
                px: 1,
                py: 0.5,
              }}
            >
              <Tooltip title="Grid View">
                <IconButton
                  onClick={() => setTab(0)}
                  sx={{
                    backgroundColor: tab === 0 ? "primary.main" : "transparent",
                    color: tab === 0 ? "white" : "text.primary",
                    transition: "all 0.3s ease",
                    borderRadius: "20px",
                    boxShadow:
                      tab === 0 ? "0 2px 6px rgba(0, 0, 0, 0.2)" : "none",
                    "&:hover": {
                      backgroundColor: tab === 0 ? "primary.dark" : "#e0e0e0",
                    },
                  }}
                >
                  <GridViewIcon />
                </IconButton>
              </Tooltip>

              <Tooltip title="List View">
                <IconButton
                  onClick={() => setTab(1)}
                  sx={{
                    backgroundColor: tab === 1 ? "primary.main" : "transparent",
                    color: tab === 1 ? "white" : "text.primary",
                    transition: "all 0.3s ease",
                    borderRadius: "20px",
                    boxShadow:
                      tab === 1 ? "0 2px 6px rgba(0, 0, 0, 0.2)" : "none",
                    "&:hover": {
                      backgroundColor: tab === 1 ? "primary.dark" : "#e0e0e0",
                    },
                  }}
                >
                  <ListIcon />
                </IconButton>
              </Tooltip>
            </Box>
          </Box>
          <RoleBasedCustomButton
            moduleId={MODULE_IDS.PROJECT}
            variant="contained"
            onClick={() => navigate("/project/manage")}
            startIcon={<AddOutlined />}
          >
            Project
          </RoleBasedCustomButton>
        </Box>

       
        <TabPanel value={tab} index={0}>
          <ProjectCard list={list} />
        </TabPanel>
        <TabPanel value={tab} index={1}>
          <ProjectList
            list={list}
            totalRecords={totalRecords}
            loading={loading}
            handleFetchList={fetchList}
            status={status}
            setStatus={setStatus}
            search={search}
            setSearch={setSearch}
            searchColumns={searchColumns}
            setSearchColumns={setSearchColumns}
            pagination={pagination}
            setPagination={setPagination}
            date={date}
            setDate={setDate}
            type={type}
            handleDateSelectChange={handleDateSelectChange}
            dateDropdownList={dateDropdownList}
            saveLoading={saveLoading}
            setSaveLoading={setSaveLoading}
          />
        </TabPanel>

       
       </StandardCard> */}
        </PageContainer>
      </Box>
    </Box>
  );
};
