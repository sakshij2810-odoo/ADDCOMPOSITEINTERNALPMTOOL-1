import { Box, Grid } from '@mui/material';
import { ErrorMessage, useFormik } from 'formik';
import moment from 'moment';
import React, { useEffect } from 'react';
import { ProjectAutoSearch } from '../../../../mui-components/AutoCompleteSearches/ProjectAutoSearch/ProjectAutoSearch';
import { TaskCategoryAutoSeach } from '../../../../mui-components/AutoCompleteSearches/TaskCategoryAutoSearch/TaskCategoryAutoSearch';
import { UsersAutoSearch } from '../../../../mui-components/AutoCompleteSearches/UsersAutoSearch';
import { Dialog } from '../../../../mui-components/Dialogs/Dialog';
import { FileUpload } from '../../../../mui-components/FileUpload/FileUpload';
import { TextFieldWithLabel } from '../../../../mui-components/TextFieldWithLabel/TextFieldWithLabel';
import {
  ControlledCustomSelect,
  CustomFormLabel,
  CustomTextField,
} from '../../../../mui-components/formsComponents';
import {
  CustomDatePicker,
  CustomTimePicker,
} from '../../../../mui-components/formsComponents/CustomDatePicker';
import { error_message, statusOptions } from '../../../../constants/constants';
import { useDispatchWrapper, useLoggedInUserInfo } from '../../../../hooks';
import { fetchTaskCategoryAsync } from '../../../../redux/taskCategory/taskCategoryActions';
import { initialTaksListItem } from '../../../../redux/taskList/defaultState';
import { ITaskListItem } from '../../../../redux/taskList/taskList.types';
import {
  clearTaskListItem,
  upsertTaskListItemAsync,
} from '../../../../redux/taskList/taskListActions';
import { uploadFile } from '../../../helpers/uploadFile';
import { useBillingCompanyContext } from '../../../../providers';
import { uploadMultipleFile } from '../../../../mui-components/FileUpload/utils';
import { UserAutoSearchMultiSelect } from '../../../../mui-components/AutoCompleteSearches/UserAutoSearchMultiSearch';
import { ProjectAutoSearchV2 } from '../../../../mui-components/AutoCompleteSearches/ProjectAutoSearch/ProjectAutoSearchV2';
import { CustomDurationPicker } from '../../../../mui-components/formsComponents/CustomDurationPicker';
import { Editor } from '../../../../mui-components/Editor/Editor';

export interface ManageTaskListItemProps {
  task: ITaskListItem;
  onAdd: () => void;
  onClose: () => void;
  setLoading: (loading: boolean) => void;
}

export const ManageTaskListItem: React.FC<ManageTaskListItemProps> = (props) => {
  const { task, onAdd, onClose, setLoading } = props;
  const dispatch = useDispatchWrapper();
  // const [file, setFile] = React.useState<File | null>(null);
  const loginedUserInfo = useLoggedInUserInfo();
  const { comapny } = useBillingCompanyContext();

  const customer = useBillingCompanyContext();
  const { values, errors, handleChange, handleSubmit, setValues, setFieldValue } = useFormik({
    initialValues: task
      ? {
          ...task,
          // timeinhrs: moment(task.timeInHrs).toString(),
        }
      : initialTaksListItem,
    validate: (values) => {
      const errors: any = {};
      if (!values.title) {
        errors.title = error_message.required;
      }
      if (!values.description) {
        errors.description = error_message.required;
      }
      if (!values.type_uuid) {
        errors.type_uuid = error_message.required;
      }
      if (!values.due_date) {
        errors.due_date = error_message.required;
      }
      return errors;
    },
    onSubmit: async (values) => {
      setLoading(true);
      dispatch(
        upsertTaskListItemAsync(
          {
            ...values,
            type: 'project',
            ...(!values.task_uuid && {
              billing_company_uuid: comapny.customer_uuid,
              billing_company_name: comapny.customer_name,
            }),
          },
          (isSuccess) => {
            if (isSuccess) {
              onAdd();
            }
            setLoading(false);
          }
        )
      );
    },
  });

  const { user_uuid, first_name, last_name } = useLoggedInUserInfo();
  React.useEffect(() => {
    if (values.assignee && values.assignee?.length > 0) return;
    setValues({
      ...values,
      assignee: [
        {
          assignee_uuid: user_uuid,
          assignee_name: first_name + ' ' + last_name,
          assignee_email: loginedUserInfo.email,
        },
      ],
    });
  }, [user_uuid]);
  const { role_value } = useLoggedInUserInfo();

  React.useEffect(() => {
    if (customer.comapny.customer_uuid && task.category_uuid) {
      dispatch(fetchTaskCategoryAsync(values.category_uuid, customer.comapny.customer_uuid));
    }
  }, [values.category_uuid]);

  React.useEffect(() => {
    let newValues = { ...task };
    if (!values.billing_company_uuid) {
      newValues = {
        ...newValues,
        billing_company_name: comapny.customer_name,
        billing_company_uuid: comapny.customer_uuid as string,
      };
    }
    setValues(newValues);
  }, [task, comapny]);

  useEffect(() => {
    return () => {
      dispatch(clearTaskListItem);
    };
  });

  function parseDuration(duration: number | string): {
    hours: number;
    minutes: number;
  } {
    const decimal = typeof duration === 'string' ? parseFloat(duration) : duration;

    // Validate and default to 0 if invalid
    if (isNaN(decimal) || decimal < 0) {
      return { hours: 0, minutes: 0 };
    }

    const hours = Math.floor(decimal);
    const minutes = Math.round((decimal - hours) * 60);

    return { hours, minutes };
  }

  return (
    <Dialog
      open={!!task}
      title={task ? 'Edit Task' : 'Add Task'}
      onClose={onClose}
      size="sm"
      contentWrappedWithForm={{ onSubmit: handleSubmit }}
      actions={[
        {
          type: 'button',
          label: 'Close',
          variant: 'text',
          onClick: onClose,
        },
        {
          type: 'submit',
          label: 'Save',
          variant: 'contained',
        },
      ]}
    >
      <Grid container spacing={1}>
        <Grid item xs={12} lg={12}>
          <CustomFormLabel>Title</CustomFormLabel>
          <CustomTextField
            name="title"
            variant="outlined"
            size="small"
            type="text"
            fullWidth
            value={values.title}
            error={errors.title ? true : false}
            helperText={errors.title}
            onChange={handleChange}
          />
        </Grid>
        <CustomTextField
          name="billing_company_name"
          variant="outlined"
          size="small"
          type="hidden"
          fullWidth
          value={values.billing_company_name}
          onChange={handleChange}
          error={errors.billing_company_name ? true : false}
          helperText={errors.billing_company_name}
          style={{ display: 'none' }}
        />
        {/* <Grid item xs={12} lg={12}>
          <CustomFormLabel>Description</CustomFormLabel>
          <CustomTextField
            name="description"
            variant="outlined"
            size="small"
            type="text"
            fullWidth
            value={values.description}
            multiline
            rows={4}
            error={errors.description ? true : false}
            helperText={errors.description}
            onChange={handleChange}
          />
        </Grid> */}
        <Grid item xs={12} lg={12}>
          <CustomFormLabel>Description</CustomFormLabel>
          <Box
            sx={{
              '.ql-container': {
                minHeight: 150,
              },
              transition: 'all 0.3s ease',
              mb: 1,
            }}
          >
            <Editor
              content={values.description || ''}
              onChange={(val) => setFieldValue('description', val)}
            />
          </Box>
        </Grid>
        <Grid item xs={12} lg={12}>
          <ProjectAutoSearchV2
            label="Select Project"
            value={{
              project_name: values.type_name as string,
              project_uuid: values.type_uuid as string,
            }}
            onSelect={(newValue) => {
              setValues({
                ...values,
                type_uuid: newValue.project_uuid,
                type_name: newValue.project_name,
                project_manager: newValue.project_manager_name,
                project_manager_uuid: newValue.project_manager_uuid,
              });
            }}
            error={errors.type_uuid}
          />
        </Grid>
        <Grid item xs={12} lg={12}>
          <TaskCategoryAutoSeach
            label="Select Category"
            value={{
              category_name: values.category_name as string,
              category_uuid: values.category_uuid as string,
            }}
            onSelect={(newValue) => {
              setValues({
                ...values,
                category_name: newValue.category_name,
                category_uuid: newValue.category_uuid,
              });
            }}
            error={errors.category_uuid}
          />
        </Grid>
        <Grid item xs={12} lg={12}>
          <CustomFormLabel>Assignee</CustomFormLabel>
          <UserAutoSearchMultiSelect
            // label="Asignee"
            value={values.assignee?.map((asgn) => ({
              user_uuid: asgn.assignee_uuid,
              user_name: asgn.assignee_name,
              user_email: asgn.assignee_email,
            }))}
            onSelect={(users) => {
              setValues({
                ...values,
                assignee: users?.map((user) => ({
                  assignee_uuid: user.user_uuid,
                  assignee_name: user.user_name,
                  assignee_email: user.user_email,
                })),
              });
            }}
            error={errors.assignee as any}
          />
        </Grid>
        <Grid item xs={12} lg={12}>
          <CustomFormLabel>Priority</CustomFormLabel>
          <ControlledCustomSelect
            variant="outlined"
            size="small"
            fullWidth
            displayEmpty
            value={values.priority}
            onChange={(e) => {
              setFieldValue('priority', e.target.value);
            }}
            placeholder="Select One"
            options={['HIGH', 'MEDIUM', 'LOW'].map((item) => {
              return {
                label: item,
                value: item,
              };
            })}
            error={errors.priority ? true : false}
            helperText={errors.priority}
          />
        </Grid>

        <Grid item xs={12} md={12}>
          <CustomFormLabel>Due Date</CustomFormLabel>
          <CustomDatePicker
            value={moment(values.due_date).format('YYYY-MM-DD') || ''}
            fullWidth
            onChange={(date) => {
              setFieldValue('due_date', date);
            }}
            errorMessage={errors.due_date}
          />
        </Grid>
        {values.status === 'COMPLETED' && (
          <Grid item xs={12} lg={12}>
            <TextFieldWithLabel
              heading="Time taken"
              type="string"
              id="time_taken"
              fullWidth
              value={values.time_taken}
              onChange={handleChange}
            />
          </Grid>
        )}
        <Grid item xs={12} md={12}>
          <CustomFormLabel>Expected Time</CustomFormLabel>
          <CustomDurationPicker
            value={parseDuration(values.expected_time ?? 0)} // Ensure it's a number or fallback
            fullWidth
            onChange={(val) => {
              const { hours, minutes } = val;
              const decimalHours = hours + minutes / 60;
              const formatted = decimalHours.toFixed(2);
              setFieldValue('expected_time', formatted);
            }}
          />
        </Grid>
        <Grid item xs={12} md={12}>
          <CustomFormLabel>Time take to Completion</CustomFormLabel>
          <CustomDurationPicker
            value={parseDuration(values.estimated_time ?? 0)} // Ensure it's a number or fallback
            fullWidth
            onChange={(val) => {
              const { hours, minutes } = val;
              const decimalHours = hours + minutes / 60;
              const formatted = decimalHours.toFixed(2);
              setFieldValue('estimated_time', formatted);
            }}
          />
        </Grid>
        <Grid item xs={12} lg={12}>
          <CustomFormLabel>Status</CustomFormLabel>
          <ControlledCustomSelect
            variant="outlined"
            size="small"
            fullWidth
            displayEmpty
            value={values.status}
            onChange={(e) => {
              setFieldValue('status', e.target.value);
            }}
            placeholder="Select One"
            options={statusOptions}
            error={errors.status ? true : false}
            helperText={errors.status}
          />
        </Grid>
        <Grid item xs={12}>
          <CustomFormLabel>Upload</CustomFormLabel>
          <FileUpload
            multiple
            value={values.upload_file}
            onMultiChange={(newFile) => setFieldValue('upload_file', newFile)}
            onDelete={() => {
              setFieldValue('upload_file', null);
            }}
          />
        </Grid>
      </Grid>
    </Dialog>
  );
};
