import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';

import { Box, Card, CardActionArea, CardContent, Grid, Typography } from '@mui/material';

import { api } from '../lib/api.js';
import { CATEGORIES } from '../lib/categories.js';

export default function DashboardPage() {
  const navigate = useNavigate();
  const [counts, setCounts] = useState({});
  const [totals, setTotals] = useState({});

  useEffect(() => {
    let mounted = true;
    api
      .get('/dashboard/due-counts')
      .then((res) => {
        if (!mounted) return;
        const data = res.data || {};
        setCounts(data.counts || {});
        setTotals(data.totals || {});
      })
      .catch(() => {
        if (!mounted) return;
        setCounts({});
        setTotals({});
      });
    return () => {
      mounted = false;
    };
  }, []);

  const tiles = useMemo(() => {
    return CATEGORIES.map((c) => ({
      ...c,
      count: counts?.[c.key] || 0,
      total: totals?.[c.key] || 0,
    }));
  }, [counts, totals]);

  return (
    <Grid container spacing={2}>
      {tiles.map((t) => (
        <Grid item xs={12} sm={6} md={4} lg={3} key={t.key}>
          <Card
            elevation={t.count > 0 ? 6 : 2}
            sx={{
              minHeight: { xs: 190, sm: 210 },
              borderRadius: 3,
              position: 'relative',
              overflow: 'hidden',
              background: t.count
                ? 'linear-gradient(135deg, rgba(244,67,54,0.18) 0%, rgba(244,67,54,0.05) 100%)'
                : (theme) => theme.palette.background.paper,
              transition: 'transform 0.2s ease, box-shadow 0.2s ease',
              '&:hover': {
                transform: 'translateY(-6px)',
                boxShadow: (theme) => theme.shadows[10],
              },
            }}
          >
            <CardActionArea onClick={() => navigate(`/category/${t.key}`)} sx={{ height: '100%' }}>
              <CardContent
                sx={{
                  py: { xs: 4, sm: 5 },
                  px: { xs: 3, sm: 4 },
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 3,
                  height: '100%',
                }}
              >
                <Box
                  sx={{
                    alignSelf: 'flex-end',
                    px: 3,
                    py: 0.75,
                    borderRadius: 999,
                    fontWeight: 700,
                    fontSize: '0.95rem',
                    letterSpacing: 0.5,
                    color: t.count > 0 ? 'common.white' : 'text.primary',
                    bgcolor: t.count > 0 ? 'error.main' : 'grey.300',
                    boxShadow: t.count > 0
                      ? '0 12px 28px rgba(244, 67, 54, 0.35)'
                      : '0 6px 16px rgba(0, 0, 0, 0.08)',
                    transition: 'all 0.2s ease',
                  }}
                >
                  {t.count}
                </Box>
                <Box>
                  <Typography variant="h5" sx={{ fontWeight: 600 }}>
                    {t.label}
                  </Typography>
                  <Typography variant="body1" color="text.secondary" sx={{ mt: 1 }}>
                    Due / overdue: {t.count}
                  </Typography>
                  <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                    Total equipment: {t.total}
                  </Typography>
                </Box>
              </CardContent>
            </CardActionArea>
          </Card>
        </Grid>
      ))}
    </Grid>
  );
}
