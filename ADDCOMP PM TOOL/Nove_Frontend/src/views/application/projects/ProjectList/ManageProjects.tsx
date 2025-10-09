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
  AppBar,
  Toolbar,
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
import { useDispatchWrapper } from 'src/hooks';
import { IStoreState } from 'src/redux';
import { useSelector } from 'react-redux';
import { useAuthContext as useAuth } from 'src/auth/hooks';
import { useFormik } from 'formik';
import { initialTaksListItem } from 'src/redux/child-reducers/taskList/defaultState';
import { ITaskListItem } from 'src/redux/child-reducers/taskList/taskList.types';
import { upsertTaskListItemAsync } from 'src/redux/child-reducers/taskList/taskListActions';
import { useBillingCompanyContext } from 'src/providers';
import { PageContainer } from 'src/components/container/PageContainer';



export const ManageProjects: React.FC = () => {


  const isUpdate = task.task_uuid !== '';
  const hasSubtasks = task.is_expanded === 1;


  const {
    data: commentList,
    loading,
    error,
  } = useSelector((storeState: IStoreState) => storeState.projects.);
  
  const {
    data: commentList,
    loading,
    error,
  } = useSelector((storeState: IStoreState) => storeState.comments.allComments);
  const dispatch = useDispatchWrapper();
  const { company } = useBillingCompanyContext();
  const { user } = useAuth();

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
      if (company.customer_uuid && company.company_name) {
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
              billing_company_uuid: company.customer_uuid,
              billing_company_name: company.company_name || '',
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
    if (task?.task_uuid && task.task_uuid !== '') {
      // For existing tasks, generate the actual task URL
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
      <PageContainer title={isUpdate ? 'Edit Project' : 'Create Project'} description="">
        <form
          onSubmit={handleSubmit}
          style={{ height: '100%', display: 'flex', flexDirection: 'column' }}
        >
          <DialogTitle>
            <Stack direction="row" justifyContent="space-between" alignItems="center">
              <Typography variant="h6">{isUpdate ? 'Edit Project' : 'Create Project'}</Typography>
              <IconButton onClick={onClose}>
                <Close />
              </IconButton>
            </Stack>
          </DialogTitle>
          <form
            onSubmit={handleSubmit}
            style={{ height: '100%', display: 'flex', flexDirection: 'column' }}
          >
            {/* Mobile Sticky Footer */}
            <Box
              sx={{
                display: { xs: 'block', md: 'none' },
                position: 'fixed',
                bottom: 0,
                left: 0,
                right: 0,
                zIndex: 1300,
                backgroundColor: 'background.paper',
                borderTop: 1,
                borderColor: 'divider',
                boxShadow: '0 -2px 8px rgba(0, 0, 0, 0.1)',
              }}
            >
              <Toolbar
                sx={{
                  minHeight: '64px !important',
                  px: 2,
                  justifyContent: isUpdate ? 'space-between' : 'center',
                  gap: 2,
                }}
              >
                {/* Share button - only show for update mode */}
                {isUpdate && (
                  <Button
                    variant="outlined"
                    startIcon={<Share />}
                    onClick={handleShareClick}
                    sx={{
                      flex: 1,
                      maxWidth: '120px',
                      fontSize: '0.875rem',
                    }}
                  >
                    Share
                  </Button>
                )}
                <Button
                  variant="contained"
                  onClick={() => handleSubmit()}
                  sx={{
                    flex: 1,
                    maxWidth: isUpdate ? '120px' : '200px',
                    fontSize: '0.875rem',
                    fontWeight: 600,
                  }}
                >
                  {isUpdate ? 'Update' : 'Create'}
                </Button>
              </Toolbar>
            </Box>
          </form>
        </form>
      </PageContainer>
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
