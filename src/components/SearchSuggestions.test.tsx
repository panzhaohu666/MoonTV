import { fireEvent, render, screen, waitFor } from '@testing-library/react';

import { addSearchHistory, getSearchHistory } from '@/lib/db.client';

import SearchSuggestions from '@/components/SearchSuggestions';

beforeEach(() => localStorage.clear());

it('聚焦后展示历史和豆瓣热门，输入时仅本地联想，点选才提交', async () => {
  await addSearchHistory('历史条目');
  const movie = { id: '1', title: '热门条目', poster: '', year: '', rate: '' };
  const onSearch = jest.fn();
  render(<SearchSuggestions hotItems={[movie, movie]} onSearch={onSearch} />);
  const input = screen.getByRole('textbox');
  expect(screen.queryByText('来自豆瓣热门')).toBeNull();
  fireEvent.focus(input);
  await screen.findByText('历史条目');
  screen.getByText('来自豆瓣热门');
  fireEvent.change(input, { target: { value: '热门' } });
  expect(screen.queryByText('历史条目')).toBeNull();
  expect(onSearch).not.toHaveBeenCalled();
  fireEvent.click(screen.getByText('热门条目'));
  expect(onSearch).toHaveBeenCalledTimes(1);
  expect(onSearch).toHaveBeenCalledWith('热门条目');
});

it('没有推荐时展示空状态，历史仍可删除和清空', async () => {
  await addSearchHistory('第一条');
  await addSearchHistory('第二条');
  render(<SearchSuggestions query='' hotItems={[]} onSearch={jest.fn()} />);
  screen.getByText('暂无热门片名');
  fireEvent.click(await screen.findByLabelText('删除搜索历史 第一条'));
  await waitFor(() => expect(screen.queryByText('第一条')).toBeNull());
  expect(await getSearchHistory()).toEqual(['第二条']);
  fireEvent.click(screen.getByText('清空'));
  expect(await getSearchHistory()).toEqual([]);
  screen.getByText('暂无搜索历史');
});
