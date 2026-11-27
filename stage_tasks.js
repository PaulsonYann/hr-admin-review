'use strict';
const checklistDrafts=new Map(),checklistToggleRequests=new Map(),checklistMessages=new Map();let checklistSaving=false;
function checklist18(row,stage){
 const data=state.data.stageChecklist||{tasks:[]},tasks=data.tasks.filter(t=>t.eid===row.eid&&t.stage===stage),done=tasks.filter(t=>t.done).length,key=state.me.id+':'+state.space+':'+row.eid+':'+stage,draft=checklistDrafts.get(key)||{title:'',operator:'',due:'',request_id:crypto.randomUUID()};checklistDrafts.set(key,draft);
 const inactive=emp(row.eid)?.active===false||emp(row.eid)?.active===0;
 return `<section class="checklist" data-eid="${row.eid}" data-stage="${stage}" data-key="${esc(key)}"><header class="checklist-heading"><h3>${stage}任务</h3><span>已完成 ${done} / ${tasks.length}</span><progress max="${tasks.length||1}" value="${done}"></progress></header><div class="tablewrap"><table class="checklist-table"><thead><tr><th>任务事项</th><th>负责人</th><th>计划／完成时间</th></tr></thead><tbody>${tasks.map(t=>`<tr class="${t.done?'is-done':''}"><td><label class="checklist-item"><input type="checkbox" data-task-toggle="${t.id}" ${t.done?'checked':''} ${!t.can_toggle||inactive||checklistSaving?'disabled':''} aria-label="${esc((t.done?'取消完成':'完成')+t.title)}"><span>${esc(t.title)}</span></label></td><td>${esc(t.operator_name||'未关联员工')}${!t.operator_active?'（离职）':''}</td><td>${esc((t.done?t.completed:t.due).slice(0,16).replace('T',' '))}${t.done?' · 已完成':''}</td></tr>`).join('')}</tbody></table></div>${tasks.length?'':notice('尚无任务，由人事按实际安排添加。')}<div class="checklist-error" role="alert">${esc(checklistMessages.get(key)||'')}${checklistMessages.has(key)?btn('重新读取任务','cl-reload','','small'):''}</div>${data.can_create&&!inactive?`<form class="checklist-add"><div class="checklist-heading"><h3>添加任务</h3><small>仅人事可添加</small></div><input name="title" aria-label="任务内容" placeholder="输入一条${stage}任务" maxlength="200" required value="${esc(draft.title)}"><div class="checklist-controls"><label>负责人<select name="operator" required>${opts(state.data.employees.filter(e=>e.active!==false&&e.active!==0).map(e=>[e.id,e.name]),draft.operator,'请选择')}</select></label><label>计划时间<input name="due" aria-label="计划时间" type="datetime-local" required value="${esc(draft.due)}"></label><button type="submit" class="btn primary" ${checklistSaving?'disabled':''}>＋ 添加一条</button></div></form>`:notice(inactive?'离职人员任务只读。':'仅人事可添加任务；负责人及管理员可勾选完成。')}</section>`;
}
const checklistOldView=onboardingStageView18;onboardingStageView18=function(row){let stage=onboardingViews18.get(state.space+':'+row.key)||row.stage;if(!onboardingStages18.includes(stage))stage='入职准备';return `<div class="ob-stage-view" data-key="${row.key}"><div class="ob-stage-tabs" role="tablist" aria-label="回看入职阶段">${onboardingStages18.map(s=>`<button type="button" role="tab" aria-selected="${stage===s}" class="${stage===s?'active':''}" data-act="ob18-stage" data-key="${row.key}" data-stage="${s}">${row.stage===s?'<span class="stage-star" aria-label="当前阶段">★</span> ':''}${s}</button>`).join('')}</div><small class="stage-legend">★ 当前阶段</small><section role="tabpanel" aria-label="${stage}">${checklist18(row,stage)}<details class="checklist-evidence"><summary>查看已有${stage}资料</summary>${onboardingStageBody18(row,stage)}</details></section></div>`};
const checklistCard=onboardingCard18;onboardingCard18=function(row){let box=document.createElement('div');box.innerHTML=checklistCard(row);let head=box.querySelector('.panelhead');head.querySelector('.tag')?.remove();head.querySelector('h2').textContent=empname(row.eid)+' · '+(emp(row.eid)?.role||'待确认');return box.innerHTML};
const checklistPage=onboardPage;onboardPage=function(){let box=document.createElement('div');box.innerHTML=checklistPage();if(state.onboardTab==='assessment')return box.innerHTML;box.querySelector('.side-layout')?.classList.add('checklist-layout');box.querySelector('.stat-grid')?.classList.add('checklist-stats');let table=box.querySelector('.onboard-table');if(table){let selectedKey=box.querySelector('.ob-stage-view')?.dataset.key;table.innerHTML=`<thead><tr><th>员工</th><th>岗位</th></tr></thead><tbody>${onboardingRoster18().filter(r=>(!state.filter||r.stage===state.filter)&&empname(r.eid).includes(state.query.trim())).map(r=>`<tr tabindex="0" data-row-action="1" data-act="ob18-select" data-key="${r.key}" aria-selected="${r.key===selectedKey}"><td>${esc(empname(r.eid))}</td><td>${esc(emp(r.eid)?.role||'待确认')}</td></tr>`).join('')}</tbody>`;}return box.innerHTML};
// Drafts are scoped to workspace/person/stage and survive validation or transport errors.
function checklistControlsLock(){
 const controls=new Map($$('#app button,#app input,#app select,#app textarea').map(el=>[el,el.disabled]));
 for(const el of controls.keys())el.disabled=true;
 return ()=>{for(const [el,disabled]of controls)if(el.isConnected)el.disabled=disabled;};
}
function checklistCurrent(space,actor){return state.space===space&&state.me?.id===actor;}
function checklistError(box,message){const target=box?.querySelector('.checklist-error');if(target?.isConnected)target.textContent=message;else toast(message);}
async function checklistReload(space,actor,key,message){
 if(!checklistCurrent(space,actor))return;
 try{await refresh();checklistMessages.delete(key);checklistSaving=false;render();toast(message);}
 catch(err){
  if(!checklistCurrent(space,actor))return;
  checklistMessages.set(key,message+'，但列表刷新失败；请重新读取任务核对。');
  checklistSaving=false;render();
 }
}
// The checklist lives outside a drawer: protect its in-flight inputs and navigation too.
const checklistNavigate=navigate;navigate=async function(page){if(checklistSaving){toast('正在保存任务，请稍候');return;}return checklistNavigate(page);};
document.addEventListener('click',e=>{if(checklistSaving&&e.target.closest('#app')){e.preventDefault();e.stopImmediatePropagation();}},true);
window.addEventListener('beforeunload',e=>{if(checklistSaving){e.preventDefault();e.returnValue='';}});
document.addEventListener('input',e=>{let form=e.target.closest('.checklist-add');if(!form||checklistSaving)return;let key=form.closest('.checklist').dataset.key,d=checklistDrafts.get(key);for(let n of ['title','operator','due'])d[n]=form.elements[n].value;d.request_id=crypto.randomUUID();});
document.addEventListener('change',async e=>{
 let id=e.target.dataset.taskToggle;if(!id)return;
 let origin=e.target,box=origin.closest('.checklist'),space=state.space,actor=state.me.id,t=state.data.stageChecklist.tasks.find(t=>t.id===id);
 if(!t||checklistSaving){if(t)origin.checked=!!t.done;return;}
 const key=box.dataset.key,pendingKey=actor+':'+space+':'+id,done=origin.checked;
 let request=checklistToggleRequests.get(pendingKey);
 if(!request||request.version!==t.version||request.done!==done)request={action:'toggle',id,version:t.version,done,request_id:crypto.randomUUID()};
 checklistToggleRequests.set(pendingKey,request);checklistMessages.delete(key);
 checklistSaving=true;const unlock=checklistControlsLock();
 try{
  await api('/api/stage-tasks',request,space);checklistToggleRequests.delete(pendingKey);
  // Keep the old complete state until the authoritative server list can be read.
  if(origin.isConnected)origin.checked=!!t.done;
  await checklistReload(space,actor,key,'任务状态已保存');
 }catch(err){
  if(origin.isConnected)origin.checked=!!t.done;
  if(err.status===409)checklistToggleRequests.delete(pendingKey);
  if(checklistCurrent(space,actor))checklistError(box,err.message);
 }finally{checklistSaving=false;unlock();}
});
document.addEventListener('submit',async e=>{
 let form=e.target.closest('.checklist-add');if(!form)return;e.preventDefault();
 if(checklistSaving||!form.reportValidity())return;
 let box=form.closest('.checklist'),space=state.space,actor=state.me.id,key=box.dataset.key,d=checklistDrafts.get(key);
 for(let n of ['title','operator','due'])d[n]=form.elements[n].value;
 const request={action:'create',eid:box.dataset.eid,stage:box.dataset.stage,...d};
 checklistMessages.delete(key);checklistSaving=true;const unlock=checklistControlsLock();
 try{
  await api('/api/stage-tasks',request,space);checklistDrafts.delete(key);
  await checklistReload(space,actor,key,'任务已添加');
 }catch(err){if(checklistCurrent(space,actor))checklistError(box,err.message);}
 finally{checklistSaving=false;unlock();}
});
const checklistAct=act;act=async function(el){
 if(el.dataset.act!=='cl-reload')return checklistAct(el);
 if(checklistSaving)return;
 const space=state.space,actor=state.me.id,key=el.closest('.checklist').dataset.key;
 checklistSaving=true;const unlock=checklistControlsLock();
 try{if(await refresh()!==false&&checklistCurrent(space,actor)){checklistMessages.delete(key);checklistSaving=false;render();toast('任务列表已更新');}}
 catch(err){if(checklistCurrent(space,actor))checklistError(el.closest('.checklist'),err.message);}
 finally{checklistSaving=false;unlock();}
};
const checklistShell19=shell;shell=function(){return checklistShell19().replaceAll('V1.8','V1.9')};
