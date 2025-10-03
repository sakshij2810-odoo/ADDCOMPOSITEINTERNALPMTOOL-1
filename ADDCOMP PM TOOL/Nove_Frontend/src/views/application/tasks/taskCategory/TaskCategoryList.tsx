import { Avatar, Box, Button, MenuItem, Typography } from '@mui/material';
import moment from 'moment';
import React, { useEffect, useState } from 'react';
import { useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { StatusRenderer } from '../../../../mui-components/ActiveInActiveStatus/ActiveInActiveStatus';
import { StandardCard } from '../../../../components/Cards';
import LoadingDialog from '../../../../mui-components/Dialogs/LoadingDialog';
import { StandardTableActions } from '../../../../mui-components/StandardTableActions/StandardTableActions';
import { DataTable } from '../../../../mui-components/TableV1/DataTable';
import { DateFilterDropdown } from '../../../../mui-components/TableV1/components/DateFilterDropdown/DateFilterDropdown';
import { useDateFilter } from '../../../../mui-components/TableV1/hooks/useDateFilter';
import {
  IDataTableProps,
  MobileLogoRenderType,
  RenderType,
} from '../../../../mui-components/TableV1/interfaces/IDataTableProps';
import { CSVExportPlugin, RefreshPlugin, SearchPlugin } from '../../../../mui-components/TableV1/plugins';
import { PageContainer } from '../../../../components/container/PageContainer';
import { CustomSelect } from '../../../../mui-components/formsComponents';
import { CustomDatePicker } from '../../../../mui-components/formsComponents/CustomDatePicker';
import { LoadState, MODULE_IDS } from '../../../../constants/enums';
import { useDispatchWrapper } from '../../../../hooks';
import { IStoreState } from '../../../../redux/initialStoreState';
import { showMessage } from '../../../../redux/messages/messagesActions';
import { IScheduleTask } from '../../../../redux/scheduleTask/scheduleTask.types';
import { initialTaskCategory } from '../../../../redux/taskCategory/defaultState';
import { ITaskCategory } from '../../../../redux/taskCategory/taskCategory.types';
import {
  clearTaskCategoryState,
  fetchTaskCategoryListAsync,
  upsertTaskCategoryAsync,
} from '../../../../redux/taskCategory/taskCategoryActions';
import { ManageTaskCategory } from './ManageTaskCategory';
import { useBillingCompanyContext } from '../../../../providers';
import { ICSVDataFormat } from '../../../../mui-components/TableV1/plugins/CSVExportPlugin/interfaces/ICSVExportPluginProps';
import { api } from '../../../../api/api';
import { CSVNew } from '../../../../mui-components/TableV1/plugins/CSVExportPlugin/CSVNew';
import { IQueryParams } from '../../../../redux/common/common.types';
import { getSearchQuery } from '../../../../redux/common/helpers';
import { RoleBasedCustomButton } from '../../../../security/RoleBasedComponents/RoleBasedCustomButton/RoleBasedCustomButton';

export const TaskCategoryList: React.FC = () => {
  const navigate = useNavigate();

  const dispatch = useDispatchWrapper();
  const [selectedCategory, setSelectedCategory] = React.useState<ITaskCategory | null>(null);
  const [saveLoading, setSaveLoading] = React.useState<boolean>(false);

  const { list, totalRecords, loading } = useSelector(
    (storeState: IStoreState) => storeState.taskCategory
  );

  const [status, setStatus] = useState<ITaskCategory['status'] | '-1'>('ACTIVE');
  const [searchColumns, setSearchColumns] = useState<string[]>(['category_name']);
  const customer = useBillingCompanyContext();
  const [search, setSearch] = useState<string>('');
  const [pagination, setPagination] = useState<{
    pageNumber: number;
    rowsPerPage: number;
  }>({ pageNumber: 1, rowsPerPage: 10 });
  const { date, type, handleDateSelectChange, dateDropdownList, setDate } = useDateFilter({
    defaultType: 'last28Days',
  });

  const handleToggleScheduleTask = () => {
    setSelectedCategory(initialTaskCategory);
  };
  const handleAddCategory = () => {
    setSelectedCategory(null);
    fetchList();
  };

  // handle delete/ active an item from list
  const handleActiveInactiveItem = (data: ITaskCategory) => {
    dispatch(
      upsertTaskCategoryAsync(data, (isSuccess) => {
        if (isSuccess) {
          fetchList();
        }
        setSaveLoading(false);
      })
    );
  };

  const taskCategoryProps: IDataTableProps = {
    isPagination: true,
    totalRecords: totalRecords,
    rowsPerPageOptions: pagination.rowsPerPage,
    isDataLoading: loading !== LoadState.Loaded,
    uniqueRowKeyName: 'id',
    tableCommandBarProps: {
      leftItems: {
        customPlugins: [
          {
            key: 'status',
            onRender: () => (
              <CustomSelect
                sx={{ minWidth: '120px' }}
                value={status}
                onChange={(e: any) => setStatus(e.target.value as 'ACTIVE')}
              >
                <MenuItem value="-1">All Status</MenuItem>
                <MenuItem value="ACTIVE">Active</MenuItem>
                <MenuItem value="INACTIVE">Inactive</MenuItem>
              </CustomSelect>
            ),
          },
          {
            key: 'byDate',
            onRender: () => (
              <DateFilterDropdown
                value={type}
                options={dateDropdownList}
                onChange={handleDateSelectChange}
              />
            ),
          },
          {
            key: 'fromDate',
            onRender: () =>
              type === 'custom' ? (
                <CustomDatePicker
                  sx={{ minWidth: '150px' }}
                  value={date.fromDate}
                  onChange={(newValue) => {
                    const newDate = moment(newValue).format('YYYY-MM-DD');
                    setDate({ ...date, fromDate: newDate });
                  }}
                />
              ) : (
                <></>
              ),
          },
          {
            key: 'toDate',
            onRender: () =>
              type === 'custom' ? (
                <CustomDatePicker
                  sx={{ minWidth: '150px' }}
                  value={date.toDate}
                  onChange={(newValue) => {
                    const newDate = moment(newValue).format('YYYY-MM-DD');
                    setDate({ ...date, toDate: newDate });
                  }}
                />
              ) : (
                <></>
              ),
          },
          {
            key: 'csvExport',
            onRender: () => (
              <CSVNew
                columns={[
                  {
                    columnName: 'expense_category_name',
                    fieldName: 'expense_category_name',
                    width: 20,
                  },
                  {
                    columnName: 'category_manager_name',
                    fieldName: 'category_manager_name',
                    width: 20,
                  },
                  {
                    columnName: 'billing_company_name',
                    fieldName: 'billing_company_name',
                    width: 20,
                  },

                  {
                    columnName: 'status',
                    fieldName: 'status',
                    width: 20,
                  },
                ]}
                onExportButtonClick={() =>
                  fetchCategoryData(
                    {
                      status,
                      page: pagination.pageNumber,
                      rowsPerPage: pagination.rowsPerPage,
                      columns: searchColumns,
                      value: search,
                    },
                    customer.comapny.customer_uuid || ''
                  )
                }
                filePrefixName={'Task Category Report'}
              />
            ),
          },
          {
            key: 'refresh',
            onRender: () => <RefreshPlugin onClick={fetchList} />,
          },
        ],
      },
      rightItems: {
        plugins: {},
        customPlugins: [
          {
            key: 'search',
            onRender: () => {
              return (
                <SearchPlugin
                  selectedDropdownValue={searchColumns}
                  dropdownOptions={[{ label: 'Category Name', value: 'category_name' }]}
                  onDropdownChange={(value) => setSearchColumns(value)}
                  onChange={(newValue) => {
                    setSearch(newValue);
                  }}
                />
              );
            },
          },
        ],
      },
    },
    mobileLogo: {
      type: MobileLogoRenderType.reactNode,
      onMobileLogoRender: (data: any) => {
        return (
          <Avatar
            sx={{
              width: 45,
              height: 45,
              color: '#fff',
              ml: '-8px',
              mr: 2,
            }}
          ></Avatar>
        );
      },
    },
    columns: [
      {
        key: 'view',
        headerName: 'Actions',
        fieldName: '',
        renderType: RenderType.CUSTOM_RENDER,
        onRowCellRender: (value, row: ITaskCategory) => {
          return (
            <StandardTableActions
              status={row.status}
              onDeleteClick={() => {
                handleActiveInactiveItem({ ...row, status: 'INACTIVE' });
              }}
              onReactiveClick={() => {
                handleActiveInactiveItem({ ...row, status: 'ACTIVE' });
              }}
              onEditClick={() => {
                setSelectedCategory(row);
              }}
            />
          );
        },
      },
      {
        key: 'status',
        headerName: 'Status',
        fieldName: 'status',
        exportCellWidth: 30,
        renderType: RenderType.CHIP_WARNING,
        onRowCellRender: (value, row: IScheduleTask) => {
          return <StatusRenderer status={row.status} />;
        },
      },
      {
        key: 'category_name',
        headerName: 'Category Name',
        fieldName: 'category_name',
        exportCellWidth: 40,
        renderType: RenderType.CUSTOM_RENDER,
      },
      {
        key: 'description',
        headerName: 'Description',
        fieldName: 'description',
        exportCellWidth: 40,
        renderType: RenderType.CUSTOM_RENDER,
      },
    ],
    items: list,
    onPageChange: (newPageNumber: number) => {
      setPagination({ ...pagination, pageNumber: newPageNumber });
    },
    onRowsPerPageChange: (pageNumber: number, rowsPerPage: number) => {
      setPagination({
        pageNumber: pageNumber,
        rowsPerPage: rowsPerPage,
      });
    },
  };

  const fetchList = () => {
    if (customer.comapny.customer_uuid) {
      dispatch(
        fetchTaskCategoryListAsync(
          {
            status: status,
            page: pagination.pageNumber,
            rowsPerPage: pagination.rowsPerPage,
            columns: searchColumns,
            value: search,
            fromDate: date.fromDate,
            toDate: date.toDate,
          },
          customer.comapny.customer_uuid
        )
      );
    }
  };
  const fetchCategoryData = async (
    queryParams: IQueryParams,
    billing_company_uuid: string
  ): Promise<ICSVDataFormat[]> => {
    try {
      let searchQuery = getSearchQuery(queryParams);
      if (billing_company_uuid) {
        searchQuery += `&billing_company_uuid=${billing_company_uuid}`;
      }

      const finalUrl = `/expense/get-expense-category${queryParams}`;

      const res = await api.get(finalUrl);
      return res.data.data;
    } catch (err: any) {
      const errorMessage = err.response?.data?.message || 'Failed to export CSV data';
      throw new Error(errorMessage);
    }
  };

  useEffect(() => {
    fetchList();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pagination, date, status, search, date]);

  useEffect(() => {
    return () => {
      dispatch(clearTaskCategoryState());
    };
  }, []);
  return (
    <PageContainer title="Task Category" description="this is inner page">
      <StandardCard>
        <Box
          display={'flex'}
          justifyContent={'space-between'}
          sx={{
            mx: 5,
            my: 2,
          }}
        >
          <Typography variant="h2" fontWeight={'700'}>
            Task Category List
          </Typography>
          <RoleBasedCustomButton
            moduleId={MODULE_IDS.TASK_CATEGORY}
            variant="contained"
            onClick={handleToggleScheduleTask}
          >
            Add new Category
          </RoleBasedCustomButton>
        </Box>

        <DataTable {...taskCategoryProps} />
      </StandardCard>
      {selectedCategory && (
        <ManageTaskCategory
          category={selectedCategory}
          onAdd={handleAddCategory}
          onClose={() => setSelectedCategory(null)}
        />
      )}
      <LoadingDialog open={saveLoading} />
    </PageContainer>
  );
};
