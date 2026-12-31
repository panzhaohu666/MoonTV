'use client';

import { Star } from 'lucide-react';
import Image from 'next/image';
import { ReactNode, useEffect, useState } from 'react';

import { findSubject, getSubjects, relatedSubjects } from '@/lib/hot-catalog';
import { DoubanItem, SearchResult } from '@/lib/types';
import { processImageUrl } from '@/lib/utils';

import ScrollableRow from '@/components/ScrollableRow';
import VideoCard from '@/components/VideoCard';

interface VideoDetailsProps {
  detail: SearchResult | null;
  title: string;
  year: string;
  doubanId: string | null;
  children?: ReactNode;
}

export default function VideoDetails({
  detail,
  title,
  year,
  doubanId,
  children,
}: VideoDetailsProps) {
  const [items, setItems] = useState<DoubanItem[]>();
  useEffect(() => {
    getSubjects().then(setItems);
  }, []);
  const subject = findSubject(items ?? [], {
    title,
    year,
    douban_id: Number(detail?.douban_id) || Number(doubanId),
  });
  if (!detail && !subject) return null;
  const related = relatedSubjects(items ?? [], subject);
  const poster = detail?.poster || subject?.poster;
  const release = subject?.year || (/^\d{4}$/.test(year) ? year : '');
  const metadata = [
    release,
    subject?.region,
    detail?.type_name || subject?.mediaType,
    detail?.class || subject?.genres?.join(' / '),
  ];
  const count = detail?.episodes.length || 0;

  return (
    <section
      aria-label='影片详情'
      className='mt-5 min-w-0 text-gray-900 dark:text-gray-100'
    >
      <div className='flex items-start gap-5 sm:gap-8'>
        {poster && (
          <Image
            src={processImageUrl(poster)}
            width={180}
            height={270}
            alt={title}
            className='hidden aspect-[2/3] w-36 shrink-0 rounded-xl object-cover shadow-md md:block xl:w-44'
          />
        )}
        <div className='min-w-0 flex-1'>
          <div className='flex flex-wrap items-center gap-3'>
            <h2 className='break-words text-2xl font-bold sm:text-3xl'>
              {title}
            </h2>
            {children}
          </div>
          <div className='my-3 flex flex-wrap items-center gap-3 text-sm text-gray-600 dark:text-gray-300'>
            {subject && Number(subject.rate) > 0 && (
              <span className='inline-flex items-center gap-1 font-semibold text-amber-700 dark:text-amber-400'>
                <Star fill='currentColor' size={17} /> 豆瓣 {subject.rate}
              </span>
            )}
            <span>{metadata.filter(Boolean).join(' · ')}</span>
            {count > 1 && (
              <span className='font-medium text-green-700 dark:text-green-400'>
                可播 {count} 集
              </span>
            )}
            {subject?.episodesInfo && (
              <span>豆瓣 · {subject.episodesInfo}</span>
            )}
            {detail?.source_name && (
              <span className='rounded border border-gray-400/50 px-2 py-0.5 text-xs'>
                {detail.source_name}
              </span>
            )}
          </div>
          {subject?.credits && (
            <p className='my-3 text-sm leading-6'>
              <span className='mr-3 text-gray-500 dark:text-gray-400'>
                演职员
              </span>
              {subject.credits}
            </p>
          )}
          <h3 className='mb-1 mt-5 font-semibold'>剧情简介</h3>
          <p className='whitespace-pre-line text-sm leading-7 text-gray-600 dark:text-gray-300'>
            {detail?.desc?.trim() || '暂无简介'}
          </p>
        </div>
      </div>
      <h3 className='mb-4 mt-8 text-xl font-bold'>相关推荐</h3>
      {related.length ? (
        <ScrollableRow>
          {related.map((item) => (
            <div
              key={item.id}
              className='w-24 min-w-[96px] sm:w-44 sm:min-w-[176px]'
            >
              <VideoCard
                from='douban'
                title={item.title}
                year={item.year}
                poster={item.poster}
                douban_id={item.id}
                type={item.mediaType === '电影' ? 'movie' : ''}
                region={item.region}
                genres={item.genres}
                rate={item.rate}
                mediaType={item.mediaType}
                episodesInfo={item.episodesInfo}
              />
            </div>
          ))}
        </ScrollableRow>
      ) : (
        <p className='py-5 text-center text-sm text-gray-500 dark:text-gray-400'>
          {items ? '暂无同类型、同地区的推荐' : '正在加载推荐…'}
        </p>
      )}
    </section>
  );
}
