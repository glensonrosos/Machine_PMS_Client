import React, { useCallback, useEffect, useMemo, useState } from 'react';

import { Box, Button, Stack, Typography } from '@mui/material';
import { DataGrid } from '@mui/x-data-grid';

import { api } from '../lib/api.js';
import { UserDialog } from '../ui/UserDialog.jsx';
import { NotificationLogDialog } from '../ui/NotificationLogDialog.jsx';

function asBoolean(value, defaultValue = false) {
  if (typeof value === 'boolean') return value;
  if (typeof value === 'number') return value !== 0;
  if (typeof value === 'string') {
    const normalized = value.trim().toLowerCase();
    if (!normalized) return defaultValue;
    if (['true', '1', 'yes', 'y', 'on', 'enabled'].includes(normalized)) return true;
    if (['false', '0', 'no', 'n', 'off', 'disabled'].includes(normalized)) return false;
  }
  if (value == null) return defaultValue;
  return Boolean(value);
}

function normalizeUserRow(user) {
  if (!user) return null;
  const rawId = user.id ?? user._id;
  const id = typeof rawId === 'string' ? rawId : rawId?.toString?.();
  return {
    id,
    _id: typeof user._id === 'string' ? user._id : user._id?.toString?.(),
    name: user.name || '',
    email: user.email || '',
    role: user.role || '',
    isActive: asBoolean(user.isActive, true),
    notificationEmail: user.notificationEmail || user.email || '',
    notifyByEmail: asBoolean(user.notifyByEmail, false),
    createdAt: user.createdAt,
    activeLabel: asBoolean(user.isActive, true) ? 'Yes' : 'No',
    emailAlertsLabel: asBoolean(user.notifyByEmail, false) ? 'Enabled' : 'Disabled',
  };
}

export default function UsersPage() {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(false);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [selected, setSelected] = useState(null);
  const [logDialogOpen, setLogDialogOpen] = useState(false);
  const [logUser, setLogUser] = useState(null);
  const [logEntries, setLogEntries] = useState([]);
  const [logLoading, setLogLoading] = useState(false);
  const [logError, setLogError] = useState(null);
  const [logClearing, setLogClearing] = useState(false);
  const [logResending, setLogResending] = useState(false);
  const [logAlert, setLogAlert] = useState(null);

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/users');
      const list = (res.data.users || []).map((u) => normalizeUserRow(u)).filter(Boolean);
      setRows(list);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  const loadLogs = useCallback(async (user) => {
    if (!user) return;
    const id = user.id || user._id;
    if (!id) return;

    setLogLoading(true);
    setLogError(null);
    try {
      const res = await api.get(`/users/${id}/notification-logs`);
      setLogEntries(res.data?.logs || []);
    } catch (err) {
      setLogError(err?.response?.data?.message || err.message || 'Failed to load logs');
    } finally {
      setLogLoading(false);
    }
  }, []);

  const openLogs = useCallback(
    (user) => {
      if (!user) return;
      setLogUser(user);
      setLogEntries([]);
      setLogDialogOpen(true);
      setLogAlert(null);
      setLogClearing(false);
      setLogResending(false);
      loadLogs(user);
    },
    [loadLogs]
  );

  const closeLogs = useCallback(() => {
    setLogDialogOpen(false);
    setLogUser(null);
    setLogEntries([]);
    setLogError(null);
    setLogClearing(false);
    setLogResending(false);
    setLogAlert(null);
  }, []);

  const retryLogs = useCallback(() => {
    if (logUser) {
      loadLogs(logUser);
    }
  }, [loadLogs, logUser]);

  const clearLogs = useCallback(async () => {
    if (!logUser) return;
    const id = logUser.id || logUser._id;
    if (!id) return;

    setLogClearing(true);
    setLogAlert(null);
    try {
      await api.delete(`/users/${id}/notification-logs`);
      setLogEntries([]);
    } catch (err) {
      setLogError(err?.response?.data?.message || err.message || 'Failed to clear logs');
    } finally {
      setLogClearing(false);
    }
  }, [logUser]);

  const resendNotification = useCallback(async () => {
    if (!logUser) return;
    const id = logUser.id || logUser._id;
    if (!id) return;

    setLogResending(true);
    setLogAlert(null);
    try {
      const res = await api.post(`/users/${id}/notification-logs/resend`);
      const data = res.data || {};

      if (data.sent) {
        setLogAlert({ severity: 'success', message: 'Notification email sent successfully.' });
        await loadLogs(logUser);
      } else {
        let message = 'Email was not sent.';
        const reason = data.reason;
        if (reason === 'mailer_not_configured') message = 'Mailer is not configured. Please configure SMTP settings.';
        else if (reason === 'no_due_items') message = 'No equipment is currently due for PMS, so no email was sent.';
        else if (reason === 'user_not_eligible') message = 'This user is not eligible to receive notifications.';
        else if (reason === 'send_failed') message = `Sending failed: ${data.error || 'Unknown error.'}`;
        else if (reason === 'already_sent_today') message = 'Notification already sent to this user today. Try again tomorrow or clear logs.';
        else if (reason === 'missing_email') message = 'User has no notification email configured.';
        else if (reason === 'skipped') message = 'Email was skipped.';

        const severity = reason === 'send_failed' ? 'error' : reason === 'already_sent_today' || reason === 'no_due_items' ? 'info' : 'warning';
        setLogAlert({ severity, message });
      }
    } catch (err) {
      setLogAlert({ severity: 'error', message: err?.response?.data?.message || err.message || 'Failed to send email.' });
    } finally {
      setLogResending(false);
    }
  }, [loadLogs, logUser]);

  const columns = useMemo(
    () => [
      { field: 'name', headerName: 'Name', flex: 1, minWidth: 160 },
      { field: 'email', headerName: 'Username', flex: 1, minWidth: 220 },
      { field: 'role', headerName: 'Role', minWidth: 110 },
      { field: 'notificationEmail', headerName: 'Notification Email', flex: 1, minWidth: 220 },
      {
        field: 'logs',
        headerName: 'Logs',
        minWidth: 130,
        sortable: false,
        filterable: false,
        renderCell: (params) => (
          <Button
            size="small"
            onClick={(event) => {
              event.stopPropagation();
              openLogs(params?.row);
            }}
          >
            View Logs
          </Button>
        ),
      },
      { field: 'createdAt', headerName: 'Created', minWidth: 170 },
    ],
    [openLogs]
  );

  function openAdd() {
    setSelected(null);
    setDialogOpen(true);
  }

  function openEdit(row) {
    setSelected(row);
    setDialogOpen(true);
  }

  return (
    <Box>
      <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ mb: 2 }}>
        <Typography variant="h5">Users</Typography>
        <Button variant="contained" onClick={openAdd}>
          Add User
        </Button>
      </Stack>

      <Box sx={{ height: 650 }}>
        <DataGrid
          rows={rows}
          columns={columns}
          loading={loading}
          disableRowSelectionOnClick
          onRowDoubleClick={(p) => openEdit(p.row)}
          initialState={{ pagination: { paginationModel: { pageSize: 25, page: 0 } } }}
          pageSizeOptions={[10, 25, 50, 100]}
        />
      </Box>

      <UserDialog
        open={dialogOpen}
        onClose={() => setDialogOpen(false)}
        initialValue={selected}
        onSaved={async (savedUser) => {
          setDialogOpen(false);
          setSelected(null);

          if (savedUser) {
            const normalized = normalizeUserRow(savedUser);

            if (normalized.id) {
              setRows((prev) => {
                const exists = prev.some((row) => row.id === normalized.id);
                if (exists) {
                  return prev.map((row) => (row.id === normalized.id ? { ...row, ...normalized } : row));
                }
                return [normalized, ...prev];
              });
            }
          }

          await fetchUsers();
        }}
      />
      <NotificationLogDialog
        open={logDialogOpen}
        onClose={closeLogs}
        user={logUser}
        logs={logEntries}
        loading={logLoading}
        error={logError}
        onRetry={retryLogs}
        onClear={clearLogs}
        clearing={logClearing}
        onResend={resendNotification}
        resending={logResending}
        alert={logAlert}
      />
    </Box>
  );
}
