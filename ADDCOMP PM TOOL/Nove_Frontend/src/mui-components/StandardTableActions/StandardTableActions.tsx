/* eslint-disable react/self-closing-comp */
/* eslint-disable react/jsx-curly-brace-presence */
import React from 'react';

import VisibilityIcon from '@mui/icons-material/Visibility';
import ContentPasteSearchOutlinedIcon from '@mui/icons-material/ContentPasteSearchOutlined';
import {
  ContentCopyOutlined,
  Delete,
  Download,
  Email,
  SettingsBackupRestore,
  Visibility,
} from '@mui/icons-material';

import { Box, CircularProgress, Stack, Tooltip, Typography, IconButton } from '@mui/material';
import AssignmentTurnedInIcon from '@mui/icons-material/AssignmentTurnedIn';

import { Iconify } from 'src/components/iconify';

import { Dialog } from '../Dialogs/Dialog';
import { ContextMenu } from '../ContextMenu/ContextMenu';

import type { IStandardTableActionsProps } from './StandardTableActions.types';
// import { CommentsSideBar } from "../CommentsSideBar/CommentsSideBar";
// import { HistorySideBar } from "../HistorySideBar/HistorySideBar";

export const StandardTableActions: React.FC<IStandardTableActionsProps> = (props) => {
  const {
    status,
    onCommentClick,
    onViewDetails,
    onViewClick,
    onEditClick,
    onDownLoadClick,
    onDownloadPreview,
    onDuplicateClick,
    onDeleteClick,
    onRestoreClick,
    onEmailClick,
    downloadLoading,
    more,
    commentBoxTypeId,
    historyCompData,
    onCreateClick,
    otherActions,
  } = props;

  return (
    <>
      <Stack
        direction={'row'}
        justifyContent={'center'}
        sx={{
          svg: {
            cursor: 'pointer',
          },
        }}
      >
        {/* {historyCompData && <HistorySideBar module_code={historyCompData.module_code}  />} */}

        {/* {commentBoxTypeId && <CommentsSideBar typeId={commentBoxTypeId} />} */}
        {otherActions &&
          otherActions.map((action, index) => (
            <Tooltip title={action.tooltip}>
              <IconButton key={index} onClick={action.onClick}>
                <action.icon color="primary" />
              </IconButton>
            </Tooltip>
          ))}
        {onCommentClick && (
          <Tooltip title="Activity">
            <IconButton onClick={onCommentClick}>
              <AssignmentTurnedInIcon color="primary" fontSize="medium" />
            </IconButton>
          </Tooltip>
        )}
        {onViewDetails && (
          <Tooltip title="View Details">
            <IconButton onClick={onViewDetails}>
              <Visibility color="primary" />
            </IconButton>
          </Tooltip>
        )}
        {onViewClick && (
          <Tooltip title="View">
            <IconButton onClick={onViewClick}>
              <VisibilityIcon color="primary" />
            </IconButton>
          </Tooltip>
        )}
        {onEditClick && (
          <Tooltip title="Quick Edit" placement="top" arrow>
            <IconButton color={'default'} onClick={onEditClick}>
              <Iconify icon="solar:pen-bold" />
            </IconButton>
          </Tooltip>
        )}
        {onEmailClick && (
          <Tooltip title="Email">
            <IconButton color={'default'} onClick={onEmailClick}>
              <Email color="primary" />
            </IconButton>
          </Tooltip>
        )}
        {onDuplicateClick && (
          <Tooltip title="Duplicate">
            <IconButton onClick={onDuplicateClick} color={'default'}>
              <Iconify icon="solar:copy-outline" />
            </IconButton>
          </Tooltip>
        )}
        {onDownloadPreview && (
          <Tooltip title="Preview">
            <IconButton onClick={onDownloadPreview} color={'default'}>
              <ContentPasteSearchOutlinedIcon color="primary" />
            </IconButton>
          </Tooltip>
        )}
        {onDownLoadClick && (
          <Tooltip title="Download">
            <IconButton onClick={!downloadLoading ? onDownLoadClick : undefined} color={'default'}>
              <Download color="primary" />
            </IconButton>
          </Tooltip>
        )}
        {onCreateClick && (
          <Tooltip title="Create">
            <IconButton onClick={onCreateClick}>
              <Iconify icon="material-symbols:add" />
            </IconButton>
          </Tooltip>
        )}
        {onDeleteClick && (
          <Tooltip title="Delete">
            <IconButton onClick={onDeleteClick}>
              <Iconify icon="solar:trash-bin-trash-bold" />
            </IconButton>
          </Tooltip>
        )}
        {onRestoreClick && (
          <Tooltip title="Restore">
            <IconButton onClick={onRestoreClick}>
              <SettingsBackupRestore color="primary" />
            </IconButton>
          </Tooltip>
        )}

        {more && <ContextMenu menuOptions={more.menuItems}></ContextMenu>}
      </Stack>
      {downloadLoading && (
        <Dialog open={downloadLoading || false} size="sm" onClose={() => {}} title="">
          <Stack
            minHeight={'200px'}
            justifyContent={'center'}
            direction={'column'}
            alignItems={'center'}
          >
            <CircularProgress size={40} />
            <Typography variant="h3" marginTop={2}>
              Download in progress..
            </Typography>
          </Stack>
        </Dialog>
      )}
    </>
  );
};
