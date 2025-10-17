import { useSelector } from 'react-redux';
import { useDispatchWrapper } from './useDispatch';
import React from 'react';
import { fetchSingleProjectAsync, IStoreState } from 'src/redux';

export const useProjectData = (taskId?: string, billingCompanyName?: string | null) => {
  const dispatch = useDispatchWrapper();
  const project = useSelector((storeState: IStoreState) => storeState.projects.projectsList);

  // React.useEffect(() => {
  //   if (taskId && billingCompanyName) {
  //     dispatch(fetchSingleProjectAsync(taskId, billingCompanyName));
  //   }
  // }, [taskId]);

  return project;
};
