import { afterEach, describe, expect, it, vi } from 'vitest';

const fetchMock = vi.fn();
const getProxyForUrlMock = vi.fn();

vi.mock('node-fetch', () => ({
  default: (...args: unknown[]) => fetchMock(...args),
}));

vi.mock('proxy-from-env', () => ({
  getProxyForUrl: (...args: unknown[]) => getProxyForUrlMock(...args),
}));

import { createProxyAwareFetch } from './proxy-fetch';

describe('createProxyAwareFetch', () => {
  afterEach(() => {
    fetchMock.mockReset();
    getProxyForUrlMock.mockReset();
  });

  it('should call fetch without a proxy agent when no proxy is configured', async () => {
    getProxyForUrlMock.mockReturnValue(null);
    fetchMock.mockResolvedValue({ ok: true });

    const proxyFetch = createProxyAwareFetch();

    await proxyFetch('http://example.com/tsa', { method: 'POST' });

    expect(getProxyForUrlMock).toHaveBeenCalledWith('http://example.com/tsa');
    expect(fetchMock).toHaveBeenCalledWith(
      'http://example.com/tsa',
      expect.objectContaining({
        method: 'POST',
        agent: undefined,
      }),
    );
  });

  it('should attach a proxy agent when a proxy URL is returned', async () => {
    getProxyForUrlMock.mockReturnValue('http://proxy.example.com:8080');
    fetchMock.mockResolvedValue({ ok: true });

    const proxyFetch = createProxyAwareFetch();

    await proxyFetch('http://timestamp.example.com');

    expect(fetchMock).toHaveBeenCalledWith(
      'http://timestamp.example.com',
      expect.objectContaining({
        agent: expect.objectContaining({
          proxy: expect.objectContaining({
            href: 'http://proxy.example.com:8080/',
          }),
        }),
      }),
    );
  });
});
