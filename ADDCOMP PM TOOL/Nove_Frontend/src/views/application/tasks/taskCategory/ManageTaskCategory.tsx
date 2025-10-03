import React, { useEffect, useState } from 'react';
import { Grid } from '@mui/material';
import { useFormik } from 'formik';
import { useDispatchWrapper } from '../../../../hooks';
import { Dialog } from '../../../../mui-components/Dialogs/Dialog';
import { CustomFormLabel, CustomTextField } from '../../../../mui-components/formsComponents';
import { ITaskCategory } from '../../../../redux/taskCategory/taskCategory.types';
import { initialTaskCategory } from '../../../../redux/taskCategory/defaultState';
import { error_message } from '../../../../constants/constants';
import {
  clearTaskCategory,
  upsertTaskCategoryAsync,
} from '../../../../redux/taskCategory/taskCategoryActions';
import { showMessage } from '../../../../redux/messages/messagesActions';
import { useNavigate } from 'react-router-dom';

export interface ManageTaskCateforyProps {
  category: ITaskCategory;
  onAdd: () => void;
  onClose: () => void;
}

export const ManageTaskCategory: React.FC<ManageTaskCateforyProps> = (props) => {
  const { category, onAdd, onClose } = props;
  const dispatch = useDispatchWrapper();
  const [file, setFile] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const { values, errors, handleChange, handleSubmit, setValues, setFieldValue } = useFormik({
    initialValues: category
      ? {
          ...category,
          // timeinhrs: moment(task.timeInHrs).toString(),
        }
      : initialTaskCategory,
    validate: (values) => {
      const errors: any = {};
      if (!values.category_name) {
        errors.category_name = error_message.required;
      } else if (!values.description) {
        errors.description = error_message.required;
      }
      return errors;
    },
    onSubmit: async (values) => {
      setLoading(true);
      try {
        dispatch(
          upsertTaskCategoryAsync({ ...values }, (isSuccess) => {
            if (isSuccess) {
              onAdd();
            }
          })
        );
      } finally {
        setLoading(false);
      }
    },
  });

  React.useEffect(() => {
    setValues(values);
  }, []);
  useEffect(() => {
    return () => {
      dispatch(clearTaskCategory);
    };
  });

  return (
    <Dialog
      open={!!category}
      title={category ? 'Edit Category' : 'Add Category'}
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
          <CustomFormLabel>Category Name</CustomFormLabel>
          <CustomTextField
            name="category_name"
            variant="outlined"
            size="small"
            type="text"
            fullWidth
            value={values.category_name}
            error={errors.category_name ? true : false}
            helperText={errors.category_name}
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
            multiline
            rows={4}
            value={values.description}
            error={errors.description ? true : false}
            helperText={errors.description}
            onChange={handleChange}
          />
        </Grid>
      </Grid>
    </Dialog>
  );
};
