import React, { ComponentType, useState } from 'react';
import {
  Dialog,
  DialogContent,
  IconButton,
  Typography,
  Box,
  Grid,
  TextField,
  Button,
  Stack,
  useTheme,
  SvgIconProps,
  Tabs,
  Tab,
  ToggleButtonGroup,
  SxProps,
  Theme,
  Alert,
  AlertTitle,
  List,
  ListItem,
  ListItemText,
  Snackbar,
  Avatar,
  Paper,
  DialogTitle,
  InputAdornment,
  Tooltip,
  DialogActions,
} from '@mui/material';
import {
  Edit,
  Assignment,
  CalendarToday,
  List as ListIcon,
  Flag,
  PersonOutlineOutlined,
  MoreTime,
  AutorenewOutlined,
  DescriptionOutlined,
  Check,
  Close,
  Pause,
  PlayArrow,
  Share,
  ContentCopy,
  AccountTree,
} from '@mui/icons-material';
import { useDispatchWrapper, useLoggedInUserInfo } from 'src/hooks';
import { IStoreState } from 'src/redux/initialStoreState';
import { useSelector } from 'react-redux';
import { useAuth } from 'src/contexts/AuthProvider/AuthProvider';
import { Editor } from 'src/mui-components/Editor/Editor';
import { useFormik } from 'formik';
// import TaskDialogHeader from "../components/TaskDialogHeader";
import TaskDialogHeader from 'src/views/application/project/components/TaskDialogHeader';
import { error_message, SCHEDULE_STATUS, TASK_STATUS_OPTIONS } from 'src/constants/constants';
import { initialTaksListItem } from 'src/redux/child-reducers/taskList/defaultState';
import { ITaskListItem } from 'src/redux/child-reducers/taskList/taskList.types';
import { upsertTaskListItemAsync } from 'src/redux/child-reducers/taskList/taskListActions';
import { useBillingCompanyContext } from 'src/providers';
import { UserAutoSearchMultiSelectPopover } from 'src/mui-components/AutoCompleteSearches/UserAutoSearchMultiSelectPopover';
import { EditableDatePicker } from 'src/mui-components/EditableDatePicker/EditableDatePicker';
import { PriorityPopover } from 'src/mui-components/Priority/PriorityPopover';
import SubtasksModule from './SubTaskModule';
import { ExpectedTimePopover } from 'src/mui-components/ExpectedTimePopover/ExpectedTimePopover';
import { ProjectAutoSearchPopover } from 'src/mui-components/Popovers/ProjectAutoSearchPopover';
import { StatusBox } from 'src/mui-components/StatusEditor/StatusEditor';
import { TaskCategoryAutoSearchPopover } from 'src/mui-components/Popovers/TaskCategoryAutoSearchPopover';
import { CustomCommentFieldV2 } from '../../Comments/CommentFieldV2';
import { FileUploadV2 } from 'src/mui-components/FileUpload/FileUploadV2';
import { ControlledCustomSelect } from 'src/mui-components/formsComponents';
import TaskFileUpload from './TaskFileUpload';
import { ParentTaskSearchPopover } from 'src/mui-components/Popovers/ParentTaskSearchPopover';
import AssignmentRoundedIcon from '@mui/icons-material/AssignmentRounded';
import CategoryRoundedIcon from '@mui/icons-material/CategoryRounded';
// Using CustomBreadcrumbsProps instead
import type { BreadcrumbsLinkProps } from 'src/components/custom-breadcrumbs/types';
// Old IBreadcrumbProps replaced with BreadcrumbsLinkProps
// import { IBreadcrumbProps } from 'src/layout/fullLayout/breadcrumb/IBreadcrumbProps';
import { TaskDetailContent } from 'src/mui-components/TaskDetailContent';

interface TaskDetailDialogProps {
  task: ITaskListItem;
  onAdd: () => void;
  onClose: () => void;
  setLoading: (loading: boolean) => void;
  type?: 'Task' | 'Subtask';
}

const ManageTaskDialog: React.FC<TaskDetailDialogProps> = (props) => {
  const { task, onAdd, onClose, setLoading, type = 'Task' } = props;

  const isUpdate = task.task_uuid !== '';
  const hasSubtasks = task.is_expanded === 1;

  const {
    data: commentList,
    loading,
    error,
  } = useSelector((storeState: IStoreState) => storeState.comment.allComments);
  const dispatch = useDispatchWrapper();
  const { comapny } = useBillingCompanyContext();
  const { userInfo } = useAuth();

  const [editingDescription, setEditingDescription] = useState(false);
  const [localTitle, setLocalTitle] = useState(task?.title || '');
  const [uploadedFiles, setUploadedFiles] = useState<File[]>([]);

  const [showError, setShowError] = React.useState<any>(null);
  const [editorVisible, setEditorVisible] = React.useState(false);
  const [isCommentExpanded, setIsCommentExpanded] = useState(false);
  const [shareDialogOpen, setShareDialogOpen] = useState(false);
  const [shareLink, setShareLink] = useState('');
  const [linkCopied, setLinkCopied] = useState(false);

  const { values, errors, handleChange, handleSubmit, setValues, setFieldValue } = useFormik({
    initialValues: task
      ? { ...task, upload_file: task?.upload_file || [] }
      : { ...initialTaksListItem, upload_file: [] },
    validate: (values) => {},
    // onSubmit: async (values) => {
    //   const finalValues = {
    //     ...values,
    //     title: editedTitle,
    //     // Ensure upload_file is always an array with proper format
    //     upload_file: (values.upload_file || []).map((file: any) => {
    //       if (file instanceof File) {
    //         // Convert File objects to a format that can be serialized
    //         return {
    //           name: file.name,
    //           size: file.size,
    //           type: file.type,
    //           lastModified: file.lastModified,
    //           // Add any other properties your server expects
    //         };
    //       }
    //       return file;
    //     })
    //   };
    //   const errors: any = {};
    //   if (!values.title) {
    //     errors.title = "Title is required";
    //   }
    //   if (!values.description) {
    //     errors.description = "Description is required";
    //   }
    //   if (!values.type_uuid) {
    //     errors.type_uuid = "Project is required";
    //   }
    //   if (!values.due_date) {
    //     errors.due_date = "Due date is required";
    //   }
    //   return errors;
    // },
    onSubmit: async (values) => {
      if (comapny.customer_uuid && comapny.customer_name) {
        const finalValues = {
          ...values,
          title: editedTitle,
          // Ensure upload_file is always an array with proper format
          upload_file: (values.upload_file || []).map((file: any) => {
            if (file instanceof File) {
              // Convert File objects to a format that can be serialized
              return {
                name: file.name,
                size: file.size,
                type: file.type,
                lastModified: file.lastModified,
                // Add any other properties your server expects
              };
            }
            return file;
          }),
        };

        setLoading(true);
        dispatch(
          upsertTaskListItemAsync(
            {
              ...finalValues,
              type: values.type,
              billing_company_uuid: comapny.customer_uuid,
              billing_company_name: comapny.customer_name,
              // }),
            },
            (isSuccess) => {
              if (isSuccess) {
                onAdd();
              }
              setLoading(false);
            }
          )
        );
      }
    },
  });

  // const BCrumb: IBreadcrumbProps["items"] = [
  //   {
  //     to: "/dashboard",
  //     title: "Dashboard",
  //   },
  //   {
  //     to: "/task-list",
  //     title: "Task list",
  //   },
  //   {
  //     title: values.parent_uuid ? "Sub Task" : "Task",
  //   },
  // ];

  React.useEffect(() => {
    setLocalTitle(task?.title || '');
  }, [task]);

  const handleDescriptionSave = () => {
    setEditingDescription(false);
  };

  const [editMode, setEditMode] = useState(!task?.title);

  const [editedTitle, setEditedTitle] = useState(task?.title || '');
  const [hover, setHover] = useState(false);
  const [tab, setTab] = useState(0);

  const handleBlur = () => {
    if (editedTitle.trim() === '') {
      setEditMode(true);
    } else {
      setEditMode(false);
    }
  };

  const handleKeyDown = (event: React.KeyboardEvent) => {
    if (event.key === 'Enter' && editedTitle.trim() !== '') {
      setEditMode(false);
    }
  };

  // Share functionality
  const handleShareClick = () => {
    if (task?.task_uuid) {
      const baseUrl = window.location.origin;
      const taskUrl = `${baseUrl}/${type === 'Task' ? 'task' : 'subtask'}/${task.task_uuid}`;
      setShareLink(taskUrl);
      setShareDialogOpen(true);
    }
  };

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(shareLink);
      setLinkCopied(true);
      setTimeout(() => setLinkCopied(false), 2000);
    } catch (err) {
      console.error('Failed to copy link: ', err);
    }
  };

  console.log('values', values);

  return (
    <>
      <Dialog
        open={!!task}
        onClose={onClose}
        fullWidth
        maxWidth={false} // removes the built-in breakpoint limit
        PaperProps={{
          sx: {
            width: '95vw', // or any value you want
            maxWidth: '1800px', // absolute max width
            height: '90vh',
            maxHeight: '900px',
            display: 'flex',
            flexDirection: 'column',
          },
        }}
      >
        <form
          onSubmit={handleSubmit}
          style={{ height: '100%', display: 'flex', flexDirection: 'column' }}
        >
          <TaskDialogHeader
            task={values}
            title={localTitle}
            onClose={onClose}
            setFieldValue={setFieldValue}
            onShareClick={handleShareClick}
            onSave={handleSubmit}
            onTitleChange={(newTitle: string) => {
              setLocalTitle(newTitle); // ✅ instantly update local state
              setEditedTitle(newTitle);
              if (values?.task_uuid) {
                setValues({ ...values, title: newTitle });
              }
            }}
            editMode={editMode}
            setEditMode={setEditMode}
            editedTitle={editedTitle}
            setEditedTitle={setEditedTitle}
            hover={hover}
            setHover={setHover}
            handleBlur={handleBlur}
            handleKeyDown={handleKeyDown}
            isUpdate={isUpdate}
          />

          <DialogContent
            sx={{
              p: 4,
              flex: 1,
              height: '100%', // Ensure DialogContent stretches fully
            }}
          >
            <TaskDetailContent
              values={values}
              setValues={setValues}
              setFieldValue={setFieldValue}
              errors={errors}
              isUpdate={isUpdate}
              type={type}
              hasSubtasks={hasSubtasks}
              onShareClick={handleShareClick}
              onDescriptionSave={handleDescriptionSave}
              editingDescription={editingDescription}
              setEditingDescription={setEditingDescription}
              tab={tab}
              setTab={setTab}
              handleShareClick={handleShareClick}
              handleDescriptionSave={handleDescriptionSave}
              editMode={editMode}
              setEditMode={setEditMode}
              editedTitle={editedTitle}
              setEditedTitle={setEditedTitle}
              hover={hover}
              setHover={setHover}
              handleBlur={handleBlur}
              handleKeyDown={handleKeyDown}
              shareDialogOpen={shareDialogOpen}
              setShareDialogOpen={setShareDialogOpen}
              shareLink={shareLink}
              setShareLink={setShareLink}
              linkCopied={linkCopied}
              setLinkCopied={setLinkCopied}
              handleCopyLink={handleCopyLink}
              hideTitleSection={true}
              hideSaveButton={true}
            />
          </DialogContent>
        </form>
      </Dialog>
      {showError && (
        <Snackbar
          open={true}
          autoHideDuration={5000}
          onClose={() => setShowError(null)}
          anchorOrigin={{ vertical: 'top', horizontal: 'center' }}
        >
          <Alert onClose={() => setShowError(null)} severity="error" sx={{ width: '600px' }}>
            <List dense sx={{ p: 0 }}>
              {Object.keys(showError).map((key, index) => {
                const value = showError[key as 'assignee'];
                return (
                  <ListItem key={index} sx={{ py: 0 }}>
                    <ListItemText primary={`${value}`} />
                  </ListItem>
                );
              })}
            </List>
          </Alert>
        </Snackbar>
      )}
    </>
  );
};

export default ManageTaskDialog;

export const ToggleButtonsGroup: React.FC<{
  value: string;
  options: { label: string; value: string; disabled?: boolean }[];
  onChange: (value: string) => void;
  sx?: SxProps<Theme> | undefined;
}> = ({ value, options, sx, onChange }) => {
  return (
    <Stack
      p={1}
      pl={2}
      pr={2}
      direction={'row'}
      spacing={2}
      width={'fit-content'}
      sx={{ border: 1, borderRadius: '5px', borderColor: 'divider', ...sx }}
    >
      {options.map((item, index) => {
        return (
          <ToggleButton
            text={item.label}
            isSelected={item.value === value}
            onClick={() => onChange(item.value)}
            disabled={item.disabled}
          />
        );
      })}
    </Stack>
  );
};

export const ToggleButton: React.FC<{
  text: string;
  isSelected: boolean;
  disabled?: boolean;
  onClick: () => void;
}> = ({ text, isSelected, onClick, disabled = false }) => {
  const theme = useTheme();

  return (
    <Stack
      direction={'row'}
      alignItems={'center'}
      justifyContent={'center'}
      onClick={disabled ? () => {} : onClick}
      sx={
        isSelected
          ? {
              cursor: 'pointer',
              borderRadius: '5px',
              backgroundColor: theme.palette.primary.main,
              p: 0.5,
              pl: 1.5,
              pr: 1.5,
              color: '#fff',
              opacity: disabled ? 0.5 : 1,
            }
          : { cursor: 'pointer', opacity: disabled ? 0.5 : 1 }
      }
    >
      <Typography variant="body1" fontWeight={500} fontSize={'1rem'}>
        {text}
      </Typography>
    </Stack>
  );
};

export const valueBoxStyles = (isActive = false) => ({
  display: 'flex',
  alignItems: 'center',
  gap: 1,
  width: '50%',
  m: 1,
  px: 2,
  py: 1,
  borderRadius: 2,
  backgroundColor: isActive ? '#F0F0F0' : 'transparent',
  transition: 'background-color 0.2s ease',
  '&:hover': { backgroundColor: isActive ? '#F0F0F0' : '#f0f0f0' },
});

export const OptionItem: React.FC<{
  Icon: ComponentType<SvgIconProps>;
  text: string;
}> = ({ Icon, text }) => {
  const theme = useTheme();
  return (
    <>
      <Stack direction={'row'} spacing={1}>
        <Icon sx={{ color: theme.palette.grey[700] }} />
        <Typography variant="body2" fontSize={'1rem'} fontWeight={500}>
          {text}
        </Typography>
      </Stack>
    </>
  );
};
