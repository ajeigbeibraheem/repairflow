export const KEY = 'repairflow:v1';
export function loadJobs(storage = localStorage) {
  const raw = storage.getItem(KEY);
  if (raw === null) return [];
  const parsed = JSON.parse(raw);
  if (parsed.version !== 1 || !Array.isArray(parsed.jobs)) throw new Error('Unsupported storage format.');
  return parsed.jobs;
}
export function saveJobs(jobs, storage = localStorage) {
  storage.setItem(KEY, JSON.stringify({version:1,jobs}));
}
