import type { DoubanItem } from './types';

export interface DoubanCategoryApiResponse {
  total: number;
  items: Array<{
    id: string;
    title: string;
    card_subtitle: string;
    pic: {
      large: string;
      normal: string;
    };
    rating: {
      value: number;
    };
    type?: string;
    is_new?: boolean;
    episodes_info?: string;
  }>;
}

// 解析豆瓣的 card_subtitle，如「2026 / 中国大陆 / 剧情 喜剧 / 导演 / 演员」
function parseCardSubtitle(subtitle?: string): {
  year: string;
  region: string;
  genres: string[];
  credits?: string;
} {
  if (!subtitle) return { year: '', region: '', genres: [] };
  const parts = subtitle.split(' / ').map((part) => part.trim());
  const yearIdx = parts.findIndex((part) => /^(19|20)\d{2}/.test(part));
  const year = yearIdx >= 0 ? parts[yearIdx].slice(0, 4) : '';
  const region =
    yearIdx >= 0 && parts[yearIdx + 1] && !/^\d/.test(parts[yearIdx + 1])
      ? parts[yearIdx + 1]
      : '';
  const genrePart = yearIdx >= 0 ? parts[yearIdx + 2] || '' : '';
  const genres = genrePart
    ? genrePart
        .split(/[\s,，、/]+/)
        .filter((genre) => genre && genre.length <= 6)
        .slice(0, 3)
    : [];
  // 片目不一定区分导演和演员，原样保留演职员段，不推断角色。
  const credits =
    yearIdx >= 0
      ? parts
          .slice(yearIdx + 3)
          .filter(Boolean)
          .join(' / ')
      : '';
  return { year, region, genres, credits };
}

export function categoryItems(
  items: DoubanCategoryApiResponse['items'],
  kind: string,
  category: string
): DoubanItem[] {
  const fallbackMediaType =
    kind === 'movie' ? '电影' : category === 'show' ? '综艺' : '电视剧';
  return items.map((item) => {
    const parsed = parseCardSubtitle(item.card_subtitle);
    return {
      id: item.id,
      title: item.title,
      poster: item.pic?.normal || item.pic?.large || '',
      rate: item.rating?.value ? item.rating.value.toFixed(1) : '',
      year: parsed.year,
      mediaType: item.type === 'movie' ? '电影' : fallbackMediaType,
      region: parsed.region,
      genres: parsed.genres,
      credits: parsed.credits,
      isNew: item.is_new === true,
      episodesInfo: item.episodes_info || '',
    };
  });
}
