import { SearchResult } from '@/lib/types';

export const filterNames = {
  type: '类型',
  year: '年份',
  region: '地区',
  source: '来源',
};

export const orderNames = {
  default: '默认排序',
  newest: '年份从新到旧',
  oldest: '年份从旧到新',
  title: '片名顺序',
};

export type SearchFilters = Record<keyof typeof filterNames, string> & {
  order: keyof typeof orderNames;
};

export const defaultFilters: SearchFilters = {
  type: '',
  year: '',
  region: '',
  source: '',
  order: 'default',
};

function splitTags(value?: string) {
  return typeof value === 'string'
    ? value.split(/[\s,，、/]+/).filter(Boolean)
    : [];
}

// 始终用完整结果生成选项，避免组合筛选无匹配时连选项也消失。
export function indexSearchResults(
  results: SearchResult[],
  getRegion: (item: SearchResult) => string | undefined
) {
  const types = new Set<string>();
  const years = new Set<string>();
  const regions = new Set<string>();
  const sources = new Map<string, string>();
  const rows = results.map((item) => {
    const type = [...splitTags(item.type_name), ...splitTags(item.class)];
    const region = splitTags(getRegion(item));
    const year = /^\d{4}$/.test(item.year) ? item.year : '';
    type.forEach((tag) => types.add(tag));
    region.forEach((tag) => regions.add(tag));
    if (year) years.add(year);
    if (item.source) sources.set(item.source, item.source_name || item.source);
    return { item, type, year, region };
  });

  const options = (tags: Set<string>) =>
    Array.from(tags, (tag) => [tag, tag] as const);
  return {
    rows,
    options: {
      type: options(types),
      year: options(years).sort(([a], [b]) => b.localeCompare(a)),
      region: options(regions),
      source: Array.from(sources),
    },
  };
}

export function selectSearchResults(
  index: ReturnType<typeof indexSearchResults>,
  filters: SearchFilters
) {
  const rows = index.rows.filter(
    ({ item, type, year, region }) =>
      (!filters.type || type.includes(filters.type)) &&
      (!filters.year || filters.year === year) &&
      (!filters.region || region.includes(filters.region)) &&
      (!filters.source || filters.source === item.source)
  );
  // 仅排序筛选后的副本，缺年份的条目在两种年份排序中都排在最后。
  if (filters.order === 'title') {
    rows.sort((a, b) => a.item.title.localeCompare(b.item.title, 'zh-CN'));
  } else if (filters.order !== 'default') {
    const direction = filters.order === 'newest' ? -1 : 1;
    rows.sort((a, b) => {
      if (!a.year || !b.year) return Number(!a.year) - Number(!b.year);
      return direction * (Number(a.year) - Number(b.year));
    });
  }
  return rows.map(({ item }) => item);
}
