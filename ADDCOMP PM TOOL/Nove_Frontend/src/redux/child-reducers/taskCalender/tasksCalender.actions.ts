import { createAsyncThunk } from '@reduxjs/toolkit';
import axios_base_api from 'src/utils/axios-base-api';
import { showMessage } from 'src/redux/child-reducers/messages/messages.actions';
import moment from 'moment';
import { ITaskCalender } from './tasksCalender.types';

// Mapper utility to transform backend task data to calendar format
const mapBackendCalendarToFrontend = (backendItem: any): ITaskCalender => {
  const startDate = backendItem.start_date || backendItem.create_ts;
  const endDate = backendItem.end_date || backendItem.deadline || startDate;
  
  const taskUuid = String(backendItem.task_module_wise_uuid || backendItem.task_uuid || '');
  const taskTitle = String(backendItem.task_name || backendItem.title || 'Untitled Task');
  
  const parsedStart = moment(startDate);
  const parsedEnd = moment(endDate);
  
  return {
    task_uuid: taskUuid,
    title: taskTitle,
    start: parsedStart.isValid() ? parsedStart.toDate() : new Date(),
    end: parsedEnd.isValid() ? parsedEnd.toDate() : new Date(),
  };
};

// Fetch task calendar async thunk
export const fetchTaskCalenderAsync = createAsyncThunk(
  'tasksCalender/fetchTaskCalenderAsync',
  async (_, thunkAPI) => {
    try {
      const res = await axios_base_api.get('/task/get-task-list');
      const rawData: any[] = res.data.data;
      const data: ITaskCalender[] = rawData.map(mapBackendCalendarToFrontend);

      return data;
    } catch (err: any) {
      thunkAPI.dispatch(
        showMessage({
          type: 'error',
          message: err.response?.data?.message || 'Failed to fetch task calendar',
          displayAs: 'snackbar',
        })
      );
      return thunkAPI.rejectWithValue(
        err.response?.data?.message || 'Failed to fetch task calendar'
      );
    }
  }
);
