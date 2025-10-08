export interface IFileUploadProps {
  heading?: string;
  value: string | IFileUpload[] | null;
  multiple?: boolean;
  disabled?: boolean;
  deleteDisabled?: boolean;
  onMultiChange?: (data: IFileUpload[]) => void;
  onChange?: (file: File) => void;
  onDelete?: () => void;
  uploadType?: 'IMAGE' | 'PDF' | 'EXCEL';
  accept?: string;
  isBuffer?: boolean;
  uniqueKey?: string;
}

export interface IFileUpload {
  key: string;
  type: 'LOCAL' | 'SERVER';
  path: string | null;
  file: File | null;
  previewPath?: string;
  name?: string;
}

export interface IFileUploadV2Props {
  height?: string;
  value: string | IFileUpload[] | null;
  file?: File;
  onChange?: (file: File) => void;
  onDelete?: () => void;
  multiple?: boolean;
  disabled?: boolean;
  accept?: string;
  deleteDisabled?: boolean;
  onMultiChange?: (data: IFileUpload[]) => void;
  displayText?: string;
  actionButton?: {
    text: string;
    onClick?: () => void;
  };
}
