import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  Box,
  IconButton,
  Popover,
  Stack,
  Typography,
  TextField,
  InputAdornment,
  List,
  ListItem,
  ListItemButton,
  ListItemText,
  CircularProgress,
  useTheme,
} from '@mui/material';
import { Search, Close } from '@mui/icons-material';
import { debounce } from 'lodash';

import { useBillingCompanyContext } from '../../providers';
import { initialTaskCategory, ITaskCategory } from 'src/redux';
import axios_base_api from 'src/utils/axios-base-api';

interface ITaskCategoryAutoSearchPopoverProps {
  label?: string;
  placeholder?: string;
  sx?: any;
  hideAddButton?: boolean;
  value: {
    category_name: string;
    category_uuid: string;
  };
  onSelect: (data: ITaskCategory) => void;
  disabled?: boolean;
  error?: string;
}

export const TaskCategoryAutoSearchPopover: React.FC<ITaskCategoryAutoSearchPopoverProps> = ({
  label,
  placeholder = 'Select category',
  disabled = false,
  value,
  onSelect,
  error,
}) => {
  const theme = useTheme();
  const { company } = useBillingCompanyContext();

  const [categories, setCategories] = useState<ITaskCategory[]>([]);
  const [search, setSearch] = useState('');
  const [anchorEl, setAnchorEl] = useState<HTMLElement | null>(null);
  const [loading, setLoading] = useState(false);
  const open = Boolean(anchorEl);
  const searchCache = useRef<Map<string, ITaskCategory[]>>(new Map());

  const handleClick = (event: React.MouseEvent<HTMLElement>) => {
    if (!disabled) setAnchorEl(event.currentTarget);
  };

  const handleClose = () => {
    setAnchorEl(null);
    setSearch('');
  };

  const handleClear = (e: React.MouseEvent) => {
    e.stopPropagation();
    onSelect(initialTaskCategory); // reset to empty
  };

  const fetchCategories = useCallback(
    debounce(async (searchTerm: string) => {
      const q = searchTerm.toLowerCase().trim();
      if (searchCache.current.has(q)) {
        setCategories(searchCache.current.get(q)!);
        return;
      }
      setLoading(true);
      try {
        let query = `status=ACTIVE&pageNo=1&itemPerPage=1000`;
        if (company.customer_uuid) {
          query += `&billing_company_uuid=${company.customer_uuid}`;
        }
        if (searchTerm) {
          query += `&columns=category_name&value=${encodeURIComponent(searchTerm)}`;
        }

        const res = await axios_base_api.get<{ data: ITaskCategory[] }>(
          `/category/get-category?${query}`
        );
        searchCache.current.set(q, res.data.data);
        setCategories(res.data.data);
      } catch (err) {
        console.error('Failed to fetch categories:', err);
      } finally {
        setLoading(false);
      }
    }, 300),
    [company.customer_uuid]
  );

  useEffect(() => {
    fetchCategories('');
  }, []);

  useEffect(() => {
    fetchCategories(search);
  }, [search]);

  return (
    <>
      {/* Trigger Box */}
      <Stack
        onClick={handleClick}
        width="100%"
        direction="row"
        alignItems="center"
        justifyContent="flex-start"
        sx={{
          backgroundColor: value ? 'transparent' : theme.palette.grey[200],
          borderRadius: 1,
          cursor: 'pointer',
          minHeight: 36,
          userSelect: 'none',
        }}
      >
        {value?.category_uuid ? (
          <Typography variant="body2" color="textPrimary" width={'100%'} textAlign={'end'}>
            {value.category_name}
          </Typography>
        ) : (
          <Stack
            sx={{
              backgroundColor: theme.palette.grey[200],
              borderRadius: '5px',
              p: 1,
              width: '100%',
            }}
          >
            <Typography variant="body2" color="textSecondary">
              {placeholder}
            </Typography>
          </Stack>
        )}

        {value?.category_uuid && (
          <IconButton
            size="small"
            onClick={handleClear}
            sx={{ ml: 'auto', p: 0.5, width: 'fit-content' }}
          >
            <Close fontSize="small" />
          </IconButton>
        )}
      </Stack>

      {/* Popover */}
      <Popover
        open={open}
        anchorEl={anchorEl}
        onClose={handleClose}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        transformOrigin={{ vertical: 'top', horizontal: 'right' }}
        PaperProps={{
          sx: {
            mt: 1.5,
            width: 350,
            borderRadius: 2,
            boxShadow: '0px 4px 12px rgba(0,0,0,0.08)',
            border: '1px solid',
            borderColor: 'divider',
            overflow: 'hidden',
          },
        }}
      >
        <Box sx={{ p: 2, pb: 1 }}>
          <TextField
            fullWidth
            size="small"
            placeholder="Search category..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <Search sx={{ fontSize: 20, color: 'text.secondary' }} />
                </InputAdornment>
              ),
              endAdornment: loading && <CircularProgress color="inherit" size={18} />,
            }}
            sx={{
              '& .MuiOutlinedInput-root': {
                borderRadius: '999px',
                fontSize: 14,
              },
            }}
          />
        </Box>

        <List sx={{ maxHeight: 280, overflow: 'auto', py: 0 }}>
          {categories?.map((cat) => (
            <ListItem key={cat.category_uuid} disablePadding>
              <ListItemButton
                onClick={() => {
                  onSelect(cat);
                  handleClose();
                }}
                sx={{
                  px: 2,
                  py: 1,
                  '&:hover': {
                    bgcolor: 'action.hover',
                  },
                }}
              >
                <ListItemText
                  primary={cat.category_name}
                  primaryTypographyProps={{
                    fontSize: 14,
                    fontWeight: 500,
                  }}
                />
              </ListItemButton>
            </ListItem>
          ))}
          {!loading && categories?.length === 0 && (
            <Box p={2}>
              <Typography variant="body2" color="textSecondary">
                No categories found
              </Typography>
            </Box>
          )}
        </List>
      </Popover>
    </>
  );
};
