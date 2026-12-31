import { RotateCcw } from 'lucide-react';

import {
  defaultFilters,
  filterNames,
  indexSearchResults,
  orderNames,
  SearchFilters,
} from '@/lib/search-filters';

interface SearchFilterBarProps {
  options: ReturnType<typeof indexSearchResults>['options'];
  filters: SearchFilters;
  onChange: (filters: SearchFilters) => void;
}

export default function SearchFilterBar({
  options,
  filters,
  onChange,
}: SearchFilterBarProps) {
  const fields = Object.keys(filterNames) as (keyof typeof filterNames)[];
  const selectClass =
    'w-full min-w-0 rounded-lg border-gray-200 bg-white text-sm text-gray-800 focus:border-green-500 focus:ring-green-500 disabled:opacity-60 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-100';

  return (
    <div className='mb-6 grid grid-cols-2 items-end gap-3 text-xs text-gray-500 dark:text-gray-400 sm:grid-cols-3 xl:grid-cols-[repeat(5,minmax(0,1fr))_auto]'>
      {fields.map((field) => (
        <label key={field} className='min-w-0 space-y-1'>
          <span>{filterNames[field]}</span>
          <select
            aria-label={filterNames[field]}
            className={selectClass}
            value={filters[field]}
            disabled={!options[field].length}
            onChange={(event) =>
              onChange({ ...filters, [field]: event.target.value })
            }
          >
            <option value=''>
              {options[field].length ? '全部' : '暂无数据'}
            </option>
            {options[field].map(([key, label]) => (
              <option key={key} value={key}>
                {label}
              </option>
            ))}
          </select>
        </label>
      ))}
      <label className='min-w-0 space-y-1'>
        <span>排序</span>
        <select
          aria-label='排序'
          className={selectClass}
          value={filters.order}
          onChange={(event) =>
            onChange({
              ...filters,
              order: event.target.value as SearchFilters['order'],
            })
          }
        >
          {Object.entries(orderNames).map(([key, label]) => (
            <option key={key} value={key}>
              {label}
            </option>
          ))}
        </select>
      </label>
      <button
        className='flex h-10 items-center justify-center gap-1.5 px-2 text-sm text-green-700 hover:text-green-500 dark:text-green-400'
        onClick={() => onChange(defaultFilters)}
      >
        <RotateCcw className='h-3.5 w-3.5' />
        重置筛选
      </button>
    </div>
  );
}
