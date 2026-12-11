import {STATUSES,TRANSITIONS,createJob,updateJob,transitionJob,isClosed,isOverdue,metrics,filterJobs,exportCsv,demoJobs} from './domain.js';
import {loadJobs,saveJobs,KEY} from './storage.js';
const $ = id => document.getElementById(id);
const money = new Intl.NumberFormat('en-NG',{style:'currency',currency:'NGN',maximumFractionDigits:2});
const formatMoney = n => n===null?'Not set':money.format(n/100);
const node = (tag,text,cls) => {const n=document.createElement(tag); if(text!==undefined)n.textContent=text; if(cls)n.className=cls; return n;};
let jobs=[], editId=null, storageBlocked=false;
function notify(text,error=false){$('notice').hidden=false;$('notice').textContent=text;$('notice').className=error?'error':'';}
try {jobs=loadJobs();} catch {storageBlocked=true;notify('Saved data could not be read. Export is unavailable. Clear local data to start again, or recover the stored data first.',true);}
function commit(next,message){
  if(storageBlocked){notify('Storage is unavailable. Resolve the saved data issue before making changes.',true);return false;}
  try{saveJobs(next);}catch{notify('Unable to save changes. Browser storage may be full or disabled.',true);return false;}
  jobs=next;render();notify(message);return true;
}
for(const [key,value] of Object.entries(STATUSES)){const o=node('option',value);o.value=key;$('status').append(o);}
function render(){
  const m=metrics(jobs);for(const k of ['active','waiting','ready','overdue'])$(k).textContent=m[k];
  const shown=filterJobs(jobs,{query:$('query').value,status:$('status').value,priority:$('priority').value,sort:$('sort').value});
  $('summary').textContent=`${shown.length} of ${jobs.length} jobs · ${formatMoney(m.activeEstimate)} active estimates`;
  $('export').disabled=!jobs.length;$('demo').disabled=!!jobs.length||storageBlocked;$('new').disabled=storageBlocked;
  const list=$('jobs');list.replaceChildren();
  if(!shown.length){const e=node('div',undefined,'empty');e.append(node('strong',jobs.length?'No matching repairs':'Your repair queue is empty'),node('p',jobs.length?'Try changing your search or filters.':'Create your first repair ticket or load fictional demo records to explore the workflow.'));if(!jobs.length&&!storageBlocked){const b=node('button','+ Create a repair','primary');b.addEventListener('click',()=>openEditor());e.append(b);}list.append(e);return;}
  for(const j of shown){const row=node('article',undefined,'job');
    const info=node('div');info.append(node('h3',j.device),node('p',j.fault));const tags=node('div',undefined,'meta');tags.append(node('span',j.priority+' priority','tag '+j.priority));if(j.reference)tags.append(node('span',j.reference,'tag'));info.append(tags);
    const status=node('div');status.append(node('span',STATUSES[j.status],'tag '+j.status));if(isOverdue(j))status.append(node('p','Overdue','danger-text'));
    const cost=node('div');cost.append(node('span',formatMoney(j.estimate),'amount'),node('small',j.due?'Due '+j.due:'No due date'));
    const controls=node('div',undefined,'job-controls');const select=node('select');select.setAttribute('aria-label',`Change status for ${j.device}`);const placeholder=node('option','Change status…');placeholder.value='';select.append(placeholder);
    for(const s of TRANSITIONS[j.status]){const option=node('option',STATUSES[s]);option.value=s;select.append(option);}select.disabled=isClosed(j)||storageBlocked;
    select.addEventListener('change',()=>{if(!select.value)return;try{const next=transitionJob(j,select.value);if(next.status==='cancelled'&&!confirm('Cancel this repair? This closes the ticket.')){select.value='';return;}if(!commit(jobs.map(x=>x.id===j.id?next:x),`Updated ${j.device} to ${STATUSES[next.status]}.`))select.value='';}catch(e){notify(e.message,true);select.value='';}});
    const b=node('button','View details','text-button');b.addEventListener('click',()=>openDetails(j.id));controls.append(select,b);row.append(info,status,cost,controls);list.append(row);
  }
}
const form=$('job-form');
function openEditor(id=null){editId=id;form.reset();$('form-error').hidden=true;$('editor-title').textContent=id?'Edit repair':'New repair';if(id){const j=jobs.find(x=>x.id===id);for(const k of ['device','fault','reference','priority','due'])form.elements[k].value=j[k];form.elements.estimate.value=j.estimate===null?'':(j.estimate/100).toFixed(2);} $('editor').showModal();}
form.addEventListener('submit',e=>{e.preventDefault();try{const input=Object.fromEntries(new FormData(form));const old=jobs.find(j=>j.id===editId);const job=old?updateJob(old,input):createJob(input);if(commit(old?jobs.map(j=>j.id===job.id?job:j):[...jobs,job],old?'Repair details updated.':'Repair created.'))$('editor').close();else throw new Error('Changes could not be saved.');}catch(error){$('form-error').textContent=error.message;$('form-error').hidden=false;}});
function openDetails(id){const j=jobs.find(x=>x.id===id);$('detail-title').textContent=j.device;const content=$('detail-content');content.replaceChildren(node('p',j.fault,'detail-fault'));
  const grid=node('div',undefined,'detail-grid');for(const [k,v] of [['Ticket ID',j.id],['Reference',j.reference||'None'],['Estimate',formatMoney(j.estimate)],['Due date',j.due||'Not set'],['Status',STATUSES[j.status]],['Priority',j.priority]]){const cell=node('div');cell.append(node('small',k),node('strong',v));grid.append(cell);}content.append(grid,node('h2','Status history'));const h=node('ol',undefined,'history');for(const event of [...j.history].reverse()){const li=node('li',STATUSES[event.status]);const t=node('time',new Date(event.at).toLocaleString());t.dateTime=event.at;li.append(t);h.append(li);}content.append(h);if(!isClosed(j)&&!storageBlocked){const b=node('button','Edit repair','primary');b.addEventListener('click',()=>{$('details').close();openEditor(id);});content.append(b);}$('details').showModal();}
$('new').addEventListener('click',()=>openEditor());for(const id of ['close-editor','cancel-editor'])$(id).addEventListener('click',()=>$('editor').close());$('close-details').addEventListener('click',()=>$('details').close());for(const id of ['query','status','priority','sort'])$(id).addEventListener(id==='query'?'input':'change',render);
$('demo').addEventListener('click',()=>{if(!jobs.length)commit(demoJobs(),'Loaded four fictional demonstration repairs.');});
$('export').addEventListener('click',()=>{const url=URL.createObjectURL(new Blob(['\uFEFF',exportCsv(jobs)],{type:'text/csv;charset=utf-8'}));const a=node('a');a.href=url;a.download='repairflow-jobs.csv';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);notify('CSV export generated.');});
$('clear').addEventListener('click',()=>{if(!confirm('Permanently delete all repair records in this browser? Export first if needed.'))return;try{localStorage.removeItem(KEY);storageBlocked=false;jobs=[];render();notify('Local records cleared.');}catch{notify('Unable to clear browser storage.',true);}});
window.addEventListener('storage',e=>{if(e.key!==KEY&&e.key!==null)return;try{jobs=loadJobs();storageBlocked=false;if($('editor').open)$('editor').close();if($('details').open)$('details').close();render();notify('Records updated in another browser tab.');}catch{storageBlocked=true;render();notify('Saved data could not be read.',true);}});
render();
