/* eslint-disable react/self-closing-comp */
/* eslint-disable react/jsx-curly-brace-presence */
import React from 'react';

import { Box, CircularProgress, Stack, Tooltip, Typography, IconButton } from '@mui/material';

import { Iconify } from 'src/components/iconify';

import { Dialog } from '../Dialogs/Dialog';
import { ContextMenu } from '../ContextMenu/ContextMenu';

import type { IStandardTableActionsProps } from './StandardTableActions.types';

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
        {otherActions &&
          otherActions.map((action, index) => (
            <Tooltip key={index} title={action.tooltip} placement="top" arrow>
              <IconButton color={'default'} onClick={action.onClick}>
                <action.icon />
              </IconButton>
            </Tooltip>
          ))}
        {onCommentClick && (
          <Tooltip title="Activity" placement="top" arrow>
            <IconButton color={'default'} onClick={onCommentClick}>
              <Iconify icon="solar:clipboard-check-bold" />
            </IconButton>
          </Tooltip>
        )}
        {onViewDetails && (
          <Tooltip title="View Details" placement="top" arrow>
            <IconButton color={'default'} onClick={onViewDetails}>
              <Iconify icon="solar:eye-bold" />
            </IconButton>
          </Tooltip>
        )}
        {onViewClick && (
          <Tooltip title="View" placement="top" arrow>
            <IconButton color={'default'} onClick={onViewClick}>
              <Iconify icon="solar:eye-bold" />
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
          <Tooltip title="Email" placement="top" arrow>
            <IconButton color={'default'} onClick={onEmailClick}>
              <Iconify icon="solar:letter-bold" />
            </IconButton>
          </Tooltip>
        )}
        {onDuplicateClick && (
          <Tooltip title="Duplicate" placement="top" arrow>
            <IconButton color={'default'} onClick={onDuplicateClick}>
              <Iconify icon="solar:copy-bold" />
            </IconButton>
          </Tooltip>
        )}
        {onDownloadPreview && (
          <Tooltip title="Preview" placement="top" arrow>
            <IconButton color={'default'} onClick={onDownloadPreview}>
              <Iconify icon="solar:document-text-bold" />
            </IconButton>
          </Tooltip>
        )}
        {onDownLoadClick && (
          <Tooltip title="Download" placement="top" arrow>
            <IconButton color={'default'} onClick={!downloadLoading ? onDownLoadClick : undefined}>
              <Iconify icon="solar:download-bold" />
            </IconButton>
          </Tooltip>
        )}
        {onCreateClick && (
          <Tooltip title="Create" placement="top" arrow>
            <IconButton color={'default'} onClick={onCreateClick}>
              <Iconify icon="solar:add-circle-bold" />
            </IconButton>
          </Tooltip>
        )}
        {onDeleteClick && (
          <Tooltip title="Delete" placement="top" arrow>
            <IconButton color={'default'} onClick={onDeleteClick}>
              <Iconify icon="solar:trash-bin-trash-bold" />
            </IconButton>
          </Tooltip>
        )}
        {onRestoreClick && (
          <Tooltip title="Restore" placement="top" arrow>
            <IconButton color={'default'} onClick={onRestoreClick}>
              <Iconify icon="solar:restart-bold" />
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
