import {execFileSync} from 'node:child_process';
import {writeFileSync} from 'node:fs';
const sql="SELECT day,platform,locale,surface,source,event,n FROM daily WHERE day>=date('now','-29 days') ORDER BY day DESC";
const data=JSON.parse(execFileSync('npx',['--offline','wrangler','d1','execute','stressprompter-metrics','--remote','--command',sql,'--json'],{encoding:'utf8',maxBuffer:50e6,env:{...process.env,WRANGLER_HIDE_BANNER:'true'}}))[0].results;
const output=process.argv[2]??'metrics.local.html';
const names={listen:'试听示范（每页首次）',page_view:'有效页面浏览',editor_view:'工作区可见',input:'输入稿件',sample:'试用示例',preview:'标注预览',word_card:'查看词卡',prompter_start:'打开提词',play:'开始播放',voice:'语音跟随',effective:'播放满 10 秒',record_start:'开始录制',record_save:'保存录像',record_error:'录制出错',pro_open:'查看 Pro',pro_unlock:'激活 Pro',export_pdf:'导出标注稿',export_drill:'导出练习表',placement_view:'广告位可见',sponsor_view:'赞助曝光',sponsor_click:'赞助点击',ad_filled:'Google 广告填充',pitfall:'收藏难词',practice:'例句练习'};
const safe=x=>JSON.stringify(x).replaceAll('<','\\u003c');
writeFileSync(output,`<!doctype html><html lang="zh"><meta charset=utf-8><meta name="viewport" content="width=device-width, initial-scale=1"><title>StressPrompter · 核心统计</title>
<style>body{font:16px/1.6 system-ui;background:#eff4f1;color:#112a2a;max-width:1050px;margin:auto;padding:24px}h1{letter-spacing:-1px}section{display:grid;gap:10px;grid-template-columns:repeat(auto-fit,minmax(155px,1fr))}article,select,table{background:white;border:0;border-radius:14px;padding:14px}article:nth-child(1),article:nth-child(9){background:#143331;color:#adf5d2}b{display:block;font-size:30px}table{width:100%;text-align:left}select{margin:5px 10px 20px 0}p{color:#50655c}td{padding:4px}</style>
<h1>StressPrompter · 核心统计</h1><p>最近 30 天 · UTC · 数据更新时间 ${new Date().toISOString().slice(0,16).replace('T',' ')}</p><div></div><section></section><h2>每日表现</h2><table></table>
<p>页面浏览按进入可见状态计数。工作区或广告位至少 50% 可见且连续 1 秒才计曝光。播放满 10 秒仅计前台播放，每次提词最多一次。广告位可见包含招商卡，赞助曝光只计真实投放。Google 计费曝光和收入请看 AdSense。所有计数均为事件次数，不能推算独立人数。</p>
<script>const rows=${safe(data)}, names=${safe(names)}, filters={};
for(const [k,label,list] of [['platform','设备',['mobile','desktop','ios']],['locale','语言',[...new Set(rows.map(x=>x.locale))]],['source','来源',['direct','search','ai','social','app','referral']],['surface','页面',['home','library','ai','guide','word','ios']]]){
 let select=document.createElement('select');select.add(new Option('全部'+label,''));for(let opt of list)select.add(new Option(opt,opt));select.onchange=()=>{filters[k]=select.value;render()};document.querySelector('div').append(select)}
function render(){const a=rows.filter(x=>Object.entries(filters).every(([k,v])=>!v||x[k]===v));const sum=(event,d)=>a.reduce((n,x)=>n+(x.event===event&&(!d||d===x.day)?x.n:0),0);
document.querySelector('section').innerHTML=Object.entries(names).map(([k,label])=>'<article>'+label+'<b>'+sum(k)+'</b></article>').join('');
document.querySelector('table').innerHTML='<tr><th>日期</th><th>浏览</th><th>输入</th><th>播放</th><th>满 10 秒</th><th>广告位</th></tr>'+[...new Set(a.map(x=>x.day))].map(d=>'<tr><td>'+d+'</td>'+['page_view','input','play','effective','placement_view'].map(k=>'<td>'+sum(k,d)+'</td>').join('')+'</tr>').join('')}
render()</script></html>`);
