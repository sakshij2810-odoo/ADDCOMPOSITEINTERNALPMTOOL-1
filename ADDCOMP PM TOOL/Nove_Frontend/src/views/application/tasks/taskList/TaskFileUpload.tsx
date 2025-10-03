import React from 'react';
import { Box, Typography, Stack, IconButton } from '@mui/material';
import { DescriptionOutlined, PictureAsPdfOutlined, Add } from '@mui/icons-material';
import { StandardTableActions } from '../../../../mui-components/StandardTableActions/StandardTableActions';
import { previewMSGFile } from '../../../../mui-components/FileUpload/utils/previewMSGFile';
import {
  downLoadFile,
  getFileNameFromUrl,
  previewFile,
} from '../../../../mui-components/FileUpload/utils';
import { api } from '../../../../api/api';
import FullScreenDropZone from '../../../../mui-components/FileUpload/FullScreenDropZone';

interface TaskFileUploadProps {
  files: any[];
  onFilesChange: (files: any[]) => void;
  onAddFiles: () => void;
}

const TaskFileUpload: React.FC<TaskFileUploadProps> = ({ files, onFilesChange, onAddFiles }) => {
  const handleDeleteFile = (index: number) => {
    const newFiles = files.filter((_, i) => i !== index);
    onFilesChange(newFiles);
  };

  const handleFilesDrop = (droppedFiles: FileList) => {
    const fileArray = Array.from(droppedFiles);
    const fileMetadata = fileArray.map((file) => ({
      name: file.name,
      size: file.size,
      type: file.type,
      lastModified: file.lastModified,
      file: file,
    }));

    onFilesChange([...(files || []), ...fileMetadata]);
  };

  const customDownloadFile = async (filePath: string, fileName: string) => {
    console.log('customDownloadFile - Starting custom download for:', filePath, fileName);

    try {
      const response = await api.post(
        '/general/download-files',
        {
          type: '',
          keys: [filePath],
        },
        {
          responseType: 'arraybuffer',
        }
      );

      console.log('customDownloadFile - API response received:', response);
      console.log('customDownloadFile - Response data size:', response.data.byteLength);

      // Determine MIME type based on file extension
      const extension = fileName.split('.').pop()?.toLowerCase();
      let mimeType = 'application/octet-stream';

      switch (extension) {
        case 'pdf':
          mimeType = 'application/pdf';
          break;
        case 'jpg':
        case 'jpeg':
          mimeType = 'image/jpeg';
          break;
        case 'png':
          mimeType = 'image/png';
          break;
        case 'gif':
          mimeType = 'image/gif';
          break;
        case 'doc':
          mimeType = 'application/msword';
          break;
        case 'docx':
          mimeType = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
          break;
        case 'xls':
          mimeType = 'application/vnd.ms-excel';
          break;
        case 'xlsx':
          mimeType = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
          break;
        default:
          mimeType = 'application/octet-stream';
      }

      console.log('customDownloadFile - Using MIME type:', mimeType);

      // Create blob with proper MIME type
      const blob = new Blob([response.data], { type: mimeType });
      console.log('customDownloadFile - Blob created:', blob);
      console.log('customDownloadFile - Blob size:', blob.size);
      console.log('customDownloadFile - Blob type:', blob.type);

      // Create download URL
      const url = window.URL.createObjectURL(blob);
      console.log('customDownloadFile - Download URL created:', url);

      // Create and trigger download
      const link = document.createElement('a');
      link.href = url;
      link.download = fileName;
      link.style.display = 'none';

      console.log('customDownloadFile - About to trigger download for:', fileName);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      // Clean up
      window.URL.revokeObjectURL(url);
      console.log('customDownloadFile - Download completed successfully');
    } catch (error: any) {
      console.error('customDownloadFile - Error:', error);
      throw error;
    }
  };

  const handleViewFile = async (file: any) => {
    // Extract the actual File object if present
    const actualFile = file instanceof File ? file : file.file;

    if (actualFile instanceof File) {
      const fileName = actualFile.name;
      const extension = fileName.substring(fileName.lastIndexOf('.') + 1).toLowerCase();
      console.log('handleViewFile - fileName:', fileName, 'extension:', extension);

      if (extension === 'msg') {
        previewMSGFile(actualFile);
      } else {
        const previewUrl = URL.createObjectURL(actualFile);
        console.log('handleViewFile - previewUrl:', previewUrl);
        window.open(previewUrl, '_blank');
        // Clean up the URL after a delay to prevent memory leaks
        setTimeout(() => URL.revokeObjectURL(previewUrl), 1000);
      }
    } else if (file.path) {
      console.log('handleViewFile - using file.path:', file.path);
      console.log('handleViewFile - calling previewFile with path:', file.path);
      // Use the existing previewFile function which makes proper API calls
      try {
        console.log('handleViewFile - About to call previewFile...');
        console.log('handleViewFile - File path being sent to API:', file.path);
        const result = await previewFile(file.path);
        console.log('handleViewFile - previewFile completed successfully, result:', result);
      } catch (error: any) {
        console.error('Error in previewFile:', error);
        console.error('Error details:', error.response?.data || error.message);
        console.error('Error status:', error.response?.status);
        console.error('Error config:', error.config);
        alert(`Error previewing file: ${error.message || 'Unknown error'}. Please try again.`);
      }
    } else {
      console.log('File preview not available for metadata-only files');
    }
  };

  const handleDownloadFile = async (file: any) => {
    console.log('handleDownloadFile - file object:', file);
    console.log('handleDownloadFile - file.file:', file.file);
    console.log('handleDownloadFile - file instanceof File:', file instanceof File);

    // Extract the actual File object if present
    const actualFile = file instanceof File ? file : file.file;
    console.log('handleDownloadFile - actualFile:', actualFile);
    console.log('handleDownloadFile - actualFile instanceof File:', actualFile instanceof File);

    if (actualFile instanceof File) {
      const downloadLink = URL.createObjectURL(actualFile);
      console.log('handleDownloadFile - downloadLink:', downloadLink);
      console.log('handleDownloadFile - fileName:', actualFile.name);

      const a = document.createElement('a');
      a.href = downloadLink;
      a.download = actualFile.name || 'download';
      a.style.display = 'none';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(downloadLink);
    } else if (file.path) {
      console.log('handleDownloadFile - using file.path:', file.path);
      console.log('handleDownloadFile - calling downLoadFile with path:', file.path);

      // Get file extension to determine MIME type
      const fileName = file.name || getFileNameFromUrl(file.path);
      const extension = fileName.split('.').pop()?.toLowerCase();
      console.log('handleDownloadFile - fileName:', fileName, 'extension:', extension);

      // Use the existing downLoadFile function which makes proper API calls
      try {
        console.log('handleDownloadFile - About to call downLoadFile...');
        console.log('handleDownloadFile - File path being sent to API:', file.path);
        const result = await downLoadFile(file.path);
        console.log('handleDownloadFile - downLoadFile completed successfully, result:', result);
      } catch (error: any) {
        try {
          await customDownloadFile(file.path, fileName);
        } catch (customError: any) {}
      }
    }
  };

  // ✅ Helper: build preview URL safely (for image thumbnails in UI)
  const getFilePreviewUrl = (file: any) => {
    // Check if it's a File object directly
    if (file instanceof File) {
      return URL.createObjectURL(file);
    }

    // Check if it has a nested file property
    if (file.file instanceof File) {
      return URL.createObjectURL(file.file);
    }

    if (file.path) {
      // If the file already looks like a full URL, use it
      if (file.path.startsWith('http')) {
        return file.path;
      }

      // For server files, try to construct a preview URL for thumbnails
      // This is mainly for image previews in the UI, not for actual file viewing
      const SIGNED_URL_PREFIX = process.env.REACT_APP_EXCEL_VIEW_URL_PREFIX || '';
      const API_BASE_URL = process.env.REACT_APP_API_BASE_URL || '';

      // Method 1: Use signed URL prefix if available
      if (SIGNED_URL_PREFIX) {
        return `${SIGNED_URL_PREFIX}${encodeURIComponent(file.path)}`;
      }

      // Method 2: Use API base URL
      if (API_BASE_URL) {
        return `${API_BASE_URL}/files/${encodeURIComponent(file.path)}`;
      }

      // Method 3: Try relative path (might work if files are served from same domain)
      return `/files/${file.path}`;
    }

    return '';
  };

  return (
    <>
      {/* Full Screen Drop Zone */}
      <FullScreenDropZone onFilesDrop={handleFilesDrop} onAddFiles={onAddFiles} />

      {/* If there are files, show the file list */}
      {Array.isArray(files) && files.length > 0 && (
        <>
          {/* Header Bar */}
          <Box
            sx={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              backgroundColor: '#f5f5f5',
              px: 1.5,
              py: 1,
              mx: 1,
              borderRadius: 1,
              mb: 1.5,
            }}
          >
            <Typography variant="body2" sx={{ color: '#1c0f0fdc', fontWeight: 500 }}>
              {`${files.length} Attachment${files.length > 1 ? 's' : ''}`}
            </Typography>
            <Box
              sx={{
                display: 'flex',
                alignItems: 'center',
                gap: 1,
              }}
            >
              {/* Add Files Button */}
              <IconButton
                onClick={onAddFiles}
                sx={{
                  backgroundColor: 'primary.main',
                  color: 'white',
                  width: 32,
                  height: 32,
                  borderRadius: 1, // Square with small border radius
                  '&:hover': {
                    backgroundColor: 'primary.main',
                    // transform: "scale(1.05)",
                  },
                  transition: 'all 0.2s ease-in-out',
                }}
                size="small"
              >
                <Add fontSize="small" />
              </IconButton>
            </Box>
          </Box>

          {/* File List */}
          <Stack spacing={0.5}>
            {files.map((file: any, idx: number) => {
              console.log(`File ${idx}:`, file);
              const fileName = file.name || getFileNameFromUrl(file.path || '');
              const extension = fileName.substring(fileName.lastIndexOf('.') + 1).toLowerCase();

              const isImage = ['png', 'jpg', 'jpeg', 'gif', 'bmp', 'webp'].includes(extension);
              const isPdf = extension === 'pdf';

              console.log(
                `File ${idx} - fileName: ${fileName}, extension: ${extension}, isImage: ${isImage}, isPdf: ${isPdf}`
              );

              return (
                <Box
                  key={file.key || idx}
                  sx={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    px: 2,
                    py: 1,
                    backgroundColor: 'transparent',
                  }}
                >
                  {/* File info */}
                  <Stack direction="row" spacing={2} alignItems="center">
                    {isImage ? (
                      <img
                        src={getFilePreviewUrl(file)}
                        alt={fileName}
                        style={{
                          width: 24,
                          height: 24,
                          objectFit: 'cover',
                          borderRadius: 4,
                        }}
                      />
                    ) : isPdf ? (
                      <PictureAsPdfOutlined sx={{ color: 'red' }} />
                    ) : (
                      <DescriptionOutlined sx={{ color: '#666' }} />
                    )}

                    <Box>
                      <Typography variant="body2" fontWeight={500} sx={{ color: '#008080' }}>
                        {fileName}
                      </Typography>
                      <Typography variant="caption" sx={{ color: '#666' }}>
                        {file.size
                          ? `${(file.size / 1024).toFixed(1)} KB`
                          : file.file_size
                            ? `${(file.file_size / 1024).toFixed(1)} KB`
                            : ''}
                      </Typography>
                    </Box>
                  </Stack>

                  {/* Action buttons */}
                  <Stack direction="row" spacing={1}>
                    <StandardTableActions
                      onViewClick={() => handleViewFile(file)}
                      onDownLoadClick={() => handleDownloadFile(file)}
                      onDeleteClick={() => handleDeleteFile(idx)}
                    />
                  </Stack>
                </Box>
              );
            })}
          </Stack>
        </>
      )}

      {/* If no files, show the attachment header */}
      {(!Array.isArray(files) || files.length === 0) && (
        <Box
          sx={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            backgroundColor: '#f5f5f5',
            px: 2,
            py: 1.5,
            borderRadius: 1,
            mb: 2,
          }}
        >
          <Typography variant="body2" sx={{ color: '#1c0f0fdc', fontWeight: 500 }}>
            0 Attachments
          </Typography>
          <Box
            sx={{
              display: 'flex',
              alignItems: 'center',
              gap: 1,
            }}
          >
            {/* Add Files Button */}
            <IconButton
              onClick={onAddFiles}
              sx={{
                backgroundColor: 'primary.main',
                color: 'white',
                width: 32,
                height: 32,
                borderRadius: 1, // Square with small border radius
                '&:hover': {
                  backgroundColor: 'primary.dark',
                  transform: 'scale(1.05)',
                },
                transition: 'all 0.2s ease-in-out',
              }}
              size="small"
            >
              <Add fontSize="small" />
            </IconButton>
          </Box>
        </Box>
      )}
    </>
  );
};

export default TaskFileUpload;
