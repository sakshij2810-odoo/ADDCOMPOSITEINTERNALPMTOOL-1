import React, { useEffect, useState } from 'react';
import { Box, Chip, Grid, MenuItem, Select } from '@mui/material';
import { Formik, useFormik } from 'formik';
import moment, { weekdays } from 'moment';
import { IScheduleTask } from '../../../../redux/scheduleTask/scheduleTask.types';
import { initialScheduleTask } from '../../../../redux/scheduleTask/defaultState';
import { useDispatchWrapper, useLoggedInUserInfo } from '../../../../hooks';
import { Dialog } from '../../../../mui-components/Dialogs/Dialog';
import {
  ControlledCustomSelect,
  CustomFormLabel,
  CustomTextField,
} from '../../../../mui-components/formsComponents';
import { UsersAutoSearch } from '../../../../mui-components/AutoCompleteSearches/UsersAutoSearch';
import {
  CustomDatePicker,
  CustomTimePicker,
} from '../../../../mui-components/formsComponents/CustomDatePicker';
import {
  STANDARD_APP_TIME_FORMAT,
  STANDARD_APP_TWENTY_FOUR_HOUR_FORMAT,
  schedule_task_types,
  task_day_of_month_options,
  task_day_of_week_options,
  task_month_options,
} from '../../../../constants/constants';
import { FileUploadOutlined } from '@mui/icons-material';
import {
  clearScheduleTask,
  upsertScheduleTaskAsync,
} from '../../../../redux/scheduleTask/scheduleTaskActions';
import { ProjectAutoSearch } from '../../../../mui-components/AutoCompleteSearches/ProjectAutoSearch/ProjectAutoSearch';
import { FileUpload } from '../../../../mui-components/FileUpload/FileUpload';
import { TaskCategoryAutoSeach } from '../../../../mui-components/AutoCompleteSearches/TaskCategoryAutoSearch/TaskCategoryAutoSearch';

export interface IManageScheduleTask {
  task: IScheduleTask;
  onAdd: (newTask: IScheduleTask, file: any) => void;
  onClose: () => void;
}

export const ManageScheduleTask: React.FC<IManageScheduleTask> = (props) => {
  const { task, onAdd, onClose } = props;
  const dispatch = useDispatchWrapper();
  const [file, setFile] = useState<any>(null);
  const { values, errors, handleChange, handleSubmit, setValues, setFieldValue } = useFormik({
    initialValues: task
      ? {
          ...task,
          // timeinhrs: moment(task.timeInHrs).toString(),
        }
      : initialScheduleTask,
    validate: (values) => {
      const errors: any = {};
      if (!values.title) {
        errors.title = '*Title is required field';
      }
      if (!values.type_uuid) {
        errors.type_uuid = '*This is required field';
      }
      if (!values.description) {
        errors.description = '*This is required field';
      }
      // if (!values.priority) {
      //     errors.priority = "*This is required field";
      // }
      return errors;
    },
    onSubmit: (values) => {
      onAdd(values, file);
    },
  });

  const { user_uuid, first_name } = useLoggedInUserInfo();
  React.useEffect(() => {
    if (values.assigned_to_uuid && values.assigned_to_uuid?.length > 0) return;
    setValues({
      ...values,
      assigned_to_uuid: user_uuid,
      assigned_to_name: first_name,
    });
  }, [user_uuid]);

  const [list, setList] = React.useState<[]>([]);
  const [loading, setLoading] = React.useState(false);
  const [tablePagination, setTablePagination] = React.useState({
    pageNumber: 1,
    rowsInPerPage: 50,
  });

  // const fetchList = async () => {
  //   try {
  //     setLoading(true);
  //     const res = await api.get(
  //       `/policy/get-all-customer-policy-details?pageNo=${tablePagination.pageNumber}&itemPerPage=${tablePagination.rowsInPerPage}&customer_id=${values.customer}`
  //     );
  //     setList(res.data.data);
  //   } catch (err: any) {
  //     dispatch(
  //       showMessage({
  //         type: "error",
  //         message: err.response.data.message,
  //         displayAs: "snackbar",
  //       })
  //     );
  //   } finally {
  //     setLoading(false);
  //   }
  // };

  // React.useEffect(() => {
  //   fetchList();
  //   // eslint-disable-next-line react-hooks/exhaustive-deps
  // }, [values.customer]);

  useEffect(() => {
    return () => {
      dispatch(clearScheduleTask);
    };
  });
  const ITEM_HEIGHT = 48;
  const ITEM_PADDING_TOP = 8;
  const MenuProps = {
    PaperProps: {
      style: {
        maxHeight: ITEM_HEIGHT * 4.5 + ITEM_PADDING_TOP,
        width: 250,
      },
    },
  };
  return (
    <Dialog
      open={!!task}
      title={task ? 'Edit Schedule Task' : 'Add Schedule Task'}
      onClose={onClose}
      size="sm"
      contentWrappedWithForm={{ onSubmit: handleSubmit }}
      actions={[
        {
          type: 'button',
          label: 'Close',
          variant: 'text',
          onClick: onClose,
        },
        {
          type: 'submit',
          label: 'Save',
          variant: 'contained',
        },
      ]}
    >
      <Grid container spacing={1}>
        <Grid item xs={12} lg={12}>
          <CustomFormLabel>Title</CustomFormLabel>
          <CustomTextField
            name="title"
            variant="outlined"
            size="small"
            type="text"
            fullWidth
            value={values.title}
            error={errors.title ? true : false}
            helperText={errors.title}
            onChange={handleChange}
          />
        </Grid>
        <Grid item xs={12} lg={12}>
          <CustomFormLabel>Description</CustomFormLabel>
          <CustomTextField
            name="description"
            variant="outlined"
            size="small"
            type="text"
            fullWidth
            value={values.description}
            multiline
            rows={4}
            error={errors.description ? true : false}
            helperText={errors.description}
            onChange={handleChange}
          />
        </Grid>

        <Grid item xs={12} lg={12}>
          <CustomFormLabel>Schedule Type</CustomFormLabel>
          <ControlledCustomSelect
            variant="outlined"
            size="small"
            fullWidth
            displayEmpty
            value={values.task_type}
            onChange={(e) => {
              setFieldValue('task_type', e.target.value);
            }}
            placeholder="Select One"
            options={schedule_task_types.map((item) => {
              return {
                label: item.label,
                value: item.value,
              };
            })}
            error={errors.type ? true : false}
            helperText={errors.type}
          />
        </Grid>
        {values.task_type === 'yearly' && (
          <Grid item xs={12} md={12}>
            <CustomFormLabel>Select Month</CustomFormLabel>
            <ControlledCustomSelect
              variant="outlined"
              size="small"
              fullWidth
              displayEmpty
              value={values.task_month}
              onChange={(e) => {
                setFieldValue('task_month', e.target.value);
              }}
              placeholder="Select One"
              options={task_month_options.map((item) => {
                return {
                  label: item.label,
                  value: item.value,
                };
              })}
              error={errors.type ? true : false}
              helperText={errors.type}
            />
          </Grid>
        )}
        {values.task_type === 'date' && (
          <Grid item xs={12} md={12}>
            <CustomFormLabel>Select Date</CustomFormLabel>
            <CustomDatePicker
              value={moment(values.task_date).format('YYYY-MM-DD') || ''}
              fullWidth
              onChange={(date) => {
                setFieldValue('task_date', date);
              }}
            />
          </Grid>
        )}
        {values.task_type === 'yearly' && (
          <Grid item xs={12} md={12}>
            <CustomFormLabel>Select Date</CustomFormLabel>
            <CustomDatePicker
              value={moment(values.task_date).format('YYYY-MM-DD') || ''}
              fullWidth
              onChange={(date) => {
                const selectedDate = moment(date);
                const day = selectedDate.format('DD');
                const month = selectedDate.format('MM');
                const year = selectedDate.format('YYYY');
                setFieldValue('task_day_of_month', day);
                setFieldValue('task_month', month);
                setFieldValue('task_year', year);
              }}
            />
          </Grid>
        )}
        {values.task_type === 'monthly' && (
          <Grid item xs={12} md={12}>
            <CustomFormLabel>Choose day of month</CustomFormLabel>
            <ControlledCustomSelect
              variant="outlined"
              size="small"
              fullWidth
              displayEmpty
              value={values.task_day_of_month}
              onChange={(e) => {
                setFieldValue('task_day_of_month', e.target.value);
              }}
              placeholder="Select One"
              options={task_day_of_month_options.map((item) => {
                return {
                  label: item.label,
                  value: item.value,
                };
              })}
              error={errors.type ? true : false}
              helperText={errors.type}
            />
          </Grid>
        )}
        {values.task_type === 'weekly' && (
          <Grid item xs={12} md={12}>
            <CustomFormLabel>Choose The day</CustomFormLabel>
            <ControlledCustomSelect
              variant="outlined"
              size="small"
              fullWidth
              displayEmpty
              value={values.task_day_of_week}
              onChange={(e) => {
                setFieldValue('task_day_of_week', e.target.value);
              }}
              placeholder="Select One"
              options={task_day_of_week_options.map((item) => {
                return {
                  label: item.label,
                  value: item.value,
                };
              })}
              error={errors.type ? true : false}
              helperText={errors.type}
            />
          </Grid>
        )}
        {values.task_type === 'weekdays' && (
          <Grid item xs={12} md={12}>
            <CustomFormLabel>Choose Multiple Days</CustomFormLabel>
            <Select
              id="task_weekdays"
              name="task_weekdays"
              multiple
              fullWidth
              value={values.task_weekdays}
              onChange={handleChange}
              renderValue={(selected) => (
                <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
                  {selected.map((value) => (
                    <Chip key={value} label={value} />
                  ))}
                </Box>
              )}
              MenuProps={MenuProps}
            >
              {task_day_of_week_options.map((item) => (
                <MenuItem
                  key={item.value}
                  value={item.value}
                  // style={getStyles(name, personName, theme)}
                >
                  {item.label}
                </MenuItem>
              ))}
            </Select>
          </Grid>
        )}
        {/* {
                    values.task_type === "weekdays" && (
                        <Grid item xs={12} md={12}>
                            <CustomFormLabel>Choose Multiple Days</CustomFormLabel>
                            <ControlledCustomSelect
                                variant="outlined"
                                size="small"
                                fullWidth
                                displayEmpty
                                value={values.task_weekdays}
                                onChange={(e) => {
                                    const valueArray = e.target.value as string[];
                                    const selectedValue = Number(valueArray[valueArray.length - 1]);
                                    setFieldValue("task_weekdays", [...values.task_weekdays, selectedValue]);
                                }}
                                placeholder="Select One"
                                options={task_day_of_week_options.map((item) => {
                                    return {
                                        label: item.label,
                                        value: item.value,
                                    };
                                })}
                                multiple
                                error={errors.type ? true : false}
                                helperText={errors.type}
                            />
                        </Grid>
                    )
                } */}
        {values.task_type === 'interval' && (
          <Grid item xs={12} lg={12}>
            <CustomFormLabel>Select Interval (day)</CustomFormLabel>
            <CustomTextField
              name="task_interval"
              variant="outlined"
              size="small"
              type="number"
              fullWidth
              value={values.task_interval}
              error={errors.task_interval ? true : false}
              helperText={errors.task_interval}
              onChange={handleChange}
            />
          </Grid>
        )}
        <Grid item xs={12} md={12}>
          <CustomFormLabel>Time</CustomFormLabel>
          <CustomTimePicker
            fullWidth
            value={values.task_time}
            onChange={(newValue) => {
              setFieldValue('task_time', newValue.format(STANDARD_APP_TWENTY_FOUR_HOUR_FORMAT));
            }}
          />
        </Grid>
        <Grid item xs={12} lg={12}>
          <ProjectAutoSearch
            label="Select Project"
            value={{
              project_name: values.type_name as string,
              project_uuid: values.type_uuid as string,
            }}
            onSelect={(newValue) => {
              setValues({
                ...values,
                type_uuid: newValue.project_uuid,
                type_name: newValue.project_name,
                project_manager: newValue.project_manager_name,
                project_manager_uuid: newValue.project_manager_uuid,
              });
            }}
            error={errors.type_uuid}
          />
        </Grid>
        <Grid item xs={12} lg={12}>
          <TaskCategoryAutoSeach
            label="Select Category"
            value={{
              category_name: values.category_name as string,
              category_uuid: values.category_uuid as string,
            }}
            onSelect={(newValue) => {
              setValues({
                ...values,
                category_name: newValue.category_name,
                category_uuid: newValue.category_uuid,
              });
            }}
            error={errors.category_uuid}
          />
        </Grid>
        <Grid item xs={12} lg={12}>
          <UsersAutoSearch
            label="Assigned To"
            value={{
              name: values.assigned_to_uuid as string,
              uuid: values.assigned_to_name as string,
            }}
            onSelect={(newValue) => {
              setValues({
                ...values,
                assigned_to_name: `${newValue.first_name} ${newValue.last_name || ''}`.trim(),
                assigned_to_uuid: newValue.user_uuid as string,
              });
            }}
            error={errors.assigned_to_uuid}
          />
        </Grid>
        <Grid item xs={12} lg={12}>
          <CustomFormLabel>Priority</CustomFormLabel>
          <ControlledCustomSelect
            variant="outlined"
            size="small"
            fullWidth
            displayEmpty
            value={values.priority}
            onChange={(e) => {
              setFieldValue('priority', e.target.value);
            }}
            placeholder="Select One"
            options={['HIGH', 'MEDIUM', 'LOW'].map((item) => {
              return {
                label: item,
                value: item,
              };
            })}
            error={errors.priority ? true : false}
            helperText={errors.priority}
          />
        </Grid>
        {/* <Grid item xs={12} lg={12}>
                    <CustomFormLabel>Status</CustomFormLabel>
                    <ControlledCustomSelect
                        variant="outlined"
                        size="small"
                        fullWidth
                        displayEmpty
                        value={values.status}
                        onChange={(e) => {
                            setFieldValue("status", e.target.value);
                        }}
                        placeholder="Select One"
                        options={["TODO"].map((item) => {
                            return {
                                label: item,
                                value: item,
                            };
                        })}
                        error={errors.status ? true : false}
                        helperText={errors.status}
                    />
                </Grid> */}
        {/* <Grid item xs={12} lg={12}>
                    <FileUpload
                        value={values.uploadFile}
                        onChange={(file) => setFile(file)}
                    />
                </Grid> */}
      </Grid>
    </Dialog>
  );
};
