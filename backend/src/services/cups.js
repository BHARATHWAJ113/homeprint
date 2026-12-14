const { execFile } = require('child_process');
const { promisify } = require('util');
const { filePath } = require('./pdf');

const execFileAsync = promisify(execFile);

// Fixed absolute paths only. No user input ever selects an executable.
const LP = '/usr/bin/lp';
const LPSTAT = '/usr/bin/lpstat';
const CANCEL = '/usr/bin/cancel';

const QUEUE = process.env.CUPS_QUEUE || 'Ink_Tank_310';
const QUEUE_RE = /^[A-Za-z0-9_-]{1,64}$/;
const JOB_RE = /^[A-Za-z0-9_-]{1,64}-\d{1,9}$/;
if (!QUEUE_RE.test(QUEUE)) throw new Error('CUPS_QUEUE has invalid characters');

// Mock mode is for local development only (no CUPS on Windows). Off by default.
const MOCK = process.env.CUPS_MOCK === '1';
const mockActive = new Set();
// Seeded from the clock so IDs stay unique across restarts (the DB stores them).
let mockSeq = Date.now() % 1000000;

function mockRun(bin, args) {
  console.log('[cups-mock]', bin, args.join(' '));
  if (bin === LP) {
    mockSeq += 1;
    const id = `${QUEUE}-${mockSeq}`;
    mockActive.add(id);
    return `request id is ${id} (1 file(s))\n`;
  }
  if (bin === LPSTAT && args[0] === '-o') return [...mockActive].map((id) => `${id}  mock 1024 now`).join('\n');
  if (bin === LPSTAT && args[0] === '-p') return `printer ${QUEUE} is idle.  enabled since mock\n`;
  if (bin === CANCEL) {
    if (!mockActive.delete(args[0])) throw new Error('cancel: job not found');
    return '';
  }
  throw new Error('Unknown command');
}

// Every call uses execFile with an argument array. Nothing is passed through a shell.
async function run(bin, args) {
  if (MOCK) return mockRun(bin, args);
  const { stdout } = await execFileAsync(bin, args, { timeout: 15000, maxBuffer: 256 * 1024 });
  return stdout;
}

// Submits a stored PDF. Single-sided only. Returns the CUPS job id, e.g. "Ink_Tank_310-42".
async function submitJob({ storedName, title, copies, colour }) {
  if (!Number.isInteger(copies) || copies < 1 || copies > 20) throw new Error('Invalid copies');
  const args = [
    '-d', QUEUE,
    '-n', String(copies),
    '-o', colour ? 'ColorModel=RGB' : 'ColorModel=Gray',
    '-o', 'sides=one-sided',
    '-t', String(title).slice(0, 80),
    '--', filePath(storedName),
  ];
  const out = await run(LP, args);
  const m = /request id is (\S+)/.exec(out);
  if (!m || !JOB_RE.test(m[1])) throw new Error('Unexpected lp output');
  return m[1];
}

// Set of CUPS job ids currently queued or printing on this queue.
async function activeJobIds() {
  const out = await run(LPSTAT, ['-o', QUEUE]);
  const ids = out.split('\n').map((line) => line.trim().split(/\s+/)[0]).filter((id) => JOB_RE.test(id));
  return new Set(ids);
}

// Returns a summary only; raw CUPS output is never sent to clients.
async function printerStatus() {
  try {
    const out = await run(LPSTAT, ['-p', QUEUE]);
    const online = /is (idle|now printing)/.test(out) && !/disabled/.test(out);
    const status = !online ? 'Offline' : /now printing/.test(out) ? 'Printing' : 'Idle';
    return { queue: QUEUE, online, status };
  } catch {
    return { queue: QUEUE, online: false, status: 'Unavailable' };
  }
}

async function cancelJob(cupsJobId) {
  if (!JOB_RE.test(cupsJobId)) throw new Error('Invalid job id');
  await run(CANCEL, [cupsJobId]);
}

module.exports = { submitJob, activeJobIds, printerStatus, cancelJob, QUEUE, MOCK };
