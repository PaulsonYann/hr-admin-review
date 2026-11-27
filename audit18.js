'use strict';
const audit18Shell=shell;shell=function(){return audit18Shell().replaceAll('V1.7','V1.8');};
const audit18Close=closeDrawer;closeDrawer=async function(force=false){if((drawer?.busy||drawer?.exAdvancing)&&!force){toast('正在保存，请稍候');return;}return audit18Close(force);};
const audit18Detail=detail;detail=function(id){audit18Detail(id);let r=state.data.records.find(r=>r.id===id);if(drawer&&r&&emp(r.eid)?.active===0){for(const b of $$('.drawer [data-act=edit],.drawer [data-act=followup],.drawer [data-act=publish],.drawer [data-act=wf-config],.drawer [data-act=wf-assessment]'))b.remove();$('.drawer-body').insertAdjacentHTML('afterbegin',notice('此员工已离职，历史记录保留，只读查看。'));}};
const audit18Editor=openEditor;openEditor=function(kind,id='',eid=''){let r=state.data.records.find(r=>r.id===id);if(r&&emp(r.eid)?.active===0){detail(id);return;}return audit18Editor(kind,id,eid);};
const audit18TrialDetail=trialDetail;trialDetail=function(id){audit18TrialDetail(id);let t=state.data.trials?.find(t=>t.id===id);if(drawer&&t?.employment_active===0){$('.drawer [data-act=r12-trial-edit]')?.remove();$('.drawer-body').insertAdjacentHTML('afterbegin',notice('此员工已离职，试岗历史只读，不再登记新评价。'));}};
const audit18TrialPanel=trialPanel;trialPanel=function(){let box=document.createElement('div');box.innerHTML=audit18TrialPanel();for(let row of box.querySelectorAll('tr[data-id]')){let t=state.data.trials?.find(t=>t.id===row.dataset.id);if(t?.employment_active===0)row.firstElementChild.insertAdjacentHTML('beforeend',tag('已离职'));}return box.innerHTML;};
p17History=async function(eid){
 const context=beginDetailRead(),origin=drawer,uid=state.me?.id,space=state.space,sequence=++people17ReadSequence;
 const d=await api('/api/employees?id='+encodeURIComponent(eid),undefined,space);
 let exams=[];if(allowed('exams'))exams=(await api('/api/exams',undefined,space)).exams;
 if(!detailReadCurrent(context)||sequence!==people17ReadSequence||drawer!==origin||state.me?.id!==uid||state.space!==space)return;
 const e=d.employees.find(e=>e.id===eid),records=state.data.records.filter(r=>r.eid===eid),trials=(state.data.trials||[]).filter(t=>t.eid===eid),theory=exams.filter(x=>x.participants.some(p=>p.eid===eid));
 const stateHistory=d.history.map(h=>{let before=JSON.parse(h.before_state),after=JSON.parse(h.after_state);return `<div class="history"><strong>${esc(h.at)} · ${before.active?'在职':'离职'} → ${after.active?'在职':'离职'}</strong><p>${esc(h.reason||'资料修改')}</p></div>`}).join('')||notice('尚无状态变更');
 const business=records.map(r=>`<div class="taskrow"><span>${esc(names[KIND18[r.kind]])} · ${esc(r.payload.month||r.payload.date||'')} · V${r.revision}</span>${btn('查看','detail',`data-id="${r.id}"`,'small')}</div>`).join('');
 const trialRows=trials.map(t=>`<div class="taskrow"><span>试岗 · ${esc(t.payload.state)}<small>${esc(t.payload.note||'')}</small></span>${btn('查看试岗','r12-trial-detail',`data-id="${t.id}"`,'small')}</div>`).join('');
 const examsRows=theory.map(x=>`<div class="taskrow"><span>${esc(x.title)}</span>${btn('查看考试','ex-detail',`data-id="${x.id}"`,'small')}</div>`).join('');
 openDrawer((e?.name||'员工')+' · 历史记录',`<h3>状态变更</h3>${stateHistory}<h3>已有业务记录</h3>${business||notice('当前权限范围内无考核／回访／积分／入职计划记录')}<h3>试岗记录</h3>${trialRows||notice('当前权限范围内无试岗记录')}<h3>考试记录</h3>${examsRows||notice('当前权限范围内无考试记录')}`,btn('返回员工管理','p17-roster'));
};
const KIND18={general:'general',performance:'performance',visit:'visits',point:'points',onboarding:'onboarding'};

v15Enter=async function(id){const context=beginDetailRead();let x=exData().exams.find(x=>x.id===id)||(await api('/api/exam?id='+encodeURIComponent(id),undefined,context.space)).exam;if(!detailReadCurrent(context))return false;let a=x.participants[0]?.attempt;if(a)return exAttempt(a.id);let result=await api('/api/exam-action',{action:'start',id,request_id:crypto.randomUUID()},context.space);if(!detailReadCurrent(context))return false;return exAttempt(result.id);};

window.addEventListener('hashchange',async()=>{const requested=location.hash.slice(1)||'home';if(!state.me||!state.data||requested===state.page)return;try{await navigate(requested);}catch(error){toast(error.message);}if(state.page!==requested)history.replaceState(null,'','#'+state.page);});
