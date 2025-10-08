import React, { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { AddOutlined, ContactPage, TrackChanges } from "@mui/icons-material";
import { Box, Typography, IconButton, Tooltip } from "@mui/material";
import { AccountCircle, AdminPanelSettings } from "@mui/icons-material";
import GridViewIcon from "@mui/icons-material/GridView";
import ListIcon from "@mui/icons-material/List";
import { useDispatchWrapper } from "../../../hooks";
import { IBreadcrumbProps } from "../../../layout/fullLayout/breadcrumb/IBreadcrumbProps";
import { PageContainer } from "../../../components/container/PageContainer";
import { Breadcrumb } from "../../../layout/fullLayout/breadcrumb/Breadcrumb";
import { StandardCard } from "../../../components/Cards";
import { RoleBasedCustomButton } from "../../../security/RoleBasedComponents/RoleBasedCustomButton/RoleBasedCustomButton";
import { MODULE_IDS } from "../../../constants/enums";
import { TabPanel } from "../../../components/Tabs/TabPanel";
import { ProjectList } from "../components/ProjectList";
import { ProjectTaskList } from "./ProjectTaskList";
import { ProjectTaskBoard } from "./ProjectTaskBoard";
import { useProjectData } from "../../../hooks/useProjectData";
import { useBillingCompanyContext } from "../../../providers";
import AssignmentOutlinedIcon from "@mui/icons-material/AssignmentOutlined";

export const ProjectTaskTabs: React.FC = () => {
  const { taskId } = useParams() as { taskId: string };
  const navigate = useNavigate();
  const [tab, setTab] = useState<number>(0);
  const dispatch = useDispatchWrapper();
  const { comapny } = useBillingCompanyContext();
  const project = useProjectData(taskId, comapny.customer_uuid);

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
      title: tab === 0 ? "List" : "Board",
    },
  ];

  return (
    <PageContainer title="Read Messages" description="this is inner page">
      {/* <Breadcrumb title="All application" items={BCrumb} /> */}
      <Box
        display={"flex"}
        justifyContent={"space-between"}
        // bgcolor={"white"}
        alignItems="center"
        // sx={{ mx: 5, my: 2 }}
      >
        <Box display="flex" gap={1} alignItems="center">
          <Box display="flex" alignItems="center" gap={1}>
            <AssignmentOutlinedIcon fontSize={"medium"} />
            <Typography variant="h2" fontWeight={700}>
              {project.project_name}
            </Typography>
          </Box>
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
      </Box>

      {/* View Toggle */}
      <StandardCard variant="tabsOnly" sx={{ mt: 5 }}>
        {/* Content based on selected view */}

        <TabPanel value={tab} index={0}>
          <ProjectTaskBoard taskId={taskId} />
        </TabPanel>
        <TabPanel value={tab} index={1}>
          <ProjectTaskList taskId={taskId} />
        </TabPanel>

        {/* {saveLoading && <LoadingDialog open={saveLoading} />} */}
      </StandardCard>
    </PageContainer>
  );
};
