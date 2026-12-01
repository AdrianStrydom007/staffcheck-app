/* StaffCheck employee self-service portal */
(function(){
'use strict';
const esc=v=>safe(v);
const byId=id=>$(id);
function modal(title,body){
 byId('modalRoot').innerHTML='<div class="modalback" onclick="if(event.target===this)closeModal()"><div class="modal"><div class="modalhead"><h2>'+esc(title)+'</h2><button class="btn small" type="button" onclick="closeModal()">✕</button></div>'+body+'</div></div>';
}
function employeeRecord(){return current?.employees?.find(e=>e.id===activeEmployeeId)||null;}
function listMySubmissions(){return (current.employeeSubmissions||[]).filter(s=>s.employeeId===activeEmployeeId).slice().reverse();}
function submissionLabel(s){
 if(s.type==='issue')return 'Fault / issue report';
 if(s.type==='attendance_notice')return s.reportKind||'Attendance notice';
 if(s.type==='task_update')return 'Job progress update';
 if(s.type==='task_completion')return 'Task completion';
 return s.type||'Submission';
}
function submissionDetail(s){
 const task=current.tasks.find(t=>t.id===s.taskId);
 const asset=current.assets.find(a=>a.id===s.assetId);
 if(s.type==='issue')return (asset?.name||'No asset linked')+(s.location?' · '+s.location:'')+' · '+(s.severity||'')+' · '+(s.description||'');
 if(s.type==='attendance_notice')return (s.date||'')+(s.actualArrival?' · Time: '+s.actualArrival:'')+' · '+(s.reason||'');
 if(s.type==='task_update')return (task?.title||s.title||'Task')+' · '+(s.requestedStatus||'Update')+' · '+(s.note||'');
 if(s.type==='task_completion')return (task?.title||s.title||'Task')+' · '+(s.note||'Completion requested');
 return s.note||s.description||s.title||'—';
}
function pageStats(myTasks,submissions){
 const outstanding=myTasks.filter(t=>t.status!=='Completed').length;
 const completed=myTasks.length-outstanding;
 const pending=submissions.filter(s=>s.status==='Pending approval').length;
 return '<div class="stats">'+
 '<div class="stat"><small>Assigned jobs</small><strong>'+myTasks.length+'</strong><small>Your current workload</small></div>'+
 '<div class="stat"><small>Outstanding</small><strong>'+outstanding+'</strong><small>Not completed</small></div>'+
 '<div class="stat"><small>Completed</small><strong>'+completed+'</strong><small>Finished jobs</small></div>'+
 '<div class="stat"><small>Awaiting review</small><strong>'+pending+'</strong><small>Your pending submissions</small></div></div>';
}
function taskRows(tasks,submissions){
 return tasks.map(t=>{
  const pendingCompletion=submissions.some(s=>s.type==='task_completion'&&s.taskId===t.id&&s.status==='Pending approval');
  const pendingUpdate=submissions.some(s=>s.type==='task_update'&&s.taskId===t.id&&s.status==='Pending approval');
  const asset=current.assets.find(a=>a.id===t.assetId);
  const updates=Array.isArray(t.employeeUpdates)?t.employeeUpdates:[];
  const latest=updates.length?updates[updates.length-1]:null;
  let actions='';
  if(t.status==='Completed')actions='<span class="pill green">Completed</span>';
  else{
   actions=pendingCompletion?'<span class="pill">Completion awaiting approval</span>':'<button class="btn small primary" onclick="submitTaskCompletion(&quot;'+t.id+'&quot;)">Submit completion</button>';
   actions+=pendingUpdate?'<div style="margin-top:5px"><span class="pill">Update awaiting review</span></div>':'<div style="margin-top:5px"><button class="btn small" onclick="openEmployeeTaskUpdate(&quot;'+t.id+'&quot;)">Send job update</button></div>';
  }
  return '<tr><td><b>'+esc(t.title)+'</b>'+(t.notes?'<div class="muted">'+esc(t.notes)+'</div>':'')+(latest?'<div class="notice" style="margin-top:7px">Latest update: '+esc(latest.note||'')+' · '+esc(new Date(latest.createdAt).toLocaleString())+'</div>':'')+'</td><td>'+esc(asset?.name||'—')+'</td><td>'+esc(t.due||'—')+'</td><td><span class="pill">'+esc(t.status)+'</span></td><td>'+actions+'</td></tr>';
 }).join('');
}
window.employeeSubmissionLabel=submissionLabel;
window.employeeSubmissionDetail=submissionDetail;
window.employeePortalPage=function(){
 const employee=employeeRecord();
 if(!employee||employee.status==='Inactive')return head('Employee profile unavailable','Please use Manager access to unlock the management workspace or contact your manager.');
 const myTasks=current.tasks.filter(t=>t.employee===employee.id);
 const submissions=listMySubmissions();
 if(page==='mytasks'){
  const tasks=myTasks.slice().sort((a,b)=>String(a.due||'9999-12-31').localeCompare(String(b.due||'9999-12-31')));
  const body=tasks.length?'<div class="tablewrap"><table><thead><tr><th>JOB / INSTRUCTIONS</th><th>ASSET</th><th>DUE DATE</th><th>STATUS</th><th>ACTIONS</th></tr></thead><tbody>'+taskRows(tasks,submissions)+'</tbody></table></div>':empty('No jobs assigned','Your manager has not assigned any jobs to this profile yet. You can still report attendance matters or workplace faults from Report / notify.');
  return head('My tasks','See your assigned work, deadlines and instructions. Send progress updates, report blockers and submit completed jobs.')+
   pageStats(myTasks,submissions)+
   '<section class="card"><div class="pagehead" style="margin-bottom:12px"><div><h3 style="margin:0">Assigned jobs</h3><p class="muted">Use Send job update if you are delayed, blocked or need materials or assistance.</p></div><button class="btn primary" onclick="openEmployeeIssueForm()">＋ Report a fault</button></div>'+body+'</section>';
 }
 if(page==='report'){
  return head('Report / notify','Quickly tell management about attendance, absence, workplace faults or anything affecting your work.')+
   '<div class="grid">'+
   '<section class="card"><h3>Attendance and absence</h3><p class="muted">Notify management if you will be late, absent, need leave or must leave early.</p><button class="btn primary" onclick="openEmployeeAttendanceForm()">＋ Send attendance notice</button></section>'+
   '<section class="card"><h3>Fault, damage or safety concern</h3><p class="muted">Report a machine, vehicle, tool, electrical, building or safety problem. No QR code is required.</p><button class="btn primary" onclick="openEmployeeIssueForm()">＋ Report fault / incident</button></section>'+
   '<section class="card"><h3>Job progress or blocker</h3><p class="muted">Open My tasks and select Send job update on the relevant job to report progress, delays, missing materials or assistance required.</p><button class="btn" onclick="go(&quot;mytasks&quot;)">View my assigned jobs</button></section>'+
   '<section class="card"><h3>Submission tracking</h3><p class="muted">Check whether management has reviewed your attendance notices, fault reports and job updates.</p><button class="btn" onclick="go(&quot;mysubmissions&quot;)">View my submissions ('+submissions.length+')</button></section>'+
   '</div><section class="card" style="margin-top:16px"><h3>Important</h3><p class="muted">For emergencies or immediate safety risks, follow your company emergency procedure and notify your supervisor directly. StaffCheck is not an emergency service.</p></section>';
 }
 if(page==='scanassets')return head('Scan an asset','QR scanning is optional. You can report a fault without a QR code from Report / notify.','<button class="btn primary" onclick="scanAssets()">▦ Open camera scanner</button>')+
  '<section class="card"><p class="muted">Scan a registered asset when its QR label is available. You can also report an unlabelled asset, general equipment fault or safety concern without scanning.</p><button class="btn" onclick="go(&quot;report&quot;)">Report without scanning</button></section>';
 if(page==='mysubmissions'){
  const body=submissions.length?'<div class="tablewrap"><table><thead><tr><th>SUBMISSION</th><th>DETAIL</th><th>DATE</th><th>STATUS</th><th>MANAGER RESPONSE</th></tr></thead><tbody>'+submissions.map(s=>'<tr><td>'+esc(submissionLabel(s))+'</td><td>'+esc(submissionDetail(s))+'</td><td>'+esc(new Date(s.createdAt).toLocaleString())+'</td><td><span class="pill '+(s.status==='Approved'?'green':s.status==='Rejected'?'red':'')+'">'+esc(s.status)+'</span></td><td>'+esc(s.managerNote||'Awaiting manager review')+'</td></tr>').join('')+'</tbody></table></div>':empty('No submissions yet','Your attendance notices, fault reports, job updates and completion requests will appear here.');
  return head('My submissions','Track the status and manager response for everything you have reported.')+'<section class="card">'+body+'</section>';
 }
 return head('Employee portal','Your restricted StaffCheck workspace.');
};
window.submitTaskCompletion=function(taskId){
 if(!employeeMode)return toast('Employee profile required.');
 const task=current.tasks.find(t=>t.id===taskId&&t.employee===activeEmployeeId);if(!task)return toast('Task is not assigned to this employee.');
 if(task.status==='Completed')return toast('This task is already complete.');
 if(current.employeeSubmissions.some(s=>s.type==='task_completion'&&s.taskId===taskId&&s.status==='Pending approval'))return toast('A completion request is already awaiting approval.');
 const note=prompt('Add a completion note for your manager (optional):')||'';
 current.employeeSubmissions.push({id:uid(),type:'task_completion',employeeId:activeEmployeeId,taskId:task.id,title:task.title,note,status:'Pending approval',createdAt:new Date().toISOString()});
 save();render();toast('Completion sent to your manager for approval.');
};
window.openEmployeeAttendanceForm=function(){
 if(!employeeMode)return toast('Employee profile required.');
 const date=new Date().toISOString().slice(0,10);
 const body='<form id="employeeAttendanceForm">'+
 '<div class="form-group"><label>NOTICE TYPE</label><select class="field" id="employeeAttendanceKind"><option>Late arrival</option><option>Absence</option><option>Leave request</option><option>Early departure</option></select></div>'+
 '<div class="two"><div class="form-group"><label>DATE</label><input class="field" id="employeeAttendanceDate" type="date" value="'+date+'" required></div><div class="form-group"><label>EXPECTED / ACTUAL TIME (IF APPLICABLE)</label><input class="field" id="employeeAttendanceTime" type="time"></div></div>'+
 '<div class="form-group"><label>REASON / DETAILS</label><textarea class="field" id="employeeAttendanceReason" rows="4" required placeholder="Briefly explain the reason and expected return time if known."></textarea></div>'+
 '<div class="notice">Your notice will be sent to management for review. This does not replace your company normal call-in procedure.</div>'+
 '<div class="modalfoot"><button type="button" class="btn" onclick="closeModal()">Cancel</button><button class="btn primary">Submit notice</button></div></form>';
 modal('Attendance notice',body);
 byId('employeeAttendanceForm').onsubmit=e=>{
  e.preventDefault();const emp=employeeRecord();if(!emp)return;
  const kind=byId('employeeAttendanceKind').value,day=byId('employeeAttendanceDate').value;
  if(current.employeeSubmissions.some(s=>s.type==='attendance_notice'&&s.employeeId===emp.id&&s.date===day&&s.reportKind===kind&&s.status==='Pending approval'))return toast('A notice of this type for that date is already awaiting review.');
  current.employeeSubmissions.push({id:uid(),type:'attendance_notice',employeeId:emp.id,reportKind:kind,date:day,actualArrival:byId('employeeAttendanceTime').value,reason:byId('employeeAttendanceReason').value.trim(),status:'Pending approval',createdAt:new Date().toISOString()});
  save();closeModal();page='mysubmissions';render();toast('Attendance notice sent to management.');
 };
};
window.openEmployeeIssueForm=function(assetId){
 if(!employeeMode)return toast('Employee profile required.');
 const selected=current.assets.find(a=>a.id===assetId);
 const options='<option value="">No asset selected / general workplace issue</option>'+current.assets.map(a=>'<option value="'+a.id+'" '+(selected?.id===a.id?'selected':'')+'>'+esc(a.name)+' · '+esc(a.assetCode||'')+'</option>').join('');
 const body='<form id="employeeIssueForm">'+
 '<div class="form-group"><label>RELATED ASSET (OPTIONAL)</label><select class="field" id="employeeIssueAsset">'+options+'</select><small class="muted">You can report an issue even when equipment has no QR label or is not registered.</small></div>'+
 '<div class="two"><div class="form-group"><label>ISSUE CATEGORY</label><select class="field" id="employeeIssueCategory"><option>Machine / equipment</option><option>Electrical</option><option>Vehicle</option><option>Tools</option><option>Building / facilities</option><option>IT / systems</option><option>Safety hazard / near miss</option><option>Other</option></select></div><div class="form-group"><label>SEVERITY</label><select class="field" id="employeeIssueSeverity"><option>Low</option><option selected>Medium</option><option>High</option><option>Critical</option></select></div></div>'+
 '<div class="form-group"><label>FAULT / ISSUE TITLE</label><input class="field" id="employeeIssueTitle" required placeholder="e.g. Conveyor belt making unusual noise"></div>'+
 '<div class="form-group"><label>LOCATION / AREA</label><input class="field" id="employeeIssueLocation" placeholder="e.g. Production line 2, loading bay, workshop"></div>'+
 '<div class="form-group"><label>DESCRIPTION</label><textarea class="field" id="employeeIssueDescription" rows="4" required placeholder="What happened? Include when it started and whether work is affected."></textarea></div>'+
 '<div class="notice">Critical hazards should also be reported directly to your supervisor immediately.</div>'+
 '<div class="modalfoot"><button type="button" class="btn" onclick="closeModal()">Cancel</button><button class="btn primary">Submit report</button></div></form>';
 modal('Report a fault or incident',body);
 byId('employeeIssueForm').onsubmit=e=>{
  e.preventDefault();const emp=employeeRecord();if(!emp)return;
  const asset=current.assets.find(a=>a.id===byId('employeeIssueAsset').value);
  current.employeeSubmissions.push({id:uid(),type:'issue',employeeId:emp.id,assetId:asset?.id||'',category:byId('employeeIssueCategory').value,title:byId('employeeIssueTitle').value.trim(),location:byId('employeeIssueLocation').value.trim(),severity:byId('employeeIssueSeverity').value,description:byId('employeeIssueDescription').value.trim(),status:'Pending approval',createdAt:new Date().toISOString()});
  save();closeModal();page='mysubmissions';render();toast('Fault / incident report sent to management.');
 };
};
window.openEmployeeTaskUpdate=function(taskId){
 if(!employeeMode)return toast('Employee profile required.');
 const task=current.tasks.find(t=>t.id===taskId&&t.employee===activeEmployeeId);if(!task)return toast('Task is not assigned to this employee.');
 if(task.status==='Completed')return toast('This task is already complete.');
 if(current.employeeSubmissions.some(s=>s.type==='task_update'&&s.taskId===taskId&&s.status==='Pending approval'))return toast('A job update is already awaiting manager review.');
 const body='<form id="employeeTaskUpdateForm">'+
 '<div class="notice" style="margin-bottom:12px"><b>'+esc(task.title)+'</b><br>Current status: '+esc(task.status)+'</div>'+
 '<div class="form-group"><label>UPDATE STATUS</label><select class="field" id="employeeTaskUpdateStatus"><option>In progress</option><option>Blocked</option><option>Not started</option></select></div>'+
 '<div class="form-group"><label>PROGRESS UPDATE / BLOCKER</label><textarea class="field" id="employeeTaskUpdateNote" rows="4" required placeholder="What has been completed? Is anything holding this job up? Do you need materials or assistance?"></textarea></div>'+
 '<div class="notice">Your update will be sent to your manager. The official task status changes after management reviews it.</div>'+
 '<div class="modalfoot"><button type="button" class="btn" onclick="closeModal()">Cancel</button><button class="btn primary">Send job update</button></div></form>';
 modal('Update assigned job',body);
 byId('employeeTaskUpdateForm').onsubmit=e=>{
  e.preventDefault();
  current.employeeSubmissions.push({id:uid(),type:'task_update',employeeId:activeEmployeeId,taskId:task.id,title:task.title,requestedStatus:byId('employeeTaskUpdateStatus').value,note:byId('employeeTaskUpdateNote').value.trim(),status:'Pending approval',createdAt:new Date().toISOString()});
  save();closeModal();page='mysubmissions';render();toast('Job update sent to management.');
 };
};
window.approveEmployeeSubmission=function(id,decision){
 if(employeeMode)return toast('Management approval required.');
 const s=current.employeeSubmissions.find(x=>x.id===id&&x.status==='Pending approval');if(!s)return;
 const note=decision==='Rejected'?(prompt('Reason for rejecting this submission (optional):')||'Not approved'):'Approved by manager';
 if(decision==='Approved'&&s.type==='issue'){
  const emp=current.employees.find(e=>e.id===s.employeeId);
  current.issues.push({id:uid(),assetId:s.assetId||'',title:s.title,severity:s.severity,category:s.category||'Other',location:s.location||'',description:s.description||'',reportedBy:emp?.name||'Employee',status:'Open',approvalStatus:'Approved',createdByEmployeeId:s.employeeId,createdAt:new Date().toISOString()});
 }
 if(decision==='Approved'&&s.type==='attendance_notice'){
  const status=s.reportKind==='Late arrival'?'Late':s.reportKind==='Absence'?'Absent':s.reportKind==='Leave request'?'Leave':'Present';
  current.attendance.push({id:uid(),employee:s.employeeId,date:s.date,clockIn:s.reportKind==='Late arrival'?(s.actualArrival||''):'',clockOut:s.reportKind==='Early departure'?(s.actualArrival||''):'',status,reportKind:s.reportKind,reason:s.reason||'',reportedByEmployee:true,createdAt:new Date().toISOString()});
 }
 if(decision==='Approved'&&s.type==='task_update'){
  const task=current.tasks.find(t=>t.id===s.taskId&&t.employee===s.employeeId);
  if(!task){toast('The assigned task could not be found. Review this update manually.');return;}
  task.status=s.requestedStatus||'In progress';
  task.employeeUpdates=Array.isArray(task.employeeUpdates)?task.employeeUpdates:[];
  task.employeeUpdates.push({employeeId:s.employeeId,status:task.status,note:s.note||'',createdAt:new Date().toISOString(),submissionId:s.id});
 }
 if(decision==='Approved'&&s.type==='task_completion'){
  const task=current.tasks.find(t=>t.id===s.taskId&&t.employee===s.employeeId);
  if(!task){toast('The assigned task could not be found. Review this request manually.');return;}
  task.completedAt=new Date().toISOString();task.status='Completed';task.completionNote=s.note||'';
 }
 s.status=decision;s.managerNote=note;s.reviewedAt=new Date().toISOString();s.reviewedBy=cloudUser?.email||current.name;
 save();render();toast('Submission '+decision.toLowerCase()+'.');
};
window.approvalsPage=function(){
 const pending=current.employeeSubmissions.filter(s=>s.status==='Pending approval').slice().reverse();
 const body=pending.length?'<div class="tablewrap"><table><thead><tr><th>EMPLOYEE</th><th>SUBMISSION</th><th>DETAILS</th><th>SUBMITTED</th><th>ACTIONS</th></tr></thead><tbody>'+pending.map(s=>{
  const emp=current.employees.find(e=>e.id===s.employeeId),task=current.tasks.find(t=>t.id===s.taskId);
  return '<tr><td>'+esc(emp?.name||'Former employee')+'</td><td>'+esc(submissionLabel(s))+'</td><td><b>'+esc(s.title||task?.title||submissionLabel(s))+'</b><div class="muted">'+esc(submissionDetail(s))+'</div></td><td>'+esc(new Date(s.createdAt).toLocaleString())+'</td><td><div class="actions"><button class="btn small primary" onclick="approveEmployeeSubmission(&quot;'+s.id+'&quot;,&quot;Approved&quot;)">Approve</button><button class="btn small danger" onclick="approveEmployeeSubmission(&quot;'+s.id+'&quot;,&quot;Rejected&quot;)">Reject</button></div></td></tr>';
 }).join('')+'</tbody></table></div>':empty('No submissions awaiting approval','Attendance notices, fault reports, job updates and completion requests will appear here.');
 return head('Employee approvals','Review attendance notices, workplace faults, job progress updates and task completion requests.')+
 '<div class="stats">'+stat('Pending approval','Awaiting manager review',pending.length)+stat('Approved','All time',current.employeeSubmissions.filter(s=>s.status==='Approved').length)+stat('Rejected','All time',current.employeeSubmissions.filter(s=>s.status==='Rejected').length)+'</div><section class="card"><h3>Submission queue</h3>'+body+'</section>';
};
})();