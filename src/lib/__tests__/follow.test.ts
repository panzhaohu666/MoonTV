import {
  checkFollows,
  latestPlayRecords,
  readFollows,
  setFollowing,
  visitFollow,
} from '@/lib/follow';

const show = {
  id: '1',
  source: 'test',
  source_name: '测试源',
  title: '剧集 第一季',
  year: '2025',
  poster: '',
  episodes: ['https://example.org/one.m3u8'],
};

const updated = {
  ...show,
  episodes: [...show.episodes, 'https://example.org/two.m3u8'],
};
const refresh = () => checkFollows(new AbortController().signal, jest.fn());

describe('本地追剧', () => {
  const originalFetch = global.fetch;
  beforeEach(() => {
    localStorage.clear();
    document.cookie = 'auth=; Max-Age=0';
    global.fetch = jest
      .fn()
      .mockResolvedValue({ ok: true, json: async () => updated });
  });

  afterEach(() => {
    global.fetch = originalFetch;
    jest.restoreAllMocks();
  });

  it('无追剧不发请求，新增集数限频检查，详情实际展示后才已读', async () => {
    await refresh();
    expect(global.fetch).not.toHaveBeenCalled();
    setFollowing(show, true);
    await refresh();
    await refresh();
    expect(global.fetch).toHaveBeenCalledTimes(1);
    expect(visitFollow(show)).toBe(true);
    expect(readFollows()[0]).toMatchObject({ seen: 1, latest: 2 });
    expect(visitFollow(updated)).toBe(true);
    expect(readFollows()[0]).toMatchObject({ seen: 2, latest: 2 });
    setFollowing(show, false);
    expect(readFollows()).toEqual([]);
  });

  it('用户隔离，切换用户或取消追剧后不回写在途请求', async () => {
    setFollowing(show, true);
    const pending = refresh();
    document.cookie =
      'auth=' + encodeURIComponent(JSON.stringify({ username: 'local' }));
    await pending;
    expect(readFollows()).toEqual([]);
    document.cookie = 'auth=; Max-Age=0';
    expect(readFollows()[0].latest).toBe(1);
    const request = refresh();
    setFollowing(show, false);
    await request;
    expect(readFollows()).toEqual([]);
  });

  it('多剧独立，单源失败不误报，不影响另一剧', async () => {
    const warn = jest.spyOn(console, 'warn').mockImplementation(jest.fn());
    global.fetch = jest
      .fn()
      .mockResolvedValueOnce({ ok: false, status: 500 })
      .mockResolvedValueOnce({ ok: true, json: async () => updated });
    setFollowing({ ...show, id: '2' }, true);
    setFollowing(show, true);
    await refresh();
    expect(warn).toHaveBeenCalledTimes(1);
    expect(readFollows().map((item) => item.latest)).toEqual([1, 2]);
  });

  it('不将重复地址、无效条目或同名不同年份的内容当作新集', async () => {
    const warn = jest.spyOn(console, 'warn').mockImplementation(jest.fn());
    global.fetch = jest
      .fn()
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          ...show,
          episodes: [...show.episodes, ...show.episodes, '', null],
        }),
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ ...updated, id: '2', year: '2024' }),
      });
    setFollowing(show, true);
    setFollowing({ ...show, id: '2' }, true);
    await refresh();
    expect(warn).toHaveBeenCalledTimes(1);
    expect(readFollows().map((item) => item.latest)).toEqual([1, 1]);
  });

  it('单次检查最多十部、并发最多两个，下一次优先检查遗漏的剧集', async () => {
    let active = 0;
    let peak = 0;
    global.fetch = jest.fn(async (url: string) => {
      active++;
      peak = Math.max(peak, active);
      const id = new URL(url, 'https://example.org').searchParams.get('id');
      await Promise.resolve();
      active--;
      return { ok: true, json: async () => ({ ...updated, id }) };
    }) as unknown as typeof fetch;
    for (let i = 0; i < 11; i++) setFollowing({ ...show, id: String(i) }, true);
    await refresh();
    expect(global.fetch).toHaveBeenCalledTimes(10);
    expect(peak).toBe(2);
    await refresh();
    expect(global.fetch).toHaveBeenCalledTimes(11);
    expect(readFollows().every((item) => item.latest === 2)).toBe(true);
  });
});

it('继续观看按时间取最新一集，不合并不同年份或季，不修改原记录', () => {
  const record = {
    title: show.title,
    year: show.year,
    source_name: show.source_name,
    cover: '',
    index: 8,
    total_episodes: 10,
    play_time: 14,
    total_time: 99,
    save_time: 1,
  };
  const records = {
    'a+1': record,
    'a+2': { ...record, title: '剧集 第二季', save_time: 2 },
    'a+3': { ...record, year: '2024', save_time: 3 },
    'b+5': { ...record, title: '剧集第一季', index: 3, save_time: 4 },
  };
  const visible = latestPlayRecords(records);
  expect(visible.map((item) => item.key)).toEqual(['b+5', 'a+3', 'a+2']);
  expect(visible[0].index).toBe(3);
  expect(Object.keys(records)).toHaveLength(4);
});
