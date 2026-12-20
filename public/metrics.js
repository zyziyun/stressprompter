(()=>{
 const host='https://stressprompter.pages.dev'
 if(![host,'https://stressprompter.vercel.app'].includes(location.origin)||navigator.doNotTrack==='1'||navigator.globalPrivacyControl||navigator.webdriver)return
 const path=location.pathname.replace(/^\/(zh|es|fr)(?=\/)/,'')
 const surface=path==='/'?'home':path.startsWith('/guides/')?'guide':path==='/words/topic/ai/'?'ai':path==='/words/'||path.includes('/topic/')?'library':'word'
 const locale=document.documentElement.lang.slice(0,2)
 const device=matchMedia('(max-width:760px)').matches?'mobile':'desktop'
 let source='direct'
 try{
   const ref=new URL(document.referrer||location.origin).hostname
   if(ref===location.hostname)source=sessionStorage.getItem('sp-source')||source
   else source=/(^|\.)(chatgpt.com|claude.ai|gemini.google.com|perplexity.ai|deepseek.com)$/.test(ref)?'ai':/(^|\.)(google|bing|baidu|duckduckgo|yahoo)\./.test(ref)?'search':/(^|\.)(xiaohongshu|douyin|instagram|facebook|tiktok|youtube|linkedin|x)\./.test(ref)?'social':'referral'
   sessionStorage.setItem('sp-source',source)
 }catch{}
 const sent=new Set()
 function send(event,once=false){
   if(!['page_view','editor_view','input','preview','listen','sample','word_card','pitfall','prompter_start','play','voice','effective','pro_open','pro_unlock','export_pdf','export_drill','practice','placement_view','sponsor_view','sponsor_click','ad_filled'].includes(event))return
   if(once&&sent.has(event))return
   sent.add(event)
   fetch(host+'/api/count',{method:'POST',body:[device,locale,surface,source,event].join('|'),keepalive:true,credentials:'omit',referrerPolicy:'no-referrer'}).catch(()=>{})
 }
 window.spCount=send
 function visible(element,event){
   if(!element)return
   let timer,seen=false
   const clear=()=>clearTimeout(timer)
   const check=()=>{
     clear()
     if(seen&&!document.hidden)timer=setTimeout(()=>{send(event,true);obs.disconnect();document.removeEventListener('visibilitychange',check)},1000)
   }
   const obs=new IntersectionObserver(([item])=>{seen=item.intersectionRatio>=.5;check()},{threshold:[.5]})
   obs.observe(element);document.addEventListener('visibilitychange',check)
 }
 const page=()=>{if(!document.hidden)send('page_view',true)}
 page();document.addEventListener('visibilitychange',page)
 visible(document.querySelector('.panels'),'editor_view')
 const ad=document.querySelector('.partner')
 if(ad&&!ad.hidden){
   visible(ad,'placement_view')
   if(ad.querySelector('[rel~=sponsored]'))visible(ad,'sponsor_view')
   ad.querySelector('[rel~=sponsored]')?.addEventListener('click',()=>send('sponsor_click'))
   const ins=ad.querySelector('ins.adsbygoogle')
   if(ins){
    const filled=()=>{if(ins.dataset.adStatus==='filled')send('ad_filled',true)}
    new MutationObserver(filled).observe(ins,{attributes:true,attributeFilter:['data-ad-status']});filled()
   }
 }
})()
