import {
  defaultFilters,
  indexSearchResults,
  selectSearchResults,
} from '@/lib/search-filters';
import { SearchResult } from '@/lib/types';

const movie: SearchResult = {
  id: '123',
  source: 'a',
  source_name: '来源甲',
  title: 'A',
  year: '2020',
  episodes: [],
  poster: '',
  type_name: '电影',
  class: '剧情,喜剧',
};
const duplicate = { ...movie, source: 'b', source_name: '来源乙' };
const unknown = { ...movie, id: '456', title: 'B', year: 'unknown' };
const latest = { ...movie, id: '789', title: 'C', year: '2024' };
const entries = [unknown, movie, duplicate, latest];
const index = indexSearchResults(entries, (item) =>
  item.id === movie.id ? '中国大陆 / 中国香港' : undefined
);

describe('搜索结果筛选', () => {
  it('组合筛选仅保留条件全部匹配的来源，不改变原始顺序', () => {
    const filters = {
      ...defaultFilters,
      type: '喜剧',
      year: '2020',
      region: '中国香港',
      source: 'b',
    };
    expect(selectSearchResults(index, filters)).toEqual([duplicate]);
    expect(selectSearchResults(index, { ...filters, year: '2024' })).toEqual(
      []
    );
    expect(selectSearchResults(index, defaultFilters)).toEqual(entries);
  });

  it('只列出真实的分类、年份和地区，缺地区数据时选项为空', () => {
    expect(index.options.type.map(([value]) => value)).toEqual([
      '电影',
      '剧情',
      '喜剧',
    ]);
    expect(index.options.year.map(([value]) => value)).toEqual([
      '2024',
      '2020',
    ]);
    expect(index.options.region.map(([value]) => value)).toEqual([
      '中国大陆',
      '中国香港',
    ]);
    expect(indexSearchResults(entries, () => undefined).options.region).toEqual(
      []
    );
  });

  it('手动排序保留同名同年结果的顺序，未知年份排在最后', () => {
    const sort = (order: 'newest' | 'oldest' | 'title') =>
      selectSearchResults(index, { ...defaultFilters, order });
    expect(sort('newest')).toEqual([latest, movie, duplicate, unknown]);
    expect(sort('oldest')).toEqual([movie, duplicate, latest, unknown]);
    expect(sort('title')).toEqual([movie, duplicate, unknown, latest]);
    expect(selectSearchResults(index, defaultFilters)).toEqual(entries);
  });
});
