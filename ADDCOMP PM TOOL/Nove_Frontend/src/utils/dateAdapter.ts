import dayjs, { Dayjs } from 'dayjs';
import moment, { Moment } from 'moment';

export function toDayjs(value: string | Date | Moment | Dayjs | null | undefined): Dayjs | null {
  if (!value) return null;
  if (dayjs.isDayjs(value)) return value;
  if (moment.isMoment(value)) return dayjs(value.toDate());
  if (value instanceof Date) return dayjs(value);
  if (typeof value === 'string') {
    const parsed = dayjs(value);
    return parsed.isValid() ? parsed : null;
  }
  return null;
}

export function toMoment(value: string | Date | Moment | Dayjs | null | undefined): Moment | null {
  if (!value) return null;
  if (moment.isMoment(value)) return value;
  if (dayjs.isDayjs(value)) return moment(value.toDate());
  if (value instanceof Date) return moment(value);
  if (typeof value === 'string') {
    const parsed = moment(value);
    return parsed.isValid() ? parsed : null;
  }
  return null;
}

export function formatIso(value: string | Date | Moment | Dayjs | null | undefined): string | null {
  const d = toDayjs(value);
  return d ? d.toISOString() : null;
}

export function formatDate(
  value: string | Date | Moment | Dayjs | null | undefined,
  format: string = 'YYYY-MM-DD'
): string {
  const d = toDayjs(value);
  return d ? d.format(format) : '';
}
