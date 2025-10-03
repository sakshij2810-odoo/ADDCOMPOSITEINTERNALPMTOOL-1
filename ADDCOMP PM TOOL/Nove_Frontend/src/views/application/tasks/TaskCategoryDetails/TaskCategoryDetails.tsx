import React from 'react';
import { RightPanel } from '../../../mui-components/RightPanel';
import { Box, Button, Divider, Stack, Typography } from '@mui/material';
import { fetchTaskCategoryAsync } from '../../../redux/taskCategory/taskCategoryActions';
import { useDispatchWrapper } from '../../../hooks';
import { useSelector } from 'react-redux';
import { IStoreState } from '../../../redux/initialStoreState';
import { PageLoader } from '../../../mui-components/PageLoader/PageLoader';
import { LoadState } from '../../../constants/enums';
import { useBillingCompanyContext } from '../../../providers';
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
    (storeState: IStoreState) => storeState.taskCategory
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
        loading={TaskCategoryLoading === LoadState.InProgress}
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
