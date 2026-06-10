import { NEXT_PRIVATE_SIGNING_TIMESTAMP_AUTHORITY } from '@documenso/lib/constants/app';
import { createProxyAwareFetch } from '@documenso/lib/utils/proxy-fetch';
import { HttpTimestampAuthority } from '@libpdf/core';
import { once } from 'remeda';

const setupTimestampAuthorities = once(() => {
  const timestampAuthority = NEXT_PRIVATE_SIGNING_TIMESTAMP_AUTHORITY();

  if (!timestampAuthority) {
    return null;
  }

  const urls = timestampAuthority
    .trim()
    .split(',')
    .map((url) => url.trim())
    .filter(Boolean);

  console.log(`[TSA] Configured timestamp authorities: ${urls.join(', ')}`);

  const proxyAwareFetch = createProxyAwareFetch();

  const timestampAuthorities = urls.map((url) => {
    return new HttpTimestampAuthority(url, {
      fetch: proxyAwareFetch,
    });
  });

  return timestampAuthorities;
});

export const getTimestampAuthority = () => {
  const authorities = setupTimestampAuthorities();

  if (!authorities) {
    return null;
  }

  // Pick a random authority
  return authorities[Math.floor(Math.random() * authorities.length)];
};
