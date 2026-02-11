import React from 'react';

import {
  Alert,
  Box,
  Button,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  Stack,
  Typography,
} from '@mui/material';

function formatDate(value) {
  if (!value) return 'Unknown date';
  try {
    return new Date(value).toLocaleString();
  } catch {
    return String(value);
  }
}

export function NotificationLogDialog({
  open,
  onClose,
  user,
  logs,
  loading,
  error,
  onRetry,
  onClear,
  clearing,
  onResend,
  resending,
  alert,
}) {
  const title = user ? `Email notifications — ${user.name || user.email}` : 'Email notifications';

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="md">
      <DialogTitle>{title}</DialogTitle>
      <DialogContent dividers sx={{ minHeight: 280 }}>
        {error ? (
          <Alert severity="error" sx={{ mb: 2 }}>
            {error}
          </Alert>
        ) : null}
        {alert ? (
          <Alert severity={alert.severity || 'info'} sx={{ mb: 2 }}>
            {alert.message}
          </Alert>
        ) : null}

        {loading ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}>
            <CircularProgress />
          </Box>
        ) : logs.length === 0 ? (
          <Typography color="text.secondary">No email notifications have been sent to this user yet.</Typography>
        ) : (
          <Stack spacing={2}>
            {logs.map((log) => (
              <Box key={log.id} sx={{ p: 2, borderRadius: 2, border: '1px solid', borderColor: 'divider' }}>
                <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} justifyContent="space-between" alignItems={{ xs: 'flex-start', sm: 'center' }}>
                  <Box>
                    <Typography variant="subtitle1" fontWeight={600}>
                      {log.subject}
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      Sent to {log.email}
                    </Typography>
                  </Box>
                  <Stack direction="row" spacing={2} alignItems="center">
                    <Typography variant="body2" color="text.secondary">
                      {formatDate(log.createdAt)}
                    </Typography>
                    <Typography
                      variant="body2"
                      color={log.success ? 'success.main' : 'error.main'}
                      fontWeight={600}
                    >
                      {log.success ? 'Delivered' : 'Failed'}
                    </Typography>
                  </Stack>
                </Stack>

                {log.error ? (
                  <Alert severity="warning" sx={{ mt: 2 }}>
                    {log.error}
                  </Alert>
                ) : null}

                {log.items?.length ? (
                  <Box sx={{ mt: 2 }}>
                    <Divider sx={{ mb: 1 }} />
                    <Typography variant="subtitle2" gutterBottom>
                      Equipment included:
                    </Typography>
                    <Stack component="ul" spacing={1} sx={{ pl: 3, m: 0 }}>
                      {log.items.map((item, idx) => (
                        <Box component="li" key={item.equipmentId || idx} sx={{ listStyle: 'disc' }}>
                          <Typography variant="body2">
                            <strong>{item.categoryLabel || item.categoryKey}</strong> — {item.brand || item.serialNumber || 'Equipment'}
                          </Typography>
                          <Typography variant="caption" color="text.secondary">
                            {item.location || 'Unknown location'} • Next PMS: {item.nextPmsDate ? formatDate(item.nextPmsDate) : 'N/A'}
                          </Typography>
                        </Box>
                      ))}
                    </Stack>
                  </Box>
                ) : null}
              </Box>
            ))}
          </Stack>
        )}
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose} disabled={loading || clearing || resending}>
          Close
        </Button>
        <Button
          color="error"
          onClick={onClear}
          disabled={loading || clearing || resending || logs.length === 0}
        >
          {clearing ? 'Clearing…' : 'Clear Logs'}
        </Button>
        <Button onClick={onResend} disabled={loading || clearing || resending}>
          {resending ? 'Resending…' : 'Send Now'}
        </Button>
        <Button onClick={onRetry} disabled={loading || clearing || resending} variant="contained">
          Refresh
        </Button>
      </DialogActions>
    </Dialog>
  );
}
