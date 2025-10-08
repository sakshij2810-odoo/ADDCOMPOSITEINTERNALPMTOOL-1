import { Avatar, Box, Button, Grid, MenuItem, Typography } from "@mui/material";
import moment from "moment";
import React from "react";
import { useNavigate } from "react-router-dom";
import { PageContainer } from "../../../components/container/PageContainer";
import { useDispatchWrapper } from "../../../hooks";
import { IProject } from "../../../redux/projects/project.types";
import ImageCard from "../../../components/ImageCard/ImageCard";
import s1 from "../../../assets/images/backgrounds/post-img.jpg";

interface ProjectCardProps {
  list: IProject[];
}

export const ProjectCard: React.FC<ProjectCardProps> = ({ list }) => {
  const navigate = useNavigate();
  const dispatch = useDispatchWrapper();

  const defaultImages = [
    "/images/card1.jpeg",
    "/images/card2.jpeg",
    "/images/user-1.jpg",
  ];

  const getRandomDefaultImage = () => {
    const index = Math.floor(Math.random() * defaultImages.length);
    return defaultImages[index];
  };

  return (
    <PageContainer title="Project List" description="this is inner page">
      <Grid container spacing={3}>
        {list.map((project: IProject) => (
          <Grid item xs={12} sm={6} md={4} lg={3} key={project.project_uuid}>
            <ImageCard
              image={getRandomDefaultImage()}
              title={project.project_name}
              status={project.status}
              date={moment(project.start_date).format("MMM DD, YYYY")}
              projectManager={project.project_manager_name}
              onClick={() => navigate(`/project/task/${project.project_uuid}`)}
            />
          </Grid>
        ))}
      </Grid>
       ̰
      {/* </Box> */}
    </PageContainer>
  );
};
