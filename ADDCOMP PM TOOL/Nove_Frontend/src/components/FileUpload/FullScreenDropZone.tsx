import React, { useState, useEffect } from "react";
import { Box, Typography, Backdrop } from "@mui/material";
import { CloudUpload } from "@mui/icons-material";

interface FullScreenDropZoneProps {
  onFilesDrop: (files: FileList) => void;
  onAddFiles: () => void;
}

const FullScreenDropZone: React.FC<FullScreenDropZoneProps> = ({
  onFilesDrop,
  onAddFiles,
}) => {
  const [isDragOver, setIsDragOver] = useState(false);

  useEffect(() => {
    let dragCounter = 0;

    const handleDragEnter = (e: DragEvent) => {
      e.preventDefault();
      e.stopPropagation();
      dragCounter++;

      console.log("Drag enter event:", {
        types: e.dataTransfer?.types,
        files: e.dataTransfer?.files,
        items: e.dataTransfer?.items,
        dragCounter,
      });

      // More permissive file detection
      const hasFiles =
        e.dataTransfer?.types?.includes("Files") ||
        e.dataTransfer?.types?.includes("application/x-moz-file") ||
        (e.dataTransfer?.files && e.dataTransfer.files.length > 0) ||
        (e.dataTransfer?.items &&
          Array.from(e.dataTransfer.items).some(
            (item) => item.kind === "file",
          )) ||
        // Fallback: if we can't detect files but it's a drag operation, show the overlay
        (e.dataTransfer && e.dataTransfer.types.length > 0);

      if (hasFiles || dragCounter > 0) {
        console.log("Showing drag overlay");
        setIsDragOver(true);
      }
    };

    const handleDragOver = (e: DragEvent) => {
      e.preventDefault();
      e.stopPropagation();
      // Set dropEffect to allow dropping
      if (e.dataTransfer) {
        e.dataTransfer.dropEffect = "copy";
      }
    };

    const handleDragLeave = (e: DragEvent) => {
      e.preventDefault();
      e.stopPropagation();
      dragCounter--;

      console.log("Drag leave event:", {
        relatedTarget: e.relatedTarget,
        dragCounter,
      });

      // Only hide if we're leaving the window entirely or drag counter reaches 0
      if (dragCounter <= 0) {
        console.log("Hiding drag overlay");
        setIsDragOver(false);
        dragCounter = 0; // Reset counter
      }
    };

    const handleDrop = (e: DragEvent) => {
      e.preventDefault();
      e.stopPropagation();
      dragCounter = 0;

      console.log("Drop event detected:", {
        files: e.dataTransfer?.files,
        types: e.dataTransfer?.types,
        items: e.dataTransfer?.items,
      });

      setIsDragOver(false);

      if (e.dataTransfer?.files && e.dataTransfer.files.length > 0) {
        console.log("Files dropped:", e.dataTransfer.files.length, "files");
        onFilesDrop(e.dataTransfer.files);
      } else {
        console.log("No files found in drop event");
      }
    };

    // Add event listeners to both document and window for better coverage
    document.addEventListener("dragenter", handleDragEnter, true);
    document.addEventListener("dragover", handleDragOver, true);
    document.addEventListener("dragleave", handleDragLeave, true);
    document.addEventListener("drop", handleDrop, true);

    // Also listen on window for better coverage
    window.addEventListener("dragenter", handleDragEnter, true);
    window.addEventListener("dragover", handleDragOver, true);
    window.addEventListener("dragleave", handleDragLeave, true);
    window.addEventListener("drop", handleDrop, true);

    return () => {
      document.removeEventListener("dragenter", handleDragEnter, true);
      document.removeEventListener("dragover", handleDragOver, true);
      document.removeEventListener("dragleave", handleDragLeave, true);
      document.removeEventListener("drop", handleDrop, true);

      window.removeEventListener("dragenter", handleDragEnter, true);
      window.removeEventListener("dragover", handleDragOver, true);
      window.removeEventListener("dragleave", handleDragLeave, true);
      window.removeEventListener("drop", handleDrop, true);
    };
  }, [onFilesDrop]);

  return (
    <Backdrop
      open={isDragOver}
      sx={{
        zIndex: 9999,
        backgroundColor: "rgba(0, 0, 0, 0.7)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <Box
        sx={{
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          p: 4,
          backgroundColor: "rgba(255, 255, 255, 0.95)",
          borderRadius: 3,
          border: "3px dashed #1976d2",
          minWidth: 400,
          minHeight: 200,
          textAlign: "center",
          boxShadow: "0 8px 32px rgba(0, 0, 0, 0.3)",
        }}
      >
        <CloudUpload
          sx={{
            fontSize: 64,
            color: "#1976d2",
            mb: 2,
            animation: "pulse 1.5s ease-in-out infinite",
            "@keyframes pulse": {
              "0%": {
                transform: "scale(1)",
              },
              "50%": {
                transform: "scale(1.1)",
              },
              "100%": {
                transform: "scale(1)",
              },
            },
          }}
        />
        <Typography
          variant="h4"
          sx={{
            color: "#1976d2",
            fontWeight: 600,
            mb: 1,
          }}
        >
          Drop files anywhere
        </Typography>
        <Typography
          variant="body1"
          sx={{
            color: "#666",
            fontSize: "1.1rem",
          }}
        >
          Release to upload files
        </Typography>
      </Box>
    </Backdrop>
  );
};

export default FullScreenDropZone;
