import './style.css'

function fitCanvas(canvas) {
  const parent = canvas.parentElement
  const dpr = Math.min(window.devicePixelRatio || 1, 2)
  const w = parent.clientWidth
  const h = parent.clientHeight
  canvas.width = Math.floor(w * dpr)
  canvas.height = Math.floor(h * dpr)
  canvas.style.width = w + 'px'
  canvas.style.height = h + 'px'
  const ctx = canvas.getContext('2d')
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
  return { ctx, w, h, dpr }
}


function mountShell() {
  const app = document.getElementById('app')
  app.innerHTML = `
    <header class="bar">
      <h1>Uranus</h1>
      <div class="meta"><div>Beams: <strong id="stat-beams">0</strong></div><div>Load: <strong id="stat-load">0</strong></div><div>Light: <strong id="stat-light">0</strong></div></div>
    </header>
    <div class="stage-wrap">
      <canvas id="stage"></canvas>
      <div class="overlay show" id="overlay">
        <div class="card">
          <h2>Uranus</h2>
          <p>Span ruined halls with limited beams. Load limits apply. Light radius is a resource. Reach the far plinth before darkness wins.</p>
          <div class="row">
            <button class="btn" id="btn-start" type="button">Start</button>
          </div>
        </div>
      </div>
    </div>
    <footer class="bar">
      <span id="status">Ready</span>
      <button class="btn" id="btn-reset" type="button">Reset</button>
    </footer>
  `
  return {
    canvas: document.getElementById('stage'),
    overlay: document.getElementById('overlay'),
    status: document.getElementById('status'),
    btnStart: document.getElementById('btn-start'),
    btnReset: document.getElementById('btn-reset'),
    setStat(id, value) {
      const el = document.getElementById(id)
      if (el) el.textContent = String(value)
    }
  }
}

const state = { running: false, beams: 9, load: 0, light: 5.5, nodes: [], edges: [], selected: null, goal: 7 }
let ui, ctx, W, H
function reset() {
  state.nodes = [
    { x: 0.12, y: 0.55 }, { x: 0.28, y: 0.35 }, { x: 0.30, y: 0.72 }, { x: 0.48, y: 0.48 },
    { x: 0.55, y: 0.25 }, { x: 0.62, y: 0.70 }, { x: 0.78, y: 0.40 }, { x: 0.88, y: 0.58 }
  ]
  state.edges = []
  state.beams = 9; state.load = 0; state.light = 5.5; state.selected = 0
  sync()
}
function sync() {
  ui.setStat('stat-beams', state.beams)
  ui.setStat('stat-load', state.load.toFixed(1))
  ui.setStat('stat-light', state.light.toFixed(1))
}
function reachable() {
  const seen = new Set([0]), q = [0]
  while (q.length) {
    const n = q.shift()
    for (const [a, b] of state.edges) {
      const other = a === n ? b : b === n ? a : null
      if (other != null && !seen.has(other)) { seen.add(other); q.push(other) }
    }
  }
  return seen
}
function recompute() {
  let load = 0
  for (const [a, b] of state.edges) {
    const na = state.nodes[a], nb = state.nodes[b]
    load += Math.hypot(na.x - nb.x, na.y - nb.y) * 4.2
  }
  state.load = load
  sync()
  if (reachable().has(state.goal) && state.load <= 12.5) {
    state.running = false
    ui.status.textContent = 'Span complete under load limit.'
    ui.overlay.classList.add('show')
  }
}
function tryLink(i) {
  if (state.selected == null) { state.selected = i; return }
  if (state.selected === i) { state.selected = null; return }
  const a = Math.min(state.selected, i), b = Math.max(state.selected, i)
  if (state.edges.some(([x, y]) => x === a && y === b)) { state.selected = i; return }
  if (state.beams <= 0) { ui.status.textContent = 'No beams remaining'; return }
  const seen = reachable()
  if (!seen.has(state.selected) && !seen.has(i)) { ui.status.textContent = 'Beam must extend from the lit network'; return }
  state.edges.push([a, b])
  state.beams -= 1
  state.light -= 0.35
  state.selected = i
  if (state.light <= 0) {
    state.running = false
    ui.status.textContent = 'Light spent. Hall lost.'
    ui.overlay.classList.add('show')
  }
  recompute()
  if (state.load > 12.5) ui.status.textContent = 'Over load limit. Reset if stuck.'
}
function draw() {
  ctx.clearRect(0, 0, W, H)
  ctx.fillStyle = '#121820'
  ctx.fillRect(0, 0, W, H)
  const seen = reachable()
  for (const [a, b] of state.edges) {
    const na = state.nodes[a], nb = state.nodes[b]
    ctx.strokeStyle = '#4d7a8c'
    ctx.lineWidth = 5
    ctx.beginPath()
    ctx.moveTo(na.x * W, na.y * H)
    ctx.lineTo(nb.x * W, nb.y * H)
    ctx.stroke()
  }
  state.nodes.forEach((n, i) => {
    const lit = seen.has(i)
    ctx.beginPath()
    ctx.fillStyle = i === state.goal ? '#c4b06a' : lit ? '#d2dde8' : '#3a4550'
    ctx.arc(n.x * W, n.y * H, lit ? 10 + state.light : 7, 0, Math.PI * 2)
    ctx.fill()
    if (state.selected === i) { ctx.strokeStyle = '#e6dcc8'; ctx.lineWidth = 2; ctx.stroke() }
  })
}
function loop() { draw(); requestAnimationFrame(loop) }
ui = mountShell()
;(() => { const r = fitCanvas(ui.canvas); ctx = r.ctx; W = r.w; H = r.h })()
reset()
window.addEventListener('resize', () => { const r = fitCanvas(ui.canvas); ctx = r.ctx; W = r.w; H = r.h })
ui.canvas.addEventListener('click', (ev) => {
  if (!state.running) return
  const rect = ui.canvas.getBoundingClientRect()
  const mx = ev.clientX - rect.left, my = ev.clientY - rect.top
  let best = null, bestD = 24
  state.nodes.forEach((n, i) => {
    const d = Math.hypot(n.x * W - mx, n.y * H - my)
    if (d < bestD) { bestD = d; best = i }
  })
  if (best != null) tryLink(best)
})
ui.btnStart.addEventListener('click', () => { reset(); state.running = true; ui.overlay.classList.remove('show'); ui.status.textContent = 'Connect nodes with beams' })
ui.btnReset.addEventListener('click', () => { reset(); state.running = false; ui.overlay.classList.add('show') })
requestAnimationFrame(loop)
void 11;
