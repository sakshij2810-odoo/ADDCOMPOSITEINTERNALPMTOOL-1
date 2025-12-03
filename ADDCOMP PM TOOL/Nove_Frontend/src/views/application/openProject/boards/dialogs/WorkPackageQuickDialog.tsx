import React, { useState, useEffect, useMemo } from 'react';
import { Grid } from '@mui/material';
import { Dialog } from 'src/mui-components/Dialogs/Dialog';
import { MuiFormFields } from 'src/mui-components';
import { WorkPackage } from 'src/services/openProjectService';

export interface WorkPackageQuickDialogProps {
  open: boolean;
  projectUuid?: string;
  defaultStatusId?: number;
  statuses: any[];
  types: any[];
  priorities: any[];
  workPackage?: WorkPackage | null;
  onSave: (data: {
    subject: string;
    description?: string;
    type_id?: number;
    status_id?: number;
    priority_id?: number;
    assigned_to_uuid?: string;
    start_date?: string;
    due_date?: string;
  }) => Promise<void>;
  onClose: () => void;
}

export const WorkPackageQuickDialog: React.FC<WorkPackageQuickDialogProps> = ({
  open,
  projectUuid,
  defaultStatusId,
  statuses,
  types,
  priorities,
  workPackage,
  onSave,
  onClose,
}) => {
  const [formData, setFormData] = useState({
    subject: '',
    description: '',
    type_id: '',
    status_id: '',
    priority_id: '',
    due_date: '',
  });
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const safeTypes = types || [];
  const safeStatuses = statuses || [];
  const safePriorities = priorities || [];

  const typeOptions = useMemo(() => 
    safeTypes.map(t => ({ label: t.name, value: t.id.toString() })),
    [safeTypes]
  );

  const statusOptions = useMemo(() => 
    safeStatuses.map(s => ({ label: s.name, value: s.id.toString() })),
    [safeStatuses]
  );

  const priorityOptions = useMemo(() => 
    safePriorities.map(p => ({ label: p.name, value: p.id.toString() })),
    [safePriorities]
  );

  useEffect(() => {
    if (open) {
      if (workPackage) {
        setFormData({
          subject: workPackage.subject || '',
          description: workPackage.description || '',
          type_id: workPackage.type_id?.toString() || '',
          status_id: workPackage.status_id?.toString() || '',
          priority_id: workPackage.priority_id?.toString() || '',
          due_date: workPackage.due_date || '',
        });
      } else {
        const defaultType = safeTypes.find(t => t.name === 'Task') || safeTypes[0];
        const defaultPriority = safePriorities.find(p => p.name === 'Normal') || safePriorities[0];
        
        setFormData({
          subject: '',
          description: '',
          type_id: defaultType?.id?.toString() || '',
          status_id: defaultStatusId?.toString() || '',
          priority_id: defaultPriority?.id?.toString() || '',
          due_date: '',
        });
      }
      setErrors({});
    }
  }, [open, workPackage, defaultStatusId, safeTypes, safePriorities]);

  const handleChange = (field: string) => (value: any) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors(prev => ({ ...prev, [field]: '' }));
    }
  };

  const validate = () => {
    const newErrors: Record<string, string> = {};
    if (!formData.subject.trim()) {
      newErrors.subject = 'Subject is required';
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    setLoading(true);
    try {
      await onSave({
        subject: formData.subject.trim(),
        description: formData.description.trim() || undefined,
        type_id: formData.type_id ? parseInt(formData.type_id) : undefined,
        status_id: formData.status_id ? parseInt(formData.status_id) : undefined,
        priority_id: formData.priority_id ? parseInt(formData.priority_id) : undefined,
        due_date: formData.due_date || undefined,
      });
      onClose();
    } catch (error) {
      console.error('Failed to save work package:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog
      open={open}
      title={workPackage ? 'Edit Work Package' : 'Create Work Package'}
      onClose={onClose}
      size="sm"
      contentWrappedWithForm={{ onSubmit: handleSubmit as unknown as () => void }}
      actions={[
        { type: 'button', label: 'Cancel', variant: 'text', onClick: onClose, disabled: loading },
        { type: 'submit', label: loading ? 'Saving...' : 'Save', variant: 'contained', disabled: loading },
      ]}
    >
      <Grid container spacing={2}>
        <Grid item xs={12}>
          <MuiFormFields.MuiTextField
            name="subject"
            label="Subject"
            value={formData.subject}
            onChange={(e) => handleChange('subject')(e.target.value)}
            fullWidth
            required
            error={errors.subject}
          />
        </Grid>
        <Grid item xs={12}>
          <MuiFormFields.MuiTextField
            name="description"
            label="Description"
            value={formData.description}
            onChange={(e) => handleChange('description')(e.target.value)}
            fullWidth
            multiline
            rows={3}
          />
        </Grid>
        <Grid item xs={6}>
          <MuiFormFields.MuiSelect
            name="type_id"
            label="Type"
            value={formData.type_id}
            onChange={(e) => handleChange('type_id')(e.target.value)}
            options={typeOptions}
          />
        </Grid>
        <Grid item xs={6}>
          <MuiFormFields.MuiSelect
            name="status_id"
            label="Status"
            value={formData.status_id}
            onChange={(e) => handleChange('status_id')(e.target.value)}
            options={statusOptions}
          />
        </Grid>
        <Grid item xs={6}>
          <MuiFormFields.MuiSelect
            name="priority_id"
            label="Priority"
            value={formData.priority_id}
            onChange={(e) => handleChange('priority_id')(e.target.value)}
            options={priorityOptions}
          />
        </Grid>
        <Grid item xs={6}>
          <MuiFormFields.MuiDatePicker
            name="due_date"
            label="Due Date"
            value={formData.due_date}
            onChange={(date: string) => handleChange('due_date')(date)}
          />
        </Grid>
      </Grid>
    </Dialog>
  );
};
