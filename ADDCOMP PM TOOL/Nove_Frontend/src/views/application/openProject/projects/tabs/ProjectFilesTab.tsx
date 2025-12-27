import React, { useState, useEffect, useCallback } from 'react';
import {
  Box,
  Card,
  Typography,
  Button,
  IconButton,
  Stack,
  TextField,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  List,
  ListItem,
  ListItemIcon,
  ListItemText,
  ListItemSecondaryAction,
  Chip,
  CircularProgress,
  Alert,
  Tabs,
  Tab,
  Divider,
  Link,
  Tooltip,
  alpha,
} from '@mui/material';
import {
  CloudUpload as UploadIcon,
  Link as LinkIcon,
  InsertDriveFile as FileIcon,
  Folder as FolderIcon,
  Delete as DeleteIcon,
  OpenInNew as OpenInNewIcon,
  Visibility as ViewIcon,
  Description as DocIcon,
  Image as ImageIcon,
  PictureAsPdf as PdfIcon,
  VideoLibrary as VideoIcon,
  TableChart as SheetIcon,
  Slideshow as SlidesIcon,
  Add as AddIcon,
  Close as CloseIcon,
  Refresh as RefreshIcon,
} from '@mui/icons-material';
import openProjectService from 'src/services/openProjectService';

interface Attachment {
  id: number;
  attachment_uuid: string;
  filename: string;
  filesize?: number;
  content_type?: string;
  attachment_type: 'file' | 'drive_link' | 'drive_folder';
  external_url?: string;
  drive_file_id?: string;
  author_name?: string;
  created_at: string;
  description?: string;
}

interface ProjectFilesTabProps {
  containerType: 'project' | 'work_package' | 'task' | 'subtask';
  containerId: number;
  containerUuid?: string;
  onRefresh?: () => void;
}

const getFileIcon = (contentType?: string, attachmentType?: string) => {
  if (attachmentType === 'drive_folder') {
    return <FolderIcon sx={{ color: '#FFC107' }} />;
  }
  if (attachmentType === 'drive_link') {
    const url = contentType?.toLowerCase() || '';
    if (url.includes('document') || url.includes('docs.google')) {
      return <DocIcon sx={{ color: '#4285F4' }} />;
    }
    if (url.includes('spreadsheet') || url.includes('sheets.google')) {
      return <SheetIcon sx={{ color: '#0F9D58' }} />;
    }
    if (url.includes('presentation') || url.includes('slides.google')) {
      return <SlidesIcon sx={{ color: '#F4B400' }} />;
    }
    return <LinkIcon sx={{ color: '#4285F4' }} />;
  }
  
  if (!contentType) return <FileIcon />;
  
  if (contentType.startsWith('image/')) return <ImageIcon sx={{ color: '#E91E63' }} />;
  if (contentType === 'application/pdf') return <PdfIcon sx={{ color: '#F44336' }} />;
  if (contentType.startsWith('video/')) return <VideoIcon sx={{ color: '#9C27B0' }} />;
  if (contentType.includes('spreadsheet') || contentType.includes('excel')) {
    return <SheetIcon sx={{ color: '#0F9D58' }} />;
  }
  if (contentType.includes('document') || contentType.includes('word')) {
    return <DocIcon sx={{ color: '#4285F4' }} />;
  }
  if (contentType.includes('presentation') || contentType.includes('powerpoint')) {
    return <SlidesIcon sx={{ color: '#F4B400' }} />;
  }
  
  return <FileIcon sx={{ color: '#757575' }} />;
};

const formatFileSize = (bytes?: number): string => {
  if (!bytes) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
};

const getTypeLabel = (attachmentType: string): { label: string; color: 'primary' | 'secondary' | 'default' } => {
  switch (attachmentType) {
    case 'drive_link':
      return { label: 'Drive Link', color: 'primary' };
    case 'drive_folder':
      return { label: 'Drive Folder', color: 'secondary' };
    default:
      return { label: 'File', color: 'default' };
  }
};

export const ProjectFilesTab: React.FC<ProjectFilesTabProps> = ({
  containerType,
  containerId,
  containerUuid,
  onRefresh,
}) => {
  const [attachments, setAttachments] = useState<Attachment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [addDialogOpen, setAddDialogOpen] = useState(false);
  const [addDialogTab, setAddDialogTab] = useState<'upload' | 'drive'>('drive');
  const [driveUrl, setDriveUrl] = useState('');
  const [driveName, setDriveName] = useState('');
  const [driveDescription, setDriveDescription] = useState('');
  const [uploading, setUploading] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);

  const fetchAttachments = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await openProjectService.getAttachments(containerType, containerId);
      if (response.success) {
        setAttachments(response.data || []);
      }
    } catch (err: any) {
      console.error('Error fetching attachments:', err);
      setError('Failed to load files');
    } finally {
      setLoading(false);
    }
  }, [containerType, containerId]);

  useEffect(() => {
    if (containerId) {
      fetchAttachments();
    }
  }, [containerId, fetchAttachments]);

  const handleAddDriveLink = async () => {
    if (!driveUrl.trim()) return;

    let attachmentType: 'drive_link' | 'drive_folder' = 'drive_link';
    let driveFileId = '';

    if (driveUrl.includes('/folders/')) {
      attachmentType = 'drive_folder';
      const match = driveUrl.match(/\/folders\/([a-zA-Z0-9_-]+)/);
      if (match) driveFileId = match[1];
    } else if (driveUrl.includes('/file/d/') || driveUrl.includes('/document/d/') || 
               driveUrl.includes('/spreadsheets/d/') || driveUrl.includes('/presentation/d/')) {
      const match = driveUrl.match(/\/d\/([a-zA-Z0-9_-]+)/);
      if (match) driveFileId = match[1];
    }

    if (!driveFileId && !driveUrl.startsWith('https://drive.google.com')) {
      setError('Please enter a valid Google Drive URL');
      return;
    }

    setUploading(true);
    try {
      await openProjectService.createDriveLink({
        container_type: containerType,
        container_id: containerId,
        filename: driveName.trim() || 'Google Drive Link',
        attachment_type: attachmentType,
        external_url: driveUrl.trim(),
        drive_file_id: driveFileId,
        description: driveDescription.trim() || undefined,
      });

      setDriveUrl('');
      setDriveName('');
      setDriveDescription('');
      setAddDialogOpen(false);
      fetchAttachments();
    } catch (err: any) {
      console.error('Error adding drive link:', err);
      setError('Failed to add drive link');
    } finally {
      setUploading(false);
    }
  };

  const handleFileUpload = async () => {
    if (!selectedFile) return;

    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('file', selectedFile);
      formData.append('container_type', containerType);
      formData.append('container_id', containerId.toString());

      await openProjectService.uploadFile(formData);

      setSelectedFile(null);
      setAddDialogOpen(false);
      fetchAttachments();
    } catch (err: any) {
      console.error('Error uploading file:', err);
      setError('Failed to upload file');
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async (attachmentUuid: string) => {
    try {
      await openProjectService.deleteAttachment(attachmentUuid);
      setDeleteConfirmId(null);
      fetchAttachments();
    } catch (err: any) {
      console.error('Error deleting attachment:', err);
      setError('Failed to delete attachment');
    }
  };

  const handleOpenLink = (attachment: Attachment) => {
    if (attachment.external_url) {
      window.open(attachment.external_url, '_blank');
    }
  };

  const handleViewFile = async (attachment: Attachment) => {
    if (attachment.attachment_type === 'file') {
      try {
        const token = localStorage.getItem('jwt_access_token');
        const response = await fetch(`/api/v1/openproject/attachments/file/${attachment.attachment_uuid}`, {
          headers: {
            'Authorization': `Bearer ${token}`,
          },
        });
        
        if (!response.ok) {
          throw new Error('Failed to fetch file');
        }
        
        const blob = await response.blob();
        const blobUrl = URL.createObjectURL(blob);
        window.open(blobUrl, '_blank');
      } catch (err) {
        console.error('Error viewing file:', err);
        setError('Failed to view file');
      }
    }
  };

  const renderEmbeddedPreview = (attachment: Attachment) => {
    if (attachment.attachment_type === 'drive_folder' && attachment.drive_file_id) {
      return (
        <Box sx={{ mt: 2, borderRadius: 1, overflow: 'hidden', border: '1px solid', borderColor: 'divider' }}>
          <iframe
            src={`https://drive.google.com/embeddedfolderview?id=${attachment.drive_file_id}#list`}
            style={{ width: '100%', height: '300px', border: 'none' }}
            title={attachment.filename}
          />
        </Box>
      );
    }
    return null;
  };

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
        <CircularProgress />
      </Box>
    );
  }

  return (
    <Box>
      <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 3 }}>
        <Typography variant="h6" sx={{ fontWeight: 600 }}>
          Files & Attachments
        </Typography>
        <Stack direction="row" spacing={1}>
          <IconButton size="small" onClick={fetchAttachments}>
            <RefreshIcon />
          </IconButton>
          <Button
            variant="contained"
            startIcon={<AddIcon />}
            onClick={() => setAddDialogOpen(true)}
            size="small"
          >
            Add File
          </Button>
        </Stack>
      </Stack>

      {error && (
        <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError(null)}>
          {error}
        </Alert>
      )}

      {attachments.length === 0 ? (
        <Card
          sx={{
            p: 4,
            textAlign: 'center',
            bgcolor: (theme) => alpha(theme.palette.grey[500], 0.04),
            border: '2px dashed',
            borderColor: 'divider',
          }}
        >
          <FileIcon sx={{ fontSize: 48, color: 'text.disabled', mb: 2 }} />
          <Typography variant="body1" color="text.secondary" sx={{ mb: 2 }}>
            No files attached yet
          </Typography>
          <Typography variant="body2" color="text.disabled" sx={{ mb: 3 }}>
            Add Google Drive links or upload files to attach them to this {containerType.replace('_', ' ')}
          </Typography>
          <Button
            variant="outlined"
            startIcon={<AddIcon />}
            onClick={() => setAddDialogOpen(true)}
          >
            Add First File
          </Button>
        </Card>
      ) : (
        <List sx={{ bgcolor: 'background.paper', borderRadius: 1, border: '1px solid', borderColor: 'divider' }}>
          {attachments.map((attachment, index) => {
            const typeInfo = getTypeLabel(attachment.attachment_type);
            return (
              <React.Fragment key={attachment.attachment_uuid}>
                {index > 0 && <Divider />}
                <ListItem sx={{ py: 2 }}>
                  <ListItemIcon>
                    {getFileIcon(attachment.content_type || attachment.external_url, attachment.attachment_type)}
                  </ListItemIcon>
                  <ListItemText
                    primary={
                      <Stack direction="row" alignItems="center" spacing={1}>
                        <Typography variant="subtitle2">{attachment.filename}</Typography>
                        <Chip
                          label={typeInfo.label}
                          size="small"
                          color={typeInfo.color}
                          variant="outlined"
                          sx={{ height: 20, fontSize: 11 }}
                        />
                      </Stack>
                    }
                    secondary={
                      <Stack direction="row" spacing={2} sx={{ mt: 0.5 }}>
                        {attachment.filesize && (
                          <Typography variant="caption" color="text.secondary">
                            {formatFileSize(attachment.filesize)}
                          </Typography>
                        )}
                        {attachment.author_name && (
                          <Typography variant="caption" color="text.secondary">
                            by {attachment.author_name}
                          </Typography>
                        )}
                        <Typography variant="caption" color="text.secondary">
                          {new Date(attachment.created_at).toLocaleDateString()}
                        </Typography>
                      </Stack>
                    }
                  />
                  <ListItemSecondaryAction>
                    <Stack direction="row" spacing={0.5}>
                      {attachment.attachment_type === 'file' && (
                        <Tooltip title="View file">
                          <IconButton size="small" onClick={() => handleViewFile(attachment)}>
                            <ViewIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                      )}
                      {attachment.external_url && (
                        <Tooltip title="Open in new tab">
                          <IconButton size="small" onClick={() => handleOpenLink(attachment)}>
                            <OpenInNewIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                      )}
                      <Tooltip title="Delete">
                        <IconButton
                          size="small"
                          color="error"
                          onClick={() => setDeleteConfirmId(attachment.attachment_uuid)}
                        >
                          <DeleteIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>
                    </Stack>
                  </ListItemSecondaryAction>
                </ListItem>
                {attachment.attachment_type === 'drive_folder' && renderEmbeddedPreview(attachment)}
              </React.Fragment>
            );
          })}
        </List>
      )}

      <Dialog open={addDialogOpen} onClose={() => setAddDialogOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>
          <Stack direction="row" justifyContent="space-between" alignItems="center">
            Add File
            <IconButton size="small" onClick={() => setAddDialogOpen(false)}>
              <CloseIcon />
            </IconButton>
          </Stack>
        </DialogTitle>
        <DialogContent>
          <Tabs
            value={addDialogTab}
            onChange={(e, v) => setAddDialogTab(v)}
            sx={{ mb: 3, borderBottom: 1, borderColor: 'divider' }}
          >
            <Tab
              value="drive"
              label="Google Drive Link"
              icon={<LinkIcon />}
              iconPosition="start"
            />
            <Tab
              value="upload"
              label="Upload File"
              icon={<UploadIcon />}
              iconPosition="start"
            />
          </Tabs>

          {addDialogTab === 'drive' && (
            <Stack spacing={2}>
              <Alert severity="info" sx={{ mb: 1 }}>
                Paste a Google Drive file or folder URL. Make sure the file/folder is shared with "Anyone with the link".
              </Alert>
              <TextField
                fullWidth
                label="Google Drive URL"
                placeholder="https://drive.google.com/..."
                value={driveUrl}
                onChange={(e) => setDriveUrl(e.target.value)}
                helperText="Supports files, folders, Docs, Sheets, and Slides links"
              />
              <TextField
                fullWidth
                label="Display Name (optional)"
                placeholder="e.g., Project Documents"
                value={driveName}
                onChange={(e) => setDriveName(e.target.value)}
              />
              <TextField
                fullWidth
                multiline
                rows={2}
                label="Description (optional)"
                value={driveDescription}
                onChange={(e) => setDriveDescription(e.target.value)}
              />
            </Stack>
          )}

          {addDialogTab === 'upload' && (
            <Stack spacing={2}>
              <Alert severity="info" sx={{ mb: 1 }}>
                Upload files directly. Maximum file size: 10MB.
              </Alert>
              <Box
                sx={{
                  border: '2px dashed',
                  borderColor: selectedFile ? 'primary.main' : 'divider',
                  borderRadius: 2,
                  p: 4,
                  textAlign: 'center',
                  bgcolor: (theme) => alpha(theme.palette.primary.main, selectedFile ? 0.04 : 0),
                  cursor: 'pointer',
                  '&:hover': { borderColor: 'primary.main', bgcolor: (theme) => alpha(theme.palette.primary.main, 0.04) },
                }}
                onClick={() => document.getElementById('file-upload-input')?.click()}
              >
                <input
                  type="file"
                  id="file-upload-input"
                  hidden
                  onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
                />
                {selectedFile ? (
                  <Stack alignItems="center" spacing={1}>
                    <FileIcon sx={{ fontSize: 40, color: 'primary.main' }} />
                    <Typography variant="subtitle2">{selectedFile.name}</Typography>
                    <Typography variant="caption" color="text.secondary">
                      {formatFileSize(selectedFile.size)}
                    </Typography>
                  </Stack>
                ) : (
                  <Stack alignItems="center" spacing={1}>
                    <UploadIcon sx={{ fontSize: 40, color: 'text.disabled' }} />
                    <Typography variant="body2" color="text.secondary">
                      Click to select a file or drag and drop
                    </Typography>
                  </Stack>
                )}
              </Box>
            </Stack>
          )}
        </DialogContent>
        <DialogActions sx={{ px: 3, py: 2 }}>
          <Button onClick={() => setAddDialogOpen(false)}>Cancel</Button>
          <Button
            variant="contained"
            disabled={uploading || (addDialogTab === 'drive' ? !driveUrl.trim() : !selectedFile)}
            onClick={addDialogTab === 'drive' ? handleAddDriveLink : handleFileUpload}
            startIcon={uploading ? <CircularProgress size={16} /> : addDialogTab === 'drive' ? <LinkIcon /> : <UploadIcon />}
          >
            {uploading ? 'Adding...' : addDialogTab === 'drive' ? 'Add Link' : 'Upload'}
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog open={!!deleteConfirmId} onClose={() => setDeleteConfirmId(null)}>
        <DialogTitle>Delete Attachment?</DialogTitle>
        <DialogContent>
          <Typography>Are you sure you want to delete this attachment? This action cannot be undone.</Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDeleteConfirmId(null)}>Cancel</Button>
          <Button color="error" variant="contained" onClick={() => deleteConfirmId && handleDelete(deleteConfirmId)}>
            Delete
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default ProjectFilesTab;
