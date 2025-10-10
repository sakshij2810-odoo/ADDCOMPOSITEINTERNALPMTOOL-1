import React from 'react';
import { Breadcrumbs, Card, CardContent, Theme } from '@mui/material';
//@ts-ignore
import { Calendar, Views, momentLocalizer } from 'react-big-calendar';
import moment from 'moment';
import 'react-big-calendar/lib/css/react-big-calendar.css';
import './Calender.css';
import { PageLoader } from 'src/mui-components/PageLoader/PageLoader';
// Using CustomBreadcrumbs instead

// Old Breadcrumb replaced with CustomBreadcrumbs
// import { Breadcrumb } from 'src/layout/fullLayout/breadcrumb/Breadcrumb';
import { makeStyles } from '@mui/styles';
import { useSelector } from 'react-redux';

import { useDispatchWrapper } from 'src/hooks';
import { fetchTaskCalenderAysnc } from 'src/redux/child-reducers/taskCalender/tasksCalenderActions';
import { PageContainer } from 'src/components/container/PageContainer';
import { ILoadState, IStoreState } from 'src/redux';
import { CustomBreadcrumbs } from 'src/components/custom-breadcrumbs';
import { ButtonWithWriteAccess } from 'src/security/components/ButtonWithWriteAccess';
import { paths } from 'src/routes/paths';
import { MODULE_KEYS } from 'src/constants/enums';
import { Iconify } from 'src/components/iconify';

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
  const { list, loading } = useSelector(
    (storeState: IStoreState) => storeState.calender.calenderList
  );
  const dispatch = useDispatchWrapper();
  const classes = useStyles();

  React.useEffect(() => {
    dispatch(fetchTaskCalenderAysnc());
  }, []);

  return (
    <PageLoader loading={loading === ILoadState.pending}>
      <PageContainer title="Task Calender" description="this is inner page">
        <CustomBreadcrumbs
          heading="Tasks Calender"
          links={[{ name: 'Tasks', href: paths.dashboard.users }, { name: 'Task List' }]}
          action={
            <ButtonWithWriteAccess
              module={MODULE_KEYS.USERS}
              //  component={RouterLink}
              onClick={() => {}}
              variant="contained"
              startIcon={<Iconify icon="mingcute:add-line" />}
            >
              Create New Task
            </ButtonWithWriteAccess>
          }
          sx={{ mb: { xs: 3, md: 5 } }}
        />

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
