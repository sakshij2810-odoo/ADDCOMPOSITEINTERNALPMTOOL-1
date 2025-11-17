import React from 'react';
import {
  Box,
  Card,
  Typography,
  Container,
  Stack,
  Alert
} from '@mui/material';
import { AttachMoney as CostsIcon } from '@mui/icons-material';

export const CostsView: React.FC = () => {
  return (
    <Container maxWidth="xl">
      <Stack spacing={3}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
          <CostsIcon sx={{ fontSize: 40, color: 'primary.main' }} />
          <Box>
            <Typography variant="h4" sx={{ fontWeight: 600 }}>
              Time & Costs
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Track project budgets and expenses
            </Typography>
          </Box>
        </Box>

        <Alert severity="info">
          <Typography variant="body2">
            <strong>Phase 8 - Coming Soon</strong>
            <br />
            This module will allow you to:
          </Typography>
          <ul style={{ marginTop: 8, marginBottom: 0 }}>
            <li>Define project budgets</li>
            <li>Track actual vs planned costs</li>
            <li>Log expenses and invoices</li>
            <li>Calculate labor costs from time entries</li>
            <li>Generate cost reports</li>
            <li>Monitor budget utilization</li>
          </ul>
        </Alert>

        <Card sx={{ p: 4, textAlign: 'center' }}>
          <Typography variant="h6" color="text.secondary">
            Time & Costs Module
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
            This feature will be available in a future phase
          </Typography>
        </Card>
      </Stack>
    </Container>
  );
};
