import React from 'react';
import { Card, CardContent, Theme } from '@mui/material';
//@ts-ignore
import { Calendar, Views, momentLocalizer } from 'react-big-calendar';
import moment from 'moment';
import 'react-big-calendar/lib/css/react-big-calendar.css';
import './Calender.css';
import { PageLoader } from '../../../../mui-components/PageLoader/PageLoader';
import { Breadcrumb } from '../../../../layout/fullLayout/breadcrumb/Breadcrumb';
import { makeStyles } from '@mui/styles';
import { useSelector } from 'react-redux';
import { IStoreState } from '../../../../redux/initialStoreState';
import { LoadState } from '../../../../constants/enums';
import { useDispatchWrapper } from '../../../../hooks';
import { fetchTaskCalenderAysnc } from '../../../../redux/taskCalender/tasksCalenderActions';
import { PageContainer } from '../../../../components/container/PageContainer';

const useStyles = makeStyles((theme: Theme) => ({
  calendar: {
    /* Your calendar styling here */
    "& .rbc-btn-group:first-child button[type='button']:hover": {
      backgroundColor: theme.palette.primary.main + ' !important',
      color: '#fff !important',
      borderColor: theme.palette.primary.main + ' !important',
    },
    '& .rbc-event': {
      backgroundColor: theme.palette.primary.main + ' !important',
      color: '#fff !important',
      borderColor: theme.palette.primary.main + ' !important',
    },
    '& .rbc-active': {
      backgroundColor: theme.palette.primary.main + ' !important',
      color: '#fff !important',
      borderColor: theme.palette.primary.main + ' !important',
    },
  },
}));

const localizer = momentLocalizer(moment);
export const TaskCalender: React.FC = () => {
  const BCrumb = [
    {
      to: '/dashboard',
      title: 'Dashboard',
    },
    {
      title: 'task-calender',
    },
  ];
  const { list, loading } = useSelector((storeState: IStoreState) => storeState.calender);
  const dispatch = useDispatchWrapper();
  const classes = useStyles();

  React.useEffect(() => {
    dispatch(fetchTaskCalenderAysnc());
  }, []);

  return (
    <PageLoader loading={loading === LoadState.InProgress}>
      <PageContainer title="Task Calender" description="this is inner page">
        <Breadcrumb title="Tasks Calender" items={BCrumb} />
        <Card>
          <CardContent>
            <Calendar
              selectable
              events={list}
              defaultView="month"
              scrollToTime={new Date(1970, 1, 1, 6)}
              defaultDate={new Date()}
              localizer={localizer}
              style={{ height: 'calc(100vh - 350px' }}
              className={classes.calendar}
              showMultiDayTimes
              timeslots={4}
            />
          </CardContent>
        </Card>
      </PageContainer>
    </PageLoader>
  );
};
