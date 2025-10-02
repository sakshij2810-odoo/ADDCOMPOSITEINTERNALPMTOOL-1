import { Grid } from '@mui/material';
import { useFormik } from 'formik';
import moment from 'moment';
import React from 'react';
import { ProjectAutoSearch } from '../../../../components/AutoCompleteSearches/ProjectAutoSearch/ProjectAutoSearch';
import { TaskCategoryAutoSeach } from '../../../../components/AutoCompleteSearches/TaskCategoryAutoSearch/TaskCategoryAutoSearch';
import { UsersAutoSearch } from '../../../../components/AutoCompleteSearches/UsersAutoSearch';
import { Dialog } from '../../../../components/Dialogs/Dialog';
import { FileUpload } from '../../../../components/FileUpload/FileUpload';
import {
  ControlledCustomSelect,
  CustomFormLabel,
  CustomTextField,
} from '../../../../components/formsComponents';
import { CustomDatePicker } from '../../../../components/formsComponents/CustomDatePicker';
import { error_message } from '../../../../constants/constants';
import { uploadFile } from '../../../../helpers/uploadFile';
import { useLoggedInUserInfo } from '../../../../hooks';
import { defaultTaskBoardItem } from '../../../../redux/taskBoard/defaultState';
import { ITaskBoardItem } from '../../../../redux/taskBoard/taskBoard.types';
import { useBillingCompanyContext } from '../../../../providers';
import { UserAutoSearchMultiSelect } from '../../../../components/AutoCompleteSearches/UserAutoSearchMultiSearch';

export interface IAddTodoTaskProps {
  open: boolean;
  task?: ITaskBoardItem;
  onAdd: (newTask: ITaskBoardItem) => void;
  onClose: () => void;
}

export const AddTodoTask: React.FC<IAddTodoTaskProps> = (props) => {
  const { open, task, onAdd, onClose } = props;
  const loginedUserInfo = useLoggedInUserInfo();
  const { comapny } = useBillingCompanyContext();

  const [file, setFile] = React.useState<File | any>(null);

  const { values, errors, handleChange, handleSubmit, setValues, setFieldValue } = useFormik({
    initialValues: task
      ? {
          ...task,
          // timeinhrs: moment(task.timeInHrs).toString(),
        }
      : defaultTaskBoardItem,
    validate: (values) => {
      const errors: any = {};
      if (!values.title) {
        errors.title = error_message.required;
      }
      if (!values.description) {
        errors.description = error_message.required;
      }
      if (!values.type) {
        errors.type = error_message.required;
      }
      if (!values.type_uuid) {
        errors.type_uuid = error_message.required;
      }
      if (!values.priority) {
        errors.priority = error_message.required;
      }
      return errors;
    },
    onSubmit: async (values) => {
      const asPayload = {
        title: values.type_name?.split(' ').join('_'),
      };

      const path = await uploadFile(file, 'TASKS', values.upload_file as string, asPayload);
      onAdd({
        ...values,
        upload_file: path,
        // timeinhrs: values.timeinhrs,
        // timeInHrs: values.timeInHrs.toString() as string,
      });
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

  return (
    <Dialog
      open={open}
      title={task ? 'Edit Task' : 'Add Task'}
      onClose={onClose}
      size="sm"
      contentWrappedWithForm={{ onSubmit: handleSubmit }}
      actions={[
        { type: 'button', label: 'Close', variant: 'text', onClick: onClose },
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
        <Grid item xs={12} lg={12}>
          <CustomFormLabel>Description</CustomFormLabel>
          <CustomTextField
            name="description"
            variant="outlined"
            size="small"
            type="text"
            fullWidth
            value={values.description}
            multiline
            rows={5}
            error={errors.description ? true : false}
            helperText={errors.description}
            onChange={handleChange}
          />
        </Grid>
        <Grid item xs={12} lg={12}>
          <ProjectAutoSearch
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
            options={['HIGH', 'MEDIUM', 'LOW']?.map((item) => {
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
          />
        </Grid>
        <Grid item xs={12}>
          <CustomFormLabel>Upload</CustomFormLabel>
          <FileUpload
            value={values.upload_file}
            onChange={(img) => {
              setFile(img);
            }}
            onDelete={() => {
              setFieldValue('upload_file', null);
            }}
          />
        </Grid>
      </Grid>
    </Dialog>
  );
};
