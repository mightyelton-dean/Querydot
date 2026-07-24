const STATUS_LABEL = {
  running: 'running',
  needs_approval: 'needs approval',
  done: 'done',
  queued: 'queued',
  paused: 'paused'
};

let selectedPlan = 'team';

function timeAgo(iso) {
  const diffMs = Date.now() - new Date(iso).getTime();
  const mins = Math.max(0, Math.round(diffMs / 60000));
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.round(mins / 60);
  return `${hrs}h ago`;
}

function renderAgentRow(agent) {
  const row = document.createElement('div');
  row.className = 'agent-row';

  const dot = document.createElement('span');
  dot.className = `status-dot ${agent.status}`;

  const info = document.createElement('span');
  const name = document.createElement('span');
  name.className = 'agent-name';
  name.textContent = agent.name;
  const task = document.createElement('span');
  task.className = 'agent-task';
  task.textContent = `${agent.task} · ${agent.detail}`;
  info.appendChild(name);
  info.appendChild(task);

  const meta = document.createElement('span');
  meta.className = 'agent-meta' + (agent.status === 'needs_approval' ? ' needs-approval' : '');

  const label = document.createElement('span');
  label.textContent = agent.status === 'needs_approval' ? 'needs approval' : `${STATUS_LABEL[agent.status]} · ${timeAgo(agent.startedAt)}`;
  meta.appendChild(label);

  if (agent.status === 'needs_approval') {
    const approveBtn = document.createElement('button');
    approveBtn.className = 'mini-btn approve';
    approveBtn.textContent = 'approve';
    approveBtn.addEventListener('click', () => handleAction(agent.id, 'approve'));
    meta.appendChild(approveBtn);
  }
  if (agent.status === 'running' || agent.status === 'queued' || agent.status === 'paused') {
    const pauseBtn = document.createElement('button');
    pauseBtn.className = 'mini-btn';
    pauseBtn.textContent = agent.status === 'paused' ? 'resume' : 'pause';
    pauseBtn.addEventListener('click', () => handleAction(agent.id, 'pause'));
    meta.appendChild(pauseBtn);
  }

  row.appendChild(dot);
  row.appendChild(info);
  row.appendChild(meta);
  return row;
}

async function loadAgents() {
  const res = await fetch('/api/agents');
  const { agents } = await res.json();
  const body = document.getElementById('roster-body');
  body.innerHTML = '';
  agents.forEach(a => body.appendChild(renderAgentRow(a)));

  const running = agents.filter(a => a.status === 'running').length;
  const needsApproval = agents.filter(a => a.status === 'needs_approval').length;
  document.getElementById('eyebrow-count').textContent =
    `${agents.length} agents active across your workspace right now`;
  document.getElementById('roster-foot').innerHTML =
    `<span>${agents.length} agents · ${running} running · ${needsApproval} waiting on you</span><span>updated just now</span>`;
}

async function handleAction(id, action) {
  await fetch(`/api/agents/${id}/${action}`, { method: 'POST' });
  await loadAgents();
  await loadHistory();
}

async function loadHistory() {
  const res = await fetch('/api/history');
  const { history } = await res.json();
  const strip = document.getElementById('history-strip');
  if (!history.length) {
    strip.innerHTML = '<div class="log-empty">No actions yet — approve or pause an agent above to see it logged here.</div>';
    return;
  }
  strip.innerHTML = '';
  history.slice(0, 12).forEach(entry => {
    const line = document.createElement('div');
    line.className = 'line';
    const time = new Date(entry.at).toLocaleTimeString();
    line.innerHTML = `<span class="t">${time}</span><span class="who">${entry.agentId}</span> <span class="msg">${entry.action} — ${entry.task}</span>`;
    strip.appendChild(line);
  });
}

function wireWaitlistForm() {
  const form = document.getElementById('waitlist-form');
  const note = document.getElementById('waitlist-note');
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = document.getElementById('waitlist-email').value.trim();
    note.textContent = 'Joining…';
    note.className = 'form-note';
    try {
      const res = await fetch('/api/waitlist', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, plan: selectedPlan })
      });
      const data = await res.json();
      if (!res.ok) {
        note.textContent = data.error || 'Something went wrong.';
        note.className = 'form-note err';
        return;
      }
      note.textContent = `You're on the list (#${data.count}). We'll email ${email} when access opens.`;
      note.className = 'form-note ok';
      form.reset();
    } catch (err) {
      note.textContent = 'Could not reach the server. Try again.';
      note.className = 'form-note err';
    }
  });
}

function wirePlanButtons() {
  document.querySelectorAll('.plan-select').forEach(btn => {
    btn.addEventListener('click', () => {
      selectedPlan = btn.dataset.plan;
      document.getElementById('waitlist-form').scrollIntoView({ behavior: 'smooth', block: 'center' });
      document.getElementById('waitlist-email').focus();
    });
  });
}

loadAgents();
loadHistory();
wireWaitlistForm();
wirePlanButtons();
setInterval(loadAgents, 15000);
