import { useState } from "react";
import {
  Paper,
  Typography,
  IconButton,
  TextField,
  Button,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  Box,
  Chip,
  Grid,
} from "@mui/material";
import { Close, Add } from "@mui/icons-material";
import { ITaskBoardItem } from "../../../redux/taskBoard/taskBoard.types";
import { useFormik } from "formik";
import { defaultTaskBoardItem } from "../../../redux/taskBoard/defaultState";
import { error_message } from "../../../constants/constants";
import {
  CustomFormLabel,
  CustomTextField,
} from "../../../components/formsComponents";
import { UsersAutoSearch } from "../../../components/AutoCompleteSearches/UsersAutoSearch";
import { UserAutoSearchMultiSelect } from "../../../components/AutoCompleteSearches/UserAutoSearchMultiSearch";
// import type { Task } from "./KanbanBoard";

interface AddTaskFormProps {
  task?: ITaskBoardItem;
  onAdd: (newTask: ITaskBoardItem) => void;
  id: "TODO" | "PROGRESS" | "HOLD" | "COMPLETED" | "ARCHIVE" | "CANCELLED";
  onCancel: () => void;
}

export const AddTaskForm: React.FC<AddTaskFormProps> = (props) => {
  const { task, onAdd, id, onCancel } = props;
  //   const [formData, setFormData] = useState({
  //     title: "",
  //     description: "",
  //     assignedTo: "",
  //     dueDate: "",
  //     priority: "medium" as "low" | "medium" | "high",
  //     tags: [] as string[],
  //   });
  //   const [newTag, setNewTag] = useState("");

  //   const handleSubmit = (e: React.FormEvent) => {
  //     e.preventDefault();
  //     if (!formData.title.trim()) return;

  //     onSubmit({
  //       title: formData.title,
  //       description: formData.description || undefined,
  //       assignedTo: formData.assignedTo || undefined,
  //       dueDate: formData.dueDate || undefined,
  //       priority: formData.priority,
  //       tags: formData.tags.length > 0 ? formData.tags : undefined,
  //     });
  //   };

  //   const addTag = () => {
  //     if (newTag.trim() && !formData.tags.includes(newTag.trim())) {
  //       setFormData((prev) => ({
  //         ...prev,
  //         tags: [...prev.tags, newTag.trim()],
  //       }));
  //       setNewTag("");
  //     }
  //   };

  //   const removeTag = (tagToRemove: string) => {
  //     setFormData((prev) => ({
  //       ...prev,
  //       tags: prev.tags.filter((tag) => tag !== tagToRemove),
  //     }));
  //   };

  //   const handleKeyPress = (e: React.KeyboardEvent) => {
  //     if (e.key === "Enter") {
  //       e.preventDefault();
  //       addTag();
  //     }
  //   };

  const {
    values,
    errors,
    handleChange,
    handleSubmit,
    setValues,
    setFieldValue,
  } = useFormik({
    initialValues: task
      ? {
          ...task,
          // timeinhrs: moment(task.timeInHrs).toString(),
        }
      : defaultTaskBoardItem,
    validate: (values) => {
      const errors: any = {};
      //   if (!values.title) {
      //     errors.title = error_message.required;
      //   }
      //   if (!values.description) {
      //     errors.description = error_message.required;
      //   }
      //   if (!values.type) {
      //     errors.type = error_message.required;
      //   }
      //   if (!values.type_uuid) {
      //     errors.type_uuid = error_message.required;
      //   }
      //   if (!values.priority) {
      //     errors.priority = error_message.required;
      //   }
      return errors;
    },
    onSubmit: async (values) => {
      const asPayload = {
        title: values.type_name?.split(" ").join("_"),
      };

      //   const path = await uploadFile(
      //     file,
      //     "TASKS",
      //     values.upload_file as string,
      //     asPayload
      //   );
      onAdd({
        ...values,
        status: id,
        // upload_file: path,
        // timeinhrs: values.timeinhrs,
        // timeInHrs: values.timeInHrs.toString() as string,
      });
    },
  });

  return (
    <Paper
      elevation={3}
      sx={{
        p: 2,
        border: 2,
        borderColor: "primary.main",
        bgcolor: "primary.50",
      }}
    >
      <form onSubmit={handleSubmit}>
        {/* Header */}
        <Box
          sx={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            mb: 2,
          }}
        >
          <Typography variant="h6" fontWeight="semibold" color="text.primary">
            Add New Task
          </Typography>
          <IconButton
            size="small"
            onClick={onCancel}
            sx={{ "&:hover": { color: "error.main" } }}
          >
            <Close fontSize="small" />
          </IconButton>
        </Box>

        {/* Title */}
        <Grid container spacing={1} sx={{ overflow: "hidden" }}>
          <Grid item xs={12} lg={12}>
            {/* <CustomFormLabel>Title</CustomFormLabel> */}
            <CustomTextField
              name="title"
              variant="outlined"
              size="small"
              type="text"
              fullWidth
              placeholder="Enter Title"
              value={values.title}
              // error={errors.title ? true : false}
              // helperText={errors.title}
              onChange={handleChange}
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
        </Grid>

        {/* Actions */}
        <Box sx={{ display: "flex", gap: 1, pt: 1 }}>
          <Button
            type="submit"
            variant="contained"
            size="small"
            sx={{ flex: 1 }}
          >
            Add Task
          </Button>
          {/* <Button
            type="button"
            variant="outlined"
            size="small"
            onClick={onCancel}
          >
            Cancel
          </Button> */}
        </Box>
      </form>
    </Paper>
  );
};

export default AddTaskForm;
