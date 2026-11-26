import { BOM_ITEMS, NETLIST_PINS } from '../data/hardwareData';

/**
 * Generates a complete, self-contained single-file HTML/CSS/JS interactive PCB simulator
 * + BOM + Pin-by-Pin Netlist ready to run offline in any modern browser.
 */
export function buildStandaloneHtml(): string {
  const bomRowsHtml = BOM_ITEMS.map(
    (b) =>
      `<tr><td class="mono amber">${b.designators}</td><td class="mono">${b.partNumber}</td><td>${b.valueSpec}</td><td class="mono muted">${b.packageType}</td><td class="mono right">${b.qty}</td><td class="muted">${b.notes}</td></tr>`
  ).join('');

  const netRowsHtml = NETLIST_PINS.map(
    (n) =>
      `<tr><td class="mono amber">${n.ic} <span class="muted">${n.icPart}</span></td><td class="mono">${n.pin}</td><td class="mono">${n.pinName}</td><td class="mono sky">${n.net}</td><td class="mono">${n.connectedTo}</td><td class="muted">${n.notes}</td></tr>`
  ).join('');

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>BCD Counter Project — Muhammad Mahran (TH-3)</title>
<style>
  * { box-sizing: border-box; }
  body { margin: 0; font-family: system-ui, -apple-system, Segoe UI, sans-serif; background: #0B0E14; color: #F1F5F9; }
  .mono { font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-variant-numeric: tabular-nums; }
  header { display: flex; align-items: center; justify-content: space-between; padding: 12px 24px; border-bottom: 1px solid #1E293B; background: #0E131D; }
  .brand { display: flex; flex-direction: column; line-height: 1.2; }
  .brand-title { font-weight: 700; font-size: 14px; letter-spacing: -0.01em; }
  .brand-sub { font-size: 11px; color: #94A3B8; font-weight: 500; }
  nav { display: flex; gap: 20px; }
  nav button { background: none; border: none; color: #94A3B8; font-size: 13px; font-weight: 600; cursor: pointer; padding: 4px 0; border-bottom: 2px solid transparent; }
  nav button.active { color: #F59E0B; border-bottom-color: #F59E0B; }
  .wrap { max-width: 1440px; margin: 0 auto; padding: 20px 24px; }
  .sim-grid { display: grid; grid-template-columns: 1fr 330px; gap: 20px; align-items: start; }
  @media (max-width: 1080px) { .sim-grid { grid-template-columns: 1fr; } }
  .panel { background: #111620; border: 1px solid #1E293B; border-radius: 8px; padding: 18px; }
  .row { display: flex; justify-content: space-between; align-items: center; gap: 10px; margin-bottom: 12px; }
  .btn { padding: 8px 12px; border-radius: 5px; border: 1px solid #334155; background: #1E293B; color: #F8FAFC; font-size: 12px; font-weight: 600; cursor: pointer; }
  .btn.primary { background: #F59E0B; border-color: #F59E0B; color: #0B0E14; }
  .btn:disabled { opacity: 0.4; cursor: not-allowed; }
  .count-big { font-size: 40px; font-weight: 700; color: #F87171; }
  .muted { color: #94A3B8; }
  .amber { color: #FBBF24; }
  .sky { color: #38BDF8; }
  .right { text-align: right; }
  table { width: 100%; border-collapse: collapse; font-size: 12px; background: #111620; border: 1px solid #1E293B; }
  th, td { padding: 9px 12px; border-bottom: 1px solid #1E293B; text-align: left; }
  th { background: #0D1119; color: #94A3B8; }
  .hidden { display: none; }
</style>
</head>
<body>
<header>
  <div class="brand">
    <span class="brand-title">BCD Counter Project</span>
    <span class="brand-sub">Muhammad Mahran (TH-3)</span>
  </div>
  <nav>
    <button class="active" onclick="showTab('sim', this)">PCB Simulator</button>
    <button onclick="showTab('bom', this)">Bill of Materials</button>
    <button onclick="showTab('net', this)">Pin-by-Pin Netlist</button>
  </nav>
</header>
<div class="wrap">
  <section id="tab-sim" class="sim-grid">
    <div class="panel" style="padding:10px;background:#080B10;">
      <svg id="pcb" viewBox="0 0 920 520" style="width:100%;height:auto;display:block;">
        <rect x="10" y="10" width="900" height="500" rx="10" fill="#0B3B24" stroke="#1E6B45" stroke-width="2"/>
        <rect x="18" y="18" width="884" height="484" rx="6" fill="none" stroke="rgba(255,255,255,0.28)"/>
        <text x="34" y="38" fill="#E2E8F0" font-size="11" class="mono">0-100 SYNCHRONOUS BCD UP/DOWN COUNTER · 5V 74HC CMOS · STANDALONE PCB</text>
        <!-- Traces -->
        <g id="traces" fill="none" stroke-width="2.6" stroke-linecap="round">
          <path id="tr-vcc" d="M 60 95 L 250 95 L 250 220 L 850 220" stroke="#1E6B45"/>
          <path id="tr-clk" d="M 140 270 L 310 270 L 310 385 L 670 385" stroke="#1E6B45"/>
          <path id="tr-dir" d="M 380 440 L 660 440" stroke="#1E6B45"/>
          <path id="tr-mr" d="M 760 430 L 760 355 L 440 355" stroke="#1E6B45"/>
        </g>
        <!-- 3x 7-Segment Displays -->
        <g id="ds-h" transform="translate(420, 68)"></g>
        <g id="ds-t" transform="translate(565, 68)"></g>
        <g id="ds-u" transform="translate(710, 68)"></g>
        <!-- ICs -->
        <g class="mono" font-size="10" fill="#E2E8F0">
          <rect x="55" y="245" width="95" height="44" rx="3" fill="#181C22" stroke="#475569"/><text x="102" y="271" text-anchor="middle">U1 NE555</text>
          <rect x="195" y="245" width="115" height="44" rx="3" fill="#181C22" stroke="#475569"/><text x="252" y="271" text-anchor="middle">U3 74HC157</text>
          <rect x="55" y="345" width="115" height="44" rx="3" fill="#181C22" stroke="#475569"/><text x="112" y="371" text-anchor="middle">U2 74HC14</text>
          <rect x="415" y="245" width="110" height="44" rx="3" fill="#181C22" stroke="#475569"/><text x="470" y="271" text-anchor="middle">U12 74HC4511</text>
          <rect x="560" y="245" width="110" height="44" rx="3" fill="#181C22" stroke="#475569"/><text x="615" y="271" text-anchor="middle">U11 74HC4511</text>
          <rect x="705" y="245" width="110" height="44" rx="3" fill="#181C22" stroke="#475569"/><text x="760" y="271" text-anchor="middle">U10 74HC4511</text>
          <rect x="415" y="325" width="110" height="44" rx="3" fill="#181C22" stroke="#475569"/><text x="470" y="351" text-anchor="middle">U6 74HC192 H</text>
          <rect x="560" y="325" width="110" height="44" rx="3" fill="#181C22" stroke="#475569"/><text x="615" y="351" text-anchor="middle">U5 74HC192 T</text>
          <rect x="705" y="325" width="110" height="44" rx="3" fill="#181C22" stroke="#475569"/><text x="760" y="351" text-anchor="middle">U4 74HC192 U</text>
          <rect x="415" y="415" width="110" height="44" rx="3" fill="#181C22" stroke="#475569"/><text x="470" y="441" text-anchor="middle">U8 74HC04</text>
          <rect x="560" y="415" width="110" height="44" rx="3" fill="#181C22" stroke="#475569"/><text x="615" y="441" text-anchor="middle">U7 74HC08</text>
          <rect x="705" y="415" width="110" height="44" rx="3" fill="#181C22" stroke="#475569"/><text x="760" y="441" text-anchor="middle">U9 74HC32</text>
        </g>
        <!-- Status LEDs -->
        <g class="mono" font-size="9" text-anchor="middle" fill="#CBD5E1">
          <circle id="led-pwr" cx="110" cy="125" r="10" fill="#143321" stroke="#475569"/><text x="110" y="150">LED1 PWR</text>
          <circle id="led-mode" cx="185" cy="125" r="10" fill="#3A3210" stroke="#475569"/><text x="185" y="150">LED2 MODE</text>
          <circle id="led-clk" cx="260" cy="125" r="10" fill="#112A3E" stroke="#475569"/><text x="260" y="150">LED3 CLK</text>
          <circle id="led-dir" cx="335" cy="125" r="10" fill="#3B1517" stroke="#475569"/><text x="335" y="150">LED4 DIR</text>
        </g>
      </svg>
    </div>
    <aside class="panel">
      <div class="row"><span class="muted">Live Count</span><span id="volt-lbl" class="mono muted">5.00 V</span></div>
      <div id="count-readout" class="count-big mono">000</div>
      <p id="status-note" class="muted" style="font-size:12px;">Counting UP · 000 → 100 wrap</p>
      <hr style="border:none;border-top:1px solid #1E293B;margin:14px 0;"/>
      <div class="row"><label style="font-size:13px;"><input type="checkbox" id="chk-traces" checked onchange="render()"/> Show Live Signal Traces</label></div>
      <div class="row"><span>5V Power (SW1)</span><button id="btn-pwr" class="btn primary" onclick="togglePwr()">ON</button></div>
      <div class="row"><span>Mode (SW2)</span><button id="btn-mode" class="btn" onclick="toggleMode()">AUTO</button></div>
      <div class="row"><span>Direction (SW3)</span><button id="btn-dir" class="btn" onclick="toggleDir()">UP (HIGH)</button></div>
      <div style="margin:14px 0;">
        <div class="row" style="margin-bottom:4px;"><span>NE555 RV1 Speed</span><span id="freq-lbl" class="mono amber">1.5 Hz</span></div>
        <input type="range" id="rng-freq" min="0.5" max="10" step="0.1" value="1.5" style="width:100%;" oninput="setFreq(this.value)"/>
      </div>
      <div class="row">
        <button id="btn-step" class="btn primary" style="flex:1;" onclick="manualStep()">Manual Step</button>
        <button class="btn" style="flex:1;" onclick="resetCnt()">Reset 000</button>
      </div>
      <div class="row" style="margin-bottom:0;">
        <button class="btn" style="flex:1;" onclick="jumpTo(98)">Load 098</button>
        <button class="btn" style="flex:1;" onclick="jumpTo(2)">Load 002</button>
      </div>
    </aside>
  </section>
  <section id="tab-bom" class="hidden"><table><thead><tr><th>Designators</th><th>Part Number</th><th>Value / Spec</th><th>Package</th><th class="right">Qty</th><th>Notes</th></tr></thead><tbody>${bomRowsHtml}</tbody></table></section>
  <section id="tab-net" class="hidden"><table><thead><tr><th>IC / Device</th><th>Pin</th><th>Pin Name</th><th>Net</th><th>Connected To</th><th>Notes</th></tr></thead><tbody>${netRowsHtml}</tbody></table></section>
</div>
<script>
const SEG = {
  0:[1,1,1,1,1,1,0],1:[0,1,1,0,0,0,0],2:[1,1,0,1,1,0,1],3:[1,1,1,1,0,0,1],4:[0,1,1,0,0,1,1],
  5:[1,0,1,1,0,1,1],6:[1,0,1,1,1,1,1],7:[1,1,1,0,0,0,0],8:[1,1,1,1,1,1,1],9:[1,1,1,1,0,1,1]
};
let pwr=true, autoMode=true, dirUp=true, freq=1.5, count=0, clkHigh=false, mrFlash=false, timer=null;
function showTab(id, btn){
  ['sim','bom','net'].forEach(t=>document.getElementById('tab-'+t).classList.toggle('hidden', t!==id));
  document.querySelectorAll('nav button').forEach(b=>b.classList.remove('active'));
  btn.classList.add('active');
}
function drawDigit(elId, digit){
  const s = pwr ? SEG[digit] : [0,0,0,0,0,0,0];
  const c = (on)=> on ? '#FF2E2E' : '#22272F';
  document.getElementById(elId).innerHTML =
    '<rect width="104" height="136" rx="5" fill="#101319" stroke="#334155"/>'+
    '<g transform="translate(20,16)">'+
    '<polygon points="8,0 52,0 46,8 14,8" fill="'+c(s[0])+'"/>'+
    '<polygon points="54,3 60,10 56,46 49,50 45,44 48,11" fill="'+c(s[1])+'"/>'+
    '<polygon points="49,54 56,60 52,96 45,102 41,94 44,60" fill="'+c(s[2])+'"/>'+
    '<polygon points="8,104 14,96 42,96 46,104" fill="'+c(s[3])+'"/>'+
    '<polygon points="10,54 16,60 12,94 5,102 2,95 5,60" fill="'+c(s[4])+'"/>'+
    '<polygon points="8,3 15,11 12,44 7,50 2,45 5,10" fill="'+c(s[5])+'"/>'+
    '<polygon points="12,52 17,47 44,47 49,52 43,57 16,57" fill="'+c(s[6])+'"/></g>';
}
function stepCount(){
  if(!pwr) return;
  if(dirUp){ if(count>=100){ count=0; flashMr(); } else count++; }
  else { if(count<=0){ count=100; flashMr(); } else count--; }
  render();
}
function flashMr(){ mrFlash=true; setTimeout(()=>{ mrFlash=false; render(); }, 180); }
function restartClock(){
  clearInterval(timer);
  const half = Math.max(40, Math.round(500 / freq));
  timer = setInterval(()=>{
    if(!pwr || !autoMode) return;
    clkHigh = !clkHigh;
    if(!clkHigh) stepCount(); else render();
  }, half);
}
function togglePwr(){ pwr=!pwr; if(pwr) count=0; render(); }
function toggleMode(){ autoMode=!autoMode; clkHigh=false; render(); }
function toggleDir(){ dirUp=!dirUp; render(); }
function setFreq(v){ freq=parseFloat(v); document.getElementById('freq-lbl').textContent=freq.toFixed(1)+' Hz'; restartClock(); }
function manualStep(){
  if(!pwr || autoMode) return;
  clkHigh=true; render();
  setTimeout(()=>{ clkHigh=false; stepCount(); }, 110);
}
function resetCnt(){ if(!pwr) return; count=0; flashMr(); render(); }
function jumpTo(v){ if(!pwr) return; count=v; render(); }
function render(){
  const h=Math.floor(count/100), t=Math.floor((count%100)/10), u=count%10;
  drawDigit('ds-h', h); drawDigit('ds-t', t); drawDigit('ds-u', u);
  document.getElementById('count-readout').textContent = pwr ? String(count).padStart(3,'0') : '---';
  document.getElementById('volt-lbl').textContent = pwr ? '5.00 V' : '0.00 V';
  document.getElementById('btn-pwr').textContent = pwr ? 'ON' : 'OFF';
  document.getElementById('btn-mode').textContent = autoMode ? 'AUTO' : 'MANUAL';
  document.getElementById('btn-dir').textContent = dirUp ? 'UP (HIGH)' : 'DOWN (LOW)';
  document.getElementById('btn-step').disabled = !pwr || autoMode;
  document.getElementById('led-pwr').setAttribute('fill', pwr ? '#22C55E' : '#143321');
  document.getElementById('led-mode').setAttribute('fill', pwr && autoMode ? '#FACC15' : '#3A3210');
  document.getElementById('led-clk').setAttribute('fill', pwr && clkHigh ? '#38BDF8' : '#112A3E');
  document.getElementById('led-dir').setAttribute('fill', pwr && dirUp ? '#EF4444' : '#3B1517');
  const showTr = document.getElementById('chk-traces').checked;
  const col = (s)=> !showTr ? '#1E6B45' : !pwr ? '#334155' : s==='CLK' ? '#FACC15' : s==='H' ? '#EF4444' : '#3B82F6';
  document.getElementById('tr-vcc').setAttribute('stroke', col('H'));
  document.getElementById('tr-clk').setAttribute('stroke', col(clkHigh ? 'CLK' : 'L'));
  document.getElementById('tr-dir').setAttribute('stroke', col(dirUp ? 'H' : 'L'));
  document.getElementById('tr-mr').setAttribute('stroke', col(mrFlash ? 'H' : 'L'));
}
restartClock(); render();
</script>
</body>
</html>`;
}
