'use client';

import { Bell, BellRing } from 'lucide-react';
import { useEffect, useState } from 'react';

import { triggerGlobalError } from '@/lib/db.client';
import { followKey, setFollowing, visitFollow } from '@/lib/follow';
import type { SearchResult } from '@/lib/types';

export default function FollowButton({
  detail,
}: {
  detail: SearchResult | null;
}) {
  const [following, setIsFollowing] = useState(false);

  useEffect(() => {
    if (!detail) return;
    const sync = (event?: StorageEvent) => {
      if (event?.key && event.key !== followKey()) return;
      try {
        setIsFollowing(visitFollow(detail));
      } catch {
        triggerGlobalError('无法读取本地追剧记录');
      }
    };
    sync();
    window.addEventListener('storage', sync);
    return () => window.removeEventListener('storage', sync);
  }, [detail]);

  if (
    !detail?.source ||
    !detail.id ||
    !detail.title ||
    !detail.episodes.length
  ) {
    return null;
  }

  const Icon = following ? BellRing : Bell;
  return (
    <button
      type='button'
      aria-pressed={following}
      title={following ? '取消追剧' : '在此浏览器追踪当前来源的新集'}
      onClick={() => {
        try {
          setFollowing(detail, !following);
          setIsFollowing(!following);
        } catch {
          triggerGlobalError('无法保存追剧记录，请检查浏览器存储设置');
        }
      }}
      className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-4 py-2 text-sm font-medium transition-colors ${
        following
          ? 'bg-green-100 text-green-800 hover:bg-green-200 dark:bg-green-900/50 dark:text-green-300'
          : 'bg-green-600 text-white hover:bg-green-500'
      }`}
    >
      <Icon size={16} aria-hidden />
      {following ? '已追剧' : '追剧'}
    </button>
  );
}
