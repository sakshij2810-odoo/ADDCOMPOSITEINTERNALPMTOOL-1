import React from 'react';
import { Box, Chip, MenuItem, Select } from '@mui/material';

interface ICustomSelectProps {
    name: string;
    options: { label: string; value: string | number }[];
    renderValue?: (selected: string[]) => React.ReactNode;
    fullWidth?: boolean;
}

const ITEM_HEIGHT = 48;
const ITEM_PADDING_TOP = 8;
const MenuProps = {
    PaperProps: {
        style: {
            maxHeight: ITEM_HEIGHT * 4.5 + ITEM_PADDING_TOP,
            width: 250,
        },
    },
};

const CustomMultipleSelect: React.FC<ICustomSelectProps> = ({
    name,
    options,
    renderValue,
    fullWidth = true,
}) => {
    return (
        <Select
            id={name}
            name={name}
            multiple
            fullWidth={fullWidth}
            renderValue={renderValue}
            MenuProps={MenuProps}
        >
            {options.map((item) => (
                <MenuItem key={item.value} value={item.value}>
                    {item.label}
                </MenuItem>
            ))}
        </Select>
    );
};

export default CustomMultipleSelect;
