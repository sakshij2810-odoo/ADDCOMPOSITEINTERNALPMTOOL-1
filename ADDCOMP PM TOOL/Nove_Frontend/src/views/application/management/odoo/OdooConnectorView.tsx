import { useState, useEffect, useCallback, useRef } from 'react';
import {
  Box, Card, Container, Typography, Button, Stack, Chip, Alert,
  TextField, Switch, FormControlLabel, Divider, CircularProgress,
  Table, TableBody, TableCell, TableContainer, TableHead, TableRow,
  Tooltip, IconButton, LinearProgress,
} from '@mui/material';
import { Icon } from '@iconify/react';
import axios from 'axios';
import { CONFIG } from 'src/config-global';

const API = `${CONFIG.serverBaseUrl}/api/v1/odoo`;

const getHeaders = () => {
  const token = localStorage.getItem('jwt_access_token');
  return token ? { Authorization: `Bearer ${token}` } : {};
};

interface OdooConfig {
  id: number;
  odoo_url: string;
  odoo_db: string;
  odoo_email: string;
  weekly_sync_enabled: boolean;
  last_sync_at: string | null;
  last_synced_odoo_id: number;
  created_at: string;
}

interface SyncLog {
  id: number;
  sync_type: string;
  status: string;
  projects_fetched: number;
  projects_created: number;
  projects_skipped: number;
  tasks_fetched: number;
  tasks_created: number;
  tasks_updated: number;
  tasks_orphaned: number;
  error_message: string | null;
  started_at: string;
  completed_at: string | null;
}

export default function OdooConnectorView() {
  const [config, setConfig] = useState<OdooConfig | null>(null);
  const [logs, setLogs] = useState<SyncLog[]>([]);
  const [loadingConfig, setLoadingConfig] = useState(true);
  const [loadingLogs, setLoadingLogs] = useState(false);
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [testResult, setTestResult] = useState<{ success: boolean; message: string } | null>(null);
  const [syncResult, setSyncResult] = useState<{ success: boolean; message: string } | null>(null);
  const [saveResult, setSaveResult] = useState<{ success: boolean; message: string } | null>(null);
  const syncPollRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const [form, setForm] = useState({
    odoo_url: '',
    odoo_db: '',
    odoo_email: '',
    odoo_api_key: '',
    weekly_sync_enabled: false,
  });

  const fetchConfig = useCallback(async () => {
    try {
      setLoadingConfig(true);
      const res = await axios.get(`${API}/config`, { headers: getHeaders() });
      if (res.data.success && res.data.data) {
        const c = res.data.data;
        setConfig(c);
        setForm({
          odoo_url: c.odoo_url || '',
          odoo_db: c.odoo_db || '',
          odoo_email: c.odoo_email || '',
          odoo_api_key: '',
          weekly_sync_enabled: c.weekly_sync_enabled || false,
        });
      }
    } catch (err) {
      console.error('Failed to load Odoo config', err);
    } finally {
      setLoadingConfig(false);
    }
  }, []);

  const fetchLogs = useCallback(async () => {
    try {
      setLoadingLogs(true);
      const res = await axios.get(`${API}/logs`, { headers: getHeaders() });
      if (res.data.success) setLogs(res.data.data);
    } catch (err) {
      console.error('Failed to load sync logs', err);
    } finally {
      setLoadingLogs(false);
    }
  }, []);

  useEffect(() => {
    fetchConfig();
    fetchLogs();
    return () => {
      if (syncPollRef.current) clearInterval(syncPollRef.current);
    };
  }, [fetchConfig, fetchLogs]);

  const handleSave = async () => {
    if (!form.odoo_url || !form.odoo_db || !form.odoo_email) {
      setSaveResult({ success: false, message: 'URL, database name, and email are required' });
      return;
    }
    if (!config && !form.odoo_api_key) {
      setSaveResult({ success: false, message: 'API key is required for initial setup' });
      return;
    }
    try {
      setSaving(true);
      setSaveResult(null);
      const payload: any = {
        odoo_url: form.odoo_url,
        odoo_db: form.odoo_db,
        odoo_email: form.odoo_email,
        weekly_sync_enabled: form.weekly_sync_enabled,
      };
      if (form.odoo_api_key) payload.odoo_api_key = form.odoo_api_key;
      await axios.post(`${API}/config`, payload, { headers: getHeaders() });
      setSaveResult({ success: true, message: 'Configuration saved successfully' });
      fetchConfig();
    } catch (err: any) {
      setSaveResult({ success: false, message: err.response?.data?.error?.message || 'Failed to save configuration' });
    } finally {
      setSaving(false);
    }
  };

  const handleTest = async () => {
    if (!form.odoo_url || !form.odoo_db || !form.odoo_email || !form.odoo_api_key) {
      setTestResult({ success: false, message: 'Fill in all fields including the API key to test the connection' });
      return;
    }
    try {
      setTesting(true);
      setTestResult(null);
      const res = await axios.post(`${API}/test-connection`, {
        odoo_url: form.odoo_url,
        odoo_db: form.odoo_db,
        odoo_email: form.odoo_email,
        odoo_api_key: form.odoo_api_key,
      }, { headers: getHeaders() });
      setTestResult({
        success: true,
        message: `Connected successfully — Odoo ${res.data.data.server_version}, User ID: ${res.data.data.uid}`,
      });
    } catch (err: any) {
      setTestResult({ success: false, message: err.response?.data?.error?.message || 'Connection failed' });
    } finally {
      setTesting(false);
    }
  };

  const stopSyncPoll = () => {
    if (syncPollRef.current) {
      clearInterval(syncPollRef.current);
      syncPollRef.current = null;
    }
  };

  const handleSync = async () => {
    try {
      setSyncing(true);
      setSyncResult(null);
      stopSyncPoll();

      await axios.post(`${API}/sync`, {}, { headers: getHeaders() });

      syncPollRef.current = setInterval(async () => {
        try {
          const res = await axios.get(`${API}/logs`, { headers: getHeaders() });
          if (res.data.success && res.data.data.length > 0) {
            const latestLog: SyncLog = res.data.data[0];
            setLogs(res.data.data);
            if (latestLog.status === 'success') {
              stopSyncPoll();
              setSyncing(false);
              setSyncResult({
                success: true,
                message: `Sync complete — Projects: fetched ${latestLog.projects_fetched}, created ${latestLog.projects_created} | Tasks: fetched ${latestLog.tasks_fetched}, created ${latestLog.tasks_created}, updated ${latestLog.tasks_updated}${(latestLog.tasks_orphaned ?? 0) > 0 ? `, orphaned ${latestLog.tasks_orphaned}` : ''}`,
              });
              fetchConfig();
            } else if (latestLog.status === 'error') {
              stopSyncPoll();
              setSyncing(false);
              setSyncResult({ success: false, message: latestLog.error_message || 'Sync failed' });
            }
          }
        } catch {
        }
      }, 4000);
    } catch (err: any) {
      stopSyncPoll();
      setSyncing(false);
      setSyncResult({ success: false, message: err.response?.data?.error?.message || 'Failed to start sync' });
      fetchLogs();
    }
  };

  const handleReset = async () => {
    if (!window.confirm('This will DELETE all previously synced Odoo projects and reset the sync cursor. The next sync will re-import all projects fresh from Odoo.\n\nThis cannot be undone. Continue?')) return;
    try {
      setResetting(true);
      const res = await axios.post(`${API}/reset-cursor`, {}, { headers: getHeaders() });
      const deleted = res.data?.data?.deletedCount ?? 0;
      setSyncResult({ success: true, message: `Reset complete — ${deleted} previously synced project(s) deleted. Run sync to re-import from Odoo.` });
      fetchConfig();
    } catch (err: any) {
      setSyncResult({ success: false, message: err.response?.data?.error?.message || 'Reset failed' });
    } finally {
      setResetting(false);
    }
  };

  const fmtDate = (d: string | null) => {
    if (!d) return '—';
    return new Date(d).toLocaleString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  };

  const statusColor = (s: string) => {
    if (s === 'success') return 'success';
    if (s === 'error') return 'error';
    if (s === 'running') return 'info';
    return 'default';
  };

  if (loadingConfig) {
    return (
      <Container maxWidth="xl" sx={{ display: 'flex', justifyContent: 'center', mt: 8 }}>
        <CircularProgress />
      </Container>
    );
  }

  return (
    <Container maxWidth="xl">
      <Stack direction="row" alignItems="flex-start" justifyContent="space-between" sx={{ mb: 3 }}>
        <Box>
          <Stack direction="row" alignItems="center" gap={1.5} mb={0.5}>
            <Box sx={{ width: 36, height: 36, borderRadius: 1.5, background: 'linear-gradient(135deg,#714B67,#017E84)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Icon icon="simple-icons:odoo" width={20} color="#fff" />
            </Box>
            <Typography variant="h4" fontWeight={700}>Odoo Connector</Typography>
            {config && <Chip label="Configured" color="success" size="small" />}
          </Stack>
          <Typography variant="body2" color="text.secondary">
            Sync projects from your Odoo Online instance into this PM tool
          </Typography>
        </Box>
        {config?.last_sync_at && (
          <Box sx={{ textAlign: 'right' }}>
            <Typography variant="caption" color="text.secondary">Last sync</Typography>
            <Typography variant="body2" fontWeight={600}>{fmtDate(config.last_sync_at)}</Typography>
          </Box>
        )}
      </Stack>

      <Stack spacing={3}>
        {/* Connection Settings */}
        <Card sx={{ p: 3 }}>
          <Stack direction="row" alignItems="center" gap={1} mb={2.5}>
            <Icon icon="eva:settings-2-outline" width={20} />
            <Typography variant="h6" fontWeight={700}>Connection Settings</Typography>
          </Stack>

          <Stack spacing={2.5}>
            {saveResult && (
              <Alert severity={saveResult.success ? 'success' : 'error'} onClose={() => setSaveResult(null)}>
                {saveResult.message}
              </Alert>
            )}
            {testResult && (
              <Alert severity={testResult.success ? 'success' : 'error'} onClose={() => setTestResult(null)}
                icon={testResult.success ? <Icon icon="eva:checkmark-circle-2-fill" width={20} /> : undefined}>
                {testResult.message}
              </Alert>
            )}

            <Stack direction={{ xs: 'column', md: 'row' }} spacing={2}>
              <TextField
                fullWidth
                label="Odoo Instance URL"
                placeholder="https://yourcompany.odoo.com"
                value={form.odoo_url}
                onChange={e => setForm({ ...form, odoo_url: e.target.value })}
                InputProps={{ startAdornment: <Icon icon="eva:globe-outline" width={18} style={{ marginRight: 8, opacity: 0.5 }} /> }}
                helperText="Your Odoo Online URL (no trailing slash)"
              />
              <TextField
                fullWidth
                label="Database Name"
                placeholder="yourcompany"
                value={form.odoo_db}
                onChange={e => setForm({ ...form, odoo_db: e.target.value })}
                InputProps={{ startAdornment: <Icon icon="eva:hard-drive-outline" width={18} style={{ marginRight: 8, opacity: 0.5 }} /> }}
                helperText="Usually your subdomain (e.g. yourcompany from yourcompany.odoo.com)"
              />
            </Stack>

            <Stack direction={{ xs: 'column', md: 'row' }} spacing={2}>
              <TextField
                fullWidth
                label="Odoo Login Email"
                type="email"
                placeholder="admin@yourcompany.com"
                value={form.odoo_email}
                onChange={e => setForm({ ...form, odoo_email: e.target.value })}
                InputProps={{ startAdornment: <Icon icon="eva:email-outline" width={18} style={{ marginRight: 8, opacity: 0.5 }} /> }}
              />
              <TextField
                fullWidth
                label={config ? 'API Key (leave blank to keep existing)' : 'API Key'}
                type="password"
                placeholder={config ? '••••••••••••' : 'Paste your Odoo API key'}
                value={form.odoo_api_key}
                onChange={e => setForm({ ...form, odoo_api_key: e.target.value })}
                InputProps={{ startAdornment: <Icon icon="eva:lock-outline" width={18} style={{ marginRight: 8, opacity: 0.5 }} /> }}
                helperText={
                  <span>Generate in Odoo → Settings → My Profile → <strong>API Keys</strong></span>
                }
              />
            </Stack>

            <Divider />

            <FormControlLabel
              control={
                <Switch
                  checked={form.weekly_sync_enabled}
                  onChange={e => setForm({ ...form, weekly_sync_enabled: e.target.checked })}
                  color="primary"
                />
              }
              label={
                <Box>
                  <Typography variant="body2" fontWeight={600}>Enable weekly automatic sync</Typography>
                  <Typography variant="caption" color="text.secondary">
                    The system will automatically fetch new projects from Odoo every 7 days
                  </Typography>
                </Box>
              }
            />

            <Stack direction="row" spacing={1.5}>
              <Button
                variant="contained"
                onClick={handleSave}
                disabled={saving}
                startIcon={saving ? <CircularProgress size={16} /> : <Icon icon="eva:save-outline" width={18} />}
              >
                {saving ? 'Saving...' : 'Save Configuration'}
              </Button>
              <Button
                variant="outlined"
                onClick={handleTest}
                disabled={testing}
                startIcon={testing ? <CircularProgress size={16} /> : <Icon icon="eva:wifi-outline" width={18} />}
              >
                {testing ? 'Testing...' : 'Test Connection'}
              </Button>
            </Stack>
          </Stack>
        </Card>

        {/* Sync Panel */}
        <Card sx={{ p: 3 }}>
          <Stack direction="row" alignItems="center" justifyContent="space-between" mb={2.5}>
            <Stack direction="row" alignItems="center" gap={1}>
              <Icon icon="eva:refresh-outline" width={20} />
              <Typography variant="h6" fontWeight={700}>Sync Projects</Typography>
            </Stack>
            {config && (
              <Tooltip title="Deletes all previously synced projects and resets the cursor — next sync will re-import everything fresh from Odoo">
                <Button
                  size="small"
                  variant="outlined"
                  color="error"
                  onClick={handleReset}
                  disabled={resetting}
                  startIcon={<Icon icon="eva:trash-2-outline" width={16} />}
                >
                  {resetting ? 'Resetting...' : 'Reset & Clean Up'}
                </Button>
              </Tooltip>
            )}
          </Stack>

          {syncResult && (
            <Alert severity={syncResult.success ? 'success' : 'error'} sx={{ mb: 2 }} onClose={() => setSyncResult(null)}>
              {syncResult.message}
            </Alert>
          )}

          {!config ? (
            <Alert severity="info" icon={<Icon icon="eva:info-outline" width={20} />}>
              Save your connection settings above before running a sync.
            </Alert>
          ) : (
            <Stack spacing={3}>
              <Box sx={{ background: '#f9fafb', borderRadius: 2, p: 2.5, border: '1px solid #e5e8eb' }}>
                <Typography variant="subtitle2" fontWeight={700} mb={1.5}>What gets synced</Typography>
                <Stack spacing={1}>
                  {[
                    { icon: 'eva:checkmark-circle-2-fill', color: '#00875a', text: 'All active Odoo projects (project.project records)' },
                    { icon: 'eva:checkmark-circle-2-fill', color: '#00875a', text: 'Project name, description, start date, and end date' },
                    { icon: 'eva:checkmark-circle-2-fill', color: '#00875a', text: 'Only new projects since the last sync (incremental)' },
                    { icon: 'eva:close-circle-fill', color: '#adb5bd', text: 'Work packages, tasks, and sub-tasks (not in scope)' },
                    { icon: 'eva:close-circle-fill', color: '#adb5bd', text: 'Already-imported projects are skipped (no duplicates)' },
                  ].map((item, i) => (
                    <Stack key={i} direction="row" alignItems="center" gap={1}>
                      <Icon icon={item.icon} width={16} color={item.color} />
                      <Typography variant="body2" color={item.color === '#adb5bd' ? 'text.secondary' : 'text.primary'}>
                        {item.text}
                      </Typography>
                    </Stack>
                  ))}
                </Stack>
              </Box>

              <Stack direction="row" spacing={2} alignItems="center">
                <Box sx={{ background: '#f0f7ff', borderRadius: 1.5, px: 2, py: 1.5, flex: 1 }}>
                  <Typography variant="caption" color="text.secondary">Last sync</Typography>
                  <Typography variant="body2" fontWeight={600}>{fmtDate(config.last_sync_at)}</Typography>
                </Box>
                <Box sx={{ background: '#f0faf5', borderRadius: 1.5, px: 2, py: 1.5, flex: 1 }}>
                  <Typography variant="caption" color="text.secondary">Last Odoo ID synced</Typography>
                  <Typography variant="body2" fontWeight={600}>{config.last_synced_odoo_id || 0}</Typography>
                </Box>
                <Box sx={{ background: '#fff8e6', borderRadius: 1.5, px: 2, py: 1.5, flex: 1 }}>
                  <Typography variant="caption" color="text.secondary">Auto sync</Typography>
                  <Typography variant="body2" fontWeight={600}>
                    {config.weekly_sync_enabled ? 'Every 7 days' : 'Manual only'}
                  </Typography>
                </Box>
              </Stack>

              <Box>
                <Button
                  variant="contained"
                  size="large"
                  onClick={handleSync}
                  disabled={syncing}
                  startIcon={syncing ? <CircularProgress size={18} color="inherit" /> : <Icon icon="simple-icons:odoo" width={18} />}
                  sx={{ minWidth: 200 }}
                >
                  {syncing ? 'Syncing from Odoo...' : 'Run Sync Now'}
                </Button>
                {syncing && <LinearProgress sx={{ mt: 1, borderRadius: 1 }} />}
              </Box>
            </Stack>
          )}
        </Card>

        {/* Sync History */}
        <Card>
          <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ px: 3, py: 2, borderBottom: '1px solid', borderColor: 'divider' }}>
            <Stack direction="row" alignItems="center" gap={1}>
              <Icon icon="eva:clock-outline" width={20} />
              <Typography variant="h6" fontWeight={700}>Sync History</Typography>
            </Stack>
            <Tooltip title="Refresh logs">
              <IconButton size="small" onClick={fetchLogs} disabled={loadingLogs}>
                <Icon icon="eva:refresh-outline" width={18} />
              </IconButton>
            </Tooltip>
          </Stack>
          <TableContainer>
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell>Started</TableCell>
                  <TableCell>Type</TableCell>
                  <TableCell>Status</TableCell>
                  <TableCell align="center">Projects Fetched</TableCell>
                  <TableCell align="center">Projects Created</TableCell>
                  <TableCell align="center">Projects Skipped</TableCell>
                  <TableCell align="center">Tasks Fetched</TableCell>
                  <TableCell align="center">Tasks Created</TableCell>
                  <TableCell align="center">Tasks Updated</TableCell>
                  <TableCell align="center">Orphaned</TableCell>
                  <TableCell>Duration</TableCell>
                  <TableCell>Notes</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {loadingLogs ? (
                  <TableRow>
                    <TableCell colSpan={11} align="center" sx={{ py: 3 }}>
                      <CircularProgress size={24} />
                    </TableCell>
                  </TableRow>
                ) : logs.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={11} align="center" sx={{ py: 4 }}>
                      <Typography variant="body2" color="text.secondary">
                        No sync history yet. Run your first sync above.
                      </Typography>
                    </TableCell>
                  </TableRow>
                ) : (
                  logs.map(log => {
                    const duration = log.completed_at
                      ? `${Math.round((new Date(log.completed_at).getTime() - new Date(log.started_at).getTime()) / 1000)}s`
                      : '—';
                    return (
                      <TableRow key={log.id} hover>
                        <TableCell>
                          <Typography variant="caption">{fmtDate(log.started_at)}</Typography>
                        </TableCell>
                        <TableCell>
                          <Chip
                            label={log.sync_type}
                            size="small"
                            variant="outlined"
                            color={log.sync_type === 'scheduled' ? 'primary' : 'default'}
                          />
                        </TableCell>
                        <TableCell>
                          <Chip
                            label={log.status}
                            size="small"
                            color={statusColor(log.status) as any}
                          />
                        </TableCell>
                        <TableCell align="center">{log.projects_fetched ?? '—'}</TableCell>
                        <TableCell align="center">
                          <Typography variant="body2" color={log.projects_created > 0 ? 'success.main' : 'text.secondary'} fontWeight={600}>
                            {log.projects_created ?? 0}
                          </Typography>
                        </TableCell>
                        <TableCell align="center">{log.projects_skipped ?? 0}</TableCell>
                        <TableCell align="center">{log.tasks_fetched ?? '—'}</TableCell>
                        <TableCell align="center">
                          <Typography variant="body2" color={(log.tasks_created ?? 0) > 0 ? 'success.main' : 'text.secondary'} fontWeight={600}>
                            {log.tasks_created ?? 0}
                          </Typography>
                        </TableCell>
                        <TableCell align="center">{log.tasks_updated ?? 0}</TableCell>
                        <TableCell align="center">
                          {(log.tasks_orphaned ?? 0) > 0
                            ? <Typography variant="body2" color="warning.main" fontWeight={600}>{log.tasks_orphaned}</Typography>
                            : <Typography variant="body2" color="text.secondary">0</Typography>
                          }
                        </TableCell>
                        <TableCell><Typography variant="caption">{duration}</Typography></TableCell>
                        <TableCell>
                          {log.error_message && (
                            <Tooltip title={log.error_message}>
                              <Typography variant="caption" color="error" sx={{ cursor: 'help', maxWidth: 200, display: 'block', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                {log.error_message}
                              </Typography>
                            </Tooltip>
                          )}
                        </TableCell>
                      </TableRow>
                    );
                  })
                )}
              </TableBody>
            </Table>
          </TableContainer>
        </Card>

        {/* Help */}
        <Card sx={{ p: 3, background: '#f9fafb' }}>
          <Stack direction="row" alignItems="center" gap={1} mb={1.5}>
            <Icon icon="eva:question-mark-circle-outline" width={20} />
            <Typography variant="subtitle2" fontWeight={700}>How to get your Odoo API Key</Typography>
          </Stack>
          <Stack spacing={0.5}>
            {[
              '1. Log in to your Odoo Online instance',
              '2. Click your name/avatar in the top-right corner → My Profile',
              '3. Go to the Account Security tab',
              '4. Under API Keys, click New API Key',
              '5. Give it a name (e.g. "NOVE PM Sync") and copy the generated key',
              '6. Paste it in the API Key field above',
            ].map((step, i) => (
              <Typography key={i} variant="body2" color="text.secondary">{step}</Typography>
            ))}
          </Stack>
        </Card>
      </Stack>
    </Container>
  );
}
