import React, { useState } from 'react';
import {
  Box,
  DialogTitle,
  IconButton,
  Typography,
  Chip,
  TextField,
  Tooltip,
  Button,
  useTheme,
} from '@mui/material';
import { Assignment, Close, Share } from '@mui/icons-material';

import { useDispatch } from 'react-redux';
import { showMessage } from 'src/redux';

const TaskDialogHeader = ({
  task,
  title,
  onClose,
  onTitleChange,
  setFieldValue,
  onShareClick,
  onSave,
  BCrumb,
  editMode,
  setEditMode,
  editedTitle,
  setEditedTitle,
  hover,
  setHover,
  handleBlur,
  handleKeyDown,
  isUpdate,
}: any) => {
  const theme = useTheme();
  const dispatch = useDispatch();
  console.log('BCrumb', BCrumb);

  const handleTitleSave = () => {
    if (editedTitle.trim() && editedTitle !== task.title) {
      onTitleChange(editedTitle.trim());
    }
    setEditMode(false);
  };

  const handleCopyTitle = async () => {
    try {
      const titleToCopy = editedTitle || 'Enter your Task Title';
      await navigator.clipboard.writeText(titleToCopy);
      dispatch(
        showMessage({
          type: 'success',
          message: 'Your title is copied!',
          displayAs: 'snackbar',
        })
      );
    } catch (err) {
      console.error('Failed to copy title:', err);
      dispatch(
        showMessage({
          type: 'error',
          message: 'Failed to copy title',
          displayAs: 'snackbar',
        })
      );
    }
  };

  return (
    <DialogTitle
      sx={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        pb: { xs: 0.5, md: 1 },
        gap: { xs: 1, md: 2 },
        borderBottom: 1,
        borderColor: 'divider',
        px: { xs: 2, md: 3 },
        py: { xs: 1, md: 2 },
        flexDirection: 'row',
      }}
    >
      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          width: '100%',
          justifyContent: 'space-between',
          gap: { xs: 1, md: 2 },
          flexDirection: 'row',
        }}
      >
        {/* Left side - Title Section with Assignment icon */}
        <Box
          sx={{
            display: 'flex',
            alignItems: 'center',
            gap: { xs: 1, md: 2 },
            flex: 1,
            minWidth: 0, // Allow text to wrap
          }}
        >
          <Tooltip title="Copy Title">
            <IconButton
              onClick={handleCopyTitle}
              sx={{
                p: 0.5,
                '&:hover': {
                  backgroundColor: 'action.hover',
                  borderRadius: 1,
                },
              }}
            >
              <Assignment sx={{ color: 'primary.main' }} />
            </IconButton>
          </Tooltip>
          <Box
            onMouseEnter={() => setHover?.(true)}
            onMouseLeave={() => setHover?.(false)}
            width="100%"
            sx={{
              pb: 0.1,
              borderBottom:
                !editMode && hover
                  ? (theme: any) => `2px solid ${theme.palette.primary.main}`
                  : '2px solid transparent',
              minWidth: 0, // Allow text to wrap
            }}
          >
            {editMode ? (
              <TextField
                value={editedTitle}
                onChange={(e: any) => setEditedTitle?.(e.target.value)}
                onBlur={handleBlur}
                onKeyDown={handleKeyDown}
                autoFocus
                fullWidth
                placeholder="Enter your Task Title"
                variant="standard"
                InputProps={{
                  disableUnderline: true,
                  sx: {
                    fontWeight: 600,
                    fontSize: { xs: '1.1rem', md: '1.4rem' },
                  },
                }}
              />
            ) : (
              <Typography
                variant="h6"
                fontWeight={600}
                fontSize={{ xs: '1.1rem', md: '1.4rem' }}
                onClick={() => setEditMode?.(true)}
                sx={{
                  cursor: 'pointer',
                  wordBreak: 'break-word',
                  lineHeight: 1.2,
                }}
              >
                {editedTitle || 'Enter your Task Title'}
              </Typography>
            )}
          </Box>
        </Box>

        {/* Right side - Save button and Close button */}
        <Box
          sx={{
            display: 'flex',
            alignItems: 'center',
            gap: { xs: 0.5, md: 1 },
            justifyContent: 'flex-end',
          }}
        >
          {/* Desktop Save and Share buttons */}
          <Box
            sx={{
              display: { xs: 'none', md: 'flex' },
              alignItems: 'center',
              gap: 1,
            }}
          >
            <Button
              variant="contained"
              color="primary"
              onClick={onSave}
              size="small"
              sx={{
                fontWeight: 600,
                px: 3,
                fontSize: '1rem',
                minWidth: '80px',
              }}
            >
              Save
            </Button>
            <Tooltip title="Share Task">
              <IconButton
                onClick={onShareClick}
                color="primary"
                size="small"
                sx={{
                  fontSize: '1.25rem',
                  p: 1,
                }}
              >
                <Share />
              </IconButton>
            </Tooltip>
          </Box>

          {/* Close button - always visible */}
          <IconButton
            onClick={onClose}
            size="small"
            sx={{
              fontSize: { xs: '1.1rem', md: '1.25rem' },
              p: { xs: 0.5, md: 1 },
            }}
          >
            <Close />
          </IconButton>
        </Box>
      </Box>
    </DialogTitle>
  );
};

export default TaskDialogHeader;
