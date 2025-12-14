import { useState, type KeyboardEvent } from 'react';
import {
  Box,
  Card,
  TextField,
  Button,
  Chip,
  alpha,
  useTheme,
  InputAdornment,
} from '@mui/material';
import { Iconify } from 'src/components/iconify';
import { useRouter } from 'src/routes/hooks';

interface QuickActionInputProps {
  onCreateTask?: (title: string) => void;
}

type QuickTimeFilter = 'now' | 'tomorrow' | 'next_week' | 'custom';

export function QuickActionInput({ onCreateTask }: QuickActionInputProps) {
  const theme = useTheme();
  const router = useRouter();
  const [inputValue, setInputValue] = useState('');
  const [selectedTime, setSelectedTime] = useState<QuickTimeFilter>('now');

  const handleSubmit = () => {
    if (inputValue.trim()) {
      if (onCreateTask) {
        onCreateTask(inputValue.trim());
      } else {
        router.push('/main/openproject/work-packages/new');
      }
      setInputValue('');
    }
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      handleSubmit();
    }
  };

  const timeOptions: { key: QuickTimeFilter; label: string; icon: string }[] = [
    { key: 'now', label: 'Now', icon: 'solar:clock-circle-bold' },
    { key: 'tomorrow', label: 'Tomorrow', icon: 'solar:calendar-add-bold' },
    { key: 'next_week', label: 'Next week', icon: 'solar:calendar-bold' },
    { key: 'custom', label: 'Custom', icon: 'solar:calendar-search-bold' },
  ];

  return (
    <Card 
      sx={{ 
        p: 2.5, 
        borderRadius: 3,
        boxShadow: '0 4px 20px rgba(0,0,0,0.05)',
        background: `linear-gradient(135deg, ${alpha(theme.palette.primary.lighter, 0.5)} 0%, ${alpha(theme.palette.background.paper, 1)} 100%)`,
      }}
    >
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
        <TextField
          fullWidth
          placeholder="I want to..."
          value={inputValue}
          onChange={(e) => setInputValue(e.target.value)}
          onKeyDown={handleKeyDown}
          variant="outlined"
          InputProps={{
            startAdornment: (
              <InputAdornment position="start">
                <Iconify 
                  icon="solar:pen-new-square-bold" 
                  sx={{ color: theme.palette.primary.main, width: 22, height: 22 }} 
                />
              </InputAdornment>
            ),
            sx: {
              borderRadius: 2,
              bgcolor: 'background.paper',
              '& fieldset': {
                borderColor: alpha(theme.palette.grey[500], 0.2),
              },
              '&:hover fieldset': {
                borderColor: theme.palette.primary.main,
              },
            },
          }}
          sx={{ flex: 1 }}
        />
        <Button
          variant="contained"
          size="small"
          sx={{
            width: 36,
            height: 36,
            minWidth: 36,
            borderRadius: '50%',
            bgcolor: theme.palette.primary.main,
          }}
          onClick={handleSubmit}
        >
          <Iconify icon="solar:arrow-right-bold" sx={{ width: 18, height: 18 }} />
        </Button>
        <Iconify 
          icon="solar:checklist-minimalistic-bold" 
          sx={{ 
            width: 24, 
            height: 24, 
            color: 'text.secondary',
            cursor: 'pointer',
            '&:hover': { color: theme.palette.primary.main },
          }} 
        />
        <Iconify 
          icon="solar:star-bold" 
          sx={{ 
            width: 24, 
            height: 24, 
            color: 'text.secondary',
            cursor: 'pointer',
            '&:hover': { color: theme.palette.warning.main },
          }} 
        />
      </Box>

      <Box sx={{ display: 'flex', gap: 1, mt: 2, flexWrap: 'wrap' }}>
        {timeOptions.map((option) => (
          <Chip
            key={option.key}
            icon={<Iconify icon={option.icon} sx={{ width: 14, height: 14 }} />}
            label={option.label}
            size="small"
            onClick={() => setSelectedTime(option.key)}
            sx={{
              height: 28,
              borderRadius: 1.5,
              bgcolor: selectedTime === option.key 
                ? alpha(theme.palette.primary.main, 0.12) 
                : alpha(theme.palette.grey[500], 0.08),
              color: selectedTime === option.key 
                ? theme.palette.primary.main 
                : 'text.secondary',
              border: selectedTime === option.key 
                ? `1px solid ${alpha(theme.palette.primary.main, 0.3)}`
                : '1px solid transparent',
              fontWeight: selectedTime === option.key ? 600 : 400,
              '& .MuiChip-icon': {
                color: selectedTime === option.key 
                  ? theme.palette.primary.main 
                  : 'text.secondary',
              },
              '&:hover': {
                bgcolor: alpha(theme.palette.primary.main, 0.08),
              },
            }}
          />
        ))}
      </Box>
    </Card>
  );
}
