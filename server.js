const express = require('express');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

const AGENTS_FILE = path.join(__dirname, 'data', 'agents.json');
const WAITLIST_FILE = path.join(__dirname, 'data', 'waitlist.json');
const HISTORY_FILE = path.join(__dirname, 'data', 'history.json');

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// ---------- helpers ----------
function readJSON(file, fallback) {
  try {
    return JSON.parse(fs.readFileSync(file, 'utf-8'));
  } catch (err) {
    return fallback;
  }
}
function writeJSON(file, data) {
  fs.writeFileSync(file, JSON.stringify(data, null, 2));
}
function appendHistory(entry) {
  const history = readJSON(HISTORY_FILE, []);
  history.unshift({ ...entry, at: new Date().toISOString() });
  writeJSON(HISTORY_FILE, history.slice(0, 200));
}
function isValidEmail(email) {
  return typeof email === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

// ---------- agents ----------
app.get('/api/agents', (req, res) => {
  const agents = readJSON(AGENTS_FILE, []);
  res.json({ agents });
});

app.post('/api/agents/:id/approve', (req, res) => {
  const agents = readJSON(AGENTS_FILE, []);
  const agent = agents.find(a => a.id === req.params.id);
  if (!agent) return res.status(404).json({ error: 'Agent not found' });
  if (agent.status !== 'needs_approval') {
    return res.status(400).json({ error: 'Agent has nothing pending approval' });
  }
  agent.status = 'done';
  agent.detail = 'approved and sent';
  writeJSON(AGENTS_FILE, agents);
  appendHistory({ agentId: agent.id, action: 'approved', task: agent.task });
  res.json({ agent });
});

app.post('/api/agents/:id/pause', (req, res) => {
  const agents = readJSON(AGENTS_FILE, []);
  const agent = agents.find(a => a.id === req.params.id);
  if (!agent) return res.status(404).json({ error: 'Agent not found' });
  const wasPaused = agent.status === 'paused';
  agent.status = wasPaused ? 'queued' : 'paused';
  agent.detail = wasPaused ? 'resumed, back in queue' : 'paused by operator';
  writeJSON(AGENTS_FILE, agents);
  appendHistory({ agentId: agent.id, action: wasPaused ? 'resumed' : 'paused', task: agent.task });
  res.json({ agent });
});

// ---------- history ----------
app.get('/api/history', (req, res) => {
  res.json({ history: readJSON(HISTORY_FILE, []) });
});

// ---------- waitlist ----------
app.post('/api/waitlist', (req, res) => {
  const { email, plan } = req.body || {};
  if (!isValidEmail(email)) {
    return res.status(400).json({ error: 'A valid email is required' });
  }
  const waitlist = readJSON(WAITLIST_FILE, []);
  if (waitlist.some(w => w.email.toLowerCase() === email.toLowerCase())) {
    return res.status(200).json({ message: 'Already on the waitlist', count: waitlist.length });
  }
  waitlist.push({ email, plan: plan || 'team', joinedAt: new Date().toISOString() });
  writeJSON(WAITLIST_FILE, waitlist);
  res.status(201).json({ message: 'Added to waitlist', count: waitlist.length });
});

app.get('/api/waitlist/count', (req, res) => {
  const waitlist = readJSON(WAITLIST_FILE, []);
  res.json({ count: waitlist.length });
});

app.listen(PORT, () => {
  console.log(`QueryDot server running at http://localhost:${PORT}`);
});
