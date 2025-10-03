import React from 'react';
import { RightPanel } from 'src/mui-components/RightPanel';
import { Box, Button, Divider, Stack, Typography } from '@mui/material';
import { fetchTaskCategoryAsync } from 'src/redux/child-reducers/taskCategory/taskCategoryActions';
import { useDispatchWrapper } from 'src/hooks';
import { useSelector } from 'react-redux';
import { IStoreState } from 'src/redux/initialStoreState';
import { PageLoader } from 'src/mui-components/PageLoader/PageLoader';
import { LoadState } from 'src/redux/store.enums';
import { useBillingCompanyContext } from 'src/providers';
interface ITaskCategoryDetails {
  open: boolean;
  categoryUUID: string;
  onClose: () => void;
}
export const TaskCategoryDetailsDialog: React.FC<ITaskCategoryDetails> = ({
  open,
  categoryUUID,
  onClose,
}) => {
  const dispatch = useDispatchWrapper();
  const customer = useBillingCompanyContext();
  const { TaskCategory, TaskCategoryLoading, error } = useSelector(
    (storeState: IStoreState) => storeState.tasks.taskCategory
  );
  React.useEffect(() => {
    if (customer.comapny.customer_uuid) {
      dispatch(fetchTaskCategoryAsync(categoryUUID, customer.comapny.customer_uuid));
    }
  }, [categoryUUID]);
  return (
    <RightPanel
      open={open}
      heading={'Category Details'}
      width="40%"
      // isWrappedWithForm
      // onFormSubmit={handleSubmit}
      actionButtons={() => (
        <>
          <Stack direction={'row'} spacing={2}>
            <Button variant="contained" type="button" onClick={onClose}>
              Close
            </Button>
          </Stack>
        </>
      )}
    >
      <Divider />
      <PageLoader
        loading={TaskCategoryLoading === ILoadState.InProgress}
        error={error ? { message: error } : null}
      >
        <Box sx={{ marginTop: '10px' }}>
          <Typography>
            {TaskCategory?.description
              ? TaskCategory?.description
              : 'No Description! Please select a category first'}
          </Typography>
        </Box>
      </PageLoader>
    </RightPanel>
  );
};
