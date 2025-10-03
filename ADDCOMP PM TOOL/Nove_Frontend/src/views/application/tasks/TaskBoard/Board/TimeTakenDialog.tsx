import React from 'react';
import { Dialog } from 'src/mui-components/Dialogs/Dialog';
// import { TextFieldWithLabel } from 'src/mui-components/TextFieldWithLabel/TextFieldWithLabel';
import { TextField } from '@mui/material';
import { ITaskBoardItem } from 'src/redux/child-reducers/taskBoard/taskBoard.types';

interface ITimeTakenDialogProps {
    open: boolean;
    task: ITaskBoardItem;
    onClose: () => void;
    onSubmit: (taskToUpdate: ITaskBoardItem) => void;
}
export const TimeTakenDialog: React.FC<ITimeTakenDialogProps> = (props) => {
    const { open, onClose, onSubmit } = props;
    const [timeTaken, setTimeTaken] = React.useState<string | null>(null);
    return (
        <Dialog
            open={open}
            title="Want to add time?"
            size="xs"
            onClose={onClose}
            actions={[
                {
                    type: 'button',
                    variant: 'outlined',
                    label: 'Cancel',
                    onClick: () => onSubmit({ ...props.task, time_taken: null }),
                },
                {
                    type: 'button',
                    variant: 'contained',
                    label: 'Save',
                    onClick: () => onSubmit({ ...props.task, time_taken: timeTaken }),
                },
            ]}
        >
            <TextField
                label="Enter hour taken to complete this task"
                type="number"
                fullWidth
                onChange={(event) => {
                    setTimeTaken(event.target.value);
                }}
            />
        </Dialog>
    );
};
