import { Moment } from 'moment';

export const datesDiffInYearMonth = (date1: Moment, date2: Moment) => {
  const year = date2.diff(date1, 'years', true);
  const month = date2.diff(date1, 'months');
  const monthsBeyondYear = month % 12;
  return Math.floor(year) + '.' + monthsBeyondYear;
};
