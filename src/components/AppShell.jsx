import React, { useState } from 'react';
import { Outlet, useNavigate } from 'react-router-dom';

import {
  AppBar,
  Avatar,
  Badge,
  Box,
  Button,
  Container,
  Divider,
  IconButton,
  Menu,
  MenuItem,
  Stack,
  Toolbar,
  Tooltip,
  Typography,
} from '@mui/material';

import { useAuth } from '../state/auth.jsx';
import { ChangePasswordDialog } from '../ui/ChangePasswordDialog.jsx';

export function AppShell() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [changePwOpen, setChangePwOpen] = useState(false);
  const [menuAnchor, setMenuAnchor] = useState(null);

  const isAdmin = user?.role === 'admin';

  const initials = React.useMemo(() => {
    if (!user?.name) return (user?.email || '?').slice(0, 1).toUpperCase();
    const parts = user.name.trim().split(' ');
    if (parts.length === 1) return parts[0].charAt(0).toUpperCase();
    return `${parts[0].charAt(0)}${parts[parts.length - 1].charAt(0)}`.toUpperCase();
  }, [user]);

  const openMenu = (event) => {
    setMenuAnchor(event.currentTarget);
  };

  const closeMenu = () => {
    setMenuAnchor(null);
  };

  return (
    <Box
      sx={{
        minHeight: '100vh',
        display: 'flex',
        flexDirection: 'column',
        backgroundColor: 'rgba(255, 255, 255, 0.88)',
        backdropFilter: 'blur(4px)',
      }}
    >
      <AppBar
        position="sticky"
        elevation={0}
        color="transparent"
        sx={{
          backdropFilter: 'blur(14px)',
          backgroundColor: 'rgba(9, 22, 34, 0.82)',
          borderBottom: '1px solid rgba(255,255,255,0.12)',
        }}
      >
        <Toolbar sx={{ py: 1.2 }}>
          <Stack direction="row" spacing={2} alignItems="center" sx={{ flexGrow: 1, cursor: 'pointer' }} onClick={() => navigate('/')}
          >
            <Box
              sx={{
                width: 44,
                height: 44,
                borderRadius: '12px',
                background: 'linear-gradient(135deg, #FFD54F 0%, #FF8F00 100%)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#091622',
                fontWeight: 700,
                fontSize: 18,
                letterSpacing: 1,
                boxShadow: '0 10px 30px rgba(255, 193, 7, 0.35)',
              }}
            >
              PMS
            </Box>
            <Box>
              <Typography variant="h6" sx={{ fontWeight: 700, lineHeight: 1 }}>
                Machine PMS
              </Typography>
              <Typography variant="caption" sx={{ letterSpacing: 2, textTransform: 'uppercase', color: 'rgba(255,255,255,0.7)' }}>
                Preventive maintenance suite
              </Typography>
            </Box>
          </Stack>

          <Stack direction="row" spacing={1.5} alignItems="center">
            {isAdmin ? (
              <Button
                color="inherit"
                variant="outlined"
                size="small"
                onClick={() => navigate('/admin/users')}
                sx={{
                  borderColor: 'rgba(255,255,255,0.3)',
                  color: 'rgba(255,255,255,0.95)',
                  borderRadius: 999,
                  textTransform: 'none',
                  '&:hover': {
                    borderColor: 'rgba(255,255,255,0.6)',
                    backgroundColor: 'rgba(255,255,255,0.08)',
                  },
                }}
              >
                User Management
              </Button>
            ) : null}

            <Tooltip title={user?.email || ''} arrow>
              <Stack direction="row" spacing={1.5} alignItems="center">
                <Box sx={{ textAlign: 'right', display: { xs: 'none', sm: 'block' } }}>
                  <Typography variant="body2" sx={{ fontWeight: 600 }}>
                    {user?.name || 'Signed in user'}
                  </Typography>
                  <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.7)', textTransform: 'capitalize' }}>
                    {user?.role}
                  </Typography>
                </Box>
                <IconButton color="inherit" onClick={openMenu} size="small">
                  <Badge color="warning" variant="dot" overlap="circular">
                    <Avatar sx={{ width: 36, height: 36, bgcolor: 'rgba(255,255,255,0.15)' }}>
                      {initials}
                    </Avatar>
                  </Badge>
                </IconButton>
              </Stack>
            </Tooltip>
          </Stack>

          <Menu
            anchorEl={menuAnchor}
            open={Boolean(menuAnchor)}
            onClose={closeMenu}
            anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
            transformOrigin={{ vertical: 'top', horizontal: 'right' }}
            PaperProps={{ sx: { mt: 1, minWidth: 200 } }}
          >
            <Box sx={{ px: 2, py: 1.5 }}>
              <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>
                {user?.name}
              </Typography>
              <Typography variant="caption" color="text.secondary">
                {user?.email}
              </Typography>
            </Box>
            <Divider />
            <MenuItem
              onClick={() => {
                closeMenu();
                setChangePwOpen(true);
              }}
            >
              Change Password
            </MenuItem>
            <MenuItem
              onClick={() => {
                closeMenu();
                logout();
              }}
            >
              Logout
            </MenuItem>
          </Menu>
        </Toolbar>
      </AppBar>

      <Container maxWidth="xl" sx={{ py: 3, flex: 1 }}>
        <Outlet />
      </Container>

      <Box
        component="footer"
        sx={{
          py: 2.5,
          textAlign: 'center',
          color: 'rgba(9, 22, 34, 0.68)',
          letterSpacing: 0.8,
          fontSize: 12,
        }}
      >
        © 2026 GLENSON_ENCODE SYSTEMS
      </Box>

      <ChangePasswordDialog open={changePwOpen} onClose={() => setChangePwOpen(false)} />
    </Box>
  );
}
