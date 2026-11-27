'use strict';
// A GET selects eligible exams. Only the explicit start POST creates a deadline.
const examStartRequests=new Map(),examStartJobs=new Map();
const examEntryShell=shell;shell=function(){return examEntryShell().replaceAll('V1.9','V1.10');};
const examEntryRender=render;render=function(){examEntryRender();if(state.me?.test_environment)document.querySelector('#content')?.insertAdjacentHTML('afterbegin',notice('考试测试环境 · 全部人员与成绩均为虚构，不影响正式人事资料。',true));};
const examEntryPage=examsPage;examsPage=function(){
 const box=document.createElement('div');box.innerHTML=examEntryPage();
 if(!admin())for(const row of box.querySelectorAll('[data-act=ex-detail]')){
  const x=exData().exams.find(x=>x.id===row.dataset.id),a=x?.participants[0]?.attempt,stamp=exData().server_time;
  const label=x?.state==='closed'?'已关闭':!a&&x?.starts_at&&stamp<x.starts_at?'未开放':!a&&x?.ends_at&&stamp>=x.ends_at?'已截止':'';
  if(label){if(row.cells[1])row.cells[1].innerHTML=tag(label);if(!a){row.dataset.act='ex-unavailable';row.dataset.reason=label;}}
 }
 return box.innerHTML;
};
async function examLoginEntry(){
 if(!state.me||state.me.role!=='employee'||!state.me.modules.includes('exams'))return;
 const context=beginDetailRead();
 try{
  const entry=await api('/api/exam-entry',undefined,'demo');
  if(!detailReadCurrent(context)||entry.mode==='none')return;
  state.space='demo';localStorage.setItem('hr-space','demo');state.exTab='arrangements';
  await navigate('exams');
  if(state.me?.id!==context.id||state.me?.csrf!==context.csrf||state.page!=='exams'||state.space!=='demo')return;
  if(entry.mode==='choose'){
   openDrawer('选择本次考试',notice('有多场可参加考试。点击一场后开始计时，选择前不计时。')+entry.candidates.map(x=>`<div class="taskrow"><span>${esc(x.title)}<small>${x.duration}分钟 · 尚未开始</small></span>${btn('进入考试','ex-login-select',`data-id="${esc(x.id)}"`,'primary')}</div>`).join(''),btn('稍后选择','close-drawer'));
  }else await v15Enter(entry.candidates[0].id);
 }catch(error){
  if(state.me?.id!==context.id||state.me?.csrf!==context.csrf)return;
  const previous=document.querySelector('#exam-entry-error');if(previous)previous.remove();
  document.querySelector('#content')?.insertAdjacentHTML('afterbegin',`<div id="exam-entry-error" class="error-inline" role="alert">${esc('考试暂未打开：'+error.message)} ${btn('重新检查考试','ex-login-retry')}</div>`);
 }
}
// Reuse the same start request after transport failure; re-entry never resets time.
v15Enter=async function(id){
 const key=state.me.id+':'+state.space+':'+id;
 if(examStartJobs.has(key))return examStartJobs.get(key);
 const work=async()=>{
  const context=beginDetailRead();
  const x=exData().exams.find(x=>x.id===id)||(await api('/api/exam?id='+encodeURIComponent(id),undefined,context.space)).exam;
  if(!detailReadCurrent(context))return false;
  const a=x.participants[0]?.attempt;
  if(a)return exAttempt(a.id);
  let request=examStartRequests.get(key);
  if(!request){request={action:'start',id,request_id:crypto.randomUUID()};examStartRequests.set(key,request);}
  const result=await api('/api/exam-action',request,context.space);
  if(!detailReadCurrent(context))return false;
  examStartRequests.delete(key);return exAttempt(result.id);
 };
 const job=work();examStartJobs.set(key,job);
 try{return await job;}finally{examStartJobs.delete(key);}
};
const examEntryAct=act;act=async function(el){
 if(el.dataset.act==='ex-unavailable'){toast('本场考试'+el.dataset.reason+'，不能开始');return;}
 if(el.dataset.act==='ex-login-retry')return examLoginEntry();
 if(el.dataset.act==='ex-login-select'){
  const controls=$$('.drawer button'),disabled=controls.map(x=>x.disabled);controls.forEach(x=>x.disabled=true);
  try{return await v15Enter(el.dataset.id);}finally{controls.forEach((x,i)=>{if(x.isConnected)x.disabled=disabled[i];});}
 }
 return examEntryAct(el);
};
// Resync metadata after a hidden page returns without replacing an unsaved answer.
async function examResyncClock(){
 const d=drawer,space=state.space,actor=state.me?.id;
 if(!d?.examAttempt?.question||d.exClockSync||document.hidden||d.exSaving||d.exAdvancing)return;
 d.exClockSync=true;
 try{
  const data=await api('/api/exam-attempt?id='+encodeURIComponent(d.examAttempt.attempt.id),undefined,space);
  if(drawer!==d||state.space!==space||state.me?.id!==actor)return;
  if(data.attempt.state!=='in_progress'){d.dirty=false;exDrawAttempt(data);return;}
  d.exRemaining=Math.max(0,data.attempt.deadline-data.server_time);d.exReceived=performance.now();
  if(data.attempt.version!==d.examAttempt.attempt.version){d.exConflict=true;exSaveStatus('答卷已被另一窗口更新；当前输入保留，请重新读取',true);}
  exTick();
 }catch(error){if(drawer===d)exSaveStatus('时间校验暂未成功，倒计时继续；'+error.message,true);}
 finally{d.exClockSync=false;}
}
document.addEventListener('visibilitychange',()=>{if(!document.hidden)examResyncClock();});
window.addEventListener('focus',examResyncClock);
