// Mock data only — replaced by real API calls in later phases.
export const currentUser = { id: 1, name: 'Alex Morgan', email: 'alex@example.com', role: 'USER' };

export const printer = {
  queue: 'Ink_Tank_310',
  model: 'HP Ink Tank 319',
  online: true,
  status: 'Idle',
  colour: true,
};

export const jobs = [
  { id: 'JOB-1042', file: 'Q3-report.pdf', pages: 12, copies: 2, colour: true, sides: 'single', status: 'Completed', created: '2026-12-13 09:14' },
  { id: 'JOB-1043', file: 'invoice.pdf', pages: 1, copies: 1, colour: false, sides: 'single', status: 'Printing', created: '2026-12-14 08:02' },
  { id: 'JOB-1044', file: 'boarding-pass.pdf', pages: 2, copies: 1, colour: false, sides: 'single', status: 'Queued', created: '2026-12-14 08:20' },
  { id: 'JOB-1045', file: 'contract.pdf', pages: 8, copies: 1, colour: false, sides: 'single', status: 'Cancelled', created: '2026-12-12 17:45' },
];

export const users = [
  { id: 1, name: 'Alex Morgan', email: 'alex@example.com', role: 'USER', active: true, jobs: 4 },
  { id: 2, name: 'Sam Lee', email: 'sam@example.com', role: 'ADMIN', active: true, jobs: 11 },
  { id: 3, name: 'Priya Shah', email: 'priya@example.com', role: 'USER', active: false, jobs: 2 },
];
