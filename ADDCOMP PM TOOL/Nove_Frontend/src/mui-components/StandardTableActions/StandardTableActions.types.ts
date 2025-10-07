import { IContextMenuProps } from '../ContextMenu/interfaces/IContextMenuProps';
import { SvgIconProps } from '@mui/material';

export interface IStandardTableActionsProps {
    status?: string;
    onCommentClick?: () => void;
    onViewDetails?: () => void;
    commentBoxTypeId?: string | number;
    historyCompData?: {
        module_code: string;
    };
    onViewClick?: () => void;
    onEditClick?: () => void;
    onDownloadPreview?: () => void;
    onDownLoadClick?: () => void;
    onDuplicateClick?: () => void;
    onDeleteClick?: () => void;
    onRestoreClick?: () => void;
    onEmailClick?: () => void;
    onCreateClick?: () => void;
    downloadLoading?: boolean;
    more?: {
        menuItems: IContextMenuProps['menuOptions'];
    };
    otherActions?: {
        icon: React.ComponentType<SvgIconProps>;
        onClick: () => void;
        tooltip: string;
    }[];
}
