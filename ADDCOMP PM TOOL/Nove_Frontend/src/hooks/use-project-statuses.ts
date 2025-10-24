import { useEffect, useMemo } from 'react';
import { useSelector } from 'react-redux';
import { IStoreState } from 'src/redux';
import { ILoadState } from 'src/redux/store.enums';
import { useDispatchWrapper } from './useDispatchWrapper';
import { fetchProjectStatusesAsync } from 'src/redux/child-reducers/common/common.actions';

export interface ProjectStatusOption {
  label: string;
  value: string;
}

export const useProjectStatuses = () => {
  const dispatch = useDispatchWrapper();
  const { data, loading, error } = useSelector((state: IStoreState) => state.common.projectStatuses);

  useEffect(() => {
    if (loading === ILoadState.idle || (loading === ILoadState.failed && !data.length)) {
      dispatch(fetchProjectStatusesAsync());
    }
  }, [dispatch, loading, data.length]);

  const statusOptions: ProjectStatusOption[] = useMemo(() => {
    const options: ProjectStatusOption[] = [
      { label: 'All Status', value: '-1' },
    ];

    if (data && data.length > 0) {
      const sortedStatuses = [...data].sort((a, b) => a.display_order - b.display_order);
      sortedStatuses.forEach((status) => {
        if (status.is_active) {
          options.push({
            label: status.status_label,
            value: status.status_code,
          });
        }
      });
    }

    return options;
  }, [data]);

  const statusMap = useMemo(() => {
    const map: Record<string, any> = {};
    if (data && data.length > 0) {
      data.forEach((status) => {
        map[status.status_code] = {
          ...status,
          color: status.status_color,
        };
      });
    }
    return map;
  }, [data]);

  const isLoading = loading === ILoadState.pending;
  const hasError = loading === ILoadState.failed;

  return {
    statusOptions,
    statusMap,
    statuses: data,
    isLoading,
    hasError,
    error,
  };
};
