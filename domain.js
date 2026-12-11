export const STATUSES = {
  received: 'Received', diagnosing: 'Diagnosing', waiting: 'Awaiting parts',
  repairing: 'In repair', testing: 'Quality testing', ready: 'Ready for pickup',
  collected: 'Collected', cancelled: 'Cancelled'
};
export const TRANSITIONS = {
  received: ['diagnosing', 'cancelled'],
  diagnosing: ['waiting', 'repairing', 'cancelled'],
  waiting: ['repairing', 'diagnosing', 'cancelled'],
  repairing: ['waiting', 'testing', 'cancelled'],
  testing: ['repairing', 'ready', 'cancelled'],
  ready: ['repairing', 'collected'], collected: [], cancelled: []
};
export const PRIORITIES = ['normal', 'high', 'urgent'];
export function isClosed(job) { return ['collected', 'cancelled'].includes(job.status); }
export function localDate(now = new Date()) {
  const pad = n => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth()+1)}-${pad(now.getDate())}`;
}
function validDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.valueOf()) && date.toISOString().slice(0,10) === value;
}
export function validateJob(input) {
  const device = String(input.device ?? '').trim();
  const fault = String(input.fault ?? '').trim();
  const reference = String(input.reference ?? '').trim();
  const priority = input.priority ?? 'normal';
  const due = String(input.due ?? '').trim();
  const rawEstimate = String(input.estimate ?? '').trim();
  if (!device || device.length > 80) throw new Error('Device is required (maximum 80 characters).');
  if (!fault || fault.length > 240) throw new Error('Fault description is required (maximum 240 characters).');
  if (reference.length > 50) throw new Error('Reference must be 50 characters or fewer.');
  if (!PRIORITIES.includes(priority)) throw new Error('Choose a valid priority.');
  if (due && !validDate(due)) throw new Error('Enter a valid due date.');
  if (rawEstimate && !/^\d+(\.\d{1,2})?$/.test(rawEstimate)) throw new Error('Estimate must be a non-negative amount with at most two decimal places.');
  const estimate = rawEstimate === '' ? null : Math.round(Number(rawEstimate) * 100);
  if (estimate !== null && (!Number.isSafeInteger(estimate) || estimate > 100000000000)) throw new Error('Estimate is too large.');
  return {device, fault, reference, priority, due, estimate};
}
export function createJob(input, id = globalThis.crypto.randomUUID(), now = new Date().toISOString()) {
  return {...validateJob(input), id, status:'received', createdAt:now, updatedAt:now, history:[{status:'received', at:now}]};
}
export function updateJob(job, input, now = new Date().toISOString()) {
  if (isClosed(job)) throw new Error('Closed jobs cannot be edited.');
  return {...job, ...validateJob(input), updatedAt:now};
}
export function transitionJob(job, status, now = new Date().toISOString()) {
  if (!TRANSITIONS[job.status]?.includes(status)) throw new Error('This workflow transition is not allowed.');
  return {...job, status, updatedAt:now, history:[...job.history,{status,at:now}]};
}
export function isOverdue(job, today = localDate()) {
  return Boolean(job.due && job.due < today && !isClosed(job) && job.status !== 'ready');
}
export function metrics(jobs, today = localDate()) {
  return {active:jobs.filter(j=>!isClosed(j)).length, waiting:jobs.filter(j=>j.status==='waiting').length,
    ready:jobs.filter(j=>j.status==='ready').length, overdue:jobs.filter(j=>isOverdue(j,today)).length,
    collected:jobs.filter(j=>j.status==='collected').length,
    activeEstimate:jobs.filter(j=>!isClosed(j)).reduce((n,j)=>n+(j.estimate ?? 0),0)};
}
export function filterJobs(jobs, {query='', status='all', priority='all', sort='recent'} = {}, today=localDate()) {
  const q = query.trim().toLowerCase();
  const ranks = {urgent:0, high:1, normal:2};
  return jobs.filter(j=>(!q || [j.id,j.device,j.fault,j.reference].some(v=>String(v).toLowerCase().includes(q))) &&
    (status==='all' || (status==='active' ? !isClosed(j) : status==='overdue' ? isOverdue(j,today) : j.status===status)) &&
    (priority==='all' || j.priority===priority)).sort((a,b)=>{
      if(sort==='priority') return ranks[a.priority]-ranks[b.priority] || b.updatedAt.localeCompare(a.updatedAt);
      if(sort==='due') return (a.due || '9999-99-99').localeCompare(b.due || '9999-99-99') || b.updatedAt.localeCompare(a.updatedAt);
      return b.updatedAt.localeCompare(a.updatedAt);
    });
}
export function csvCell(value) {
  let v = String(value ?? '');
  // Prevent spreadsheet formula injection, including leading whitespace.
  if (/^[\s\uFEFF]*[=+\-@]/.test(v) || /^[\t\r\n]/.test(v)) v = "'"+v;
  return '"'+v.replaceAll('"','""')+'"';
}
export function exportCsv(jobs) {
  const rows = [['Job ID','Device','Fault','Reference','Priority','Status','Due date','Estimate NGN','Created','Updated'],
    ...jobs.map(j=>[j.id,j.device,j.fault,j.reference,j.priority,STATUSES[j.status],j.due,j.estimate===null?'':(j.estimate/100).toFixed(2),j.createdAt,j.updatedAt])];
  return rows.map(r=>r.map(csvCell).join(',')).join('\r\n');
}
export function demoJobs(today = new Date()) {
  const day = n => {const d=new Date(today); d.setDate(d.getDate()+n); return localDate(d);};
  const time = today.toISOString();
  const make = (id, input, path) => path.reduce((j,s)=>transitionJob(j,s,time),createJob(input,id,time));
  return [
    make('RF-DEMO-001',{device:'iPhone 15 Pro Max',fault:'Intermittent network / no service',reference:'Demo A',priority:'urgent',due:day(-1),estimate:'65000'},['diagnosing']),
    make('RF-DEMO-002',{device:'iPhone 12 Pro',fault:'Damaged display',reference:'Demo B',priority:'high',due:day(2),estimate:'45000'},['diagnosing','waiting']),
    make('RF-DEMO-003',{device:'HP EliteBook',fault:'Boot failure',reference:'Demo C',priority:'normal',due:day(3),estimate:'18000'},['diagnosing','repairing','testing']),
    make('RF-DEMO-004',{device:'iPad Air',fault:'Battery drains rapidly',reference:'Demo D',priority:'normal',due:day(0),estimate:'35000'},['diagnosing','repairing','testing','ready'])
  ];
}
