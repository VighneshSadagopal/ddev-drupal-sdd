// #ddev-generated
// drupal-sdd web UI: connect Claude Code and Jira, set up the project and run
// tickets, from the browser. Runs inside the DDEV web container (no npm deps).
'use strict';

const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { execFile, spawn } = require('node:child_process');

const PORT = Number(process.env.SDD_UI_PORT || 3456);
const ROOT = '/var/www/html';
const CONFIG_DIR = process.env.CLAUDE_CONFIG_DIR || path.join(process.env.HOME || '/tmp', '.claude');
const SECRETS = path.join(CONFIG_DIR, 'sdd.env');
const TOKEN_FILE = path.join(CONFIG_DIR, 'sdd-ui-token');
const SDD = path.join(ROOT, '.ddev/commands/web/sdd');
const RUNS = path.join(ROOT, '_bmad-output/sdd-runs');
const MCP_URL = 'https://mcp.atlassian.com/v2/mcp';
const PAGE = fs.readFileSync(path.join(__dirname, 'index.html'), 'utf8');

// ---------------------------------------------------------------- auth token
function uiToken() {
  try {
    const t = fs.readFileSync(TOKEN_FILE, 'utf8').trim();
    if (t.length >= 32) return t;
  } catch { /* create below */ }
  const t = crypto.randomBytes(24).toString('hex');
  fs.mkdirSync(CONFIG_DIR, { recursive: true });
  fs.writeFileSync(TOKEN_FILE, t + '\n', { mode: 0o600 });
  return t;
}
const TOKEN = uiToken();

function same(a, b) {
  const x = Buffer.from(String(a || '')), y = Buffer.from(String(b || ''));
  return x.length === y.length && crypto.timingSafeEqual(x, y);
}
function cookieToken(req) {
  const m = /(?:^|;\s*)sdd_ui=([a-f0-9]+)/.exec(req.headers.cookie || '');
  return m ? m[1] : '';
}

// ---------------------------------------------------------------- secrets
function readSecrets() {
  const out = {};
  try {
    for (const line of fs.readFileSync(SECRETS, 'utf8').split('\n')) {
      const m = /^([A-Z_]+)=(.*)$/.exec(line.trim());
      if (m) out[m[1]] = m[2];
    }
  } catch { /* none yet */ }
  return out;
}
function writeSecrets(obj) {
  const body = Object.entries(obj).filter(([, v]) => v).map(([k, v]) => `${k}=${v}`).join('\n') + '\n';
  fs.writeFileSync(SECRETS, body, { mode: 0o600 });
  fs.chmodSync(SECRETS, 0o600);
}
function childEnv() {
  return { ...process.env, ...readSecrets(), CLAUDE_CONFIG_DIR: CONFIG_DIR };
}

// ---------------------------------------------------------------- helpers
function run(cmd, args, opts = {}) {
  return new Promise((resolve) => {
    execFile(cmd, args, { cwd: ROOT, env: childEnv(), timeout: opts.timeout || 60000, maxBuffer: 4 << 20 },
      (err, stdout, stderr) => resolve({
        ok: !err, code: err ? (err.code ?? 1) : 0,
        out: stripAnsi(String(stdout) + String(stderr)).trim(),
      }));
  });
}
const stripAnsi = (s) => s.replace(/\x1b\[[0-9;]*m/g, '');
const exists = (p) => { try { fs.accessSync(path.join(ROOT, p)); return true; } catch { return false; } };

const RE = {
  site: /^[a-z0-9][a-z0-9-]*\.atlassian\.net$/,
  key: /^[A-Z][A-Z0-9]{1,9}$/,
  ticket: /^[A-Z][A-Z0-9]{1,9}-[0-9]{1,6}$/,
  email: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
  secret: /^[A-Za-z0-9._=+/-]{20,400}$/,
  name: /^[^\n\r"`$\\]{1,80}$/,
};

function json(res, status, data) {
  res.writeHead(status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(data));
}
function readBody(req) {
  return new Promise((resolve, reject) => {
    let size = 0; const chunks = [];
    req.on('data', (c) => { size += c.length; if (size > 64 * 1024) { reject(new Error('too large')); req.destroy(); } else chunks.push(c); });
    req.on('end', () => { try { resolve(JSON.parse(Buffer.concat(chunks).toString() || '{}')); } catch { reject(new Error('bad json')); } });
  });
}

// ---------------------------------------------------------------- status
async function status() {
  const s = readSecrets();
  const [claudeV, specifyV, bmad, mcpGet, mcpList] = await Promise.all([
    run('claude', ['--version'], { timeout: 15000 }),
    run('specify', ['version'], { timeout: 15000 }),
    run('npm', ['ls', '-g', 'bmad-method', '--depth=0'], { timeout: 15000 }),
    run('claude', ['mcp', 'get', 'atlassian'], { timeout: 20000 }),
    run('claude', ['mcp', 'list'], { timeout: 45000 }),
  ]);
  const signedIn = Boolean(s.CLAUDE_CODE_OAUTH_TOKEN || s.ANTHROPIC_API_KEY || process.env.CLAUDE_CODE_OAUTH_TOKEN ||
    process.env.ANTHROPIC_API_KEY || fs.existsSync(path.join(CONFIG_DIR, '.credentials.json')));
  const mcpLine = mcpList.out.split('\n').find((l) => /^atlassian\b/.test(l)) || '';
  return {
    tools: {
      claude: claudeV.ok ? claudeV.out.split('\n')[0] : 'missing',
      specify: (/(\d+\.\d+\.\d+\S*)/.exec(specifyV.out) || [, specifyV.ok ? 'installed' : 'missing'])[1],
      bmad: (/bmad-method@(\S+)/.exec(bmad.out) || [, 'missing'])[1],
    },
    claude: {
      connected: signedIn,
      via: s.CLAUDE_CODE_OAUTH_TOKEN ? 'Claude subscription token' : s.ANTHROPIC_API_KEY ? 'Anthropic API key'
        : fs.existsSync(path.join(CONFIG_DIR, '.credentials.json')) ? 'Signed in with ddev claude' : null,
    },
    jira: {
      configured: mcpGet.ok,
      connected: /connected/i.test(mcpLine) && !/failed|needs auth/i.test(mcpLine),
      detail: mcpLine.replace(/^atlassian:\s*/, '') || null,
      site: s.SDD_JIRA_SITE || null,
      email: s.ATLASSIAN_EMAIL || null,
    },
    project: {
      name: path.basename(process.env.DDEV_SITENAME || ROOT),
      url: process.env.DDEV_PRIMARY_URL || null,
      initialised: exists('AGENTS.md') && exists('.specify') && exists('_bmad'),
      files: Object.fromEntries(['AGENTS.md', '.specify/memory/constitution.md', 'docs/drupal-standards.md',
        '_bmad/custom/bmad-agent-dev.toml', '.claude/commands/implement-spec.md', 'phpstan.neon', 'phpcs.xml.dist']
        .map((f) => [f, exists(f)])),
      composer: exists('composer.json'),
    },
  };
}

// ---------------------------------------------------------------- actions
async function connectClaude(b) {
  const kind = b.kind === 'apikey' ? 'ANTHROPIC_API_KEY' : 'CLAUDE_CODE_OAUTH_TOKEN';
  if (!RE.secret.test(String(b.token || ''))) return { ok: false, out: 'That doesn\'t look like a valid token.' };
  const s = readSecrets();
  delete s.ANTHROPIC_API_KEY; delete s.CLAUDE_CODE_OAUTH_TOKEN;
  s[kind] = b.token;
  writeSecrets(s);
  const test = await run('claude', ['-p', 'Reply with the single word OK.', '--max-turns', '1'], { timeout: 90000 });
  return { ok: test.ok && /\bOK\b/.test(test.out), out: test.ok ? 'Claude Code answered: ' + test.out.slice(0, 200) : test.out.slice(0, 800) };
}

async function disconnectClaude() {
  const s = readSecrets();
  delete s.ANTHROPIC_API_KEY; delete s.CLAUDE_CODE_OAUTH_TOKEN;
  writeSecrets(s);
  return { ok: true, out: 'Saved Claude token removed. (A login from "ddev claude" is kept.)' };
}

async function connectJira(b) {
  const site = String(b.site || '').trim().replace(/^https?:\/\//, '').replace(/\/.*$/, '').toLowerCase();
  const email = String(b.email || '').trim();
  const token = String(b.token || '').trim();
  if (!RE.site.test(site)) return { ok: false, out: 'Site should look like yourteam.atlassian.net' };
  if (!RE.email.test(email)) return { ok: false, out: 'Enter the email of your Atlassian account.' };
  if (!RE.secret.test(token)) return { ok: false, out: 'Paste an Atlassian API token (id.atlassian.com → Security → API tokens).' };
  await run('claude', ['mcp', 'remove', 'atlassian', '-s', 'user']);
  const b64 = Buffer.from(`${email}:${token}`).toString('base64');
  const add = await run('claude', ['mcp', 'add', '--transport', 'http', '--scope', 'user', 'atlassian', MCP_URL,
    '--header', `Authorization: Basic ${b64}`]);
  if (!add.ok) return add;
  const s = readSecrets();
  s.SDD_JIRA_SITE = site; s.ATLASSIAN_EMAIL = email;
  writeSecrets(s);
  const list = await run('claude', ['mcp', 'list'], { timeout: 45000 });
  const line = list.out.split('\n').find((l) => /^atlassian\b/.test(l)) || '';
  return { ok: /connected/i.test(line) && !/failed|needs auth/i.test(line), out: line || list.out.slice(0, 500) };
}

async function disconnectJira() {
  const r = await run('claude', ['mcp', 'remove', 'atlassian', '-s', 'user']);
  return { ok: true, out: r.ok ? 'Atlassian MCP removed.' : 'Atlassian MCP was not configured.' };
}

async function initProject(b) {
  const site = String(b.site || '').trim().replace(/^https?:\/\//, '').replace(/\/.*$/, '').toLowerCase();
  const key = String(b.key || '').trim().toUpperCase();
  const name = String(b.name || '').trim();
  if (!RE.site.test(site)) return { ok: false, out: 'Jira site should look like yourteam.atlassian.net' };
  if (!RE.key.test(key)) return { ok: false, out: 'Jira project key: 2–10 capital letters/digits, e.g. KAN' };
  if (name && !RE.name.test(name)) return { ok: false, out: 'Site name has characters that aren\'t allowed.' };
  const args = [SDD, 'init', '--jira-site', site, '--jira-project', key];
  if (name) args.push('--name', name);
  if (b.gates) args.push('--with-gates');
  return run('bash', args, { timeout: 15 * 60000 });
}

// Runs: one background job per ticket, log + meta in _bmad-output/sdd-runs.
const jobs = new Map();
function startRun(b) {
  const ticket = String(b.ticket || '').trim().toUpperCase();
  if (!RE.ticket.test(ticket)) return { ok: false, out: 'Ticket key should look like KAN-12' };
  if (!exists('.claude/commands/implement-spec.md')) return { ok: false, out: 'Set up the project first.' };
  for (const j of jobs.values()) if (j.state === 'running') return { ok: false, out: `${j.ticket} is still running.` };
  fs.mkdirSync(RUNS, { recursive: true });
  const id = `${ticket}-${new Date().toISOString().replace(/[-:.]/g, '').slice(0, 15)}`;
  const log = path.join(RUNS, `${id}.log`);
  const args = [SDD, 'run', ticket]; if (b.planOnly) args.push('--plan-only');
  const child = spawn('bash', args, { cwd: ROOT, env: { ...childEnv(), SDD_LOG: log }, stdio: 'ignore', detached: true });
  const job = { id, ticket, planOnly: Boolean(b.planOnly), started: new Date().toISOString(), state: 'running', exit: null, log };
  jobs.set(id, job);
  child.on('exit', (code) => { job.state = code === 0 ? 'finished' : 'failed'; job.exit = code; job.ended = new Date().toISOString(); });
  child.unref();
  return { ok: true, out: `Started ${ticket}`, id };
}
function listRuns() {
  const out = [...jobs.values()].map(({ log, ...j }) => j);
  try {
    for (const f of fs.readdirSync(RUNS).filter((f) => f.endsWith('.log'))) {
      const id = f.replace(/\.log$/, '');
      if (!jobs.has(id)) out.push({ id, ticket: id.replace(/-\d{8}T\d{6}$/, ''), state: 'past', started: fs.statSync(path.join(RUNS, f)).mtime.toISOString() });
    }
  } catch { /* no runs yet */ }
  return out.sort((a, b) => String(b.started).localeCompare(String(a.started))).slice(0, 25);
}
function runLog(id) {
  if (!/^[A-Z][A-Z0-9]*-\d+-\d{8}T\d{6}$/.test(id)) return null;
  try { return stripAnsi(fs.readFileSync(path.join(RUNS, `${id}.log`), 'utf8')).slice(-200000); } catch { return null; }
}

// ---------------------------------------------------------------- server
const routes = {
  'GET /api/status': () => status(),
  'GET /api/runs': () => ({ runs: listRuns() }),
  'POST /api/claude': (b) => connectClaude(b),
  'POST /api/claude/disconnect': () => disconnectClaude(),
  'POST /api/jira': (b) => connectJira(b),
  'POST /api/jira/disconnect': () => disconnectJira(),
  'POST /api/init': (b) => initProject(b),
  'POST /api/run': (b) => startRun(b),
};

http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'no-referrer');

  if (req.method === 'GET' && url.pathname === '/') {
    const q = url.searchParams.get('token');
    if (q && same(q, TOKEN)) {
      res.writeHead(302, { 'Set-Cookie': `sdd_ui=${TOKEN}; HttpOnly; Secure; SameSite=Strict; Path=/`, Location: '/' });
      return res.end();
    }
    if (!same(cookieToken(req), TOKEN)) {
      res.writeHead(401, { 'Content-Type': 'text/plain' });
      return res.end('Open the link printed by: ddev sdd ui\n');
    }
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store',
      'Content-Security-Policy': "default-src 'self'; style-src 'self' 'unsafe-inline'; script-src 'self' 'unsafe-inline'; img-src 'self' data:" });
    return res.end(PAGE);
  }

  if (!url.pathname.startsWith('/api/')) { res.writeHead(404); return res.end(); }
  if (!same(cookieToken(req), TOKEN)) return json(res, 401, { ok: false, out: 'Not authorised. Open the link from: ddev sdd ui' });
  if (req.method === 'POST' && req.headers['x-sdd'] !== '1') return json(res, 403, { ok: false, out: 'Missing X-SDD header.' });

  const logMatch = /^\/api\/runs\/([A-Za-z0-9-]+)\/log$/.exec(url.pathname);
  if (req.method === 'GET' && logMatch) {
    const text = runLog(logMatch[1]);
    return text === null ? json(res, 404, { ok: false }) : json(res, 200, { ok: true, log: text });
  }
  const handler = routes[`${req.method} ${url.pathname}`];
  if (!handler) return json(res, 404, { ok: false, out: 'Not found' });
  try {
    const body = req.method === 'POST' ? await readBody(req) : {};
    json(res, 200, await handler(body));
  } catch (e) {
    json(res, 500, { ok: false, out: String(e.message || e) });
  }
}).listen(PORT, '0.0.0.0', () => console.log(`drupal-sdd UI listening on :${PORT}`));
