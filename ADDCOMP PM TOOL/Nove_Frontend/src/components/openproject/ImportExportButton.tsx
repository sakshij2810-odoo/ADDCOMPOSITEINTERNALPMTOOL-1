import React, { useState } from 'react';
import { Button, Stack } from '@mui/material';
import { Upload as UploadIcon, Download as DownloadIcon } from '@mui/icons-material';
import { ImportExportDialog } from './ImportExportDialog';

interface ImportExportButtonProps {
  onImportSuccess?: () => void;
}

export const ImportExportButton: React.FC<ImportExportButtonProps> = ({ onImportSuccess }) => {
  const [open, setOpen] = useState(false);
  const [defaultTab, setDefaultTab] = useState(0);

  const openImport = () => { setDefaultTab(0); setOpen(true); };
  const openExport = () => { setDefaultTab(1); setOpen(true); };

  return (
    <>
      <Stack direction="row" spacing={1}>
        <Button
          size="small"
          variant="outlined"
          startIcon={<UploadIcon sx={{ fontSize: 16 }} />}
          onClick={openImport}
          sx={{ fontSize: '0.75rem', py: 0.75 }}
        >
          Import
        </Button>
        <Button
          size="small"
          variant="outlined"
          startIcon={<DownloadIcon sx={{ fontSize: 16 }} />}
          onClick={openExport}
          sx={{ fontSize: '0.75rem', py: 0.75 }}
        >
          Export
        </Button>
      </Stack>

      <ImportExportDialog
        open={open}
        onClose={() => setOpen(false)}
        onImportSuccess={onImportSuccess}
        defaultTab={defaultTab}
      />
    </>
  );
};

export default ImportExportButton;
