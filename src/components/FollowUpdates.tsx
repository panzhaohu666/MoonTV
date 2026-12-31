'use client';

import { BellRing, ChevronRight } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useState } from 'react';

import { triggerGlobalError } from '@/lib/db.client';
import { checkFollows, Follow, followKey, readFollows } from '@/lib/follow';

export default function FollowUpdates() {
  const [updates, setUpdates] = useState<Follow[]>([]);

  useEffect(() => {
    const controller = new AbortController();
    const display = (list: Follow[]) => {
      setUpdates(list.filter((item) => item.latest > item.seen));
    };
    const showError = () => triggerGlobalError('无法读取或保存本地追剧记录');
    const sync = (event: StorageEvent) => {
      if (event.key && event.key !== followKey()) return;
      try {
        display(readFollows());
      } catch {
        showError();
      }
    };
    checkFollows(controller.signal, display).catch(showError);
    window.addEventListener('storage', sync);
    return () => {
      controller.abort();
      window.removeEventListener('storage', sync);
    };
  }, []);

  if (!updates.length) return null;

  return (
    <section
      aria-label='追剧更新'
      aria-live='polite'
      className='mb-4 flex items-center gap-3 rounded-xl bg-green-50 px-3 text-sm text-green-800 dark:bg-green-950/60 dark:text-green-200 sm:px-5'
    >
      <span className='inline-flex shrink-0 items-center gap-2 font-medium'>
        <BellRing size={16} aria-hidden />
        追剧更新
      </span>
      <div className='flex min-w-0 gap-4 overflow-x-auto'>
        {updates.map(({ source, id, title, year, latest }) => (
          <Link
            key={`${source}+${id}`}
            href={{ pathname: '/play', query: { source, id, title, year } }}
            className='inline-flex shrink-0 items-center gap-1 py-3 hover:underline'
          >
            <span className='max-w-[29vw] truncate sm:max-w-xs'>{title}</span>
            更新至第 {latest} 集
            <ChevronRight size={15} aria-hidden />
          </Link>
        ))}
      </div>
    </section>
  );
}
