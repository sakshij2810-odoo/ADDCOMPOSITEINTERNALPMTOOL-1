import { useState, useEffect } from 'react';
import { Box, Card, Typography, Button, Alert, AlertTitle, Stack, TextField, Divider, FormControl, InputLabel, Select, MenuItem, Paper } from '@mui/material';
import { DashboardContent } from 'src/layouts/dashboard';
import { CustomBreadcrumbs } from 'src/components/custom-breadcrumbs';
import { Iconify } from 'src/components/iconify';
import { useAuthContext } from 'src/auth/hooks';

const CALENDAR_VIEWS = [
  { value: 'MONTH', label: 'Month View' },
  { value: 'WEEK', label: 'Week View' },
  { value: 'AGENDA', label: 'Agenda View' },
];

export const GoogleCalendarIframeView = () => {
  const { user } = useAuthContext();
  const [calendarId, setCalendarId] = useState('');
  const [calendarView, setCalendarView] = useState('MONTH');
  const [showCalendar, setShowCalendar] = useState(false);
  const [iframeError, setIframeError] = useState(false);

  const userEmail = user?.personal_email || user?.email || '';

  useEffect(() => {
    if (userEmail) {
      setCalendarId(userEmail);
    }
  }, [userEmail]);

  const getCalendarUrl = () => {
    const baseUrl = 'https://calendar.google.com/calendar/embed';
    const params = new URLSearchParams({
      src: calendarId,
      ctz: Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC',
      mode: calendarView,
      showTitle: '0',
      showNav: '1',
      showPrint: '0',
      showTabs: '1',
      showCalendars: '0',
      showTz: '1',
    });
    return `${baseUrl}?${params.toString()}`;
  };

  const handleLoadCalendar = () => {
    if (calendarId) {
      setShowCalendar(true);
      setIframeError(false);
    }
  };

  const handleOpenInNewTab = () => {
    window.open('https://calendar.google.com', '_blank');
  };

  const handleIframeError = () => {
    setIframeError(true);
  };

  return (
    <DashboardContent>
      <CustomBreadcrumbs
        heading="Google Calendar"
        links={[
          { name: 'Google Services' },
          { name: 'Google Calendar' },
        ]}
        sx={{ mb: 3 }}
      />

      <Alert severity="info" sx={{ mb: 3 }}>
        <AlertTitle>Read-Only View</AlertTitle>
        The embedded Google Calendar is <strong>read-only</strong>. You can view events but cannot
        create or edit them directly in the embed. For full functionality, click "Open in New Tab"
        or use the Google Calendar API integration.
      </Alert>

      <Stack spacing={3}>
        <Card sx={{ p: 3 }}>
          <Typography variant="h6" gutterBottom>
            Calendar Settings
          </Typography>

          <Stack direction={{ xs: 'column', md: 'row' }} spacing={2} sx={{ mt: 2 }}>
            <TextField
              fullWidth
              label="Calendar ID (Email)"
              placeholder="your-email@gmail.com"
              value={calendarId}
              onChange={(e) => setCalendarId(e.target.value)}
              helperText="Enter your Google account email or a public calendar ID"
            />

            <FormControl sx={{ minWidth: 200 }}>
              <InputLabel>View Mode</InputLabel>
              <Select
                value={calendarView}
                label="View Mode"
                onChange={(e) => {
                  setCalendarView(e.target.value);
                  if (showCalendar) {
                    setShowCalendar(false);
                    setTimeout(() => setShowCalendar(true), 100);
                  }
                }}
              >
                {CALENDAR_VIEWS.map((view) => (
                  <MenuItem key={view.value} value={view.value}>
                    {view.label}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>

            <Button
              variant="contained"
              onClick={handleLoadCalendar}
              disabled={!calendarId}
              startIcon={<Iconify icon="mdi:calendar" />}
              sx={{ height: 56 }}
            >
              Load Calendar
            </Button>

            <Button
              variant="outlined"
              onClick={handleOpenInNewTab}
              startIcon={<Iconify icon="mdi:open-in-new" />}
              sx={{ height: 56 }}
            >
              Open in New Tab
            </Button>
          </Stack>
        </Card>

        {showCalendar && (
          <Card sx={{ p: 0, overflow: 'hidden' }}>
            {iframeError ? (
              <Box sx={{ p: 4, textAlign: 'center' }}>
                <Alert severity="error" sx={{ mb: 2 }}>
                  <AlertTitle>Calendar Could Not Be Loaded</AlertTitle>
                  The calendar could not be embedded. This may be because:
                  <ul style={{ textAlign: 'left', marginTop: 8 }}>
                    <li>The calendar is not public</li>
                    <li>The calendar ID is incorrect</li>
                    <li>Your browser is blocking the iframe</li>
                  </ul>
                </Alert>
                <Button
                  variant="contained"
                  onClick={handleOpenInNewTab}
                  startIcon={<Iconify icon="mdi:open-in-new" />}
                >
                  Open Google Calendar in New Tab
                </Button>
              </Box>
            ) : (
              <Box
                sx={{
                  position: 'relative',
                  width: '100%',
                  height: 0,
                  paddingBottom: '75%',
                  overflow: 'hidden',
                }}
              >
                <iframe
                  src={getCalendarUrl()}
                  style={{
                    position: 'absolute',
                    top: 0,
                    left: 0,
                    width: '100%',
                    height: '100%',
                    border: 'none',
                  }}
                  title="Google Calendar"
                  onError={handleIframeError}
                />
              </Box>
            )}
          </Card>
        )}

        {!showCalendar && (
          <Paper
            sx={{
              p: 6,
              textAlign: 'center',
              bgcolor: 'background.neutral',
              border: '2px dashed',
              borderColor: 'divider',
            }}
          >
            <Iconify icon="mdi:calendar-blank" width={64} sx={{ color: 'text.disabled', mb: 2 }} />
            <Typography variant="h6" color="text.secondary">
              Enter a Calendar ID and click "Load Calendar" to view
            </Typography>
            <Typography variant="body2" color="text.disabled" sx={{ mt: 1 }}>
              Use your Google account email or a public calendar ID
            </Typography>
          </Paper>
        )}

        <Divider />

        <Card sx={{ p: 3 }}>
          <Typography variant="h6" gutterBottom>
            Making Your Calendar Public (Required for Embedding)
          </Typography>
          <Typography variant="body2" color="text.secondary" paragraph>
            To embed your Google Calendar, it must be made public. Follow these steps:
          </Typography>
          <Stack spacing={1} sx={{ pl: 2 }}>
            <Typography variant="body2" color="text.secondary">
              1. Go to calendar.google.com
            </Typography>
            <Typography variant="body2" color="text.secondary">
              2. Click the settings gear icon and select "Settings"
            </Typography>
            <Typography variant="body2" color="text.secondary">
              3. Select your calendar from the left sidebar
            </Typography>
            <Typography variant="body2" color="text.secondary">
              4. Scroll to "Access permissions for events"
            </Typography>
            <Typography variant="body2" color="text.secondary">
              5. Check "Make available to public"
            </Typography>
          </Stack>

          <Alert severity="warning" sx={{ mt: 2 }}>
            Making your calendar public means anyone with the link can see your events. Only make
            calendars public if you're comfortable with this.
          </Alert>
        </Card>

        <Card sx={{ p: 3 }}>
          <Typography variant="h6" gutterBottom>
            Future Integration Roadmap
          </Typography>
          <Typography variant="body2" color="text.secondary" paragraph>
            We are working on deeper Google Calendar API integration that will enable:
          </Typography>
          <Stack spacing={1} sx={{ pl: 2 }}>
            <Typography variant="body2" color="text.secondary">
              • Create and edit events directly from the application
            </Typography>
            <Typography variant="body2" color="text.secondary">
              • Sync Work Package deadlines with Calendar events
            </Typography>
            <Typography variant="body2" color="text.secondary">
              • Automatic meeting scheduling for project milestones
            </Typography>
            <Typography variant="body2" color="text.secondary">
              • Team availability visualization
            </Typography>
          </Stack>
        </Card>
      </Stack>
    </DashboardContent>
  );
};

export default GoogleCalendarIframeView;
