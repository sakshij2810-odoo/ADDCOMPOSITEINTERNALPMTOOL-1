export const validation_error_messages = {
  required: 'This Field is required!',
  email: 'Email is required!',
  valid_email: 'Email must be a valid email address!',
  password: 'Password is required!',
  password_min_length: 'Passwor must have 6+ characters long!',
};

export const TABLE_CACHING_KEYS = {
  TEMPLATE: 'TEMPLATE',
};

export const error_message = {
  required: 'This field is required',
  invalid_email: 'Please enter a valid email',
  invalid_phone: 'Please enter a valid phone number',
};

export const statusOptions = [
  { label: 'TODO', value: 'TODO' },
  { label: 'IN PROGRESS', value: 'PROGRESS' },
  { label: 'ON HOLD', value: 'HOLD' },
  { label: 'COMPLETED', value: 'COMPLETED' },
  { label: 'CANCELLED', value: 'CANCELLED' },
  { label: 'QC', value: 'QC' },
  { label: 'READY_TO_PUBLISH', value: 'READY_TO_PUBLISH' },
  { label: 'DEPLOYED', value: 'DEPLOYED' },
  { label: 'ALL_EXCEPT_COMPLETED', value: 'ALL_EXCEPT_COMPLETED' },
  { label: '-1', value: '-1' },
];

export const TASK_STATUS_OPTIONS = [
  { label: 'TODO', value: 'TODO' },
  { label: 'IN PROGRESS', value: 'PROGRESS' },
  { label: 'ON HOLD', value: 'HOLD' },
  { label: 'COMPLETED', value: 'COMPLETED' },
  { label: 'CANCELLED', value: 'CANCELLED' },
  { label: 'QC', value: 'QC' },
  { label: 'READY_TO_PUBLISH', value: 'READY_TO_PUBLISH' },
  { label: 'DEPLOYED', value: 'DEPLOYED' },
];

export const SCHEDULE_STATUS = [
  { label: 'Scheduled', value: 'SCHEDULED' },
  { label: 'Completed', value: 'COMPLETED' },
  { label: 'Cancelled', value: 'CANCELLED' },
];
