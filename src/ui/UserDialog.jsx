import React, { useEffect, useMemo, useState } from 'react';

import {
  Alert,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControl,
  FormControlLabel,
  Grid,
  InputLabel,
  MenuItem,
  Select,
  Switch,
  TextField,
} from '@mui/material';

import { api } from '../lib/api.js';

function normalize(initialValue) {
  const v = initialValue || {};
  return {
    name: v.name || '',
    email: v.email || '',
    role: v.role || 'user',
    isActive: typeof v.isActive === 'boolean' ? v.isActive : true,
    password: '',
    notificationEmail: v.notificationEmail || v.email || '',
    notifyByEmail: Boolean(v.notifyByEmail),
  };
}

export function UserDialog({ open, onClose, initialValue, onSaved }) {
  const isEdit = Boolean(initialValue?._id || initialValue?.id);

  const [form, setForm] = useState(() => normalize(initialValue));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!open) return;
    setForm(normalize(initialValue));
    setSaving(false);
    setError(null);
  }, [open, initialValue]);

  const title = useMemo(() => (isEdit ? 'Edit User' : 'Add User'), [isEdit]);

  function setField(name, value) {
    setForm((p) => ({ ...p, [name]: value }));
  }

  async function onSubmit() {
    setSaving(true);
    setError(null);
    try {
      const payload = {
        ...form,
        notificationEmail: form.notificationEmail?.trim() || '',
      };

      let savedUser;
      if (isEdit) {
        const id = initialValue._id || initialValue.id;
        const res = await api.put(`/users/${id}`, payload);
        savedUser = res?.data?.user;
      } else {
        const res = await api.post('/users', payload);
        savedUser = res?.data?.user;
      }
      await onSaved?.(savedUser);
    } catch (err) {
      setError(err?.response?.data?.message || err.message || 'Save failed');
    } finally {
      setSaving(false);
    }
  }

  const disableSave =
    saving ||
    !form.name.trim() ||
    (!isEdit && (!form.email.trim() || !form.password.trim())) ||
    (isEdit && form.email.trim().length === 0) ||
    (form.notifyByEmail && !form.notificationEmail.trim());

  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle>{title}</DialogTitle>
      <DialogContent dividers>
        {error ? <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert> : null}
        <Grid container spacing={2} sx={{ mt: 0 }}>
          <Grid item xs={12}>
            <TextField label="Name" fullWidth value={form.name} onChange={(e) => setField('name', e.target.value)} />
          </Grid>
          <Grid item xs={12}>
            <TextField
              label="Username"
              fullWidth
              value={form.email}
              onChange={(e) => setField('email', e.target.value)}
              disabled={isEdit}
            />
          </Grid>
          <Grid item xs={12}>
            <TextField
              label="Notification Email"
              fullWidth
              value={form.notificationEmail}
              onChange={(e) => setField('notificationEmail', e.target.value)}
              helperText={
                form.notifyByEmail
                  ? 'Required when email notifications are enabled'
                  : 'Leave blank to use the username by default'
              }
            />
          </Grid>
          <Grid item xs={12}>
            <TextField
              label={isEdit ? 'New Password (optional)' : 'Password'}
              type="password"
              fullWidth
              value={form.password}
              onChange={(e) => setField('password', e.target.value)}
            />
          </Grid>
          <Grid item xs={12} md={6}>
            <FormControl fullWidth>
              <InputLabel>Role</InputLabel>
              <Select label="Role" value={form.role} onChange={(e) => setField('role', e.target.value)}>
                <MenuItem value="admin">Admin</MenuItem>
                <MenuItem value="user">User</MenuItem>
              </Select>
            </FormControl>
          </Grid>
          <Grid item xs={12} md={6}>
            <FormControl fullWidth>
              <InputLabel>Active</InputLabel>
              <Select label="Active" value={form.isActive ? 'true' : 'false'} onChange={(e) => setField('isActive', e.target.value === 'true')}>
                <MenuItem value="true">Yes</MenuItem>
                <MenuItem value="false">No</MenuItem>
              </Select>
            </FormControl>
          </Grid>
          <Grid item xs={12}>
            <FormControlLabel
              control={<Switch checked={form.notifyByEmail} onChange={(e) => setField('notifyByEmail', e.target.checked)} />}
              label="Receive PMS notifications by email"
            />
          </Grid>
        </Grid>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose} disabled={saving}>
          Cancel
        </Button>
        <Button variant="contained" onClick={onSubmit} disabled={disableSave}>
          Save
        </Button>
      </DialogActions>
    </Dialog>
  );
}
