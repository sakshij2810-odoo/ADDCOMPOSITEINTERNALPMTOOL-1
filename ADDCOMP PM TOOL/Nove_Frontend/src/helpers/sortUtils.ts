import { IComment } from 'src/redux';

export const sortCommentsByDate = (
  comments: IComment[],
  order: 'asc' | 'desc' = 'desc'
): IComment[] => {
  return [...comments].sort((a, b) => {
    const dateA = new Date(a.create_ts || '').getTime();
    const dateB = new Date(b.create_ts || '').getTime();
    return order === 'desc' ? dateB - dateA : dateA - dateB;
  });
};
