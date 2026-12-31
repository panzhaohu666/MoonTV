import { getDoubanCategories } from '@/lib/douban.client';
import { categoryItems } from '@/lib/douban-category';
import {
  findSubject,
  getHotCatalog,
  rankedItems,
  relatedSubjects,
} from '@/lib/hot-catalog';

jest.mock('@/lib/douban.client', () => ({ getDoubanCategories: jest.fn() }));
jest.mock('@/lib/utils', () => ({ getDoubanProxyUrl: () => null }));

const entry = {
  id: '1',
  title: '片目',
  card_subtitle: '2025 / 地区甲 / 剧情 喜剧 / 导演 / 演员',
  rating: { value: 0 },
  pic: { normal: '', large: '' },
  is_new: true,
};
const [first, second, third] = categoryItems(
  [
    entry,
    { ...entry, id: '2', rating: { value: 8 }, is_new: false },
    { ...entry, id: '3', rating: { value: 9 }, is_new: false },
  ],
  'movie',
  '热门'
);

test('首页和榜单共享请求，单行失败不会影响其他行', async () => {
  (getDoubanCategories as jest.Mock)
    .mockResolvedValueOnce({ code: 200, list: [first] })
    .mockRejectedValueOnce(new Error('unavailable'))
    .mockResolvedValueOnce({ code: 200, list: [] });
  const [a, b] = await Promise.all([getHotCatalog(), getHotCatalog()]);
  expect(a).toBe(b);
  expect(a).toEqual({ movies: [first], tv: [], shows: [] });
  expect(getDoubanCategories).toHaveBeenCalledTimes(3);
});

test('热门去重保序，新片仅看上游标记，高分排除空评分且不修改原数组', () => {
  const items = [first, second, third, first];
  expect(rankedItems(items, 'hot')).toEqual([first, second, third]);
  expect(rankedItems(items, 'new')).toEqual([first]);
  expect(rankedItems(items, 'score')).toEqual([third, second]);
  expect(items).toEqual([first, second, third, first]);
  expect(rankedItems([], 'score')).toEqual([]);
});

test('资料缺失和同名歧义时不填补演职员与地区', () => {
  const [incomplete] = categoryItems(
    [{ ...entry, card_subtitle: '2025 /  / 剧情' }],
    'movie',
    '热门'
  );
  expect(incomplete.region).toBe('');
  expect(incomplete.credits).toBe('');
  expect(first.credits).toBe('导演 / 演员');
  expect(findSubject([first, second], first)).toBeUndefined();
  expect(findSubject([first], { ...first, douban_id: 2 })).toBeUndefined();
  expect(findSubject([first, second], { ...first, douban_id: 2 })).toBe(second);
});

test('只推荐不同 ID 且媒体、类型与地区相符的片目', () => {
  const items = [
    first,
    second,
    { ...third, region: '地区乙' },
    { ...third, genres: ['科幻'] },
    { ...third, mediaType: '综艺' },
  ];
  expect(relatedSubjects(items, first)).toEqual([second]);
  expect(relatedSubjects(items, { ...first, region: '' })).toEqual([]);
});
