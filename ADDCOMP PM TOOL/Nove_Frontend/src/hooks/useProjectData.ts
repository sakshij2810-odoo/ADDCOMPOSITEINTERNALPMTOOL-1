import { useSelector } from "react-redux";
import { IStoreState } from "../redux/initialStoreState";
import { useDispatchWrapper } from "./useDispatch";
import React from "react";
import { fetchProjectAsync } from "../redux/projects/projectActions";

export const useProjectData = (
  taskId?: string,
  billingCompanyName?: string | null,
) => {
  const dispatch = useDispatchWrapper();
  const project = useSelector(
    (storeState: IStoreState) => storeState.projects.project,
  );

  React.useEffect(() => {
    if (taskId && billingCompanyName) {
      dispatch(fetchProjectAsync(taskId, billingCompanyName));
    }
  }, [taskId]);

  return project;
};
