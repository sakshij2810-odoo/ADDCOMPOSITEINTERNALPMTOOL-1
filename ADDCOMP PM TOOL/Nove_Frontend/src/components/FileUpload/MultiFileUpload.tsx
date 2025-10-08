import {
  Box,
  IconButton,
  LinearProgress,
  Paper,
  Stack,
  Theme,
  Tooltip,
  Typography,
} from "@mui/material";
import React from "react";
import {
  DeleteOutline,
  DeleteOutlined,
  Description,
  Download,
  FileUploadOutlined,
  InsertDriveFileOutlined,
  InsertPhoto,
} from "@mui/icons-material";
import { useDispatchWrapper } from "../../hooks";
import { showMessage } from "../../redux/messages/messagesActions";
import { IFileUpload } from "./FileUpload.type";
import produce from "immer";
import { downLoadFile, getFileNameFromUrl } from "./utils";
import { getUniqueId } from "../../helpers";

interface MultiFileUploadProps {
  heading?: string;
  value: IFileUpload[];
  placeholder?: string;
  disabled?: boolean;
  deleteDisabled?: boolean;
  onChange: (files: IFileUpload[]) => void;
}

export const MultiFileUpload: React.FC<MultiFileUploadProps> = (props) => {
  const {
    heading = "",
    value = [],
    placeholder = "Drop files here or click to browse",
    disabled = false,
    deleteDisabled = false,
    onChange,
  } = props;

  const onMultiFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      const newFiles: IFileUpload[] = Array.from(files).map((file) => ({
        key: getUniqueId(),
        type: "LOCAL",
        file: file,
        name: file.name,
        path: null,
      }));
      onChange([...value, ...newFiles]);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();

    const files = e.dataTransfer.files;
    if (files && files.length > 0) {
      const newFiles: IFileUpload[] = Array.from(files).map((file) => ({
        key: getUniqueId(),
        type: "LOCAL",
        file: file,
        name: file.name,
        path: null,
      }));
      onChange([...value, ...newFiles]);
    }
  };

  return (
    <Box width="100%">
      <Typography fontWeight={600}>{heading}</Typography>

      <Stack
        marginTop={1}
        padding={2}
        direction="row"
        justifyContent="center"
        borderRadius={1}
        border="3px dotted gray"
        minHeight="100px"
        sx={{
          opacity: disabled ? 0.4 : 1,
          cursor: disabled ? "not-allowed" : "pointer",
          "&:hover": {
            backgroundColor: (theme) => theme.palette.grey[50],
          },
        }}
        onDragOver={handleDragOver}
        onDrop={handleDrop}
      >
        <input
          style={{ display: "none" }}
          id="multi-file-upload"
          type="file"
          multiple
          disabled={disabled}
          onChange={onMultiFileChange}
        />
        <label htmlFor="multi-file-upload" style={{ cursor: "pointer" }}>
          <Stack
            direction="column"
            justifyContent="center"
            alignItems="center"
            spacing={1}
          >
            <FileUploadOutlined sx={{ fontSize: 40 }} />
            <Typography variant="h6" fontWeight={500}>
              {placeholder}
            </Typography>
          </Stack>
        </label>
      </Stack>

      <FileList
        files={value}
        onChange={onChange}
        deleteDisabled={deleteDisabled}
      />
    </Box>
  );
};

interface FileListProps {
  files: IFileUpload[];
  onChange: (files: IFileUpload[]) => void;
  deleteDisabled?: boolean;
}

const FileList: React.FC<FileListProps> = ({
  files,
  onChange,
  deleteDisabled,
}) => {
  const dispatch = useDispatchWrapper();
  const [loading, setLoading] = React.useState<number | null>(null);

  const handleDownloadFile = (row: IFileUpload, index: number) => async () => {
    if (row.file) {
      const downloadLink = URL.createObjectURL(row.file);
      const a = document.createElement("a");
      a.href = downloadLink;
      a.download = row.file.name || "download";
      a.click();
      URL.revokeObjectURL(downloadLink);
      return;
    }

    if (!loading && row.path) {
      try {
        setLoading(index);
        await downLoadFile(row.path);
      } catch (err) {
        dispatch(
          showMessage({
            displayAs: "snackbar",
            message: "Something went wrong!",
            type: "error",
          }),
        );
      } finally {
        setLoading(null);
      }
    }
  };

  const handleDelete = (rowIndex: number) => () => {
    const newValue = produce(files, (draftValues) => {
      draftValues.splice(rowIndex, 1);
    });
    onChange(newValue);
  };

  return (
    <Stack spacing={2} marginTop={2}>
      {files.map((item, index) => {
        const fileName = item.file
          ? item.file.name
          : item.name || getFileNameFromUrl(item.path || "");

        return (
          <Paper
            key={item.key}
            elevation={0}
            sx={{
              position: "relative",
              border: "1px solid #e0e0e0",
              borderRadius: "8px",
              transition: "box-shadow 0.2s",
              "&:hover": {
                boxShadow: "0 1px 3px rgba(0,0,0,0.12)",
                ".file-actions": {
                  opacity: 1,
                },
              },
            }}
          >
            <Stack
              direction="row"
              height="80px"
              alignItems="center"
              px={2}
              spacing={2}
            >
              {/* File Icon */}
              <Box
                sx={{
                  display: "flex",
                  color: "#5f6368",
                  minWidth: "48px",
                  justifyContent: "center",
                }}
              >
                {item.file?.type?.startsWith("image/") ? (
                  <InsertPhoto fontSize="large" sx={{ color: "#f44336" }} />
                ) : (
                  <Description fontSize="large" sx={{ color: "#1a73e8" }} />
                )}
              </Box>

              {/* File Name */}
              <Typography
                variant="body1"
                sx={{
                  flex: 1,
                  fontWeight: 500,
                  color: "#202124",
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                  whiteSpace: "nowrap",
                }}
              >
                {fileName}
              </Typography>

              {/* Progress Bar */}
              {loading === index && (
                <LinearProgress
                  color="primary"
                  sx={{
                    position: "absolute",
                    bottom: 0,
                    left: 0,
                    right: 0,
                    height: "2px",
                  }}
                />
              )}

              {/* Actions */}
              <Stack
                direction="row"
                spacing={2}
                className="file-actions"
                sx={{
                  opacity: 0,
                  transition: "opacity 0.2s",
                  pointerEvents: loading === index ? "none" : "auto",
                }}
              >
                <IconButton
                  size="small"
                  onClick={handleDownloadFile(item, index)}
                  disabled={loading === index}
                >
                  <Tooltip title="Download">
                    <Download fontSize="small" sx={{ color: "#5f6368" }} />
                  </Tooltip>
                </IconButton>

                <IconButton
                  size="small"
                  onClick={handleDelete(index)}
                  disabled={deleteDisabled || loading === index}
                >
                  <Tooltip title="Delete">
                    <DeleteOutline fontSize="small" sx={{ color: "#5f6368" }} />
                  </Tooltip>
                </IconButton>
              </Stack>
            </Stack>
          </Paper>
        );
      })}
    </Stack>
  );

  // return (
  //   <Stack spacing={1} marginTop={2}>
  //     {files.map((item, index) => {
  //       const fileName = item.file
  //         ? item.file.name
  //         : item.name || getFileNameFromUrl(item.path || "");

  //       return (
  //         <Stack
  //           key={item.key}
  //           direction="row"
  //           border="1px solid gray"
  //           minHeight="70px"
  //           borderRadius={1}
  //           overflow="hidden"
  //           position="relative"
  //         >
  //           <Stack
  //             direction="row"
  //             justifyContent="center"
  //             flex={1}
  //             alignItems="center"
  //             sx={(theme: Theme) => ({
  //               background: theme.palette.grey[100],
  //               maxWidth: "17%",
  //               borderLeft: `5px solid ${theme.palette.primary.main}`,
  //             })}
  //           >
  //             <InsertDriveFileOutlined fontSize="large" color="action" />
  //           </Stack>

  //           <Stack
  //             flex={2}
  //             direction="row"
  //             sx={{ background: "#fff" }}
  //             justifyContent="start"
  //             alignItems="center"
  //             pl={1}
  //           >
  //             <Typography
  //               fontWeight={600}
  //               variant="body1"
  //               sx={{ wordBreak: "break-all" }}
  //             >
  //               {fileName}
  //             </Typography>
  //             {loading === index && (
  //               <LinearProgress
  //                 color="primary"
  //                 sx={{ position: "absolute", bottom: 0, width: "100%" }}
  //               />
  //             )}
  //           </Stack>

  //           <Stack
  //             direction="row"
  //             justifyContent="center"
  //             flex={1}
  //             alignItems="center"
  //             spacing={1}
  //           >
  //             <Tooltip title="Download">
  //               <Download
  //                 onClick={handleDownloadFile(item, index)}
  //                 sx={(theme) => ({
  //                   color: theme.palette.grey[600],
  //                   cursor: "pointer",
  //                   opacity: loading === index ? 0.5 : 1,
  //                   "&:hover": {
  //                     color: theme.palette.primary.main,
  //                   },
  //                 })}
  //               />
  //             </Tooltip>
  //             <Tooltip title="Delete">
  //               <DeleteOutlined
  //                 onClick={handleDelete(index)}
  //                 sx={(theme) => ({
  //                   color: theme.palette.grey[600],
  //                   cursor: deleteDisabled ? "not-allowed" : "pointer",
  //                   opacity: deleteDisabled ? 0.5 : 1,
  //                   "&:hover": {
  //                     color: theme.palette.error.main,
  //                   },
  //                 })}
  //               />
  //             </Tooltip>
  //           </Stack>
  //         </Stack>
  //       );
  //     })}
  //   </Stack>
  // );
};
