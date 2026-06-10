import type { Agent } from 'http';
import { HttpsProxyAgent } from 'https-proxy-agent';
import fetch from 'node-fetch';
import { getProxyForUrl } from 'proxy-from-env';

export type ProxyAwareFetch = (input: string | URL | Request, init?: RequestInit) => Promise<Response>;

const resolveRequestUrl = (input: string | URL | Request): string => {
  if (typeof input === 'string') {
    return input;
  }

  if (input instanceof URL) {
    return input.href;
  }

  return input.url;
};

/**
 * Returns a fetch implementation that routes outbound HTTP(S) requests through
 * the standard `HTTP_PROXY` / `HTTPS_PROXY` / `NO_PROXY` environment variables.
 *
 * Used for services (e.g. TSA timestamp servers) that must reach the internet
 * via a corporate proxy in self-hosted deployments.
 */
export const createProxyAwareFetch = (): ProxyAwareFetch => {
  const proxyAgentCache = new Map<string, Agent>();

  const getProxyAgent = (proxyUrl: string): Agent => {
    const cached = proxyAgentCache.get(proxyUrl);

    if (cached) {
      return cached;
    }

    const agent = new HttpsProxyAgent(proxyUrl);

    proxyAgentCache.set(proxyUrl, agent);

    return agent;
  };

  const proxyAwareFetch: ProxyAwareFetch = async (input, init) => {
    const url = resolveRequestUrl(input);

    const proxyUrl = getProxyForUrl(url);

    const agent = proxyUrl ? getProxyAgent(proxyUrl) : undefined;

    if (proxyUrl) {
      console.log(`[PROXY-FETCH] Routing request to ${url} via ${proxyUrl}`);
    }

    const response = await fetch(url, {
      ...init,
      agent,
    });

    return response as unknown as Response;
  };

  return proxyAwareFetch;
};
