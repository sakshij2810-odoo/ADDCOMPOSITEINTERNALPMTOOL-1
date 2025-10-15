import React from 'react';
import { Breadcrumbs, Card, CardContent, Box } from '@mui/material';
import { Calendar as BigCalendar, Views, momentLocalizer } from 'react-big-calendar';
import moment from 'moment';
import 'react-big-calendar/lib/css/react-big-calendar.css';
import './Calender.css';
import { PageLoader } from 'src/mui-components/PageLoader/PageLoader';
import { useSelector } from 'react-redux';

import { useDispatchWrapper } from 'src/hooks';

import { PageContainer } from 'src/components/container/PageContainer';
import { fetchTaskCalenderAsync, ILoadState, IStoreState } from 'src/redux';
import { CustomBreadcrumbs } from 'src/components/custom-breadcrumbs';
import { ButtonWithWriteAccess } from 'src/security/components/ButtonWithWriteAccess';
import { paths } from 'src/routes/paths';
import { MODULE_KEYS } from 'src/constants/enums';
import { Iconify } from 'src/components/iconify';

const localizer = momentLocalizer(moment);
const Calendar = BigCalendar as any;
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
  const { list, loading } = useSelector((storeState: IStoreState) => storeState.tasks.calenderList);
  const dispatch = useDispatchWrapper();

  React.useEffect(() => {
    dispatch(fetchTaskCalenderAsync());
  }, []);

  return (
    <PageLoader loading={loading === ILoadState.pending}>
      <PageContainer title="Task Calender" description="this is inner page">
        <CustomBreadcrumbs
          heading="Tasks Calender"
          links={[{ name: 'Tasks', href: paths.dashboard.users }, { name: 'Task Calender' }]}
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
            <Box
              sx={{
                '& .rbc-btn-group:first-child button[type="button"]:hover': {
                  backgroundColor: 'primary.main',
                  color: '#fff',
                  borderColor: 'primary.main',
                },
                '& .rbc-event': {
                  backgroundColor: 'primary.main',
                  color: '#fff',
                  borderColor: 'primary.main',
                },
                '& .rbc-active': {
                  backgroundColor: 'primary.main',
                  color: '#fff',
                  borderColor: 'primary.main',
                },
              }}
            >
              <Calendar
                selectable
                events={list}
                defaultView="month"
                scrollToTime={new Date(1970, 1, 1, 6)}
                defaultDate={new Date()}
                localizer={localizer}
                style={{ height: 'calc(100vh - 350px' }}
                showMultiDayTimes
                timeslots={4}
              />
            </Box>
          </CardContent>
        </Card>
      </PageContainer>
    </PageLoader>
  );
};
