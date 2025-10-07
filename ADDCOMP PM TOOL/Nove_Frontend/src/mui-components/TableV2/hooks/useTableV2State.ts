import React from 'react';
import { produce } from 'immer';

import { getDataTablev2InitialDate } from '../helpers/dataTableV2DatesFilter';

import type { IDataTableV2Tab } from '../components/TableTabs/DataTableV2Tabs.types';
import type {
  DataTableV2DateTypes,
  IDataTableV2DateState,
} from '../preDefinedPlugins/DataTableV2Date/DataTableV2Date.types';
import type { IDataTableV2ColumnsVisibilityState } from '../preDefinedPlugins/DataTableV2ColumnsVisibility/DataTableV2ColumnsVisibility.types';
import type {
  IDataTableV2SearchFilterSearchItem,
  IDatatableV2AdvancedSearchFilter,
} from '../preDefinedPlugins/SearchFilter/SearchFilter.types';
import { useDataTableV2Context } from '../context/DataTableV2Provider';

interface IDatatableV2State {
  filtersInitialState?: {
    defaultDateRange?: DataTableV2DateTypes;
    selectedTab?: any;
    search?: IDataTableV2SearchFilterSearchItem[];
  };
  columnsConfig?: {
    columnVisibility?: IDataTableV2ColumnsVisibilityState;
  };
  pagination?: {
    pageNumber: number;
    rowsInPerPage: number;
    apiFetchRowCount: number;
    extraFetchFactor: number;
  };
  cachingFilters?: {
    uniqueKey: string;
  };
  masterColumnResize?: {
    [key: string]: {
      width: number;
    };
  };
  otherCustomStateProperties?: {
    [key: string]: any;
  };
}

export const useTableV2State = ({
  filtersInitialState = {
    defaultDateRange: 'last28Days',
    selectedTab: '-1',
    search: [],
  },
  columnsConfig = {
    columnVisibility: {},
  },
  pagination = {
    pageNumber: 1,
    rowsInPerPage: 10,
    apiFetchRowCount: 11,
    extraFetchFactor: 1,
  },
  cachingFilters = {
    uniqueKey: '',
  },
  masterColumnResize = {},
  otherCustomStateProperties = {},
}: IDatatableV2State) => {
  const { getCachedDataByKey, saveDataInCache } = useDataTableV2Context();

  const initialData = {
    filtersInitialState,
    columnsConfig,
    pagination,
    cachingFilters,
    masterColumnResize,
    otherCustomStateProperties,
  };

  const [state, setState] = React.useState({
    dateState: {
      rangeType: filtersInitialState.defaultDateRange || 'last28Days',
      dates: {
        ...getDataTablev2InitialDate(filtersInitialState.defaultDateRange || 'last28Days'),
      },
    },
    tabs: {
      selectedTab: filtersInitialState.selectedTab,
      tabs: [] as IDataTableV2Tab[],
    },
    searchState: filtersInitialState.search || ([] as IDatatableV2AdvancedSearchFilter),
    columnsConfig: {
      columnVisibility: {},
    },
    pagination: pagination,
    masterColumnResize: masterColumnResize,
    otherCustomStateProperties: otherCustomStateProperties || {},
  });

  const updateStateInCache = (newSate: any) => {
    if (initialData.cachingFilters && initialData.cachingFilters.uniqueKey) {
      saveDataInCache(initialData.cachingFilters.uniqueKey, newSate);
    }
  };

  const setDateState = (newData: IDataTableV2DateState) => {
    const newState = produce(state, (draftState) => {
      draftState.dateState = newData;
    });
    setState(newState);
  };

  const setSelectedTab = (newData: any) => {
    const newState = produce(state, (draftState) => {
      draftState.tabs.selectedTab = newData;
    });
    setState(newState);
  };

  const setTableTabs = (newData: IDataTableV2Tab[]) => {
    const newState = produce(state, (draftState) => {
      draftState.tabs.tabs = newData;
    });
    setState(newState);
  };

  const setSearchState = (newData: IDatatableV2AdvancedSearchFilter) => {
    const newState = produce(state, (draftState) => {
      draftState.searchState = newData;
    });
    setState(newState);
  };

  const setColumnVisibility = (newData: IDataTableV2ColumnsVisibilityState) => {
    const newState = produce(state, (draftState) => {
      draftState.columnsConfig.columnVisibility = newData;
    });
    setState(newState);
  };

  const setOtherCustomStateProperties = (key: string, value: any) => {
    const newState = produce(state, (draftState) => {
      draftState.otherCustomStateProperties[key] = value;
    });

    // updateStateInCache(newState);
    setState(newState);
  };

  const onPageChange = (newPageNumber: number) => {
    //@ts-ignore
    const newState = produce(state, (draftState) => {
      draftState.pagination.pageNumber = newPageNumber;
      draftState.pagination.apiFetchRowCount =
        state.pagination.rowsInPerPage + state.pagination.extraFetchFactor;
    });
    updateStateInCache(newState);
    setState(newState);
  };

  const onRowsPerPageChange = (newPageNumber: number, rowsPerPage: number) => {
    //@ts-ignore
    const newState = produce(state, (draftState) => {
      draftState.pagination.pageNumber = newPageNumber;
      draftState.pagination.rowsInPerPage = rowsPerPage;
      draftState.pagination.apiFetchRowCount = rowsPerPage + state.pagination.extraFetchFactor;
    });
    updateStateInCache(newState);
    setState(newState);
  };

  const resetState = () => {
    const data = {
      dateState: {
        rangeType: initialData.filtersInitialState?.defaultDateRange || 'last28Days',
        dates: {
          ...getDataTablev2InitialDate(
            initialData.filtersInitialState?.defaultDateRange || 'last28Days'
          ),
        },
      },
      tabs: { ...state.tabs },
      searchState:
        initialData.filtersInitialState?.search || ([] as IDatatableV2AdvancedSearchFilter),
      columnsConfig: {
        columnVisibility: {},
      },
      pagination: initialData.pagination,
      masterColumnResize: initialData.masterColumnResize,
      otherCustomStateProperties: initialData.otherCustomStateProperties,
    } as any;
    updateStateInCache(data);
    setState(data);
  };

  const isOtherPropertiesContainsData = React.useMemo(() => {
    if (state.otherCustomStateProperties) {
      return Object.values(state.otherCustomStateProperties).some((value) => value !== '');
    }
    return false;
  }, [state.otherCustomStateProperties]);

  return {
    state,
    setState,
    setDateState,

    setTableTabs,

    setSelectedTab,

    setSearchState,
    setColumnVisibility,
    onPageChange,
    onRowsPerPageChange,
    setOtherCustomStateProperties,
    isOtherPropertiesContainsData,
    resetState,
  };
};
