'use strict';
let checklistSaving=false;
function checklist18(row,stage){
 const data=state.data.stageChecklist||{tasks:[]},tasks=data.tasks.filter(t=>t.eid===row.eid&&t.stage===stage),editable=admin()&&data.can_create&&emp(row.eid)?.active!==false&&emp(row.eid)?.active!==0;
 return `<section class="checklist" data-eid="${esc(row.eid)}" data-stage="${esc(stage)}"><header class="checklist-heading"><h3>${esc(stage)}任务</h3>${editable?btn('添加任务','cl-create',`data-eid="${esc(row.eid)}" data-stage="${esc(stage)}"`,'primary small'):''}</header>${tasks.length?`<div class="tablewrap"><table class="checklist-table"><thead><tr><th>任务</th><th>负责人</th><th>时间</th>${editable?'<th></th>':''}</tr></thead><tbody>${tasks.map(t=>`<tr><td>${esc(t.title)}</td><td>${esc(t.operator_name||'—')}</td><td>${esc((t.due||'').replace('T',' '))}</td>${editable?`<td>${btn('编辑','cl-edit',`data-id="${esc(t.id)}"`,'textbtn')}</td>`:''}</tr>`).join('')}</tbody></table></div>`:''}</section>`;
}
onboardingStageView18=function(row){
 let stage=onboardingViews18.get(state.space+':'+row.key)||row.stage;if(!onboardingStages18.includes(stage))stage='入职准备';
 return `<div class="ob-stage-view" data-key="${esc(row.key)}"><div class="ob-stage-tabs" role="tablist" aria-label="入职阶段">${onboardingStages18.map(s=>`<button type="button" role="tab" aria-selected="${stage===s}" class="${stage===s?'active':''}" data-act="ob18-stage" data-key="${esc(row.key)}" data-stage="${s}">${row.stage===s?'<span class="stage-star" aria-label="当前阶段">★</span> ':''}${s}</button>`).join('')}</div><section role="tabpanel" aria-label="${esc(stage)}">${checklist18(row,stage)}</section></div>`;
};
onboardingCard18=function(row){return `<div class="panelhead"><h2>${esc(empname(row.eid))} · ${esc(emp(row.eid)?.role||'待确认')}</h2></div><div class="panelbody">${onboardingStageView18(row)}</div>`;};
const checklistPage=onboardPage;onboardPage=function(){let box=document.createElement('div');box.innerHTML=checklistPage();if(state.onboardTab==='assessment')return box.innerHTML;box.querySelectorAll(':scope > .notice,.heading-sub,[data-act=ob18-live]').forEach(el=>el.remove());box.querySelector('.side-layout')?.classList.add('checklist-layout');box.querySelector('.stat-grid')?.classList.add('checklist-stats');let table=box.querySelector('.onboard-table');if(table){let selectedKey=box.querySelector('.ob-stage-view')?.dataset.key;table.innerHTML=`<thead><tr><th>员工</th><th>岗位</th></tr></thead><tbody>${onboardingRoster18().filter(r=>(!state.filter||r.stage===state.filter)&&empname(r.eid).includes(state.query.trim())).map(r=>`<tr tabindex="0" data-row-action="1" data-act="ob18-select" data-key="${esc(r.key)}" aria-selected="${r.key===selectedKey}"><td>${esc(empname(r.eid))}</td><td>${esc(emp(r.eid)?.role||'待确认')}</td></tr>`).join('')}</tbody>`;}return box.innerHTML;};
function checklistEditor(eid,stage,task=null){
 if(!admin()||!state.data.stageChecklist?.can_create)return;
 if(emp(eid)?.active===false||emp(eid)?.active===0)return;
 openDrawer(task?'编辑任务':'添加任务',`<form id="checklist-form"><div class="formgrid">${field('任务',input('title',task?.title||'','text','required maxlength="200"'),true)}${field('负责人',select('operator',state.data.employees.filter(e=>e.active!==false&&e.active!==0).map(e=>[e.id,e.name]),task?.operator||'','请选择'),'')}${field('时间',input('due',(task?.due||'').slice(0,16),'datetime-local','required'))}</div></form>`,btn('取消','close-drawer')+btn('保存','cl-save','','primary'),{checklistEdit:{eid,stage,task},checklistRequest:crypto.randomUUID(),checklistSpace:state.space,checklistActor:state.me.id});
 document.querySelector('#checklist-form [name=operator]').required=true;
}
const checklistAct=act;act=async function(el){
 const action=el.dataset.act;
 if(action==='cl-create')return checklistEditor(el.dataset.eid,el.dataset.stage);
 if(action==='cl-edit'){const t=state.data.stageChecklist?.tasks.find(t=>t.id===el.dataset.id);if(t&&t.can_edit!==false)return checklistEditor(t.eid,t.stage,t);return;}
 if(action!=='cl-save')return checklistAct(el);
 const d=drawer,f=$('#checklist-form');if(!d?.checklistEdit||!admin()||!f?.reportValidity())return;
 const x=d.checklistEdit,request={action:x.task?'update':'create',eid:x.eid,stage:x.stage,title:val('title',f),operator:val('operator',f),due:val('due',f),...(x.task?{id:x.task.id,version:x.task.version}:{}),request_id:d.checklistRequest};
 if(d.checklistLastBody&&d.checklistLastBody!==JSON.stringify(request)){formError('上次保存结果待核对，请先重试原内容。');return;}
 d.checklistLastBody=JSON.stringify(request);
 await busy(async()=>{
  let result;
  try{result=await api('/api/stage-tasks',request,d.checklistSpace);}catch(err){if(err.status&&err.status<500){delete d.checklistLastBody;d.checklistRequest=crypto.randomUUID();}throw err;}
  if(drawer!==d||state.space!==d.checklistSpace||state.me.id!==d.checklistActor)return;
  await closeDrawer(true);
  try{await refresh();}catch(err){toast('任务已保存，列表刷新失败，请刷新页面核对。');}
  return result;
 });
};
const checklistShell19=shell;shell=function(){return checklistShell19().replaceAll('V1.8','V1.12')};
