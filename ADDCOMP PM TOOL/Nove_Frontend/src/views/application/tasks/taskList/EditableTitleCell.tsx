import { useState } from 'react';
import { TableCell, Stack, Tooltip, Typography, IconButton, TextField } from '@mui/material';
import EditIcon from '@mui/icons-material/Edit';
import { StatusBox } from '../../../../mui-components/StatusEditor/StatusEditor';
import { ITaskListItem } from '../../../../redux/taskList/taskList.types';
import { TASK_STATUS_OPTIONS } from '../../../../constants/constants';

interface EditableTitleCellProps {
  row: ITaskListItem;
  index: number;
  handleRowUpdate: (index: number, field: string, value: any) => void;
  setSelectedTaskOne: (task: ITaskListItem) => void;
}

export const EditableTitleCell: React.FC<EditableTitleCellProps> = ({
  row,
  index,
  handleRowUpdate,
  setSelectedTaskOne,
}) => {
  const [isEditing, setIsEditing] = useState<boolean>(false);
  const [draftTitle, setDraftTitle] = useState<string>(row.title);
  const [hovered, setHovered] = useState<boolean>(false);

  const saveTitle = () => {
    if (draftTitle.trim() !== row.title) {
      handleRowUpdate(index, 'title', draftTitle.trim());
    }
    setIsEditing(false);
  };

  return (
    <TableCell
      sx={{
        py: '1px',
        px: '6px',
        fontWeight: 500,
        fontSize: '0.98rem',
        verticalAlign: 'middle',

        overflow: 'hidden',
        whiteSpace: 'nowrap',
        textOverflow: 'ellipsis',
      }}
    >
      <Stack
        direction="row"
        alignItems="center"
        spacing={1}
        py={0.5}
        // sx={{ width: "100%" }}
      >
        {/* Status */}
        <StatusBox
          value={row.status}
          onChange={(newStatus) => handleRowUpdate(index, 'status', newStatus)}
          iconMode={true}
          options={TASK_STATUS_OPTIONS}
        />

        {/* Title with Edit Mode */}
        <Stack
          direction="row"
          alignItems="center"
          sx={{ flex: 1, position: 'relative' }}
          onMouseEnter={() => setHovered(true)}
          onMouseLeave={() => setHovered(false)}
        >
          {!isEditing ? (
            <Stack
              direction="row"
              alignItems="center"
              justifyContent="space-between"
              sx={{ flex: 1, width: '100%', minWidth: 0 }} // allow shrink
            >
              {/* Title */}
              <Tooltip
                title={row.title}
                arrow
                placement="top"
                componentsProps={{
                  tooltip: {
                    sx: {
                      maxWidth: 400,
                      whiteSpace: 'normal',
                      fontSize: '0.95rem',
                      lineHeight: 1.4,
                    },
                  },
                }}
              >
                <Typography
                  onClick={() => setSelectedTaskOne(row)}
                  fontWeight={600}
                  fontSize="1rem"
                  color="#222"
                  sx={{
                    flex: 1,
                    minWidth: 200, // 🔑 required for ellipsis inside flex
                    letterSpacing: 0.04,
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                  }}
                >
                  {row.title}
                </Typography>
              </Tooltip>

              {/* Show Edit Icon on hover */}
              {hovered && (
                <IconButton
                  size="small"
                  onClick={(e) => {
                    e.stopPropagation();
                    setIsEditing(true);
                  }}
                  sx={{ ml: 0.5, flexShrink: 0 }} // 🔑 prevent shrinking
                >
                  <EditIcon fontSize="small" />
                </IconButton>
              )}
            </Stack>
          ) : (
            <TextField
              value={draftTitle}
              onChange={(e) => setDraftTitle(e.target.value)}
              onBlur={saveTitle}
              onKeyDown={(e) => {
                if (e.key === 'Enter') saveTitle();
                if (e.key === 'Escape') {
                  setDraftTitle(row.title); // reset
                  setIsEditing(false);
                }
              }}
              autoFocus
              fullWidth
              variant="standard"
              size="small"
              InputProps={{
                disableUnderline: true,
                sx: {
                  fontWeight: 600,
                  fontSize: '1rem',
                  lineHeight: '1.5rem', // match Typography line height
                  padding: 0, // remove extra padding
                  margin: 0,
                  height: '24px', // keeps it centered like Typography
                  display: 'flex',
                  alignItems: 'center',
                },
              }}
            />
          )}
        </Stack>
      </Stack>
    </TableCell>
  );
};
