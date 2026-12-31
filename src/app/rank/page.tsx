'use client';

import { ChevronRight, Star } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { Suspense, useEffect, useState } from 'react';

import { getHotCatalog, HotCatalog, rankedItems } from '@/lib/hot-catalog';
import { processImageUrl } from '@/lib/utils';

import PageLayout from '@/components/PageLayout';

const tabs = [
  ['hot', '热播榜', '按豆瓣热门列表原顺序展示'],
  ['score', '高分榜', '按豆瓣热门条目的实际评分从高到低排列'],
  ['new', '新片榜', '仅展示豆瓣标记为新片的热门条目，保留原顺序'],
] as const;
const categories = [
  ['movies', '电影'],
  ['tv', '剧集'],
  ['shows', '综艺'],
] as const;

function RankClient() {
  const [catalog, setCatalog] = useState<HotCatalog>();
  const [tab, setTab] = useState<(typeof tabs)[number]>(tabs[0]);
  const [category, setCategory] = useState<keyof HotCatalog>('movies');
  useEffect(() => {
    getHotCatalog().then(setCatalog);
  }, []);
  const items = rankedItems(catalog?.[category] ?? [], tab[0]);

  return (
    <PageLayout activePath='/rank'>
      <div className='mx-auto max-w-5xl px-4 py-6 text-gray-900 dark:text-gray-100 sm:px-10 sm:py-10'>
        <h1 className='mb-6 text-2xl font-bold tracking-tight sm:text-3xl'>
          影视榜单
        </h1>
        <div className='flex flex-wrap items-center justify-between gap-4 border-b border-gray-500/20 pb-4'>
          <div className='flex gap-6'>
            {tabs.map((option) => (
              <button
                key={option[0]}
                aria-pressed={tab === option}
                onClick={() => setTab(option)}
                className={`border-b-2 pb-1 text-lg font-semibold ${
                  tab === option
                    ? 'border-green-500 text-green-700 dark:text-green-400'
                    : 'border-transparent text-gray-500 dark:text-gray-400'
                }`}
              >
                {option[1]}
              </button>
            ))}
          </div>
          <div className='flex rounded-full bg-black/5 p-1 dark:bg-white/10'>
            {categories.map(([key, label]) => (
              <button
                key={key}
                aria-pressed={category === key}
                onClick={() => setCategory(key)}
                className={`rounded-full px-4 py-1 text-sm ${
                  category === key
                    ? 'bg-white font-medium shadow-sm dark:bg-gray-700'
                    : ''
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
        <p className='my-4 text-sm text-gray-500 dark:text-gray-400'>
          {tab[2]}
        </p>
        {!catalog || items.length < 2 ? (
          <p role='status' className='py-20 text-center text-gray-500'>
            {catalog ? '当前数据不足，暂无榜单' : '正在加载榜单…'}
          </p>
        ) : (
          <ol className='divide-y divide-gray-500/15'>
            {items.map((item, index) => (
              <li key={item.id}>
                <Link
                  href={{
                    pathname: '/play',
                    query: {
                      title: item.title,
                      year: item.year,
                      douban: item.id,
                      ...(category === 'movies' && { stype: 'movie' }),
                    },
                  }}
                  className='group flex items-center gap-3 rounded-xl py-4 transition-colors hover:bg-white/50 dark:hover:bg-white/5 sm:gap-6 sm:px-4'
                >
                  <span
                    className={`w-7 shrink-0 text-center text-xl font-bold tabular-nums sm:w-10 sm:text-2xl ${
                      index < 3
                        ? 'text-green-600 dark:text-green-400'
                        : 'text-gray-400'
                    }`}
                  >
                    {String(index + 1).padStart(2, '0')}
                  </span>
                  {item.poster && (
                    <Image
                      src={processImageUrl(item.poster)}
                      alt=''
                      width={80}
                      height={120}
                      className='aspect-[2/3] w-16 shrink-0 rounded-lg object-cover shadow-sm sm:w-20'
                    />
                  )}
                  <div className='min-w-0 flex-1'>
                    <h2 className='line-clamp-2 font-semibold group-hover:text-green-600 sm:text-xl'>
                      {item.title}
                    </h2>
                    <p className='mt-2 line-clamp-2 text-xs text-gray-500 dark:text-gray-400 sm:text-sm'>
                      {[
                        item.year,
                        item.region,
                        item.genres?.join(' / '),
                        item.episodesInfo,
                      ]
                        .filter(Boolean)
                        .join(' · ')}
                    </p>
                  </div>
                  {Number(item.rate) > 0 && (
                    <span className='flex items-center gap-1 font-semibold tabular-nums text-amber-700 dark:text-amber-400'>
                      <Star size={16} fill='currentColor' />
                      {item.rate}
                    </span>
                  )}
                  <ChevronRight
                    className='hidden text-gray-400 sm:block'
                    size={20}
                  />
                </Link>
              </li>
            ))}
          </ol>
        )}
      </div>
    </PageLayout>
  );
}

export default function RankPage() {
  return (
    <Suspense>
      <RankClient />
    </Suspense>
  );
}
