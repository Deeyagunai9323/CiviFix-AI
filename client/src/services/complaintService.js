import { KEYS, readList, readStorage, writeStorage, makeId } from './storageService.js';
export const departments = {
  'Pothole': 'Road Maintenance',
  'Garbage': 'Sanitation',
  'Water leakage': 'Water Supply',
  'Streetlight': 'Electrical',
  'Waterlogging': 'Drainage',
  'Infrastructure': 'Road Maintenance',
  'Other': 'General Civic Services'
};
export const categories = Object.keys(departments);
export const priorities = ['Low', 'Medium', 'High', 'Critical'];
export const closed = c => ['Resolved', 'Closed'].includes(c.status);
export const allReports = () => readList(KEYS.complaints);
export const masterReports = () => allReports().filter(c => !c.masterId);
export function visibleReports(user) {
  const all = allReports();
  return user.role === 'citizen' ? all.filter(c => c.citizenId === user.id) : all.filter(c => !c.masterId);
}
export function effectiveReport(c, all = allReports()) {
  const master = all.find(x => x.id === c.masterId);
  return master ? {
    ...master,
    id: c.id,
    masterId: master.id,
    citizenId: c.citizenId,
    description: c.description,
    photo: c.photo,
    createdAt: c.createdAt
  } : c;
}
export function analyzeIssue({
  category,
  description,
  impact = 'Moderate',
  hazard = false,
  locationImpact = 'Normal'
}) {
  const severity = impact === 'Severe' ? 10 : impact === 'Minor' ? 3 : 6;
  const safety = hazard ? 10 : 3;
  const area = locationImpact === 'Sensitive' ? 10 : 6;
  const score = severity * 4 + safety * 3 + area * 2;
  return {
    severity: severity >= 8 ? 'High' : severity >= 5 ? 'Medium' : 'Low',
    score,
    priority: score >= 85 ? 'Critical' : score >= 65 ? 'High' : score >= 40 ? 'Medium' : 'Low',
    department: departments[category] || departments.Other,
    reasons: [`Reported extent: ${impact}`, hazard ? 'Reported public safety hazard' : 'No immediate hazard reported', `Reported location impact: ${locationImpact} (not GIS-verified)`],
    method: 'Rule-based estimate'
  };
}
export function distance(a, b) {
  if (!a || !b || ![a.lat, a.lng, b.lat, b.lng].every(v => typeof v === 'number' && Number.isFinite(v))) return Infinity;
  const rad = Math.PI / 180;
  const h = Math.sin((b.lat - a.lat) * rad / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin((b.lng - a.lng) * rad / 2) ** 2;
  return 6371000 * 2 * Math.asin(Math.sqrt(Math.min(1, h)));
}
export function matches(draft) {
  return masterReports().filter(c => !closed(c) && c.category === draft.category && (distance(c.coords, draft.coords) <= 100 || (!c.coords || !draft.coords) && c.address?.trim().toLowerCase() === draft.address?.trim().toLowerCase() || Boolean(draft.photo && c.photo === draft.photo)));
}
function event(status, actor, note, photo = '') {
  return {
    id: makeId(),
    status,
    actor: actor.role,
    at: new Date().toISOString(),
    note,
    photo
  };
}
const deadlineHours = {
  Critical: 4,
  High: 24,
  Medium: 72,
  Low: 168
};
export const overdue = c => c.status === 'Submitted' && Date.now() > Date.parse(c.deadline);
export function submitComplaint(user, draft, masterId = null) {
  if (user.role !== 'citizen') throw new Error('Only citizens can report issues.');
  if (!categories.includes(draft.category) || !draft.description?.trim() || !draft.address?.trim()) throw new Error('Complete category, description and location.');
  if (!draft.photo) throw new Error('Attach a photograph of the issue.');
  const all = allReports();
  const master = masterId ? matches(draft).find(c => c.id === masterId) : null;
  if (masterId && !master) throw new Error('The matching complaint is no longer available. Please review again.');
  const analysis = analyzeIssue(draft);
  const now = new Date().toISOString();
  let id;
  do {
    id = `CVF-${new Date().getFullYear()}-${makeId().replaceAll('-', '').slice(0, 12).toUpperCase()}`;
  } while (all.some(c => c.id === id));
  const record = {
    ...draft,
    id,
    citizenId: user.id,
    masterId: master?.id || null,
    createdAt: now,
    status: 'Submitted',
    ...analysis,
    baseScore: analysis.score,
    deadline: new Date(Date.now() + deadlineHours[analysis.priority] * 3600000).toISOString(),
    history: [event('Submitted', user, 'Complaint submitted by citizen.')]
  };
  if (master) {
    const count = all.filter(c => c.masterId === master.id).length + 2;
    const score = Math.min(100, Math.max(master.baseScore ?? master.score, analysis.score) + Math.min(10, Math.floor(Math.log2(count) * 2)));
    const priority = score >= 85 ? 'Critical' : score >= 65 ? 'High' : score >= 40 ? 'Medium' : 'Low';
    all[all.findIndex(c => c.id === master.id)] = {
      ...master,
      baseScore: Math.max(master.baseScore ?? master.score, analysis.score),
      score,
      priority: master.overrideReason ? master.priority : priority,
      deadline: new Date(Math.min(Date.parse(master.deadline), Date.now() + deadlineHours[master.overrideReason ? master.priority : priority] * 3600000)).toISOString(),
      history: [...master.history, event(master.status, user, 'An additional citizen report was linked.')]
    };
  }
  writeStorage(KEYS.complaints, [record, ...all]);
  return record;
}
export function updateComplaint(user, id, action, data = {}) {
  const all = allReports();
  const i = all.findIndex(c => c.id === id);
  if (i < 0) throw new Error('Complaint not found.');
  const c = all[i];
  if (c.masterId) throw new Error('Manage the master complaint instead.');
  let next = {
    ...c
  };
  let note = '';
  if (user.role === 'admin' && action === 'assign' && ['Submitted', 'Assigned'].includes(c.status) && (!c.adminId || c.adminId === user.id)) {
    const worker = readList(KEYS.workers).find(w => w.id === data.workerId && w.active);
    if (!worker || worker.department !== c.department) throw new Error('Select an active worker from the assigned department.');
    next = {
      ...next,
      workerId: worker.id,
      workerName: worker.name,
      adminId: user.id,
      status: 'Assigned'
    };
    note = `Assigned to ${worker.name}.`;
  } else if (user.role === 'admin' && action === 'progress' && ['Assigned', 'In progress', 'Returned'].includes(c.status) && c.adminId === user.id) {
    if (!data.note?.trim() || !data.photo) throw new Error('Progress note and photo are required.');
    next.status = 'In progress';
    note = data.note;
  } else if (user.role === 'admin' && action === 'review' && ['Assigned', 'In progress', 'Returned'].includes(c.status) && c.adminId === user.id) {
    if (!data.photo || !data.note?.trim()) throw new Error('Final photo and note are required.');
    next.status = 'Awaiting approval';
    next.afterPhoto = data.photo;
    note = data.note;
  } else if (user.role === 'officer' && action === 'approve' && c.status === 'Awaiting approval') {
    next.status = 'Resolved';
    next.resolvedAt = new Date().toISOString();
    note = 'Officer approved repair evidence.';
  } else if (user.role === 'officer' && action === 'return' && c.status === 'Awaiting approval') {
    if (!data.note?.trim()) throw new Error('Enter a reason.');
    next.status = 'Returned';
    note = data.note;
  } else if (user.role === 'officer' && action === 'priority' && !closed(c)) {
    if (!priorities.includes(data.priority) || !data.note?.trim()) throw new Error('Select priority and enter a reason.');
    next.priority = data.priority;
    next.overrideReason = data.note;
    next.deadline = new Date(Date.parse(c.createdAt) + deadlineHours[data.priority] * 3600000).toISOString();
    note = `Priority changed to ${data.priority}: ${data.note}`;
  } else if (user.role === 'citizen' && action === 'reopen' && c.status === 'Resolved' && all.some(r => (r.id === id || r.masterId === id) && r.citizenId === user.id)) {
    if (!data.note?.trim()) throw new Error('Explain why the issue remains.');
    next.status = 'Returned';
    next.resolvedAt = null;
    note = data.note;
  } else throw new Error('This action is not available for the current complaint status or account.');
  next.history = [...(c.history || []), event(next.status, user, note, data.photo || '')];
  all[i] = next;
  writeStorage(KEYS.complaints, all);
  return next;
}
export function saveWorker(user, name, department) {
  if (user.role !== 'admin' || !name.trim() || !Object.values(departments).includes(department)) throw new Error('Enter worker name and department.');
  const w = {
    id: makeId(),
    name: name.trim(),
    department,
    active: true
  };
  writeStorage(KEYS.workers, [w, ...readList(KEYS.workers)]);
  return w;
}
export function notificationsFor(user) {
  return visibleReports(user).flatMap(r => {
    const c = effectiveReport(r);
    return (c.history || []).map(e => ({
      ...e,
      id: `${r.id}:${e.id}`,
      complaintId: r.id,
      category: r.category
    }));
  }).sort((a, b) => b.at.localeCompare(a.at));
}
export function readNotifications(user) {
  return readStorage(KEYS.notifications, {})[user.id] || [];
}
export function markNotifications(user, ids) {
  const all = readStorage(KEYS.notifications, {});
  writeStorage(KEYS.notifications, {
    ...all,
    [user.id]: [...new Set([...readNotifications(user), ...ids])]
  });
}
export function saveFeedback(user, id, rating, note) {
  const all = allReports();
  const r = all.find(c => c.id === id && c.citizenId === user.id);
  if (user.role !== 'citizen' || !r || effectiveReport(r, all).status !== 'Resolved' || ![1, 2, 3, 4, 5].includes(rating)) throw new Error('Select a rating for a resolved complaint.');
  const feedback = {
    rating,
    note: note.trim().slice(0, 500),
    at: new Date().toISOString()
  };
  writeStorage(KEYS.complaints, all.map(c => c.id === id ? {
    ...c,
    feedback
  } : c));
  return feedback;
}
