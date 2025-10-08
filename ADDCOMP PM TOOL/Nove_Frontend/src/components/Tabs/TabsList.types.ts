import { TabProps, TabsProps } from '@mui/material';

export interface ITabsListProps {
  selectedTab: string | number;
  tabs: ITab[];
  sx?: TabProps['sx'];
  varaint?: TabsProps['variant'];
  onChange?: (event: React.SyntheticEvent, value: any) => void;
}

export interface ITab {
  label: string;
  icon?: TabProps['icon'];
  disabled?: boolean;
  iconPosition?: TabProps['iconPosition'];
  isHidden?: boolean;
}
