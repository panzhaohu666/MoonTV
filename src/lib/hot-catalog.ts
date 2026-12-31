import { getDoubanCategories } from './douban.client';
import type { DoubanItem, DoubanResult } from './types';
import { getDoubanProxyUrl } from './utils';

export interface HotCatalog {
  movies: DoubanItem[];
  tv: DoubanItem[];
  shows: DoubanItem[];
}

let cached:
  | {
      proxy: string | null;
      expires: number;
      promise: Promise<HotCatalog>;
    }
  | undefined;

function list(result: PromiseSettledResult<DoubanResult>) {
  return result.status === 'fulfilled' &&
    result.value.code === 200 &&
    Array.isArray(result.value.list)
    ? result.value.list.filter((item) => item.id && item.title)
    : [];
}

// 与首页共享同一批请求，包括尚未返回的请求。只在页面访问时读取，无轮询。
export function getHotCatalog(): Promise<HotCatalog> {
  const proxy = getDoubanProxyUrl();
  if (cached && cached.proxy === proxy && cached.expires > Date.now()) {
    return cached.promise;
  }
  const promise: Promise<HotCatalog> = Promise.allSettled([
    getDoubanCategories({ kind: 'movie', category: '热门', type: '全部' }),
    getDoubanCategories({ kind: 'tv', category: 'tv', type: 'tv' }),
    getDoubanCategories({ kind: 'tv', category: 'show', type: 'show' }),
  ]).then(([movies, tv, shows]) => {
    const result = { movies: list(movies), tv: list(tv), shows: list(shows) };
    // 上游异常时缩短缓存，下一次访问可以恢复，避免空列表长期驻留。
    if (
      cached?.promise === promise &&
      [movies, tv, shows].some(
        (row) => row.status === 'rejected' || row.value.code !== 200
      )
    ) {
      cached.expires = Date.now() + 60 * 1000;
    }
    return result;
  });
  cached = { proxy, promise, expires: Date.now() + 10 * 60 * 1000 };
  return promise;
}

export function rankedItems(items: DoubanItem[], tab: 'hot' | 'score' | 'new') {
  const unique = Array.from(
    new Map(items.map((item) => [item.id, item])).values()
  );
  if (tab === 'new') return unique.filter((item) => item.isNew);
  if (tab === 'score') {
    return unique
      .filter((item) => Number(item.rate) > 0 && Number(item.rate) <= 10)
      .sort((a, b) => Number(b.rate) - Number(a.rate));
  }
  return unique;
}
