'use client';

import { Clock3, Flame, Search, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

import {
  clearSearchHistory,
  deleteSearchHistory,
  getSearchHistory,
  subscribeToDataUpdates,
} from '@/lib/db.client';
import { DoubanItem } from '@/lib/types';

interface SearchSuggestionsProps {
  hotItems: DoubanItem[];
  onSearch: (keyword: string) => void;
  query?: string;
}

export default function SearchSuggestions({
  hotItems,
  onSearch,
  query,
}: SearchSuggestionsProps) {
  const container = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const [value, setValue] = useState(query || '');
  const [open, setOpen] = useState(false);
  const [history, setHistory] = useState<string[]>([]);
  // /search 没有查询词时，保留原页面的常驻历史和自动聚焦。
  const inline = query === '';
  const visible = open || inline;

  useEffect(() => {
    setValue(query || '');
    if (query === '') input.current?.focus();
    else setOpen(false);
  }, [query]);

  useEffect(() => {
    if (!visible) return;
    let active = true;
    getSearchHistory().then((items) => {
      if (active) setHistory(items);
    });
    const unsubscribe = subscribeToDataUpdates(
      'searchHistoryUpdated',
      setHistory
    );
    return () => {
      active = false;
      unsubscribe();
    };
  }, [visible]);

  useEffect(() => {
    if (!open || inline) return;
    const closeOutside = (event: Event) => {
      if (!container.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener('pointerdown', closeOutside);
    document.addEventListener('focusin', closeOutside);
    return () => {
      document.removeEventListener('pointerdown', closeOutside);
      document.removeEventListener('focusin', closeOutside);
    };
  }, [open, inline]);

  const search = (text: string) => {
    const keyword = text.trim().replace(/\s+/g, ' ');
    if (!keyword) return;
    setValue(keyword);
    setOpen(false);
    input.current?.blur();
    onSearch(keyword);
  };

  // 聚焦已有查询时先展示全部推荐，编辑时只在本地匹配。
  const keyword = value === query ? '' : value.trim().toLowerCase();
  const matches = (text: string) =>
    typeof text === 'string' && text.toLowerCase().includes(keyword);
  const recent = history.filter(matches);
  const titles = hotItems.map((item) => item.title.trim()).filter(Boolean);
  const popular = Array.from(new Set(titles)).filter(matches).slice(0, 12);
  const muted = 'text-xs font-normal text-gray-500 dark:text-gray-400';

  return (
    <div
      ref={container}
      className='relative mx-auto mb-8 w-full max-w-2xl'
      onKeyDown={(event) => {
        if (event.key === 'Escape') setOpen(false);
      }}
    >
      <form
        role='search'
        onSubmit={(event) => {
          event.preventDefault();
          search(value);
        }}
        className='flex items-center gap-2 rounded-full border border-gray-200/70 bg-white/80 px-4 py-2 shadow-sm backdrop-blur-sm focus-within:ring-2 focus-within:ring-green-400 dark:border-gray-700/60 dark:bg-gray-800/70'
      >
        <Search className='h-5 w-5 shrink-0 text-gray-400' />
        <input
          ref={input}
          id='searchInput'
          aria-label='搜索影视'
          autoComplete='off'
          enterKeyHint='search'
          value={value}
          onFocus={() => setOpen(true)}
          onClick={() => setOpen(true)}
          onChange={(event) => {
            setValue(event.target.value);
            setOpen(true);
          }}
          placeholder='搜索电影、电视剧、综艺...'
          className='min-w-0 flex-1 border-0 bg-transparent p-0 text-sm text-gray-800 outline-none placeholder:text-gray-400 focus:ring-0 sm:text-base dark:text-gray-100 dark:placeholder:text-gray-500'
        />
        <button
          type='submit'
          className='shrink-0 rounded-full bg-green-600 px-4 py-1.5 text-sm font-medium text-white transition-colors hover:bg-green-500'
        >
          搜索
        </button>
      </form>
      {visible && (
        <div
          className={`mt-3 space-y-5 rounded-2xl bg-white p-4 text-sm text-gray-800 dark:bg-gray-800 dark:text-gray-200 sm:p-5 ${
            inline
              ? 'shadow-sm'
              : 'absolute inset-x-0 z-[550] max-h-[55dvh] overflow-y-auto shadow-xl'
          }`}
        >
          <section>
            <h2 className='mb-3 flex items-center gap-2 font-semibold'>
              <Clock3 className='h-4 w-4 text-gray-400' />
              搜索历史
              {!keyword && history.length > 0 && (
                <button
                  onClick={() => clearSearchHistory()}
                  className={`ml-auto hover:text-red-500 ${muted}`}
                >
                  清空
                </button>
              )}
            </h2>
            <div className='flex flex-wrap gap-2'>
              {recent.map((item) => (
                <div
                  key={item}
                  className='flex max-w-full items-center rounded-full bg-gray-100 dark:bg-gray-700'
                >
                  <button
                    onClick={() => search(item)}
                    className='truncate py-1.5 pl-3 hover:text-green-600'
                  >
                    {item}
                  </button>
                  <button
                    aria-label={`删除搜索历史 ${item}`}
                    onClick={() => deleteSearchHistory(item)}
                    className='shrink-0 p-2 text-gray-400 hover:text-red-500'
                  >
                    <X className='h-3.5 w-3.5' />
                  </button>
                </div>
              ))}
              {!recent.length && (
                <span className={muted}>
                  {keyword ? '没有匹配的历史' : '暂无搜索历史'}
                </span>
              )}
            </div>
          </section>
          <section>
            <h2 className='mb-3 flex items-center gap-2 font-semibold'>
              <Flame className='h-4 w-4 text-orange-500' />
              大家搜
              <span className={muted}>来自豆瓣热门</span>
            </h2>
            <div className='grid grid-cols-2 gap-x-3 gap-y-1 sm:grid-cols-3'>
              {popular.map((title) => (
                <button
                  key={title}
                  onClick={() => search(title)}
                  title={title}
                  className='truncate py-1.5 text-left hover:text-green-600'
                >
                  {title}
                </button>
              ))}
              {!popular.length && (
                <span className={muted}>
                  {keyword ? '没有匹配的热门片名' : '暂无热门片名'}
                </span>
              )}
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
