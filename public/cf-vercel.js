// Cloudflare Web Analytics for the vercel.app host only. The pages.dev mirror gets the beacon injected by Cloudflare Pages.
if (location.hostname.endsWith('vercel.app')) {
  var s = document.createElement('script');
  s.defer = true;
  s.src = 'https://static.cloudflareinsights.com/beacon.min.js';
  s.setAttribute('data-cf-beacon', '{"token": "d0f26ae0564f45e0b4df1ee7637b33c9"}');
  document.head.appendChild(s);
}
