'use client';

import { ChevronLeft, ChevronRight, Play, Star } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { useRef, useState } from 'react';

import { DoubanItem } from '@/lib/types';
import { processImageUrl } from '@/lib/utils';

export default function FeaturedCarousel({
  rows,
  loading,
}: {
  rows: DoubanItem[][];
  loading: boolean;
}) {
  const track = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  // 各热门行交替取片，保留行内顺序。
  const slides = new Map<string, DoubanItem>();
  for (let i = 0; i < Math.max(...rows.map((row) => row.length)); i++) {
    for (const row of rows) {
      const item = row[i];
      if (item?.id && item.title && item.poster && !slides.has(item.id)) {
        slides.set(item.id, item);
      }
      if (slides.size === 5) break;
    }
    if (slides.size === 5) break;
  }

  if (loading) {
    return (
      <div className='mb-8 h-60 animate-pulse rounded-2xl bg-gray-500/10 sm:h-80' />
    );
  }
  if (slides.size < 3) {
    return (
      <p className='mb-8 py-6 text-center text-sm text-gray-500'>
        暂无精选内容
      </p>
    );
  }

  const items = Array.from(slides.values());
  const goTo = (index: number) => {
    const el = track.current;
    if (!el) return;
    el.scrollTo({
      left: ((index + items.length) % items.length) * el.clientWidth,
      behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches
        ? 'auto'
        : 'smooth',
    });
  };

  return (
    <section
      aria-label='豆瓣热门精选'
      className='relative mb-8 overflow-hidden rounded-2xl bg-slate-900 text-white'
    >
      <div
        ref={track}
        className='scrollbar-hide flex snap-x snap-mandatory overflow-x-auto'
        onScroll={({ currentTarget }) =>
          setActive(
            Math.round(currentTarget.scrollLeft / currentTarget.clientWidth)
          )
        }
      >
        {items.map((item, index) => (
          <Link
            key={item.id}
            href={{
              pathname: '/play',
              query: {
                title: item.title,
                year: item.year,
                douban: item.id,
                ...(item.mediaType === '电影' && { stype: 'movie' }),
              },
            }}
            className='relative flex h-60 w-full shrink-0 snap-start items-center overflow-hidden sm:h-80'
          >
            <Image
              src={processImageUrl(item.poster)}
              alt=''
              fill
              priority={index === 0}
              className='scale-110 object-cover opacity-70 blur-xl'
            />
            <div className='absolute inset-0 bg-gradient-to-r from-black/85 via-black/50 to-black/10' />
            <div className='absolute inset-y-0 right-0 w-[43%] sm:right-[8%] sm:w-[30%]'>
              <Image
                src={processImageUrl(item.poster)}
                alt=''
                fill
                priority={index === 0}
                className='object-cover sm:object-contain'
              />
              <div className='absolute inset-0 bg-gradient-to-r from-black/40 to-transparent sm:hidden' />
            </div>
            <div className='relative w-[57%] px-4 pb-7 sm:px-[6%]'>
              <div className='flex flex-wrap items-center gap-2 text-xs text-emerald-300 sm:text-sm'>
                豆瓣热门 · {item.mediaType || '精选'}
                {Number(item.rate) > 0 && (
                  <span className='inline-flex items-center gap-1 font-semibold text-amber-300'>
                    <Star size={14} fill='currentColor' /> {item.rate}
                  </span>
                )}
              </div>
              <h2 className='my-2 line-clamp-2 text-xl font-bold sm:my-3 sm:text-4xl'>
                {item.title}
              </h2>
              <p className='line-clamp-2 text-xs text-white/80 sm:text-sm'>
                {[
                  item.year,
                  item.region,
                  item.genres?.slice(0, 2).join(' / '),
                  item.episodesInfo,
                ]
                  .filter(Boolean)
                  .join(' · ')}
              </p>
              <span className='mt-4 inline-flex items-center gap-1.5 rounded-full bg-green-600 px-4 py-2 text-sm font-medium hover:bg-green-500 sm:mt-6 sm:px-6'>
                <Play size={16} fill='currentColor' /> 立即观看
              </span>
            </div>
          </Link>
        ))}
      </div>
      <div className='absolute bottom-1 left-4 flex sm:bottom-3 sm:left-[6%]'>
        {items.map((item, index) => (
          <button
            key={item.id}
            className='px-1 py-4'
            aria-label={`切换至${item.title}`}
            aria-pressed={index === active}
            onClick={() => goTo(index)}
          >
            <span
              className={`block h-1 rounded-full ${
                index === active ? 'w-7 bg-green-400' : 'w-3 bg-white/50'
              }`}
            />
          </button>
        ))}
      </div>
      <div className='absolute bottom-4 right-4 hidden gap-2 sm:flex'>
        <button
          aria-label='上一张'
          onClick={() => goTo(active - 1)}
          className='rounded-full bg-black/50 p-2 hover:bg-black/80'
        >
          <ChevronLeft size={20} />
        </button>
        <button
          aria-label='下一张'
          onClick={() => goTo(active + 1)}
          className='rounded-full bg-black/50 p-2 hover:bg-black/80'
        >
          <ChevronRight size={20} />
        </button>
      </div>
    </section>
  );
}
