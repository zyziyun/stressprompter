const allowed=new Set(['https://stressprompter.pages.dev','https://stressprompter.vercel.app'])
const valid=[
 'desktop mobile ios',
 'zh en es fr de it pt ja ko other',
 'home guide word library ai ios',
 'direct search ai social referral app',
 'page_view editor_view input sample preview listen word_card pitfall prompter_start play voice effective pro_open pro_unlock export_pdf export_drill record_start record_save record_error placement_view sponsor_view sponsor_click ad_filled practice'
].map(list=>new Set(list.split(' ')))
export async function onRequest({request,env}){
  const origin=request.headers.get('Origin')
  const headers={'Cache-Control':'no-store','Vary':'Origin'}
  if(origin && allowed.has(origin)) headers['Access-Control-Allow-Origin']=origin
  const reply=status=>new Response(null,{status,headers})
  if(request.method!=='POST')return reply(405)
  if(origin && !allowed.has(origin))return reply(403)
  if(!request.headers.get('content-type')?.startsWith('text/plain') || +request.headers.get('content-length')>100)return reply(400)
  const value=await request.text()
  const fields=value.split('|')
  if(value.length>100||fields.length!==5||fields.some((x,i)=>!valid[i].has(x)))return reply(400)
  if(!origin&&fields[0]!=='ios')return reply(403)
  if(request.headers.get('DNT')==='1'||request.headers.get('Sec-GPC')==='1')return reply(204)
  await env.METRICS.prepare("INSERT INTO daily VALUES(date('now'),?,?,?,?,?,1) ON CONFLICT(day,platform,locale,surface,source,event) DO UPDATE SET n=n+1").bind(...fields).run()
  return reply(204)
}
