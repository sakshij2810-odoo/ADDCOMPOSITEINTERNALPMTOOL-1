export interface IFileUploadProps {
  title?: string;
  value: string | IFileUpload[] | null;
  multiple?: boolean;
  disabled?: boolean;
  deleteDisabled?: boolean;
  onMultiChange?: (data: IFileUpload[]) => void;
  onChange?: (file: File) => void;
  onDelete?: () => void;
}

export interface IFileUpload {
  key: string;
  path: string | null;
  file: File | null;
  name?: string;
  type?: string;
}

export interface IFileUploadV2Props {
  height?: string;
  value: string | IFileUpload[] | null;
  file?: File;
  onChange?: (file: File) => void;
  onDelete?: () => void;
  multiple?: boolean;
  disabled?: boolean;
  deleteDisabled?: boolean;
  onMultiChange?: (data: IFileUpload[]) => void;
  displayText?: string;
  actionButton?: {
    text: string;
    onClick?: () => void;
  };
}
