import {profileKey} from './profiles';
export const readerKey = (book: number) => profileKey('paper.reader.v1.' + book);
export const fullLength = 20;

interface Bookmark {
  page?: number;
  format?: string;
  fullPage?: number;
  profile?: unknown;
}

// Old saves without a format are short editions. Keep the exact page only
// while the short edition is still on the corresponding chapter.
export function longPage(saved: Bookmark, chapters: number): number {
  const page = saved?.page;
  if (typeof page !== 'number' || !Number.isInteger(page) || page < 0) return 0;
  if (saved.format === 'full' || saved.profile) return page < fullLength ? page : 0;
  if (page >= chapters) return 0;
  const stride = fullLength / chapters;
  const anchor = saved.fullPage;
  return typeof anchor === 'number' && Number.isInteger(anchor) && Math.floor(anchor / stride) === page
    ? anchor : page * stride;
}
