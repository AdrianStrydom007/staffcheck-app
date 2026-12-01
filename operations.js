/* StaffCheck Operations Modules: maintenance planning and production scheduling */
(function(){
'use strict';
const nowDate=()=>{const d=new Date();d.setHours(12,0,0,0);return d;};
const dateKey=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const fromKey=s=>{if(!s)return nowDate();const d=new Date(String(s).slice(0,10)+'T12:00:00');return Number.isNaN(d.getTime())?nowDate():d;};
const addDays=(d,n)=>{const x=new Date(d);x.setDate(x.getDate()+n);return x;};
const addMonths=(d,n)=>{const x=new Date(d),day=x.getDate();x.setDate(1);x.setMonth(x.getMonth()+n);const last=new Date(x.getFullYear(),x.getMonth()+1,0).getDate();x.setDate(Math.min(day,last));return x;};
const dateText=s=>s?fromKey(s).toLocaleDateString('en-ZA',{day:'2-digit',month:'short',year:'numeric'}):'—';
const money=n=>'R'+(Number(n)||0).toLocaleString('en-ZA',{minimumFractionDigits:2,maximumFractionDigits:2});
const esc=s=>safe(s);
function ensureData(){
 if(!current)return;
 ['maintenancePlans','maintenanceLogs','productionLines','productionOrders'].forEach(k=>{if(!Array.isArray(current[k]))current[k]=[];});
}
function managerOnly(){if(employeeMode){toast('Management access required.');return false;}if(!current)return false;ensureData();return true;}
function modal(title,body,id){
 $('modalRoot').innerHTML='<div class="modalback" onclick="if(event.target===this)closeModal()"><div class="modal"><div class="modalhead"><h2>'+esc(title)+'</h2><button class="btn small" onclick="closeModal()">✕</button></div>'+body+'</div></div>';
 return $(id);
}
function field(label,id,value,type,required,extra){
 return '<div class="form-group"><label>'+esc(label.toUpperCase())+'</label><input class="field" id="'+id+'" type="'+(type||'text')+'" value="'+esc(value??'')+'" '+(required?'required':'')+' '+(extra||'')+'></div>';
}
function textArea(label,id,value,rows){
 return '<div class="form-group"><label>'+esc(label.toUpperCase())+'</label><textarea class="field" id="'+id+'" rows="'+(rows||3)+'">'+esc(value||'')+'</textarea></div>';
}
function selectField(label,id,options,value){
 return '<div class="form-group"><label>'+esc(label.toUpperCase())+'</label><select class="field" id="'+id+'">'+options.map(o=>'<option value="'+esc(o.value)+'" '+(String(value??'')===String(o.value)?'selected':'')+'>'+esc(o.label)+'</option>').join('')+'</select></div>';
}
function assetOptions(value){
 return [{value:'',label:'No linked asset'},...current.assets.map(a=>({value:a.id,label:(a.assetCode||'')+' · '+a.name}))];
}
function employeeOptions(value){
 return [{value:'',label:'Unassigned'},...current.employees.filter(e=>e.status!=='Inactive').map(e=>({value:e.id,label:e.name}))];
}
function optionHtml(opts,value){return opts.map(o=>'<option value="'+esc(o.value)+'" '+(String(value??'')===String(o.value)?'selected':'')+'>'+esc(o.label)+'</option>').join('');}
function metric(label,value,note){return '<div class="stat"><small>'+esc(label)+'</small><strong>'+esc(value)+'</strong><small>'+esc(note)+'</small></div>';}
function tableEmpty(title,desc,button){return '<div class="empty"><b>'+esc(title)+'</b>'+esc(desc)+(button?'<div style="margin-top:14px">'+button+'</div>':'')+'</div>';}
function dateRangeEnd(){return addMonths(nowDate(),12);}

/* MAINTENANCE PLANNING */
function maintenanceOccurrences(from,to){
 const completed=new Set(current.maintenanceLogs.map(x=>x.planId+'|'+x.scheduledDate));
 const events=[];
 current.maintenancePlans.filter(p=>p.status!=='Paused').forEach(p=>{
  if(!p.startDate)return;
  const start=fromKey(p.startDate),end=p.endDate?fromKey(p.endDate):to;
  const freq=p.frequency||'Once-off';let cursor=new Date(start),guard=0,occurrence=0;
  while(cursor<=to&&cursor<=end&&guard++<500){
   const key=dateKey(cursor);
   if(cursor>=from&&!completed.has(p.id+'|'+key))events.push({plan:p,date:key,day:new Date(cursor)});
   if(freq==='Once-off')break;
   if(freq==='Weekly')cursor=addDays(start,++occurrence*7);
   else if(freq==='Monthly')cursor=addMonths(start,++occurrence);
   else if(freq==='Quarterly')cursor=addMonths(start,++occurrence*3);
   else if(freq==='Every 6 months')cursor=addMonths(start,++occurrence*6);
   else if(freq==='Annually')cursor=addMonths(start,++occurrence*12);
   else break;
  }
 });
 return events.sort((a,b)=>a.day-b.day||String(a.plan.title).localeCompare(String(b.plan.title)));
}
function openMaintenancePlanForm(id){
 if(!managerOnly())return;
 const p=id?current.maintenancePlans.find(x=>x.id===id):null;if(id&&!p)return toast('Maintenance plan not found.');
 const frequencies=['Once-off','Weekly','Monthly','Quarterly','Every 6 months','Annually'];
 const types=['Preventative maintenance','Inspection','Statutory service','Calibration','Planned overhaul','Other'];
 const priorities=['Low','Normal','High','Critical'];
 const body='<form id="maintenancePlanForm">'+
 field('Plan / maintenance activity','mpTitle',p?.title||'','text',true)+
 '<div class="two">'+selectField('Asset','mpAsset',assetOptions().map(x=>({value:x.value,label:x.label})),p?.assetId||'')+selectField('Maintenance type','mpType',types.map(x=>({value:x,label:x})),p?.maintenanceType||types[0])+'</div>'+
 '<div class="two">'+selectField('Frequency','mpFrequency',frequencies.map(x=>({value:x,label:x})),p?.frequency||'Monthly')+selectField('Priority','mpPriority',priorities.map(x=>({value:x,label:x})),p?.priority||'Normal')+'</div>'+
 '<div class="two">'+field('First / next due date','mpStart',p?.startDate||dateKey(nowDate()),'date',true)+field('Repeat until (blank = open-ended)','mpEnd',p?.endDate||'','date',false)+'</div>'+
 '<div class="two">'+field('Estimated maintenance hours','mpHours',p?.estimatedHours??1,'number',true,'min="0.1" step="0.1"')+selectField('Responsible employee','mpEmployee',employeeOptions(),p?.employeeId||'')+'</div>'+
 '<div class="two">'+field('Estimated cost (R)','mpCost',p?.estimatedCost??'','number',false,'min="0" step="0.01"')+field('Service provider / contractor','mpProvider',p?.serviceProvider||'','text',false)+'</div>'+
 textArea('Scope, checks and safety notes','mpNotes',p?.notes||'',4)+
 '<div class="modalfoot"><button type="button" class="btn" onclick="closeModal()">Cancel</button><button class="btn primary">Save maintenance plan</button></div></form>';
 modal(p?'Edit maintenance plan':'Create maintenance plan',body,'maintenancePlanForm');
 $('maintenancePlanForm').onsubmit=e=>{
  e.preventDefault();
  const start=$('mpStart').value,end=$('mpEnd').value;
  if(end&&end<start)return toast('The repeat-until date must be on or after the first due date.');
  const rec={id:p?.id||uid(),title:$('mpTitle').value.trim(),assetId:$('mpAsset').value,maintenanceType:$('mpType').value,frequency:$('mpFrequency').value,priority:$('mpPriority').value,startDate:start,endDate:end,estimatedHours:Number($('mpHours').value),employeeId:$('mpEmployee').value,estimatedCost:Number($('mpCost').value)||0,serviceProvider:$('mpProvider').value.trim(),notes:$('mpNotes').value.trim(),status:p?.status||'Active',workOrders:p?.workOrders||[],createdAt:p?.createdAt||new Date().toISOString(),updatedAt:new Date().toISOString()};
  if(!Number.isFinite(rec.estimatedHours)||rec.estimatedHours<=0)return toast('Enter a valid maintenance duration.');
  if(p)Object.assign(p,rec);else current.maintenancePlans.push(rec);
  save();closeModal();render();toast('Maintenance plan saved.');
 };
}
function pauseMaintenancePlan(id){
 if(!managerOnly())return;const p=current.maintenancePlans.find(x=>x.id===id);if(!p)return;
 p.status=p.status==='Paused'?'Active':'Paused';p.updatedAt=new Date().toISOString();save();render();toast('Maintenance plan '+p.status.toLowerCase()+'.');
}
function deleteMaintenancePlan(id){
 if(!managerOnly())return;if(!confirm('Delete this maintenance plan? Existing completed maintenance history will be retained.'))return;
 current.maintenancePlans=current.maintenancePlans.filter(p=>p.id!==id);save();render();toast('Maintenance plan deleted.');
}
function maintenanceWorkOrder(planId,scheduledDate){
 if(!managerOnly())return;const p=current.maintenancePlans.find(x=>x.id===planId);if(!p)return;
 p.workOrders=Array.isArray(p.workOrders)?p.workOrders:[];
 if(p.workOrders.some(x=>x.date===scheduledDate))return toast('A work order already exists for this scheduled maintenance.');
 const asset=current.assets.find(a=>a.id===p.assetId);
 const t={id:uid(),title:'Maintenance: '+p.title,employee:p.employeeId||'',assetId:p.assetId||'',priority:p.priority||'Normal',targetHours:Number(p.estimatedHours)||0,due:scheduledDate,status:'Not started',notes:(p.notes||'Scheduled maintenance')+(asset?' · Asset: '+asset.name:'')+(p.serviceProvider?' · Provider: '+p.serviceProvider:''),createdAt:new Date().toISOString(),maintenancePlanId:p.id,maintenanceScheduledDate:scheduledDate};
 current.tasks.push(t);p.workOrders.push({date:scheduledDate,taskId:t.id});save();render();toast('Maintenance work order added to Tasks.');
}
function completeMaintenance(planId,scheduledDate){
 if(!managerOnly())return;const p=current.maintenancePlans.find(x=>x.id===planId);if(!p)return;
 const body='<form id="maintenanceCompleteForm">'+
 '<div class="notice" style="margin-bottom:12px"><b>'+esc(p.title)+'</b><br>Scheduled: '+dateText(scheduledDate)+'</div>'+
 '<div class="two">'+field('Completed date','mcDate',dateKey(nowDate()),'date',true)+field('Actual cost (R)','mcCost',p.estimatedCost||0,'number',false,'min="0" step="0.01"')+'</div>'+
 '<div class="two">'+field('Downtime (hours)','mcDowntime','0','number',false,'min="0" step="0.1"')+selectField('Completion result','mcResult',['Completed','Completed with follow-up'].map(x=>({value:x,label:x})),'Completed')+'</div>'+
 textArea('Work performed / findings','mcNotes','',4)+
 '<div class="modalfoot"><button type="button" class="btn" onclick="closeModal()">Cancel</button><button class="btn primary">Record completion</button></div></form>';
 modal('Complete scheduled maintenance',body,'maintenanceCompleteForm');
 $('maintenanceCompleteForm').onsubmit=e=>{
  e.preventDefault();if(current.maintenanceLogs.some(x=>x.planId===planId&&x.scheduledDate===scheduledDate))return toast('This occurrence has already been recorded.');
  const log={id:uid(),planId,scheduledDate,completedDate:$('mcDate').value,actualCost:Number($('mcCost').value)||0,downtimeHours:Number($('mcDowntime').value)||0,result:$('mcResult').value,notes:$('mcNotes').value.trim(),completedBy:current.name,createdAt:new Date().toISOString()};
  current.maintenanceLogs.push(log);
  const p2=current.maintenancePlans.find(x=>x.id===planId),wo=p2?.workOrders?.find(x=>x.date===scheduledDate),task=wo?current.tasks.find(x=>x.id===wo.taskId):null;
  if(task){task.status='Completed';task.completedAt=new Date().toISOString();if(!task.startedAt)task.startedAt=task.completedAt;}
  save();closeModal();render();toast('Maintenance completion recorded.');
 };
}
function maintenancePage(){
 if(!managerOnly())return '';
 const start=new Date(nowDate().getFullYear(),nowDate().getMonth(),1,12),end=dateRangeEnd(),events=maintenanceOccurrences(start,end);
 const today=dateKey(nowDate()),futureEvents=events.filter(e=>e.date>=today),oldestPlan=current.maintenancePlans.filter(p=>p.startDate&&p.status!=='Paused').map(p=>p.startDate).sort()[0],overdueEvents=maintenanceOccurrences(oldestPlan?fromKey(oldestPlan):nowDate(),nowDate()).filter(e=>e.date<today),next30=events.filter(e=>e.date>=today&&e.date<=dateKey(addDays(nowDate(),30)));
 const monthCards=[];
 for(let i=0;i<12;i++){
  const m=addMonths(start,i),key=m.getFullYear()+'-'+String(m.getMonth()+1).padStart(2,'0'),list=events.filter(e=>e.date.slice(0,7)===key);
  monthCards.push('<div class="ops-month"><div class="ops-month-head"><b>'+m.toLocaleDateString('en-ZA',{month:'long',year:'numeric'})+'</b><span class="pill">'+list.length+' planned</span></div>'+(list.length?list.map(e=>'<div class="ops-event"><b>'+esc(e.plan.title)+'</b><small>'+dateText(e.date)+' · '+esc(e.plan.maintenanceType||'Maintenance')+'</small><small>'+esc(current.assets.find(a=>a.id===e.plan.assetId)?.name||'General maintenance')+'</small></div>').join(''): '<div class="muted" style="font-size:12px;padding:10px 0">No planned work</div>')+'</div>');
 }
 const upcoming=[...overdueEvents,...events.filter(e=>e.date>=today)].sort((a,b)=>a.day-b.day).slice(0,80);
 const upcomingRows=upcoming.length?'<div class="tablewrap"><table><thead><tr><th>DUE DATE</th><th>ACTIVITY / ASSET</th><th>TYPE</th><th>RESPONSIBLE</th><th>EST. HOURS</th><th>STATUS</th><th>ACTIONS</th></tr></thead><tbody>'+upcoming.map(e=>{
  const p=e.plan,asset=current.assets.find(a=>a.id===p.assetId),emp=current.employees.find(x=>x.id===p.employeeId),isLate=e.date<today;
  return '<tr><td>'+dateText(e.date)+'</td><td><b>'+esc(p.title)+'</b><div class="muted">'+esc(asset?.name||'No asset linked')+'</div></td><td>'+esc(p.maintenanceType||'—')+'</td><td>'+esc(emp?.name||'Unassigned')+'</td><td>'+esc(p.estimatedHours||0)+' h</td><td><span class="pill '+(isLate?'red':'green')+'">'+(isLate?'Overdue':'Scheduled')+'</span></td><td><div class="asset-list-actions"><button class="btn small" onclick="maintenanceWorkOrder(&quot;'+p.id+'&quot;,&quot;'+e.date+'&quot;)">Create task</button><button class="btn small primary" onclick="completeMaintenance(&quot;'+p.id+'&quot;,&quot;'+e.date+'&quot;)">Complete</button></div></td></tr>';
 }).join('')+'</tbody></table></div>':tableEmpty('No maintenance due','Create a plan to populate the annual maintenance calendar.');
 const planRows=current.maintenancePlans.length?'<div class="tablewrap"><table><thead><tr><th>PLAN</th><th>ASSET</th><th>FREQUENCY</th><th>NEXT DUE</th><th>OWNER</th><th>STATUS</th><th>ACTIONS</th></tr></thead><tbody>'+current.maintenancePlans.map(p=>{
  const next=maintenanceOccurrences(addDays(nowDate(),-30),end).find(e=>e.plan.id===p.id),asset=current.assets.find(a=>a.id===p.assetId),emp=current.employees.find(x=>x.id===p.employeeId);
  return '<tr><td><b>'+esc(p.title)+'</b><div class="muted">'+esc(p.maintenanceType||'')+'</div></td><td>'+esc(asset?.name||'—')+'</td><td>'+esc(p.frequency||'Once-off')+'</td><td>'+dateText(next?.date||p.startDate)+'</td><td>'+esc(emp?.name||'Unassigned')+'</td><td><span class="pill '+(p.status==='Paused'?'red':'green')+'">'+esc(p.status||'Active')+'</span></td><td><div class="asset-list-actions"><button class="btn small" onclick="openMaintenancePlanForm(&quot;'+p.id+'&quot;)">Edit</button><button class="btn small" onclick="pauseMaintenancePlan(&quot;'+p.id+'&quot;)">'+(p.status==='Paused'?'Resume':'Pause')+'</button><button class="btn small danger" onclick="deleteMaintenancePlan(&quot;'+p.id+'&quot;)">Delete</button></div></td></tr>';
 }).join('')+'</tbody></table></div>':tableEmpty('No maintenance plans','Create recurring preventative maintenance and one-off annual shutdown work.','<button class="btn primary" onclick="openMaintenancePlanForm()">＋ Create first plan</button>');
 const history=[...current.maintenanceLogs].sort((a,b)=>String(b.completedDate).localeCompare(String(a.completedDate))).slice(0,30);
 const historyRows=history.length?'<div class="tablewrap"><table><thead><tr><th>COMPLETED</th><th>MAINTENANCE</th><th>RESULT</th><th>DOWNTIME</th><th>ACTUAL COST</th><th>FINDINGS</th></tr></thead><tbody>'+history.map(l=>{const p=current.maintenancePlans.find(x=>x.id===l.planId);return '<tr><td>'+dateText(l.completedDate)+'</td><td>'+esc(p?.title||'Deleted plan')+'</td><td>'+esc(l.result||'Completed')+'</td><td>'+esc(l.downtimeHours||0)+' h</td><td>'+money(l.actualCost)+'</td><td>'+esc(l.notes||'—')+'</td></tr>';}).join('')+'</tbody></table></div>':tableEmpty('No maintenance history','Completed services and inspections will be recorded here.');
 return '<div class="pagehead"><div><h1>Maintenance planning</h1><p>Plan the year ahead, schedule preventative maintenance and record completed work against your assets.</p></div><div class="asset-toolbar"><button class="btn dark" onclick="exportMaintenanceCSV()">Export CSV</button><button class="btn primary" onclick="openMaintenancePlanForm()">＋ Add maintenance plan</button></div></div>'+
 '<div class="stats">'+metric('Active plans',current.maintenancePlans.filter(p=>p.status!=='Paused').length,'Recurring and one-off plans')+metric('Scheduled next 12 months',futureEvents.length,'Planned maintenance occurrences')+metric('Overdue',overdueEvents.length,'Uncompleted due occurrences')+metric('Due in next 30 days',next30.length,'Upcoming work')+'</div>'+
 '<section class="card"><h3>12-month maintenance calendar</h3><p class="muted" style="margin-top:-7px">The calendar expands recurring plans into scheduled occurrences for the next 12 months.</p><div class="ops-months">'+monthCards.join('')+'</div></section>'+
 '<section class="card" style="margin-top:16px"><h3>Upcoming maintenance and work orders</h3>'+upcomingRows+'</section>'+
 '<section class="card" style="margin-top:16px"><h3>Maintenance plan register</h3>'+planRows+'</section>'+
 '<section class="card" style="margin-top:16px"><h3>Completed maintenance history</h3>'+historyRows+'</section>'+
 '<p class="analytics-note">Preventative schedules are generated from each plan’s first due date and recurrence interval. Use “Create task” to send the scheduled work into the existing task assignment and employee tracking workflow.</p>';
}
function exportMaintenanceCSV(){
 if(!managerOnly())return;
 const rows=current.maintenancePlans.map(p=>[p.title,current.assets.find(a=>a.id===p.assetId)?.name||'',p.maintenanceType,p.frequency,p.startDate,p.endDate,p.employeeId?current.employees.find(e=>e.id===p.employeeId)?.name||'':'',p.estimatedHours,p.priority,p.status,p.notes]);
 downloadCSV('staffcheck-maintenance-plans.csv',['Plan','Asset','Type','Frequency','First due','Repeat until','Responsible','Estimated hours','Priority','Status','Notes'],rows);
}

/* PRODUCTION PLANNING */
function openProductionLineForm(id){
 if(!managerOnly())return;const line=id?current.productionLines.find(x=>x.id===id):null;if(id&&!line)return toast('Production line not found.');
 const body='<form id="productionLineForm">'+field('Production line / work centre name','plName',line?.name||'','text',true)+
 '<div class="two">'+field('Available production hours per day','plHours',line?.hoursPerDay??8,'number',true,'min="0.5" max="24" step="0.5"')+field('Working days per week','plDays',line?.daysPerWeek??5,'number',true,'min="1" max="7" step="1"')+'</div>'+
 field('Department / product group','plDepartment',line?.department||'','text',false)+textArea('Capacity notes / constraints','plNotes',line?.notes||'',3)+
 '<div class="modalfoot"><button type="button" class="btn" onclick="closeModal()">Cancel</button><button class="btn primary">Save line</button></div></form>';
 modal(line?'Edit production line':'Add production line',body,'productionLineForm');
 $('productionLineForm').onsubmit=e=>{
  e.preventDefault();const hours=Number($('plHours').value),days=Number($('plDays').value);
  if(hours<=0||hours>24||days<1||days>7)return toast('Enter valid daily hours and working days.');
  const rec={id:line?.id||uid(),name:$('plName').value.trim(),hoursPerDay:hours,daysPerWeek:days,department:$('plDepartment').value.trim(),notes:$('plNotes').value.trim(),active:true};
  if(line)Object.assign(line,rec);else current.productionLines.push(rec);
  save();closeModal();balanceProductionSchedule(false);render();toast('Production line saved and schedule recalculated.');
 };
}
function deleteProductionLine(id){
 if(!managerOnly())return;const line=current.productionLines.find(x=>x.id===id);if(!line)return;
 if(current.productionOrders.some(o=>o.lineId===id&&!['Completed','Cancelled'].includes(o.status)))return toast('Reassign or complete open orders before deleting this production line.');
 if(!confirm('Delete this production line?'))return;
 current.productionLines=current.productionLines.filter(x=>x.id!==id);save();render();toast('Production line deleted.');
}
function openProductionOrderForm(id){
 if(!managerOnly())return;const o=id?current.productionOrders.find(x=>x.id===id):null;if(id&&!o)return toast('Production order not found.');
 if(!current.productionLines.some(l=>l.active!==false))return toast('Create at least one production line before adding orders.');
 const lineOpts=[{value:'',label:'Auto balance across available lines'},...current.productionLines.filter(l=>l.active!==false).map(l=>({value:l.id,label:l.name}))];
 const body='<form id="productionOrderForm">'+
 '<div class="two">'+field('Order reference / number','poRef',o?.orderRef||'','text',true)+field('Customer / client','poCustomer',o?.customer||'','text',false)+'</div>'+
 '<div class="two">'+field('Product / item to manufacture','poProduct',o?.product||'','text',true)+field('Quantity','poQty',o?.quantity??1,'number',true,'min="0.001" step="0.001"')+'</div>'+
 '<div class="two">'+field('Unit','poUnit',o?.unit||'units','text',false)+field('Planned production hours','poHours',o?.plannedHours??8,'number',true,'min="0.1" step="0.1"')+'</div>'+
 '<div class="two">'+field('Order received date','poReceived',o?.receivedDate||dateKey(nowDate()),'date',true)+field('Preparation / material lead time (calendar days)','poLead',o?.materialLeadDays??0,'number',false,'min="0" step="1"')+'</div>'+
 '<div class="two">'+field('Required delivery date','poDue',o?.dueDate||dateKey(addDays(nowDate(),14)),'date',true)+field('Preferred production start (optional)','poStart',o?.requestedStartDate||'','date',false)+'</div>'+
 '<div class="two">'+selectField('Production line','poLine',lineOpts,o?.autoAssign?'':(o?.lineId||''))+selectField('Priority','poPriority',['Low','Normal','High','Urgent'].map(x=>({value:x,label:x})),o?.priority||'Normal')+'</div>'+
 '<div class="two">'+selectField('Order status','poStatus',['Planned','Released','In progress','On hold','Completed','Cancelled'].map(x=>({value:x,label:x})),o?.status||'Planned')+ '<div class="form-group"><label>PLANNING BASIS</label><div class="notice">The schedule waits until the material/preparation lead time has elapsed, then allocates the planned production hours against the selected line capacity.</div></div></div>'+
 textArea('Order specifications / production notes','poNotes',o?.notes||'',4)+
 '<div class="modalfoot"><button type="button" class="btn" onclick="closeModal()">Cancel</button><button class="btn primary">Save production order</button></div></form>';
 modal(o?'Edit production order':'Add production order',body,'productionOrderForm');
 $('productionOrderForm').onsubmit=e=>{
  e.preventDefault();const due=$('poDue').value,received=$('poReceived').value,requested=$('poStart').value;
  if(due<received)return toast('Required delivery date cannot be before the order received date.');
  const rec={id:o?.id||uid(),orderRef:$('poRef').value.trim(),customer:$('poCustomer').value.trim(),product:$('poProduct').value.trim(),quantity:Number($('poQty').value),unit:$('poUnit').value.trim()||'units',plannedHours:Number($('poHours').value),receivedDate:received,materialLeadDays:Math.max(0,Number($('poLead').value)||0),dueDate:due,requestedStartDate:requested,lineId:$('poLine').value,autoAssign:!$('poLine').value,priority:$('poPriority').value,status:$('poStatus').value,notes:$('poNotes').value.trim(),createdAt:o?.createdAt||new Date().toISOString(),updatedAt:new Date().toISOString()};
  if(rec.quantity<=0||rec.plannedHours<=0)return toast('Quantity and planned production hours must be greater than zero.');
  if(o)Object.assign(o,rec);else current.productionOrders.push(rec);
  save();closeModal();balanceProductionSchedule(false);render();toast('Production order saved and schedule recalculated.');
 };
}
function workingDay(d,days){const dow=d.getDay();return days>=7||dow!==0&&(days>=6||dow!==6);}
function nextWorkDay(d,days){let x=new Date(d);while(!workingDay(x,days))x=addDays(x,1);return x;}
function allocateProduction(order,line,cursor){
 const received=fromKey(order.receivedDate||dateKey(nowDate())),ready=addDays(received,Number(order.materialLeadDays)||0),today=nowDate();
 let requested=order.requestedStartDate?fromKey(order.requestedStartDate):ready;
 let start=new Date(Math.max(today.getTime(),ready.getTime(),requested.getTime(),cursor?cursor.getTime():0));
 start=nextWorkDay(start,line.daysPerWeek||5);
 const total=Number(order.plannedHours)||0,capacity=Number(line.hoursPerDay)||8;if(total<=0||capacity<=0)return null;
 let remaining=total,d=new Date(start),allocations=[],guard=0,finish=new Date(start);
 while(remaining>0.0001&&guard++<370){
  if(!workingDay(d,line.daysPerWeek||5)){d=addDays(d,1);continue;}
  const used=Math.min(capacity,remaining);allocations.push({date:dateKey(d),hours:used});remaining-=used;finish=new Date(d);
  if(remaining>0.0001)d=addDays(d,1);
 }
 if(remaining>0.0001)return null;
 const next=nextWorkDay(addDays(finish,1),line.daysPerWeek||5);
 return {start:dateKey(start),finish:dateKey(finish),nextCursor:next,allocations,readyDate:dateKey(ready)};
}
function buildProductionSchedule(){
 const lines=current.productionLines.filter(l=>l.active!==false),result=[],loads={};
 lines.forEach(l=>loads[l.id]={cursor:nowDate(),allocations:{}});
 const orders=current.productionOrders.filter(o=>!['Completed','Cancelled','On hold'].includes(o.status));
 orders.sort((a,b)=>{
  const da=String(a.dueDate||'9999-12-31'),db=String(b.dueDate||'9999-12-31');
  const pr={Urgent:0,High:1,Normal:2,Low:3};
  return da.localeCompare(db)||(pr[a.priority]??2)-(pr[b.priority]??2)||String(a.createdAt||'').localeCompare(String(b.createdAt||''));
 });
 orders.forEach(o=>{
  const candidates=o.autoAssign?lines:(o.lineId?lines.filter(l=>l.id===o.lineId):lines);
  let best=null;
  candidates.forEach(line=>{
   const state=loads[line.id];if(!state)return;
   const plan=allocateProduction(o,line,state.cursor);if(!plan)return;
   if(!best||plan.finish<best.plan.finish||(plan.finish===best.plan.finish&&plan.start<best.plan.start))best={line,plan};
  });
  if(!best){result.push({order:o,line:null,plan:null});return;}
  o.lineId=best.line.id;o.scheduledStart=best.plan.start;o.scheduledFinish=best.plan.finish;o.readyDate=best.plan.readyDate;
  const state=loads[best.line.id];state.cursor=best.plan.nextCursor;
  best.plan.allocations.forEach(x=>state.allocations[x.date]=(state.allocations[x.date]||0)+x.hours);
  result.push({order:o,line:best.line,plan:best.plan});
 });
 return {result,loads,lines};
}
function balanceProductionSchedule(showToast){
 if(!managerOnly())return;
 const scheduled=buildProductionSchedule();current.productionScheduleUpdatedAt=new Date().toISOString();save();
 if(showToast!==false)toast('Production schedule balanced across '+scheduled.lines.length+' line(s). Review orders marked at risk.');
 return scheduled;
}
function productionStatus(o,line,plan){
 if(!line||!plan)return 'No capacity';
 if(plan.finish>o.dueDate)return 'At risk';
 if(plan.readyDate>o.dueDate)return 'Lead time risk';
 return 'On schedule';
}
function startProductionOrder(id){
 if(!managerOnly())return;const o=current.productionOrders.find(x=>x.id===id);if(!o)return;
 o.status='In progress';o.actualStartDate=o.actualStartDate||dateKey(nowDate());o.requestedStartDate=o.actualStartDate;balanceProductionSchedule(false);render();toast('Production order marked in progress.');
}
function completeProductionOrder(id){
 if(!managerOnly())return;const o=current.productionOrders.find(x=>x.id===id);if(!o)return;
 if(!confirm('Mark order '+o.orderRef+' as completed?'))return;o.status='Completed';o.actualFinishDate=dateKey(nowDate());o.updatedAt=new Date().toISOString();balanceProductionSchedule(false);render();toast('Production order completed.');
}
function updateProductionStatus(id,status){
 if(!managerOnly())return;const o=current.productionOrders.find(x=>x.id===id);if(!o)return;
 o.status=status;o.updatedAt=new Date().toISOString();balanceProductionSchedule(false);render();
}
function deleteProductionOrder(id){
 if(!managerOnly())return;const o=current.productionOrders.find(x=>x.id===id);if(!o)return;
 if(!confirm('Delete production order '+o.orderRef+'?'))return;
 current.productionOrders=current.productionOrders.filter(x=>x.id!==id);balanceProductionSchedule(false);render();toast('Production order deleted.');
}
function productionPage(){
 if(!managerOnly())return '';
 const sched=buildProductionSchedule(),orders=sched.result,active=orders.length,late=orders.filter(x=>productionStatus(x.order,x.line,x.plan)!=='On schedule').length;
 const due7=current.productionOrders.filter(o=>!['Completed','Cancelled'].includes(o.status)&&o.dueDate<=dateKey(addDays(nowDate(),7))).length;
 const totalHours=orders.reduce((n,x)=>n+(Number(x.order.plannedHours)||0),0);
 const lineCards=sched.lines.length?sched.lines.map(l=>{
  let cap=0,load=0;for(let i=0;i<7;i++){const d=addDays(nowDate(),i);if(workingDay(d,l.daysPerWeek||5))cap+=Number(l.hoursPerDay)||8;load+=sched.loads[l.id]?.allocations[dateKey(d)]||0;}
  const pct=cap?Math.min(100,load/cap*100):0;
  return '<div class="ops-line-card"><div style="display:flex;justify-content:space-between;gap:8px;align-items:center"><b>'+esc(l.name)+'</b><button class="btn small" onclick="openProductionLineForm(&quot;'+l.id+'&quot;)">Edit</button></div><div class="muted">'+esc(l.department||'Unassigned department')+' · '+esc(l.hoursPerDay)+' h/day · '+esc(l.daysPerWeek)+' days/week</div><div style="height:9px;background:#edf0e9;border-radius:20px;overflow:hidden;margin:12px 0 6px"><div style="height:100%;width:'+pct.toFixed(0)+'%;background:#a9d95c"></div></div><small>'+load.toFixed(1)+' / '+cap.toFixed(1)+' hours scheduled in next 7 days · '+pct.toFixed(0)+'% load</small><div style="margin-top:8px"><button class="btn small danger" onclick="deleteProductionLine(&quot;'+l.id+'&quot;)">Delete line</button></div></div>';
 }).join(''):tableEmpty('No production lines configured','Add work centres / production lines and define their daily capacity.','<button class="btn primary" onclick="openProductionLineForm()">＋ Add production line</button>');
 const rows=orders.length?'<div class="tablewrap"><table><thead><tr><th>ORDER / CUSTOMER</th><th>PRODUCT / QTY</th><th>LINE</th><th>READY DATE</th><th>PLANNED START</th><th>PROJECTED FINISH</th><th>REQUIRED BY</th><th>STATUS</th><th>ACTIONS</th></tr></thead><tbody>'+orders.map(x=>{
  const o=x.order,line=x.line,plan=x.plan,status=productionStatus(o,line,plan),risk=status==='On schedule'?'green':'red';
  return '<tr><td><b>'+esc(o.orderRef)+'</b><div class="muted">'+esc(o.customer||'No customer')+'</div></td><td>'+esc(o.product)+'<div class="muted">'+esc(o.quantity)+' '+esc(o.unit)+' · '+esc(o.plannedHours)+' h</div></td><td>'+esc(line?.name||'Unallocated')+'</td><td>'+dateText(plan?.readyDate||o.readyDate)+'</td><td>'+dateText(plan?.start||o.scheduledStart)+'</td><td>'+dateText(plan?.finish||o.scheduledFinish)+'</td><td>'+dateText(o.dueDate)+'</td><td><span class="pill '+risk+'">'+esc(status)+'</span><div class="muted">'+esc(o.status)+'</div></td><td><div class="asset-list-actions"><button class="btn small" onclick="openProductionOrderForm(&quot;'+o.id+'&quot;)">Edit</button>'+(o.status!=='In progress'?'<button class="btn small" onclick="startProductionOrder(&quot;'+o.id+'&quot;)">Start</button>':'')+(o.status!=='Completed'?'<button class="btn small primary" onclick="completeProductionOrder(&quot;'+o.id+'&quot;)">Complete</button>':'')+'<button class="btn small danger" onclick="deleteProductionOrder(&quot;'+o.id+'&quot;)">Delete</button></div></td></tr>';
 }).join('')+'</tbody></table></div>':tableEmpty('No production orders','Add customer orders to begin building a capacity-balanced production schedule.');
 const paused=current.productionOrders.filter(o=>o.status==='On hold').length,completed=current.productionOrders.filter(o=>o.status==='Completed').length;
 return '<div class="pagehead"><div><h1>Production planning</h1><p>Schedule customer orders against production-line capacity, account for material preparation lead times and identify delivery risks.</p></div><div class="asset-toolbar"><button class="btn dark" onclick="exportProductionCSV()">Export CSV</button><button class="btn" onclick="openProductionLineForm()">＋ Add production line</button><button class="btn primary" onclick="openProductionOrderForm()">＋ Add order</button></div></div>'+
 '<div class="stats">'+metric('Open orders',active,'Planned, released and in progress')+metric('Planned production hours',totalHours.toFixed(1)+' h','Across open orders')+metric('Delivery risks',late,'Orders projected late or without capacity')+metric('Due in 7 days',due7,'Open orders approaching delivery')+'</div>'+
 '<section class="card"><div class="pagehead" style="margin-bottom:12px"><div><h3 style="margin:0">Production capacity and work centres</h3><p class="muted">Next seven calendar days, based on each line’s configured working pattern.</p></div><button class="btn primary" onclick="balanceProductionSchedule(true)">↻ Balance schedule</button></div><div class="ops-line-grid">'+lineCards+'</div></section>'+
 '<section class="card" style="margin-top:16px"><h3>Production order schedule</h3>'+rows+'</section>'+
 '<section class="card" style="margin-top:16px"><h3>Order status summary</h3><div class="two"><div class="notice">Completed orders: <b>'+completed+'</b></div><div class="notice">Orders on hold: <b>'+paused+'</b></div></div><p class="analytics-note">Balancing sorts open orders by required delivery date and priority, respects material readiness and each line’s working capacity, and allocates each order to the earliest finishing eligible line. Orders with a fixed line remain on that line; orders set to Auto can move between lines.</p></section>';
}
function exportProductionCSV(){
 if(!managerOnly())return;const sched=buildProductionSchedule();
 downloadCSV('staffcheck-production-schedule.csv',['Order reference','Customer','Product','Quantity','Unit','Production hours','Line','Material ready','Scheduled start','Projected finish','Required delivery','Priority','Status','Schedule result'],sched.result.map(x=>[x.order.orderRef,x.order.customer,x.order.product,x.order.quantity,x.order.unit,x.order.plannedHours,x.line?.name||'Unallocated',x.plan?.readyDate||'',x.plan?.start||'',x.plan?.finish||'',x.order.dueDate,x.order.priority,x.order.status,productionStatus(x.order,x.line,x.plan)]));
}

/* Register page renderers with the existing application. */
window.staffCheckMaintenancePage=()=>{
 try{return maintenancePage();}
 catch(error){console.error('StaffCheck maintenance page failed:',error);return '<section class="card"><h3>Maintenance planning could not load</h3><p class="muted">'+esc(error?.message||'Unexpected error')+'</p><p>Please refresh StaffCheck. If the issue continues, send this message to support.</p></section>';}
};
window.staffCheckProductionPage=()=>{
 try{return productionPage();}
 catch(error){console.error('StaffCheck production page failed:',error);return '<section class="card"><h3>Production planning could not load</h3><p class="muted">'+esc(error?.message||'Unexpected error')+'</p><p>Please refresh StaffCheck. If the issue continues, send this message to support.</p></section>';}
};
window.openMaintenancePlanForm=openMaintenancePlanForm;
window.pauseMaintenancePlan=pauseMaintenancePlan;
window.deleteMaintenancePlan=deleteMaintenancePlan;
window.maintenanceWorkOrder=maintenanceWorkOrder;
window.completeMaintenance=completeMaintenance;
window.exportMaintenanceCSV=exportMaintenanceCSV;
window.openProductionLineForm=openProductionLineForm;
window.deleteProductionLine=deleteProductionLine;
window.openProductionOrderForm=openProductionOrderForm;
window.balanceProductionSchedule=balanceProductionSchedule;
window.startProductionOrder=startProductionOrder;
window.completeProductionOrder=completeProductionOrder;
window.deleteProductionOrder=deleteProductionOrder;
window.exportProductionCSV=exportProductionCSV;
})();