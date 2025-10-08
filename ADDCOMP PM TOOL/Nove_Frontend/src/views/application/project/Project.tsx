import {
  Avatar,
  Box,
  Button,
  IconButton,
  MenuItem,
  Tooltip,
  Typography,
} from "@mui/material";
import React, { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { StandardCard } from "../../components/Cards";
import { PageContainer } from "../../components/container/PageContainer";
import { useDispatchWrapper } from "../../hooks";
import ScrumBoard from "./components/ScrumBoard";
import GridViewIcon from "@mui/icons-material/GridView";
import ListIcon from "@mui/icons-material/List";
import { RoleBasedCustomButton } from "../../security/RoleBasedComponents/RoleBasedCustomButton/RoleBasedCustomButton";
import { MODULE_IDS } from "../../constants/enums";
import { AddOutlined } from "@mui/icons-material";

export const Projects: React.FC = () => {
  const { taskId } = useParams() as { taskId: string };
  const navigate = useNavigate();
  const [tab, setTab] = useState<number>(0); // 0 = Grid, 1 = List

  const dispatch = useDispatchWrapper();

  return (
    <PageContainer title="Project List" description="this is inner page">
      <StandardCard
        sx={{
          mx: 10,
          my: 2,
        }}
      >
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
        {/* <ScrumBoard /> */}
      </StandardCard>
    </PageContainer>
  );
};
