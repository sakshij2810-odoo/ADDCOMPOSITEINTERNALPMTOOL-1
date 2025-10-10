export interface IRecordCount {
  status: string;
  count: number;
}

export interface ITableTab {
  label: string;
  value: any;
  count: number;
  variant: TableTabsVariant;
}

export type TableTabsVariant =
  | 'primary'
  | 'warning'
  | 'secondary'
  | 'success'
  | 'error'
  | 'grey'
  | 'default';

export const createTabsWithRecordcounts = (
  mainData: { label: string; value: string; variant: string }[],
  recordCounts: IRecordCount[]
): ITableTab[] => {
  let totalCount = 0;

  console.log(recordCounts, 'recordCounts');

  const mergedArray = mainData.map((item) => {
    const countObj = recordCounts.find(
      (obj) => (obj.status || '').toLowerCase() === item.value.toLowerCase()
    );
    const count = countObj ? countObj.count : 0;
    totalCount = totalCount + count;
    return {
      label: item.label,
      value: item.value,
      count: count,
      variant: item.variant,
    };
  });
  mergedArray.unshift({
    label: 'All',
    value: '-1',
    count: totalCount,
    variant: 'default',
  });
  return mergedArray as ITableTab[];
};
