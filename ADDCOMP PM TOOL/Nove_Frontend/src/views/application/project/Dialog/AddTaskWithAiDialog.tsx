import React from "react";

import { useFormik } from "formik";

import { Grid } from "@mui/material";
import { useNavigate } from "react-router-dom";
import { Dialog } from "../../../components/Dialogs/Dialog";
import {
  CustomFormLabel,
  CustomTextField,
} from "../../../components/formsComponents";
import { useDispatchWrapper } from "../../../hooks";
import { IProject } from "../../../redux/projects/project.types";
import { upsertTaskWithAiAsync } from "../../../redux/taskList/taskListActions";

interface IAddTaskWithAiDialog {
  open: boolean;
  data: IProject;

  onClose: () => void;
}

export const AddTaskWithAiDialog: React.FC<IAddTaskWithAiDialog> = (props) => {
  const {
    open,
    data,

    onClose,
  } = props;

  console.log("data", data);

  const [saveLoading, setSaveLoading] = React.useState(false);
  const dispatch = useDispatchWrapper();

  const navigate = useNavigate();

  const {
    values,
    errors,
    handleChange,
    handleSubmit,
    setFieldValue,
    setValues,
    validateForm,
  } = useFormik({
    initialValues: data,
    validate: (values) => {
      const errors: any = {};
      if (!values.title) {
        errors.title = "Task Name is required";
      }
      return errors;
    },
    onSubmit: (values) => {
      setSaveLoading(true);

      dispatch(
        upsertTaskWithAiAsync(
          values.title || "",
          values.project_uuid || "",

          (isSuccess: boolean) => {
            if (isSuccess) {
              navigate(`/task-list`);
              onClose();
            } else {
              onClose();
            }

            setSaveLoading(false);
          },
        ),
      );
    },
  });

  return (
    <Dialog
      open={open}
      title="Add Task"
      onClose={onClose}
      size="sm"
      contentWrappedWithForm={{ onSubmit: handleSubmit }}
      actions={[
        { type: "button", label: "Close", variant: "text", onClick: onClose },
        {
          type: "submit",
          label: "Save",
          variant: "contained",
          disabled: saveLoading,
        },
      ]}
    >
      <Grid container spacing={2}>
        <Grid item xs={12} md={12}>
          <CustomFormLabel>Task Name</CustomFormLabel>
          <CustomTextField
            name="title"
            variant="outlined"
            size="small"
            type="text"
            fullWidth
            multiline
            rows={4}
            value={values.title}
            onChange={handleChange}
            error={errors.title ? true : false}
            helperText={errors.title}
          />
        </Grid>
      </Grid>
    </Dialog>
  );
};
