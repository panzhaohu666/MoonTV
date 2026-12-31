import { getAuthInfoFromBrowserCookie } from '@/lib/auth';
import type { PlayRecord } from '@/lib/db.client';
import type { SearchResult } from '@/lib/types';

const normalizeTitle = (title: string) =>
  title.replace(/\s+/g, '').toLowerCase();

// 仅合并展示，保留完整季名和年份。续播和删除仍使用最近一条的原始键。
export function latestPlayRecords(records: Record<string, PlayRecord>) {
  const shown = new Set<string>();
  return Object.entries(records)
    .sort(([, a], [, b]) => b.save_time - a.save_time)
    .filter(([, record]) => {
      const title = normalizeTitle(record.title || '');
      if (!title) return true;
      const key = JSON.stringify([title, record.year || 'unknown']);
      if (shown.has(key)) return false;
      shown.add(key);
      return true;
    })
    .map(([key, record]) => ({ ...record, key }));
}

type Series = Pick<SearchResult, 'source' | 'id' | 'title' | 'year'>;
export type Follow = Series & {
  seen: number;
  latest: number;
  checkedAt: number;
};

// 追剧是浏览器内偏好，独立于各后端的收藏和播放记录。
export function followKey() {
  const username = getAuthInfoFromBrowserCookie()?.username;
  return 'moontv_follows:' + (username ? 'user:' + username : 'local');
}

export function readFollows(): Follow[] {
  const list = JSON.parse(localStorage.getItem(followKey()) ?? '[]');
  if (
    !Array.isArray(list) ||
    !list.every(
      (item) =>
        item &&
        typeof item.source === 'string' &&
        typeof item.id === 'string' &&
        typeof item.title === 'string' &&
        Number.isInteger(item.seen) &&
        item.seen > 0 &&
        Number.isInteger(item.latest) &&
        Number.isFinite(item.checkedAt)
    )
  ) {
    throw new Error('本地追剧数据异常');
  }
  return list;
}

function saveFollows(list: Follow[]) {
  localStorage.setItem(followKey(), JSON.stringify(list));
}

function sameSeries(a: Series, b: Series) {
  return a.source === b.source && a.id === b.id;
}

export function setFollowing(detail: SearchResult, enabled: boolean) {
  const list = readFollows().filter((item) => !sameSeries(item, detail));
  if (enabled) {
    const { source, id, title, year, episodes } = detail;
    const total = episodes.length;
    list.push({
      source,
      id,
      title,
      year,
      seen: total,
      latest: total,
      checkedAt: 0,
    });
  }
  saveFollows(list);
}

// 仅在详情实际展示到新集时已读，避免旧缓存造成重复提醒。
export function visitFollow(detail: SearchResult) {
  const list = readFollows();
  const item = list.find((entry) => sameSeries(entry, detail));
  if (item && detail.episodes.length > item.seen) {
    item.seen = detail.episodes.length;
    item.latest = Math.max(item.latest, item.seen);
    saveFollows(list);
  }
  return Boolean(item);
}

async function episodeCount(item: Follow, signal: AbortSignal) {
  const params = new URLSearchParams({ source: item.source, id: item.id });
  const response = await fetch(`/api/detail?${params}`, { signal });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  const detail: SearchResult = await response.json();
  if (
    !sameSeries(item, detail) ||
    normalizeTitle(item.title) !== normalizeTitle(detail.title || '') ||
    (/^\d{4}$/.test(item.year) &&
      /^\d{4}$/.test(detail.year) &&
      detail.year !== item.year) ||
    !Array.isArray(detail.episodes)
  ) {
    throw new Error('追剧详情不匹配');
  }
  const urls = detail.episodes.filter(
    (url) => typeof url === 'string' && /^https?:\/\//i.test(url)
  );
  return new Set(urls).size;
}

// 仅在访问首页时检查，半小时内不重复请求。优先检查最久未更新的条目。
export async function checkFollows(
  signal: AbortSignal,
  notify: (list: Follow[]) => void
) {
  const owner = followKey();
  const list = readFollows();
  notify(list);
  const pending = list
    .filter((item) => Date.now() - item.checkedAt >= 30 * 60 * 1000)
    .sort((a, b) => a.checkedAt - b.checkedAt)
    .slice(0, 10);
  // 最多两个并发，离开首页即取消。
  async function worker() {
    while (pending.length && !signal.aborted && owner === followKey()) {
      const item = pending.shift();
      if (!item) return;
      let latest: number | undefined;
      try {
        latest = await episodeCount(item, signal);
      } catch (error) {
        // 单个源失败时保留上次成功的集数，同样限频。
        if (!signal.aborted) {
          // eslint-disable-next-line no-console
          console.warn('追剧更新检查失败', error);
        }
      }
      if (signal.aborted || owner !== followKey()) return;
      // 请求期间可能在另一标签页取消追剧或已查看新集。
      const current = readFollows();
      const entry = current.find((other) => sameSeries(item, other));
      if (!entry || entry.checkedAt !== item.checkedAt) continue;
      entry.checkedAt = Date.now();
      if (latest) entry.latest = latest;
      saveFollows(current);
      notify(current);
    }
  }
  await Promise.all([worker(), worker()]);
}
