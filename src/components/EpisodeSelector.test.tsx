import { fireEvent, render, screen } from '@testing-library/react';

import EpisodeSelector from '@/components/EpisodeSelector';

jest.mock('next/navigation', () => ({ useRouter: () => ({}) }));
jest.mock('@/lib/utils', () => ({}));

beforeAll(() => {
  HTMLElement.prototype.scrollTo = jest.fn();
});

it('跨页输入中文集号，按回车跳到原始下标并恢复分页', () => {
  const onChange = jest.fn();
  render(<EpisodeSelector totalEpisodes={135} onChange={onChange} />);
  const input = screen.getByRole('searchbox');
  fireEvent.change(input, { target: { value: '第 051 集' } });
  screen.getByText('找到 1 集');
  fireEvent.keyDown(input, { key: 'Enter' });
  expect(onChange).toHaveBeenCalledWith(50);
  screen.getByRole('button', { name: '52' });
});

it('倒序搜索保留集号，越界不跳转', () => {
  const onChange = jest.fn();
  render(<EpisodeSelector totalEpisodes={135} onChange={onChange} />);
  fireEvent.click(screen.getByLabelText('切换为倒序'));
  const input = screen.getByRole('searchbox');
  fireEvent.change(input, { target: { value: '136' } });
  fireEvent.keyDown(input, { key: 'Enter' });
  screen.getByText('未找到匹配的集数');
  expect(onChange).not.toHaveBeenCalled();
  fireEvent.change(input, { target: { value: '12' } });
  fireEvent.click(screen.getByRole('button', { name: '112' }));
  expect(onChange).toHaveBeenCalledWith(111);
});
