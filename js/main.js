
// ============================================================
// TAB SYSTEM
// ============================================================
function switchTab(id) {
  document.querySelectorAll('.tab').forEach(t => t.classList.toggle('active', t.dataset.tab === id));
  document.querySelectorAll('.content').forEach(c => c.classList.toggle('active', c.id === 'tab-' + id));
}

// ============================================================
// W9 — FAULT TOLERANCE
// ============================================================
const FT = { nodes: [], paxosRunning: false };

function initNodes() {
  FT.nodes = Array.from({length:5}, (_,i) => ({id:'S'+(i+1), alive:true}));
  renderNodes();
  updateFTStats();
}

function renderNodes() {
  const g = document.getElementById('node-grid');
  g.innerHTML = FT.nodes.map((n,i) =>
    `<div class="proc-node ${n.alive?'alive':'failed'}" onclick="toggleNode(${i})" title="Click to toggle">
      <div class="pid">${n.alive?'🟢':'💀'}</div>
      <div>${n.id}</div>
    </div>`
  ).join('');
}

function toggleNode(i) {
  FT.nodes[i].alive = !FT.nodes[i].alive;
  renderNodes();
  updateFTStats();
}

function updateFTStats() {
  const alive = FT.nodes.filter(n=>n.alive).length;
  const failed = FT.nodes.length - alive;
  const k = parseInt(document.getElementById('k-select').value);
  const needed = k + 1;
  const ok = alive >= needed;
  document.getElementById('ft-alive').textContent = alive;
  document.getElementById('ft-failed').textContent = failed;
  const s = document.getElementById('ft-status');
  s.textContent = ok ? 'TOLERANT' : 'FAILED';
  s.style.color = ok ? 'var(--green)' : 'var(--red)';
}

function resetNodes() { initNodes(); clearLog('paxos-log'); }

function ftLog(msg, type='info') {
  const el = document.getElementById('paxos-log');
  const now = new Date();
  const ts = now.toLocaleTimeString('en-US',{hour12:false,hour:'2-digit',minute:'2-digit',second:'2-digit'});
  el.innerHTML += `<div><span class="ts">${ts}</span><span class="${type}">${msg}</span></div>`;
  el.scrollTop = el.scrollHeight;
}

async function runPaxos() {
  if (FT.paxosRunning) return;
  FT.paxosRunning = true;
  clearLog('paxos-log');
  const phases = ['phase-prepare','phase-promise','phase-accept','phase-learn'];
  const msgs = [
    ['info','Leader S1 → PREPARE(n=5) to all acceptors'],
    ['ok','S2 PROMISE(5, null) | S3 PROMISE(5, null)'],
    ['info','Leader S1 → ACCEPT(5, "commit-op-42")'],
    ['ok','Majority learned value "commit-op-42" ✓'],
  ];
  const alive = FT.nodes.filter(n=>n.alive);
  if (alive.length < 2) { ftLog('Not enough servers for consensus', 'err'); FT.paxosRunning=false; return; }
  
  for (let i=0; i<phases.length; i++) {
    phases.forEach(p => document.getElementById(p).classList.remove('active-phase'));
    document.getElementById(phases[i]).classList.add('active-phase');
    ftLog(msgs[i][1], msgs[i][0]);
    await sleep(900);
  }
  phases.forEach(p => document.getElementById(p).classList.remove('active-phase'));
  ftLog('✓ Consensus reached on all non-faulty servers', 'ok');
  FT.paxosRunning = false;
}

function showRedundancy(type) {
  const desc = {
    info: '<b style="color:var(--blue)">Information Redundancy:</b> Menambahkan bit ekstra untuk deteksi/koreksi error. Contoh: <b>Hamming Code, CRC, ECC RAM</b>. Error dapat dideteksi dan diperbaiki secara otomatis.',
    time: '<b style="color:var(--amber)">Time Redundancy:</b> Operasi diulang jika terjadi error. Digunakan dalam <b>transaksi database</b> (BEGIN/COMMIT/ABORT). Cocok untuk transient fault.',
    physical: '<b style="color:var(--green)">Physical Redundancy:</b> Duplikasi hardware/software. Contoh: <b>Triple Modular Redundancy (TMR)</b> — 3 unit, voting mayoritas. Digunakan di sistem kritis (pesawat, reaktor).',
  };
  document.getElementById('redundancy-desc').innerHTML = desc[type];
}

// ============================================================
// W10 — ASYNC PROGRAMMING
// ============================================================
const ASYNC = { tasks: [], running: false, taskId: 0 };

function asyncLog(msg, type='info') {
  const el = document.getElementById('async-log');
  const ts = new Date().toLocaleTimeString('en-US',{hour12:false});
  el.innerHTML += `<div><span class="ts">${ts}</span><span class="${type}">${msg}</span></div>`;
  el.scrollTop = el.scrollHeight;
}

function addTask(type) {
  const id = ++ASYNC.taskId;
  const delay = type==='io' ? (Math.random()*2+1).toFixed(1) : (Math.random()*0.5+0.1).toFixed(1);
  const task = {id, type, delay: parseFloat(delay), status:'queued'};
  ASYNC.tasks.push(task);
  renderTaskQueue();
  asyncLog(`Added ${type.toUpperCase()} Task #${id} (delay: ${delay}s)`, 'info');
}

function renderTaskQueue() {
  const el = document.getElementById('task-queue');
  el.innerHTML = ASYNC.tasks.filter(t=>t.status!='done').map(t=>
    `<li class="task-item ${t.type}">
      <span class="badge ${t.type==='io'?'badge-blue':'badge-amber'}">${t.type.toUpperCase()}</span>
      Task #${t.id} · ${t.delay}s
      <span style="margin-left:auto;color:var(--muted)">${t.status}</span>
    </li>`
  ).join('') || '<li style="color:var(--muted);font-size:12px;padding:6px">Queue empty</li>';
}

async function runLoop() {
  if (ASYNC.running) return;
  if (ASYNC.tasks.filter(t=>t.status==='queued').length === 0) { asyncLog('No tasks in queue!','err'); return; }
  ASYNC.running = true;
  asyncLog('▶ Event loop started', 'ok');
  const queued = ASYNC.tasks.filter(t=>t.status==='queued');
  queued.forEach(t => { t.status='running'; });
  renderTaskQueue();
  asyncLog(`Running ${queued.length} tasks concurrently...`, 'info');
  
  const start = Date.now();
  await Promise.all(queued.map(async t => {
    asyncLog(`→ Task #${t.id} (${t.type}) started`, 'info');
    await sleep(t.delay * 400);
    t.status = 'done';
    asyncLog(`✓ Task #${t.id} completed (${t.delay}s simulated)`, 'ok');
    renderTaskQueue();
  }));
  
  const elapsed = ((Date.now()-start)/1000).toFixed(2);
  asyncLog(`✓ All tasks done in ${elapsed}s real-time (async concurrency!)`, 'ok');
  ASYNC.running = false;
}

function clearTasks() { ASYNC.tasks = []; renderTaskQueue(); }

async function simComparison() {
  const el = document.getElementById('comparison-bars');
  el.innerHTML = '<div style="color:var(--muted)">Simulating...</div>';
  
  await sleep(300);
  el.innerHTML = `
    <div style="margin-bottom:12px">
      <div style="display:flex;justify-content:space-between;margin-bottom:4px"><span style="color:var(--muted)">Synchronous (3 tasks × 2s)</span><span style="color:var(--red)">6.0s</span></div>
      <div style="background:var(--bg);border-radius:4px;overflow:hidden;height:22px">
        <div style="width:0%;height:100%;background:var(--red);opacity:0.6;border-radius:4px;transition:width 1.5s;display:flex;align-items:center;padding-left:8px;font-size:11px" id="sync-bar">Sequential</div>
      </div>
    </div>
    <div>
      <div style="display:flex;justify-content:space-between;margin-bottom:4px"><span style="color:var(--muted)">Asynchronous (3 tasks, concurrent)</span><span style="color:var(--green)">~2.0s</span></div>
      <div style="background:var(--bg);border-radius:4px;overflow:hidden;height:22px">
        <div style="width:0%;height:100%;background:var(--green);opacity:0.6;border-radius:4px;transition:width 0.8s 0.1s;display:flex;align-items:center;padding-left:8px;font-size:11px" id="async-bar">Concurrent</div>
      </div>
    </div>
    <div style="margin-top:10px;font-size:12px;color:var(--green)">⚡ Speedup: 3× faster with asyncio.gather()</div>
  `;
  await sleep(100);
  document.getElementById('sync-bar').style.width = '100%';
  document.getElementById('async-bar').style.width = '34%';
}

// ============================================================
// W11 — LAMPORT CLOCK
// ============================================================
const LC = {
  clocks: [0,0,0],
  history: [],
  colors: ['var(--purple)','var(--blue)','var(--teal)'],
  names: ['P1','P2','P3'],
};

function lcLog(msg, type='info') {
  const el = document.getElementById('lc-log');
  const ts = new Date().toLocaleTimeString('en-US',{hour12:false});
  el.innerHTML += `<div><span class="ts">${ts}</span><span class="${type}">${msg}</span></div>`;
  el.scrollTop = el.scrollHeight;
}

function updateLCDisplay() {
  ['lc-p1','lc-p2','lc-p3'].forEach((id,i) => {
    document.getElementById(id).textContent = LC.clocks[i];
  });
}

function lcEvent(proc) {
  LC.clocks[proc]++;
  updateLCDisplay();
  lcLog(`${LC.names[proc]} internal event → clock = ${LC.clocks[proc]}`, 'info');
}

function lcSend(from, to) {
  LC.clocks[from]++;
  const sentTs = LC.clocks[from];
  LC.clocks[to] = Math.max(LC.clocks[to], sentTs) + 1;
  updateLCDisplay();
  lcLog(`${LC.names[from]}(${sentTs}) → ${LC.names[to]}: clock = ${LC.clocks[to]}`, 'ok');
}

function resetLC() {
  LC.clocks = [0,0,0];
  updateLCDisplay();
  clearLog('lc-log');
  lcLog('Lamport clocks reset to 0', 'info');
}

// ============================================================
// W12 — THREAD POOL
// ============================================================
const TP = {
  workers: [{id:1,status:'idle',task:null},{id:2,status:'idle',task:null},{id:3,status:'idle',task:null},{id:4,status:'idle',task:null}],
  queue: [],
  doneCount: 0,
  reqId: 0,
};

function initPool() {
  renderPool();
  updateTPStats();
}

function renderPool() {
  const el = document.getElementById('thread-pool-ui');
  el.innerHTML = TP.workers.map(w => `
    <div class="worker ${w.status}">
      <div class="w-icon">${w.status==='idle'?'😴':w.status==='busy'?'⚙️':'✅'}</div>
      <div style="font-weight:600">Worker ${w.id}</div>
      <div style="color:inherit;margin-top:4px;font-size:10px">${w.task||w.status.toUpperCase()}</div>
    </div>
  `).join('');
  const qEl = document.getElementById('req-queue');
  qEl.innerHTML = TP.queue.map(r=>`<div class="req-item ${r.type.toLowerCase()}">${r.type} #${r.id}</div>`).join('') || '<span style="color:var(--muted);font-size:11px">Empty</span>';
}

function updateTPStats() {
  document.getElementById('tp-idle').textContent = TP.workers.filter(w=>w.status==='idle').length;
  document.getElementById('tp-busy').textContent = TP.workers.filter(w=>w.status==='busy').length;
  document.getElementById('tp-done').textContent = TP.doneCount;
  document.getElementById('tp-queued').textContent = TP.queue.length;
}

function concLog(msg, type='info') {
  const el = document.getElementById('conc-log');
  const ts = new Date().toLocaleTimeString('en-US',{hour12:false});
  el.innerHTML += `<div><span class="ts">${ts}</span><span class="${type}">${msg}</span></div>`;
  el.scrollTop = el.scrollHeight;
}

function addRequest(type) {
  const r = {id:++TP.reqId, type};
  TP.queue.push(r);
  renderPool(); updateTPStats();
  concLog(`Dispatcher: queued ${type} #${r.id}`, 'info');
  dispatchNext();
}

function floodRequests() {
  const types = ['HTTP','DB','File'];
  for (let i=0;i<10;i++) { const r={id:++TP.reqId, type:types[i%3]}; TP.queue.push(r); }
  renderPool(); updateTPStats();
  concLog(`Flood: 10 requests queued`, 'err');
  for (let i=0;i<4;i++) dispatchNext();
}

function dispatchNext() {
  if (TP.queue.length === 0) return;
  const worker = TP.workers.find(w=>w.status==='idle');
  if (!worker) { concLog('All workers busy — request waiting in queue', 'err'); return; }
  const req = TP.queue.shift();
  worker.status = 'busy';
  worker.task = `${req.type} #${req.id}`;
  renderPool(); updateTPStats();
  concLog(`Worker ${worker.id} → handling ${req.type} #${req.id}`, 'ok');
  const delay = req.type==='DB' ? 1200 : req.type==='File' ? 900 : 600;
  setTimeout(() => {
    worker.status = 'idle';
    worker.task = null;
    TP.doneCount++;
    concLog(`Worker ${worker.id} ✓ done with ${req.type} #${req.id}`, 'ok');
    renderPool(); updateTPStats();
    dispatchNext();
  }, delay);
}

function resetPool() {
  TP.workers.forEach(w=>{w.status='idle';w.task=null;});
  TP.queue=[]; TP.doneCount=0; TP.reqId=0;
  renderPool(); updateTPStats(); clearLog('conc-log');
}

// ============================================================
// W13 — GPU
// ============================================================
function initGPU() {
  const cpuEl = document.getElementById('cpu-cores');
  cpuEl.innerHTML = Array.from({length:4},(_,i)=>`<div class="core cpu-core" id="cpu${i}">C${i}</div>`).join('');
  
  const gpuEl = document.getElementById('gpu-cores');
  gpuEl.innerHTML = Array.from({length:192},(_,i)=>`<div class="core gpu-core" id="gpu${i}"></div>`).join('');
  
  initSpeedupChart();
}

function initSpeedupChart() {
  const el = document.getElementById('speedup-chart');
  const tasks = [
    {name:'Matrix 64×64', cpu:300, gpu:30},
    {name:'Matrix 512×512', cpu:2400, gpu:100},
    {name:'Neural Net Forward', cpu:5000, gpu:120},
    {name:'Image Processing', cpu:1800, gpu:60},
  ];
  el.innerHTML = tasks.map(t => {
    const speedup = Math.round(t.cpu/t.gpu);
    const maxW = 100;
    const cpuW = maxW;
    const gpuW = Math.round((t.gpu/t.cpu)*maxW);
    return `<div style="margin-bottom:12px">
      <div style="display:flex;justify-content:space-between;margin-bottom:3px">
        <span style="color:var(--muted)">${t.name}</span>
        <span class="badge badge-purple">${speedup}× speedup</span>
      </div>
      <div style="display:flex;align-items:center;gap:6px;margin-bottom:3px">
        <span style="width:36px;font-size:10px;color:var(--blue)">CPU</span>
        <div style="flex:1;background:var(--bg);border-radius:3px;height:14px"><div style="width:${cpuW}%;height:100%;background:rgba(74,158,255,0.4);border-radius:3px"></div></div>
        <span style="font-size:10px;color:var(--muted);width:40px">${t.cpu}ms</span>
      </div>
      <div style="display:flex;align-items:center;gap:6px">
        <span style="width:36px;font-size:10px;color:var(--purple)">GPU</span>
        <div style="flex:1;background:var(--bg);border-radius:3px;height:14px"><div style="width:${gpuW}%;height:100%;background:rgba(167,139,250,0.4);border-radius:3px"></div></div>
        <span style="font-size:10px;color:var(--muted);width:40px">${t.gpu}ms</span>
      </div>
    </div>`;
  }).join('');
}

async function runGPUSim() {
  document.querySelectorAll('.core.cpu-core,.core.gpu-core').forEach(c=>c.classList.remove('active'));
  
  const cpuCores = document.querySelectorAll('.core.cpu-core');
  const gpuCores = document.querySelectorAll('.core.gpu-core');
  
  for (let i=0;i<4;i++) {
    cpuCores[i].classList.add('active');
    await sleep(300);
  }
  await sleep(800);
  for (let i=0;i<4;i++) cpuCores[i].classList.remove('active');
  
  for (let i=0;i<gpuCores.length;i+=8) {
    for (let j=i;j<Math.min(i+8,gpuCores.length);j++) gpuCores[j].classList.add('active');
    await sleep(30);
  }
  await sleep(400);
  gpuCores.forEach(c=>c.classList.remove('active'));
}

function resetGPU() {
  document.querySelectorAll('.core').forEach(c=>c.classList.remove('active'));
}

// ============================================================
// UTILS
// ============================================================
function sleep(ms) { return new Promise(r=>setTimeout(r,ms)); }
function clearLog(id) { document.getElementById(id).innerHTML=''; }

// Init all
initNodes();
showRedundancy('physical');
renderTaskQueue();
initPool();
initGPU();
resetLC();
