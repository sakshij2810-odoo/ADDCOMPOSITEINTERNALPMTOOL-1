import React from "react";
import { ICommentFieldRightPanel } from "./CommentField.types";
import { Button, Divider, Grid, Stack, IconButton } from "@mui/material";
import { RightPanel } from "../../components/RightPanel";
import { CustomCommentField } from "./CommentField";
import CloseIcon from "@mui/icons-material/Close";

export const CommentFieldRightPanel: React.FC<ICommentFieldRightPanel> = ({
  open,
  onClose,
  contentName,
  moduleName,
  moduleUUID,
}) => {
  return (
    <RightPanel
      open={open}
      onClose={onClose}
      heading={contentName + "Comments"}
    >
      {/* Add the close button here */}
      <IconButton
        aria-label="close"
        onClick={onClose}
        sx={{
          position: "absolute",
          right: 8,
          top: 8,
          color: (theme) => theme.palette.grey[500],
        }}
      >
        <CloseIcon />
      </IconButton>

      <Grid container spacing={2} sx={{ p: 2 }}>
        <Grid item xs={12}>
          <CustomCommentField moduleUUID={moduleUUID} moduleName={moduleName} />
        </Grid>
        {/* <Grid item xs={12}>
          <Divider />
        </Grid> */}
        {/* <Grid item xs={12}>
          <Stack direction="row" spacing={2} justifyContent="flex-end">
            <Button onClick={onClose}>Cancel</Button>
            <Button variant="contained">Save</Button>
          </Stack>
        </Grid> */}
      </Grid>
    </RightPanel>
  );
};
