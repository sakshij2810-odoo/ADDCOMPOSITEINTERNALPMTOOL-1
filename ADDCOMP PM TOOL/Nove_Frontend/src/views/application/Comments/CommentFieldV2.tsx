import {
  Box,
  Typography,
  Button,
  Avatar,
  IconButton,
  Tooltip,
  Popover,
  Badge,
  Paper,
  Stack,
  Chip,
  Divider,
  useTheme,
  useMediaQuery,
} from '@mui/material';
import {
  ArrowForward,
  Edit as EditIcon,
  MoreVert as MoreVertIcon,
  ThumbUp as ThumbUpIcon,
  AddReaction as AddReactionIcon,
  Reply as ReplyIcon,
} from '@mui/icons-material';
import React, { useState } from 'react';

import { ICommentField } from './CommentField.types';
import { useFormik } from 'formik';
import { object, string } from 'yup';

import moment from 'moment';

import { useSelector } from 'react-redux';
import { useDispatchWrapper, useLoggedInUserInfo } from 'src/hooks';
import {
  clearCommentListAsync,
  defaultComment,
  fetchCommentListAsync,
  IComment,
  ILoadState,
  IStoreState,
  upsertSingleCommentAsync,
} from 'src/redux';
import { PageLoader } from 'src/mui-components/PageLoader/PageLoader';
import { error_message } from 'src/constants/constants';
import { sortCommentsByDate } from 'src/helpers/sortUtils';
import { EditorV2 } from 'src/components/EditorV2/EditorV2';

// Emoji data for reactions
const EMOJI_REACTIONS = [
  { emoji: '👍', name: 'thumbs_up', label: 'Thumbs up' },
  { emoji: '👏', name: 'clap', label: 'Clap' },
  { emoji: '🔥', name: 'fire', label: 'Fire' },
  { emoji: '❤️', name: 'heart', label: 'Heart' },
  { emoji: '😟', name: 'worried', label: 'Worried' },
  { emoji: '😞', name: 'disappointed', label: 'Disappointed' },
  { emoji: '😊', name: 'smile', label: 'Smile' },
  { emoji: '😂', name: 'joy', label: 'Joy' },
  { emoji: '🎉', name: 'party', label: 'Party' },
  { emoji: '🚀', name: 'rocket', label: 'Rocket' },
];

// Quick action buttons data
const QUICK_ACTIONS = [
  { emoji: '🎉', text: 'Looks good!', action: '🎉 Looks good!' },
  { emoji: '👋', text: 'Need help?', action: '👋 Need help?' },
  { emoji: '⛔', text: 'This is blocked', action: '⛔ This is blocked' },
  { emoji: '🔍', text: 'Can you clarify', action: '🔍 Can you clarify' },
  { emoji: '✅', text: 'This is on track', action: '✅ This is on track' },
];

interface ICommentReaction {
  emoji: string;
  name: string;
  count: number;
  users: string[];
}

export const CustomCommentFieldV2: React.FC<ICommentField & { onCancel?: () => void }> = ({
  moduleUUID,
  moduleName,
  onCancel,
}) => {
  const dispatch = useDispatchWrapper();
  const { first_name, last_name, user_uuid } = useLoggedInUserInfo();
  const [isExpanded, setIsExpanded] = useState(false);
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));
  const {
    data: commentList,
    loading,
    error,
  } = useSelector((storeState: IStoreState) => storeState.comments.allComments);

  const [comments, setComments] = useState<IComment[]>([]);
  const [filteredComments, setFilteredComments] = useState<IComment[]>([]);
  const [editingCommentId, setEditingCommentId] = useState<string | null>(null);
  const [editContent, setEditContent] = useState<string>('');
  const [emojiPickerAnchor, setEmojiPickerAnchor] = useState<HTMLElement | null>(null);
  const [activeCommentId, setActiveCommentId] = useState<string | null>(null);
  const [commentReactions, setCommentReactions] = useState<Record<string, ICommentReaction[]>>({});

  const { values, errors, handleChange, handleSubmit, setValues } = useFormik({
    initialValues: {
      ...defaultComment,
    },
    validateOnChange: false,
    validationSchema: object({
      comment_remark: string().required(error_message.required),
    }),
    onSubmit: (values) => {
      dispatch(
        upsertSingleCommentAsync(
          {
            ...values,
            record_uuid: moduleUUID,
            table_name: moduleName,
            created_by_name: first_name + ' ' + last_name,
          },
          (isSuccess, newComment) => {
            if (isSuccess && newComment) {
              setValues({ ...defaultComment });
              const updatedComments = sortCommentsByDate([newComment, ...comments]);
              const updatedFilteredComments = sortCommentsByDate([newComment, ...filteredComments]);

              setComments(updatedComments);
              setFilteredComments(updatedFilteredComments);
            }
          }
        )
      );
    },
  });

  console.log('values  V2...', values);
  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    e.stopPropagation();

    // Strip HTML tags from comment_remark to get only plain text
    const plainTextComment = values.comment_remark.replace(/<[^>]*>/g, '');

    dispatch(
      upsertSingleCommentAsync(
        {
          ...values,
          comment_remark: plainTextComment,
          record_uuid: moduleUUID,
          table_name: moduleName,
          created_by_name: first_name + ' ' + last_name,
        },
        (isSuccess, newComment) => {
          if (isSuccess && newComment) {
            setValues({ ...defaultComment });
            const updatedComments = sortCommentsByDate([newComment, ...comments]);
            const updatedFilteredComments = sortCommentsByDate([newComment, ...filteredComments]);

            setComments(updatedComments);
            setFilteredComments(updatedFilteredComments);
          }
        }
      )
    );
  };

  const handleQuickAction = (action: string) => {
    setValues({
      ...values,
      comment_remark: action,
    });
  };

  const handleEditComment = (comment: IComment) => {
    setEditingCommentId(comment.comment_t_uuid || '');
    // Convert plain text back to HTML format for editing
    const htmlContent = `<p>${comment.comment_remark}</p>`;
    setEditContent(htmlContent);
  };

  const handleSaveEdit = (commentId: string) => {
    const commentToUpdate = comments.find((c) => c.comment_t_uuid === commentId);
    if (!commentToUpdate) return;

    // Clean HTML content: remove only paragraph wrapper tags but preserve formatting
    let cleanEditContent = editContent;

    // Remove only <p> and </p> tags, preserve other formatting tags
    cleanEditContent = cleanEditContent.replace(/<\/?p>/g, '');

    // Remove any leading/trailing whitespace
    cleanEditContent = cleanEditContent.trim();

    dispatch(
      upsertSingleCommentAsync(
        {
          ...commentToUpdate,
          comment_remark: cleanEditContent,
        },
        (isSuccess: boolean) => {
          if (isSuccess) {
            const updatedComments = comments.map((comment) =>
              comment.comment_t_uuid === commentId
                ? { ...comment, comment_remark: cleanEditContent }
                : comment
            );
            setComments(updatedComments);
            setFilteredComments(updatedComments);
            setEditingCommentId(null);
            setEditContent('');
          }
        }
      )
    );
  };

  const handleCancelEdit = () => {
    setEditingCommentId(null);
    setEditContent('');
  };

  const handleEmojiPickerOpen = (event: React.MouseEvent<HTMLElement>, commentId: string) => {
    setEmojiPickerAnchor(event.currentTarget);
    setActiveCommentId(commentId);
  };

  const handleEmojiPickerClose = () => {
    setEmojiPickerAnchor(null);
    setActiveCommentId(null);
  };

  const handleEmojiReaction = (emoji: string, emojiName: string) => {
    if (!activeCommentId) return;

    const currentReactions = commentReactions[activeCommentId] || [];
    const existingReaction = currentReactions.find((r) => r.name === emojiName);
    const currentUser = first_name + ' ' + last_name;

    let updatedReactions;
    if (existingReaction) {
      // Toggle reaction - remove if user already reacted, add if not
      if (existingReaction.users.includes(currentUser)) {
        updatedReactions = currentReactions
          .map((r) =>
            r.name === emojiName
              ? {
                  ...r,
                  count: Math.max(0, r.count - 1),
                  users: r.users.filter((u) => u !== currentUser),
                }
              : r
          )
          .filter((r) => r.count > 0);
      } else {
        updatedReactions = currentReactions.map((r) =>
          r.name === emojiName
            ? {
                ...r,
                count: r.count + 1,
                users: [...r.users, currentUser],
              }
            : r
        );
      }
    } else {
      // Add new reaction
      updatedReactions = [
        ...currentReactions,
        {
          emoji,
          name: emojiName,
          count: 1,
          users: [currentUser],
        },
      ];
    }

    setCommentReactions({
      ...commentReactions,
      [activeCommentId]: updatedReactions,
    });

    handleEmojiPickerClose();
  };

  const handleThumbsUp = (commentId: string) => {
    const currentReactions = commentReactions[commentId] || [];
    const existingReaction = currentReactions.find((r) => r.name === 'thumbs_up');
    const currentUser = first_name + ' ' + last_name;

    let updatedReactions;
    if (existingReaction) {
      // Toggle thumbs up
      if (existingReaction.users.includes(currentUser)) {
        updatedReactions = currentReactions
          .map((r) =>
            r.name === 'thumbs_up'
              ? {
                  ...r,
                  count: Math.max(0, r.count - 1),
                  users: r.users.filter((u) => u !== currentUser),
                }
              : r
          )
          .filter((r) => r.count > 0);
      } else {
        updatedReactions = currentReactions.map((r) =>
          r.name === 'thumbs_up'
            ? {
                ...r,
                count: r.count + 1,
                users: [...r.users, currentUser],
              }
            : r
        );
      }
    } else {
      // Add new thumbs up
      updatedReactions = [
        ...currentReactions,
        {
          emoji: '👍',
          name: 'thumbs_up',
          count: 1,
          users: [currentUser],
        },
      ];
    }

    setCommentReactions({
      ...commentReactions,
      [commentId]: updatedReactions,
    });
  };

  React.useEffect(() => {
    if (moduleUUID) {
      dispatch(fetchCommentListAsync(moduleUUID));
    }
  }, []);

  React.useEffect(() => {
    setComments(commentList);
    setFilteredComments(commentList);
  }, [commentList]);

  React.useEffect(() => {
    return () => {
      dispatch(clearCommentListAsync());
    };
  }, []);

  React.useEffect(() => {
    const sortedComments = sortCommentsByDate(commentList);
    setComments(sortedComments);
    setFilteredComments(sortedComments);
  }, [commentList]);

  const getUserInitials = (name: string) => {
    return name
      .split(' ')
      .map((n) => n.charAt(0))
      .join('')
      .toUpperCase()
      .slice(0, 2);
  };

  const getUserAvatarColor = (name: string) => {
    const colors = [
      '#1976d2',
      '#388e3c',
      '#f57c00',
      '#d32f2f',
      '#7b1fa2',
      '#303f9f',
      '#ff6f00',
      '#c2185b',
      '#009688',
      '#795548',
    ];
    const index = name.charCodeAt(0) % colors.length;
    return colors[index];
  };

  const getReactionCount = (commentId: string, emojiName: string) => {
    const reactions = commentReactions[commentId] || [];
    const reaction = reactions.find((r) => r.name === emojiName);
    return reaction ? reaction.count : 0;
  };

  const hasUserReacted = (commentId: string, emojiName: string) => {
    const reactions = commentReactions[commentId] || [];
    const reaction = reactions.find((r) => r.name === emojiName);
    const currentUser = first_name + ' ' + last_name;
    return reaction ? reaction.users.includes(currentUser) : false;
  };

  return (
    <PageLoader loading={loading === ILoadState.pending} error={error ? { message: error } : null}>
      <Box
        sx={{
          maxWidth: '100%',
          p: { xs: 1, md: 2 },
          backgroundColor: 'background.paper',
          borderRadius: { xs: 0, md: 2 },
          minHeight: '100%',
        }}
      >
        {/* Comment Input Area */}
        <Paper
          elevation={0}
          sx={{
            mb: 3,
            border: 1,
            borderColor: 'divider',
            borderRadius: 2,
            overflow: 'hidden',
            backgroundColor: 'background.paper',
          }}
        >
          {!isExpanded ? (
            // Collapsed view - Modern design
            <Box
              onClick={() => setIsExpanded(true)}
              sx={{
                display: 'flex',
                alignItems: 'center',
                gap: { xs: 1.5, md: 2 },
                p: { xs: 1.5, md: 2 },
                cursor: 'pointer',
                transition: 'all 0.2s ease',
                '&:hover': {
                  backgroundColor: 'action.hover',
                  borderColor: 'primary.main',
                },
              }}
            >
              <Avatar
                sx={{
                  bgcolor: getUserAvatarColor(first_name + ' ' + last_name),
                  width: { xs: 36, md: 40 },
                  height: { xs: 36, md: 40 },
                  fontSize: { xs: '14px', md: '16px' },
                  fontWeight: 600,
                }}
              >
                {getUserInitials(first_name + ' ' + last_name)}
              </Avatar>
              <Typography
                sx={{
                  color: 'text.secondary',
                  fontSize: { xs: '0.875rem', md: '1rem' },
                  flex: 1,
                }}
              >
                Add a comment...
              </Typography>
              <IconButton size="small" sx={{ color: 'text.secondary' }}>
                <ArrowForward fontSize="small" />
              </IconButton>
            </Box>
          ) : (
            // Expanded editor - Modern design
            <Box>
              {/* Header */}
              <Box
                sx={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: { xs: 1.5, md: 2 },
                  p: { xs: 1.5, md: 2 },
                  borderBottom: 1,
                  borderColor: 'divider',
                  backgroundColor: 'grey.50',
                }}
              >
                <Avatar
                  sx={{
                    bgcolor: getUserAvatarColor(first_name + ' ' + last_name),
                    width: { xs: 36, md: 40 },
                    height: { xs: 36, md: 40 },
                    fontSize: { xs: '14px', md: '16px' },
                    fontWeight: 600,
                  }}
                >
                  {getUserInitials(first_name + ' ' + last_name)}
                </Avatar>
                <Typography
                  variant="subtitle2"
                  sx={{
                    fontWeight: 600,
                    color: 'text.primary',
                    fontSize: { xs: '0.875rem', md: '1rem' },
                  }}
                >
                  {first_name} {last_name}
                </Typography>
              </Box>

              {/* Editor */}
              <Box sx={{ p: { xs: 1, md: 2 } }}>
                <Box
                  sx={{
                    '& .ql-container': {
                      minHeight: { xs: 120, md: 150 },
                      fontSize: { xs: '14px', md: '16px' },
                    },
                    '& .ql-editor': {
                      fontSize: { xs: '14px', md: '16px' },
                      padding: { xs: '8px', md: '12px' },
                    },
                    transition: 'all 0.3s ease',
                    border: 1,
                    borderColor: 'divider',
                    borderRadius: 1,
                    overflow: 'hidden',
                  }}
                >
                  <EditorV2
                    content={values.comment_remark || ''}
                    onChange={(content) => setValues({ ...values, comment_remark: content })}
                  />
                </Box>
              </Box>

              {/* Quick Actions */}
              <Box
                sx={{
                  px: { xs: 1, md: 2 },
                  pb: { xs: 1, md: 1.5 },
                }}
              >
                <Typography
                  variant="caption"
                  sx={{
                    color: 'text.secondary',
                    fontSize: '0.75rem',
                    mb: 1,
                    display: 'block',
                  }}
                >
                  Quick actions
                </Typography>
                <Stack
                  direction="row"
                  spacing={1}
                  sx={{
                    flexWrap: 'wrap',
                    gap: { xs: 0.5, md: 1 },
                  }}
                >
                  {QUICK_ACTIONS.map((action) => (
                    <Chip
                      key={action.emoji}
                      label={`${action.emoji} ${action.text}`}
                      size="small"
                      variant="outlined"
                      onClick={() => handleQuickAction(action.action)}
                      sx={{
                        fontSize: { xs: '0.75rem', md: '0.8rem' },
                        height: { xs: 24, md: 28 },
                        '& .MuiChip-label': {
                          px: { xs: 1, md: 1.5 },
                        },
                        borderColor: 'divider',
                        '&:hover': {
                          borderColor: 'primary.main',
                          backgroundColor: 'primary.50',
                        },
                      }}
                    />
                  ))}
                </Stack>
              </Box>

              {/* Actions */}
              <Box
                sx={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  p: { xs: 1.5, md: 2 },
                  borderTop: 1,
                  borderColor: 'divider',
                  backgroundColor: 'grey.50',
                  gap: 1,
                }}
              >
                <Button
                  variant="text"
                  size="small"
                  onClick={() => {
                    setIsExpanded(false);
                    onCancel?.();
                  }}
                  sx={{
                    textTransform: 'none',
                    color: 'text.secondary',
                    fontSize: { xs: '0.8rem', md: '0.875rem' },
                    px: { xs: 1, md: 2 },
                  }}
                >
                  Cancel
                </Button>
                <Button
                  variant="contained"
                  size="small"
                  onClick={handleFormSubmit}
                  disabled={!values.comment_remark.trim()}
                  sx={{
                    minWidth: { xs: 60, md: 80 },
                    height: { xs: 28, md: 32 },
                    textTransform: 'none',
                    fontSize: { xs: '0.8rem', md: '0.875rem' },
                    fontWeight: 600,
                    px: { xs: 1.5, md: 2 },
                  }}
                >
                  Comment
                </Button>
              </Box>
            </Box>
          )}
        </Paper>

        {/* Existing Comments */}
        <Box sx={{ mt: 3 }}>
          {filteredComments.length === 0 ? (
            <Paper
              elevation={0}
              sx={{
                p: 4,
                textAlign: 'center',
                border: 1,
                borderColor: 'divider',
                borderRadius: 2,
                backgroundColor: 'grey.50',
              }}
            >
              <Typography
                variant="body2"
                color="text.secondary"
                sx={{ fontSize: { xs: '0.875rem', md: '1rem' } }}
              >
                No comments yet. Be the first to comment!
              </Typography>
            </Paper>
          ) : (
            <Stack spacing={2}>
              {filteredComments.map((comment, idx) => (
                <Paper
                  key={comment.comment_t_uuid || idx}
                  elevation={0}
                  sx={{
                    border: 1,
                    borderColor: 'divider',
                    borderRadius: 2,
                    overflow: 'hidden',
                    backgroundColor: 'background.paper',
                    transition: 'all 0.2s ease',
                    '&:hover': {
                      borderColor: 'primary.main',
                      boxShadow: '0 2px 8px rgba(25, 118, 210, 0.1)',
                    },
                  }}
                >
                  {/* Comment Header */}
                  <Box
                    sx={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: { xs: 1.5, md: 2 },
                      p: { xs: 1.5, md: 2 },
                      borderBottom: 1,
                      borderColor: 'divider',
                      backgroundColor: 'grey.50',
                    }}
                  >
                    <Avatar
                      sx={{
                        bgcolor: getUserAvatarColor(comment.created_by_name || 'U'),
                        width: { xs: 36, md: 40 },
                        height: { xs: 36, md: 40 },
                        fontSize: { xs: '14px', md: '16px' },
                        fontWeight: 600,
                        flexShrink: 0,
                      }}
                    >
                      {getUserInitials(comment.created_by_name || 'User')}
                    </Avatar>
                    <Box sx={{ flex: 1, minWidth: 0 }}>
                      <Typography
                        variant="subtitle2"
                        sx={{
                          fontWeight: 600,
                          color: 'text.primary',
                          fontSize: { xs: '0.875rem', md: '1rem' },
                          mb: 0.5,
                        }}
                      >
                        {comment.created_by_name}
                      </Typography>
                      <Typography
                        variant="caption"
                        sx={{
                          color: 'text.secondary',
                          fontSize: { xs: '0.75rem', md: '0.8rem' },
                        }}
                      >
                        {moment(comment.create_ts).fromNow()}
                        {comment.modified_by_name &&
                          comment.modified_by_name !== comment.created_by_name &&
                          ' (edited)'}
                      </Typography>
                    </Box>
                  </Box>

                  {/* Comment Content */}
                  <Box sx={{ p: { xs: 1.5, md: 2 } }}>
                    {editingCommentId === comment.comment_t_uuid ? (
                      <Box>
                        <Box
                          sx={{
                            '& .ql-container': {
                              minHeight: { xs: 120, md: 150 },
                              fontSize: { xs: '14px', md: '16px' },
                            },
                            '& .ql-editor': {
                              fontSize: { xs: '14px', md: '16px' },
                              padding: { xs: '8px', md: '12px' },
                            },
                            transition: 'all 0.3s ease',
                            border: 1,
                            borderColor: 'divider',
                            borderRadius: 1,
                            overflow: 'hidden',
                            mb: 2,
                          }}
                        >
                          <EditorV2
                            content={editContent || ''}
                            onChange={(content) => setEditContent(content)}
                          />
                        </Box>
                        <Stack direction="row" spacing={1} sx={{ justifyContent: 'flex-end' }}>
                          <Button
                            variant="text"
                            size="small"
                            onClick={handleCancelEdit}
                            sx={{
                              textTransform: 'none',
                              fontSize: { xs: '0.8rem', md: '0.875rem' },
                              color: 'text.secondary',
                              px: { xs: 1, md: 2 },
                            }}
                          >
                            Cancel
                          </Button>
                          <Button
                            variant="contained"
                            size="small"
                            onClick={() => handleSaveEdit(comment.comment_t_uuid || '')}
                            sx={{
                              textTransform: 'none',
                              fontSize: { xs: '0.8rem', md: '0.875rem' },
                              fontWeight: 600,
                              px: { xs: 1.5, md: 2 },
                            }}
                          >
                            Save
                          </Button>
                        </Stack>
                      </Box>
                    ) : (
                      <Box
                        sx={{
                          color: 'text.primary',
                          fontSize: { xs: '0.875rem', md: '1rem' },
                          lineHeight: 1.6,
                          mb: 2,
                          '& ul, & ol': {
                            margin: '8px 0',
                            paddingLeft: '20px',
                          },
                          '& li': {
                            margin: '4px 0',
                          },
                          '& strong, & b': {
                            fontWeight: 'bold',
                          },
                          '& em, & i': {
                            fontStyle: 'italic',
                          },
                          '& u': {
                            textDecoration: 'underline',
                          },
                          '& p': {
                            margin: '8px 0',
                            '&:first-of-type': { marginTop: 0 },
                            '&:last-of-type': { marginBottom: 0 },
                          },
                        }}
                        dangerouslySetInnerHTML={{
                          __html: comment.comment_remark,
                        }}
                      />
                    )}

                    {/* Emoji Reactions - Hidden until backend functionality is ready */}
                    {/* {commentReactions[comment.comment_t_uuid || ""] &&
                      commentReactions[comment.comment_t_uuid || ""].length > 0 && (
                        <Box sx={{ mb: 2 }}>
                          <Stack 
                            direction="row" 
                            spacing={1}
                            sx={{ flexWrap: "wrap", gap: 0.5 }}
                          >
                            {commentReactions[comment.comment_t_uuid || ""].map(
                              (reaction, index) => (
                                <Chip
                                  key={index}
                                  label={`${reaction.emoji} ${reaction.count}`}
                                  size="small"
                                  variant="outlined"
                                  sx={{
                                    fontSize: { xs: "0.75rem", md: "0.8rem" },
                                    height: { xs: 24, md: 28 },
                                    borderColor: "divider",
                                    backgroundColor: "grey.50",
                                    "&:hover": {
                                      backgroundColor: "grey.100",
                                    },
                                  }}
                                />
                              ),
                            )}
                          </Stack>
                        </Box>
                      )} */}

                    {/* Comment Actions */}
                    <Box
                      sx={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: { xs: 0.5, md: 1 },
                        flexWrap: 'wrap',
                      }}
                    >
                      {/* Reply button - Hidden until backend functionality is ready */}
                      {/* <Tooltip title="Reply">
                        <IconButton
                          size="small"
                          sx={{ 
                            color: "text.secondary",
                            p: { xs: 0.5, md: 1 },
                            "&:hover": { color: "primary.main" },
                          }}
                        >
                          <ReplyIcon fontSize="small" />
                        </IconButton>
                      </Tooltip> */}

                      {/* Thumbs up button - Hidden until backend functionality is ready */}
                      {/* <Tooltip title="Like">
                        <IconButton
                          size="small"
                          sx={{
                            color: hasUserReacted(
                              comment.comment_t_uuid || "",
                              "thumbs_up",
                            )
                              ? "primary.main"
                              : "text.secondary",
                            p: { xs: 0.5, md: 1 },
                            "&:hover": {
                              color: "primary.main",
                            },
                          }}
                          onClick={() =>
                            handleThumbsUp(comment.comment_t_uuid || "")
                          }
                        >
                          <Badge
                            badgeContent={getReactionCount(
                              comment.comment_t_uuid || "",
                              "thumbs_up",
                            )}
                            color="primary"
                            sx={{
                              "& .MuiBadge-badge": {
                                fontSize: { xs: "0.7rem", md: "0.75rem" },
                                height: { xs: 16, md: 18 },
                                minWidth: { xs: 16, md: 18 },
                              },
                            }}
                          >
                            <ThumbUpIcon fontSize="small" />
                          </Badge>
                        </IconButton>
                      </Tooltip> */}

                      {/* Emoji reaction button - Hidden until backend functionality is ready */}
                      {/* <Tooltip title="Add reaction">
                        <IconButton
                          size="small"
                          sx={{ 
                            color: "text.secondary",
                            p: { xs: 0.5, md: 1 },
                            "&:hover": { color: "primary.main" },
                          }}
                          onClick={(e) =>
                            handleEmojiPickerOpen(e, comment.comment_t_uuid || "")
                          }
                        >
                          <AddReactionIcon fontSize="small" />
                        </IconButton>
                      </Tooltip> */}

                      <Tooltip title="Edit">
                        <IconButton
                          size="small"
                          sx={{
                            color: 'text.secondary',
                            p: { xs: 0.5, md: 1 },
                            '&:hover': { color: 'primary.main' },
                          }}
                          onClick={() => handleEditComment(comment)}
                        >
                          <EditIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>
                      <Tooltip title="More options">
                        <IconButton
                          size="small"
                          sx={{
                            color: 'text.secondary',
                            p: { xs: 0.5, md: 1 },
                            '&:hover': { color: 'primary.main' },
                          }}
                        >
                          <MoreVertIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>
                    </Box>
                  </Box>
                </Paper>
              ))}
            </Stack>
          )}
        </Box>

        {/* Emoji Picker Popover - Hidden until backend functionality is ready */}
        {/* <Popover
          open={Boolean(emojiPickerAnchor)}
          anchorEl={emojiPickerAnchor}
          onClose={handleEmojiPickerClose}
          anchorOrigin={{
            vertical: "top",
            horizontal: "left",
          }}
          transformOrigin={{
            vertical: "bottom",
            horizontal: "left",
          }}
          PaperProps={{
            sx: {
              width: { xs: 280, md: 320 },
              maxHeight: 400,
              p: 2,
              borderRadius: 2,
              boxShadow: "0 4px 20px rgba(0, 0, 0, 0.15)",
            },
          }}
        >
          <Box>
            <Typography
              variant="subtitle2"
              sx={{ 
                mb: 2, 
                fontWeight: 600,
                fontSize: { xs: "0.875rem", md: "1rem" },
                color: "text.primary",
              }}
            >
              Add reaction
            </Typography>
            <Box
              sx={{
                display: "grid",
                gridTemplateColumns: { xs: "repeat(6, 1fr)", md: "repeat(8, 1fr)" },
                gap: { xs: 0.5, md: 1 },
              }}
            >
              {EMOJI_REACTIONS.map((emojiData) => (
                <Tooltip key={emojiData.name} title={emojiData.label}>
                  <Box
                    sx={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      width: { xs: 28, md: 32 },
                      height: { xs: 28, md: 32 },
                      fontSize: { xs: "18px", md: "20px" },
                      cursor: "pointer",
                      borderRadius: 1,
                      transition: "all 0.2s ease",
                      "&:hover": {
                        backgroundColor: "primary.50",
                        transform: "scale(1.1)",
                      },
                    }}
                    onClick={() =>
                      handleEmojiReaction(emojiData.emoji, emojiData.name)
                    }
                  >
                    {emojiData.emoji}
                  </Box>
                </Tooltip>
              ))}
            </Box>
          </Box>
        </Popover> */}
      </Box>
    </PageLoader>
  );
};
