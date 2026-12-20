import {config} from '../src/core/config.ts';
import type {Locale} from '../src/core/i18n/index.ts';
import {copy} from './guides.ts';

const pub=process.env.ADSENSE_CLIENT || config.adsenseClient;
if(pub && !/^ca-pub-\d{16}$/.test(pub))throw new Error('Invalid AdSense client');
export const publisher=pub;
export const placements=['guide','library','ai'] as const;
export function placement(path:string,l:Locale,label:string){
  const group=path.startsWith('/guides/')?'guide':path==='/words/'?'library':path==='/words/topic/ai/'?'ai':null;
  if(!group)return '';
  const key=group.toUpperCase();
  const units={guide:'4241820571',library:'3716398934',ai:'8685654587'};
  const slot=process.env['ADSENSE_SLOT_'+key] || config.adsenseSlot || units[group];
  const title=process.env['SPONSOR_'+key+'_TITLE'];
  const href=process.env['SPONSOR_'+key+'_URL'];
  const esc=(v:string)=>v.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;');
  const c=copy[l];
  let content=`<strong>${c[20]}</strong><p>${c[17]}</p><a href="${config.repoUrl}/issues/new?title=Sponsorship%20%2F%20${group}" rel="nofollow noopener">${c[16]} ↗</a>`;
  let google='';
  if(title && href && new URL(href).protocol==='https:'){
    content=`<small>${label}</small><p><a href="${esc(href)}" rel="sponsored nofollow noopener noreferrer">${esc(title)} ↗</a></p>`;
  }else if(pub && /^\d{6,12}$/.test(slot) && process.env.ADSENSE_APPROVED==='yes'){
    content=`<small>${label}</small><ins class="adsbygoogle" style="display:block" data-ad-client="${pub}" data-ad-slot="${slot}" data-ad-format="auto" data-full-width-responsive="true"></ins>`;
    google=`if(location.protocol==='https:' && location.hostname===new URL('${config.siteUrl}').hostname){
      const script=document.createElement('script');script.async=true;script.crossOrigin='anonymous';
      script.src='https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${pub}';
      document.head.appendChild(script);(window.adsbygoogle=window.adsbygoogle||[]).push({});
    }else el.hidden=true;`;
  }
  return `<aside class="partner" data-placement="${group}" data-unit="${slot}" hidden>${content}</aside><script>(()=>{const el=document.currentScript.previousElementSibling;try{if(localStorage.getItem('sp.license')||location.protocol==='stress:')return;el.hidden=false;${google}}catch{el.hidden=true}})()</script>`;
}
