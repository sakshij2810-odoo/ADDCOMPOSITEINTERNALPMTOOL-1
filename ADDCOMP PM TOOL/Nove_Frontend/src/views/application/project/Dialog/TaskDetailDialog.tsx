import React, { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogTitle,
  IconButton,
  Typography,
  Box,
  Grid,
  Tabs,
  Tab,
  TextField,
  Button,
  Avatar,
  Chip,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  Paper,
  Divider,
  List,
  ListItem,
  ListItemAvatar,
  ListItemText,
  ListItemSecondaryAction,
} from "@mui/material";
import {
  Close,
  Edit,
  AttachFile,
  Comment,
  History,
  Assignment,
  Person,
  Label,
  AccountTree,
  Group,
  Schedule,
  CalendarToday,
  MoreVert,
  Send,
  FormatBold,
  FormatItalic,
  FormatUnderlined,
  Code,
  Link,
  Image,
  List as ListIcon,
  FormatListNumbered,
  Category,
} from "@mui/icons-material";
import { ITaskBoardItem } from "../../../redux/taskBoard/taskBoard.types";
import { useDispatchWrapper, useLoggedInUserInfo } from "../../../hooks";
import { IStoreState } from "../../../redux/initialStoreState";
import { useSelector } from "react-redux";
import {
  clearCommentListAsync,
  defaultComment,
  fetchCommentListAsync,
  IComment,
  upsertSingleCommentAsync,
} from "../../../redux/comments";
import moment from "moment";
import { CustomTextField } from "../../../components/formsComponents";
import { useAuth } from "../../../contexts/AuthProvider/AuthProvider";
import { Editor } from "../../../components/Editor/Editor";
import { useFormik } from "formik";
import { formatText } from "../../../helpers/formatText";
import TaskDialogHeader from "../components/TaskDialogHeader";
import { on } from "events";

interface TaskDetailDialogProps {
  open: boolean;
  onClose: () => void;
  task: ITaskBoardItem | null;
  onAdd: (newTask: ITaskBoardItem) => void;
}

interface TabPanelProps {
  children?: React.ReactNode;
  index: number;
  value: number;
}

const getPlainText = (html: string) => {
  const parser = new DOMParser();
  const doc = parser.parseFromString(html, "text/html");
  return doc.body.textContent?.trim() || "";
};

function TabPanel(props: TabPanelProps) {
  const { children, value, index, ...other } = props;

  return (
    <div
      role="tabpanel"
      hidden={value !== index}
      id={`activity-tabpanel-${index}`}
      aria-labelledby={`activity-tab-${index}`}
      {...other}
    >
      {value === index && <Box sx={{ pt: 2 }}>{children}</Box>}
    </div>
  );
}

const TaskDetailDialog: React.FC<TaskDetailDialogProps> = ({
  task,
  open,
  onClose,
  onAdd,
}) => {
  const [activeTab, setActiveTab] = useState(0);
  const {
    data: commentList,
    loading,
    error,
  } = useSelector((storeState: IStoreState) => storeState.comment.allComments);
  const [comments, setComments] = useState<IComment[]>([]);
  const [editingDescription, setEditingDescription] = useState(false);
  const [description, setDescription] = useState(task?.description || "");
  const [editorVisible, setEditorVisible] = React.useState(false);
  const { userInfo, logout } = useAuth();
  const [localTitle, setLocalTitle] = useState(task?.title || "");
  const { first_name, last_name, user_uuid } = useLoggedInUserInfo();
  const dispatch = useDispatchWrapper();

  const handleTabChange = (event: React.SyntheticEvent, newValue: number) => {
    setActiveTab(newValue);
  };

  console.log("Task Detail Dialog", task);

  const {
    values,
    errors,
    handleChange,
    handleSubmit,
    setValues,
    setFieldValue,
  } = useFormik({
    initialValues: {
      ...defaultComment,
    },
    onSubmit: (values) => {
      dispatch(
        upsertSingleCommentAsync(
          {
            ...values,
            record_uuid: (task && task.task_uuid) || "",
            table_name: (task && task.title) || "Task",
            created_by_name: first_name + " " + last_name,
          },
          (isSuccess, newComment) => {
            if (isSuccess && newComment) {
              setValues({ ...defaultComment });
              setComments([newComment, ...comments]);
              setEditorVisible(false);
              //  setFilteredComments([newComment, ...filteredComments]);
            }
          },
        ),
      );
    },
  });

  React.useEffect(() => {
    setLocalTitle(task?.title || ""); // sync on task change
  }, [task]);

  const handleDescriptionSave = () => {
    // Handle description save logic here
    console.log("Description saved:", description);
    setEditingDescription(false);
  };

  const handleCancel = () => {
    // setLocalValue(values.comment_remark || ""); // Reset local value
    setEditorVisible(false);
  };

  React.useEffect(() => {
    if (task) {
      dispatch(fetchCommentListAsync(task.task_uuid));
    }
  }, [task]);

  React.useEffect(() => {
    setComments(commentList);
    // setFilteredComments(commentList);
  }, [commentList]);

  React.useEffect(() => {
    return () => {
      dispatch(clearCommentListAsync());
    };
  }, []);

  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth="xl"
      fullWidth
      PaperProps={{
        sx: {
          height: "90vh",
          maxHeight: "900px",
        },
      }}
    >
      <TaskDialogHeader
        task={task}
        title={localTitle}
        onClose={onClose}
        onTitleChange={(newTitle: string) => {
          setLocalTitle(newTitle); // ✅ instantly update local state
          if (task?.task_uuid) {
            onAdd({ ...task, title: newTitle });
          }
        }}
      />

      <DialogContent sx={{ p: 0, height: "calc(100% - 80px)" }}>
        <Box sx={{ display: "flex", height: "100%" }}>
          {/* Left Panel - Main Content */}
          <Box
            sx={{
              flex: 1,
              borderRight: 1,
              borderColor: "divider",
              maxWidth: "66.666%",
            }}
          >
            <Box sx={{ p: 3, height: "100%", overflow: "auto" }}>
              {/* Description Section */}
              <Box sx={{ mb: 4 }}>
                <Box
                  sx={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    mb: 2,
                  }}
                >
                  <Typography variant="h6">Description</Typography>
                  <IconButton
                    size="small"
                    onClick={() => setEditingDescription(!editingDescription)}
                  >
                    <Edit fontSize="small" />
                  </IconButton>
                </Box>
                {editingDescription ? (
                  <Box>
                    <CustomTextField
                      fullWidth
                      multiline
                      rows={4}
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      placeholder="Add a description..."
                      variant="outlined"
                      sx={{ mb: 1 }}
                    />
                    <Box sx={{ display: "flex", gap: 1 }}>
                      <Button
                        variant="contained"
                        size="small"
                        onClick={handleDescriptionSave}
                      >
                        Save
                      </Button>
                      <Button
                        variant="outlined"
                        size="small"
                        onClick={() => setEditingDescription(false)}
                      >
                        Cancel
                      </Button>
                    </Box>
                  </Box>
                ) : (
                  <Typography
                    variant="body2"
                    color={description ? "text.primary" : "text.secondary"}
                    sx={{
                      minHeight: 60,
                      p: 2,
                      border: 1,
                      borderColor: "divider",
                      borderRadius: 1,
                      cursor: "pointer",
                    }}
                    onClick={() => setEditingDescription(true)}
                  >
                    {description || "Add a description..."}
                  </Typography>
                )}
              </Box>

              {/* Activity Section */}
              <Box>
                <Typography variant="h6" sx={{ mb: 2 }}>
                  Activity
                </Typography>

                <Tabs
                  value={activeTab}
                  onChange={handleTabChange}
                  sx={{ mb: 2 }}
                >
                  <Tab label="All" />
                  <Tab label="Comments" />
                  <Tab label="History" />
                  <Tab label="Work loggg" />
                </Tabs>

                <Box sx={{ mt: 3 }}>
                  <Box
                    sx={{ display: "flex", alignItems: "flex-start", gap: 2 }}
                  >
                    <Avatar
                      sx={{
                        width: 32,
                        height: 32,
                        fontSize: 18,
                        fontWeight: 600,
                        pt: 0.4,
                      }}
                    >
                      {userInfo.name.charAt(0).toUpperCase()}
                    </Avatar>
                    <Box
                      component="form"
                      onSubmit={handleSubmit}
                      sx={{ flex: 1 }}
                    >
                      {!editorVisible ? (
                        <TextField
                          fullWidth
                          multiline
                          rows={3}
                          placeholder="Add a comment..."
                          value={values.comment_remark || ""}
                          onFocus={() => setEditorVisible(true)}
                          variant="outlined"
                          sx={{ mb: 1, transition: "all 0.3s ease" }}
                        />
                      ) : (
                        <>
                          <Box
                            sx={{
                              ".ql-container": {
                                minHeight: 150,
                              },
                              transition: "all 0.3s ease",
                              mb: 1,
                            }}
                          >
                            <Editor
                              content={values.comment_remark || ""}
                              onChange={(val) =>
                                setFieldValue("comment_remark", val)
                              }
                            />
                          </Box>

                          <Box
                            sx={{
                              display: "flex",
                              justifyContent: "flex-start",
                              alignItems: "center",
                              gap: 1,
                            }}
                          >
                            <Button
                              variant="contained"
                              sx={{ minWidth: 120, maxHeight: 36 }}
                              size="small"
                              type="submit"
                              disabled={values.comment_remark.length < 1}
                              startIcon={<Send />}
                            >
                              Save
                            </Button>
                            <Button
                              variant="text"
                              size="small"
                              onClick={handleCancel}
                              // disabled={loading}
                            >
                              Cancel
                            </Button>
                          </Box>
                        </>
                      )}
                    </Box>
                  </Box>
                </Box>

                <TabPanel value={activeTab} index={0}>
                  {/* All Activity */}
                  <List>
                    {comments.map((item, index) => (
                      <ListItem key={index} alignItems="flex-start">
                        <ListItemAvatar>
                          <Avatar
                            sx={{
                              width: 32,
                              height: 32,
                              fontSize: 18,
                              fontWeight: 600,
                              pt: 0.4,
                            }}
                          >
                            {item.created_by_name.charAt(0).toUpperCase()}
                          </Avatar>
                        </ListItemAvatar>
                        <ListItemText
                          primary={item.created_by_name}
                          secondary={
                            <>
                              <Typography variant="body2" color="text.primary">
                                {getPlainText(item.comment_remark)}
                              </Typography>
                              <Typography
                                variant="caption"
                                color="text.secondary"
                              >
                                {moment(item.create_ts).fromNow()}
                              </Typography>
                            </>
                          }
                        />
                      </ListItem>
                    ))}
                  </List>
                </TabPanel>

                <TabPanel value={activeTab} index={1}>
                  {/* Comments */}
                  <List>
                    {comments.map((comment) => (
                      <ListItem
                        key={comment.comment_t_uuid}
                        alignItems="flex-start"
                      >
                        <ListItemAvatar>
                          <Avatar sx={{ width: 32, height: 32 }}>
                            {comment.created_by_name.charAt(0)}
                          </Avatar>
                        </ListItemAvatar>
                        <ListItemText
                          primary={comment.created_by_name}
                          secondary={
                            <>
                              <Typography variant="body2" color="text.primary">
                                {comment.comment_remark}
                              </Typography>
                              <Typography
                                variant="caption"
                                color="text.secondary"
                              >
                                {moment(comment.create_ts).fromNow()}
                              </Typography>
                            </>
                          }
                        />
                      </ListItem>
                    ))}
                  </List>
                </TabPanel>

                <TabPanel value={activeTab} index={2}>
                  {/* History */}
                  {/* <List>
                    {activities.map((activity) => (
                      <ListItem key={activity.id} alignItems="flex-start">
                        <ListItemAvatar>
                          <Avatar sx={{ width: 32, height: 32 }}>
                            {activity.author.charAt(0)}
                          </Avatar>
                        </ListItemAvatar>
                        <ListItemText
                          primary={activity.author}
                          secondary={
                            <>
                              <Typography variant="body2" color="text.primary">
                                {activity.action}
                              </Typography>
                              <Typography
                                variant="caption"
                                color="text.secondary"
                              >
                                {activity.timestamp}
                              </Typography>
                            </>
                          }
                        />
                      </ListItem>
                    ))}
                  </List> */}
                </TabPanel>

                <TabPanel value={activeTab} index={3}>
                  {/* Work log */}
                  <Typography variant="body2" color="text.secondary">
                    No work logged yet.
                  </Typography>
                </TabPanel>

                {/* Comment Input */}
              </Box>
            </Box>
          </Box>

          {/* Right Panel - Details */}
          <Box sx={{ width: "33.333%", minWidth: "300px" }}>
            <Box sx={{ p: 3, height: "100%", overflow: "auto" }}>
              <Typography variant="h6" sx={{ mb: 3 }}>
                Details
              </Typography>

              <Box sx={{ display: "flex", flexDirection: "column", gap: 3 }}>
                {/* Assignee */}
                <Box>
                  <Box
                    sx={{
                      display: "flex",
                      alignItems: "center",
                      gap: 1,
                      mb: 1,
                    }}
                  >
                    <Person fontSize="small" color="action" />
                    <Typography variant="body2" fontWeight="medium">
                      Assignee
                    </Typography>
                  </Box>
                  <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                    <Avatar sx={{ width: 32, height: 32 }}>
                      {(task && task.assignee && task.assignee.length > 0
                        ? task.assignee[0].assignee_name
                        : "") || "U"}
                    </Avatar>
                    <Typography variant="body2">
                      {(task && task.assignee && task.assignee.length > 0
                        ? task.assignee[0].assignee_name
                        : "") || "Unassigned"}
                    </Typography>
                  </Box>
                </Box>

                {/* Labels */}
                {/* <Box>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
                    <Label fontSize="small" color="action" />
                    <Typography variant="body2" fontWeight="medium">
                      Labels
                    </Typography>
                  </Box>
                  <Typography variant="body2" color="text.secondary">
                    {task.labels?.length ? task.labels.join(', ') : 'None'}
                  </Typography>
                </Box> */}

                {/* Parent */}
                {/* <Box>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
                    <AccountTree fontSize="small" color="action" />
                    <Typography variant="body2" fontWeight="medium">
                      Parent
                    </Typography>
                  </Box>
                  <Typography variant="body2" color="text.secondary">
                    {task.parent || 'None'}
                  </Typography>
                </Box> */}

                {/* Team */}
                <Box>
                  <Box
                    sx={{
                      display: "flex",
                      alignItems: "center",
                      gap: 1,
                      mb: 1,
                    }}
                  >
                    <Category fontSize="small" color="action" />
                    <Typography variant="body2" fontWeight="medium">
                      Category
                    </Typography>
                  </Box>
                  <Typography variant="body2" color="text.secondary">
                    {(task && task.category_name) || "None"}
                  </Typography>
                </Box>

                {/* Sprint */}
                {/* <Box>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
                    <Schedule fontSize="small" color="action" />
                    <Typography variant="body2" fontWeight="medium">
                      Sprint
                    </Typography>
                  </Box>
                  <Typography variant="body2" color="primary.main" sx={{ cursor: 'pointer' }}>
                    {task.sprint || 'SCRUM Sprint 3'}
                  </Typography>
                </Box> */}

                {/* Story Points */}
                {/* <Box>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
                    <Assignment fontSize="small" color="action" />
                    <Typography variant="body2" fontWeight="medium">
                      Story point estimate
                    </Typography>
                  </Box>
                  <Typography variant="body2" color="text.secondary">
                    {task.storyPoints || 'None'}
                  </Typography>
                </Box> */}

                {/* Due Date */}
                <Box>
                  <Box
                    sx={{
                      display: "flex",
                      alignItems: "center",
                      gap: 1,
                      mb: 1,
                    }}
                  >
                    <CalendarToday fontSize="small" color="action" />
                    <Typography variant="body2" fontWeight="medium">
                      Due date
                    </Typography>
                  </Box>
                  <Typography variant="body2" color="text.secondary">
                    {(task && task.due_date) || "None"}
                  </Typography>
                </Box>

                <Divider />

                {/* Development Section */}
                <Box>
                  <Typography
                    variant="body2"
                    fontWeight="medium"
                    sx={{ mb: 2 }}
                  >
                    Development
                  </Typography>
                  <Box
                    sx={{ display: "flex", flexDirection: "column", gap: 1 }}
                  >
                    <Button
                      variant="outlined"
                      size="small"
                      fullWidth
                      sx={{ justifyContent: "flex-start" }}
                    >
                      Create branch
                    </Button>
                    <Button
                      variant="outlined"
                      size="small"
                      fullWidth
                      sx={{ justifyContent: "flex-start" }}
                    >
                      Create commit
                    </Button>
                  </Box>
                </Box>
              </Box>
            </Box>
          </Box>
        </Box>
      </DialogContent>
    </Dialog>
  );
};

export default TaskDetailDialog;
