{
const $ = id => document.getElementById(id), fmt = (v, d = 1) => Number(v).toLocaleString('id-ID', {minimumFractionDigits:d, maximumFractionDigits:d});
const css = v => { const s = document.createElement('i'); s.style.color = `var(${v})`; document.body.append(s); const c = getComputedStyle(s).color; s.remove(); const cx = document.createElement('canvas').getContext('2d', {willReadFrequently:true}); cx.fillStyle = c; cx.fillRect(0, 0, 1, 1); return [...cx.getImageData(0, 0, 1, 1).data].slice(0, 3); };
const rgb = c => `rgb(${c.map(Math.round).join()})`, mix = (a, b, t) => a.map((v, i) => v*(1-t)+b[i]*t), avg = l => l[0].map((_, i) => l.reduce((a, c) => a+c[i], 0)/l.length);
const PAL = [[44,128,214],[20,168,150],[250,194,36],[122,100,204],[190,76,58],[124,178,48],[88,110,140],[178,122,66],[38,178,220],[150,146,66],[140,154,200],[210,134,84]], HOT = [255,118,36];
const frac = (a, b) => `<span class="fr"><span>${a}</span><span>${b}</span></span>`, sub = s => `<sub>${s}</sub>`;
let bg, ink, dim; const theme = () => { bg = css('--bg'); ink = css('--ink'); dim = css('--dim'); };
const MODES = [['umum','Umum'],['2','Biner'],['3','Terner'],['4','Kuaterner'],['ref','Referensi']];
let st = {pane:'mic', lens:1, play:false, hl:null, names:true, mode:'umum', key:'feC', els:{2:['Cu','Ag'], 3:['Cr','Fe','Ni'], 4:['Al','Cu','Mg','Si']}, T:726, c:.4, noT:false, zoom:false, x3:[18,74,8], x4:[90,4,3,3], T3:1100, T4:500, heat:{open:false, mode:'ttt', q:[.75,.2,0,0,0], Ta:860, ta:30, tb:25, steps:[[650,8],[400,1000]], rate:40, tp:{T:400, t:60, n:1, r:5000, goal:45}}, mic:{show:false, bub:false, line:null, pins:[]}, rot:[.5,.35], cr:[.5,.35], cp:0, form:{}};
let S, M, sec, sl, dots, view, cur, cphase, jobs = {};
const later = (k, f, ms = 60) => { clearTimeout(jobs[k]); jobs[k] = setTimeout(f, ms); };
const cache = {};
const multi = () => st.mode === '3' || st.mode === '4', nEl = () => +st.mode;
const xs = () => st['x'+st.mode].map(v => v/100), ROOM = 25;
const effT = () => st.noT ? ROOM : multi() ? st['T'+st.mode] : st.T;

/* ---------- warna & nama ---------- */
let cmap = {};
const col = p => { if (p === 'LIQ' || p === 'L') return HOT; return cmap[p] ??= PAL[Object.keys(cmap).length%PAL.length]; };
const pname = p => multi() ? p === 'LIQ' ? 'L' : greek(M.els, p) : S.label(p);
const regCol = ps => ps.length === 1 ? mix(col(ps[0]), bg, .22) : mix(avg(ps.map(col)), bg, .52);

/* ---------- kontrol ---------- */
$('tabs').innerHTML = MODES.map(([k, v]) => `<button role="tab" data-m="${k}">${v}</button>`).join('');
$('tabs').onclick = e => { const m = e.target.dataset.m; if (m === 'ref') return showRef(true); if (m) { showRef(false); st.mode = m; st.zoom = false; load(true); } };
$('lib').innerHTML = Object.entries(LIB).map(([k, d]) => `<button data-k="${k}"><b>${d.t}</b><span>${Object.keys(d.ph).join(' ')}</span></button>`).join('');
$('lib').onclick = e => { const k = e.target.closest('button')?.dataset.k; if (k) { st.key = k; st.zoom = false; load(true); } };
$('els').innerHTML = Object.keys(E).map(s => `<button data-e="${s}" title="${E[s].name}">${s}</button>`).join('');
$('els').onclick = e => { const s = e.target.dataset.e, n = nEl(); if (!s) return; let l = st.els[n]; if (l.includes(s)) { if (l.length > 1) l = l.filter(v => v !== s); } else { l = [...l, s]; if (l.length > n) l.shift(); }
  st.els[n] = l; st.zoom = false; load(true); };
$('noT').onclick = () => { st.noT = !st.noT; update(true); };
$('zoomS').onclick = () => { st.zoom = st.zoom === 's' ? false : 's'; if (st.zoom && st.c > 2.2) st.c = .4; update(true); };
$('names').onclick = () => { st.names = !st.names; update(); };
function ctl(id, label, min, max, step, val, set) {
  const d = document.createElement('div'); d.className = 'ctl';
  d.innerHTML = `<label for="${id}">${label}</label><input type="range" id="${id}" min="${min}" max="${max}" step="${step}"><input type="number" id="${id}-n" aria-label="${label}" min="${min}" max="${max}" step="${step}">`;
  const [r, n] = d.querySelectorAll('input'); r.value = n.value = val();
  r.oninput = () => { set(+r.value); n.value = r.value; update(true); };
  n.onchange = () => { const v = Math.max(min, Math.min(max, +n.value || 0)); n.value = r.value = v; set(v); update(true); };
  d.sync = () => { if (document.activeElement !== n) n.value = +(+val()).toFixed(3); r.value = val(); }; $('ctls').append(d); }
function buildCtl() {
  $('ctls').innerHTML = '';
  if (!multi()) { ctl('c-T', 'Suhu (°C)', S.T[0], S.T[1], 1, () => st.T, v => { st.T = v; st.noT = false; });
    ctl('c-C', `Komposisi (wt% ${S.b})`, 0, S.max, S.max < 10 ? .01 : .1, () => st.c, v => st.c = v); return; }
  const n = nEl(), k = 'T'+n, X = 'x'+n, l = M.els, mx = Math.ceil(Math.max(...l.map(e => E[e].Tm))*1.05/50)*50-273;
  ctl('c-T', 'Suhu (°C)', 25, mx, 5, () => st[k], v => { st[k] = v; st.noT = false; });
  l.forEach((e, i) => ctl('c-x'+i, `${e} (at%)`, 0, 100, .5, () => st[X][i], v => { const o = st[X], r = o.reduce((a, b, j) => j === i ? a : a+b, 0); st[X] = o.map((w, j) => j === i ? v : r > 0 ? w*(100-v)/r : (100-v)/(n-1)); }));
}

/* ---------- muat sistem ---------- */
function load(reset) {
  stop(); st.hl = null; $('phcard').hidden = true; mc().show = mc().bub = false; hov = null;
  theme(); cmap = {'Fe₃C':[78,84,94]}; cphase = null; sec = sl = dots = null;
  document.querySelectorAll('#tabs button').forEach(b => b.setAttribute('aria-selected', b.dataset.m === st.mode));
  $('lib').hidden = st.mode !== 'umum'; $('lib').style.display = st.mode === 'umum' ? '' : 'none'; $('elbox').hidden = st.mode === 'umum';
  document.querySelectorAll('#lib button').forEach(b => b.setAttribute('aria-pressed', b.dataset.k === st.key));
  $('tetra').hidden = st.mode !== '4'; $('fracbox').hidden = !multi(); $('zbar').hidden = multi();
  if (st.mode !== 'umum') { const n = nEl(), l = st.els[n];
    $('elhint').textContent = `Pilih ${n} unsur. Terpilih: ${l.join(', ')}${l.length < n ? `, kurang ${n-l.length} lagi` : ''}`;
    document.querySelectorAll('#els button').forEach(b => { b.setAttribute('aria-pressed', l.includes(b.dataset.e)); b.disabled = n > 2 && b.dataset.e === 'C'; b.style.opacity = b.disabled ? .35 : ''; });
    if (l.length < n) return;
    if (n === 2) { const [a, b] = l, hit = Object.keys(LIB).find(k => [LIB[k].a, LIB[k].b].sort().join() === [a, b].sort().join());
      if (!hit && l.includes('C')) { $('info').textContent = 'Karbon di sini hanya tersedia bersama Fe, karena karbida butuh data khusus. Ganti pasangannya atau pilih Fe.'; return; }
      S = hit ? cache[hit] ??= litSys(hit) : cache[l.join()] ??= calcSys(a, b); }
    else { M = cache[l.join()] ??= makeSys(l); S = null; }
  } else S = cache[st.key] ??= litSys(st.key);
  if (!multi()) { scan(S);
    if (reset) { const d = S.D; st.T = d ? d.T0 : Math.round(S.inv.find(i => i.nm === 'Eutektik')?.T-5 || (S.T[1]-25)*.45); st.c = d ? d.c0 : 35; }
    for (const r of S.rows) for (const s of r.iv) col(s.p);
  } else { M.phs.forEach(col); M.cps.forEach(c => col(c.id));
    if (reset && st.mode === '3' && l3() !== 'Cr,Fe,Ni') { st.x3 = [60,25,15]; st.T3 = guessT(); } if (reset && st.mode === '4' && st.els[4].join() !== 'Al,Cu,Mg,Si') { st.x4 = [55,20,15,10]; st.T4 = guessT(); } }
  const tier = multi() ? M.tier : S.tier;
  $('info').innerHTML = {literatur:`<b>Data literatur.</b> ${S?.D?.s || ''}.${S?.D && S.max < 100 && S.a !== 'Fe' ? ' Digambar sampai '+fmt(S.max)+' wt% '+S.b+'.' : ''}`, kalibrasi:'<b>Hasil hitungan, terkalibrasi.</b> Suhu reaksi utama biasanya mendekati data, tetapi tetap perkiraan.', sebagian:'<b>Sebagian terkalibrasi.</b> Senyawa yang dikenal disetel ke suhu lebur atau urainya, sisanya prediksi model.', prediksi:'<b>Hasil prediksi.</b> Belum ada data pembanding di aplikasi ini, jadi anggap sebagai gambaran awal.'}[tier];
  buildCtl(); update(true); chips();
}
const l3 = () => st.els[3].join(), guessT = () => Math.round((Math.min(...M.els.map(e => E[e].Tm))*.85-273)/5)*5;

/* ---------- hitung ulang ---------- */
function update(full) {
  $('noT').setAttribute('aria-pressed', st.noT); $('zoomS').setAttribute('aria-pressed', st.zoom === 's'); $('names').setAttribute('aria-pressed', st.names); $('names').hidden = multi(); $('zoomS').hidden = multi() || S.key !== 'feC';
  document.querySelectorAll('#ctls .ctl').forEach(d => d.sync());
  if (!multi()) { cur = binState(effT(), st.c); drawBin(); live(); if (!st.play) { lineTable(); later('heat', () => heat(true), 90); } }
  else later('sec', () => { const T = effT()+273.15; cur = multiState(effT());
    if (st.mode === '3') { if (sec?.T !== T) { sec = section(M, T); sec.T = T; } }
    else { const d = xs()[3]; if (sl?.T !== T || Math.abs(sl.d-d) > .002) { sl = slice(T, d); } if (dots?.T !== T) dots = cloudDots(T); }
    drawMulti(); panels(); if (full) later('strip', strip, 120); lineTable(); heat(true); }, 30);
  if (st.play) { if (!multi()) panels(); return; }
  if (!multi() && full) { panels(); later('strip', strip, 120); }
}
function binState(T, c) { const s = state(S, T, c); return {T, c, s, ph:s.ph}; }
function multiState(T) { const r = equil(M, xs(), T+273.15); return {T, ph:r.phases.map(p => ({p:p.ph, f:p.f, x:p.x}))}; }
function slice(T, d) { const N = 24, o = lattice(3, N).map(x => { const y = [...x.map(v => v*(1-d)), d], ph = equil(M, y, T, true).phases.map(p => p.ph); return {x, ps:[...new Set(ph)].sort()}; }); o.T = T; o.d = d; o.N = N; return o; }
function cloudDots(T) { const o = lattice(4, 9).map(x => ({x, ps:[...new Set(equil(M, x, T, true).phases.map(p => p.ph))].sort()})); o.T = T; return o; }

/* ---------- kanvas ---------- */
function fit(cv, ratio, maxH = 620) { const w = cv.clientWidth || 340, h = Math.min(maxH, w*ratio), d = Math.min(2, devicePixelRatio || 1); cv.style.height = h+'px'; cv.width = w*d; cv.height = h*d; const g = cv.getContext('2d'); g.scale(d, d); g.font = '700 15px Barlow, sans-serif'; g.lineJoin = 'round'; return [g, w, h]; }
const stageH = () => document.body.classList.contains('full') ? innerHeight-230 : innerWidth >= 1000 ? Math.max(340, innerHeight-390) : Math.max(360, innerHeight*.56);
const ticks = (a, b, n) => { const r = (b-a)/n, p = 10**Math.floor(Math.log10(r)), s = [1, 2, 2.5, 5, 10].map(m => m*p).find(v => v >= r), o = []; for (let v = Math.ceil(a/s-1e-9)*s; v <= b+1e-9; v += s) o.push(+v.toFixed(6)); return o; };
function halo(g, t, x, y) { g.lineWidth = 4; g.strokeStyle = rgb(bg); g.strokeText(t, x, y); g.fillStyle = rgb(ink); g.fillText(t, x, y); }
function drawBin() {
  const [g, w, h] = fit($('dia'), innerWidth < 600 ? 1.08 : .8, stageH()), L = 48, Rr = 12, Tt = 12, B = 44, W = w-L-Rr, H = h-Tt-B;
  let x0 = 0, x1 = S.max, y0 = S.T[0], y1 = S.T[1];
  if (st.zoom === 's') { x1 = 2.3; y0 = 500; y1 = 1560; }
  else if (st.zoom === 'w' && st.win) [x0, x1, y0, y1] = st.win;
  const X = c => L+(c-x0)/(x1-x0)*W, Y = T => Tt+(y1-T)/(y1-y0)*H; view = {inv:(px, py) => [x0+(px-L)/W*(x1-x0), y1-(py-Tt)/H*(y1-y0)], pos:(T, c) => [X(c), Y(T)], box:[L, Tt, W, H], w, h, win:[x0, x1, y0, y1]};
  g.save(); g.beginPath(); g.rect(L, Tt, W, H); g.clip();
  /* daerah per kelompok baris bertopologi sama */
  const runs = []; for (const r of S.rows) { const k = sig(r.iv), q = runs[runs.length-1]; q && q.k === k ? q.r.push(r) : runs.push({k, r:[r]}); }
  const comps = [], nums = [], used = [], calls = [];
  let prev = [];
  for (const q of runs) { const m = q.r[0].iv.length, now = [];
    for (let i = 0; i < 2*m-1; i++) { const k = i >> 1, two = i & 1, lo = v => two ? v[k].hi : v[k].lo, hi = v => two ? v[k+1].lo : v[k].hi, ps = two ? [q.r[0].iv[k].p, q.r[0].iv[k+1].p] : [q.r[0].iv[k].p];
      g.beginPath(); q.r.forEach((r, j) => g[j ? 'lineTo' : 'moveTo'](X(lo(r.iv)), Y(r.T))); [...q.r].reverse().forEach(r => g.lineTo(X(hi(r.iv)), Y(r.T))); g.closePath(); g.fillStyle = g.strokeStyle = rgb(regCol([...new Set(ps)])); g.lineWidth = 1; g.fill(); if (q.r.length > 1) g.stroke();
      const key = ps.join(' + '), a = q.r[0], pts = q.r.map(r => [r.T, lo(r.iv), hi(r.iv)]);
      const c = prev.find(p => p.key === key && p.last[1] <= hi(a.iv)+.1 && p.last[2] >= lo(a.iv)-.1); const o = c ? c.c : {key, ps, pts:[]}; if (!c) comps.push(o); o.pts.push(...pts); now.push({key, last:pts[pts.length-1], c:o}); }
    prev = now; }
  const LN = {};
  for (const q of runs) if (q.r.length > 1) for (let i = 0; i < q.r[0].iv.length; i++) for (const e of ['lo', 'hi']) { const V = q.r[0].iv, o = V[e === 'lo' ? i-1 : i+1], nm = o ? edgeName(V[i].p, o.p) : '', c0 = LC[nm]; let on = false; g.strokeStyle = rgb(st.names && c0 ? mix(c0, ink, .12) : ink); g.lineWidth = st.names && c0 ? 2.8 : 1.7; g.beginPath(); const pts = [];
    for (const r of q.r) { const c = r.iv[i][e]; if (e === 'lo' ? c > S.max*2e-4 : c < S.max*.9998) { g[on ? 'lineTo' : 'moveTo'](X(c), Y(r.T)); on = true; pts.push([X(c), Y(r.T)]); } } g.stroke(); if (nm) (LN[nm+(S.liq(V[i].p) ? o.p : V[i].p)+(nm === 'Solvus' ? e : '')] ??= {nm, p:[]}).p.push(...pts); }
  g.strokeStyle = rgb(ink); g.lineWidth = 2;
  g.beginPath(); for (const i of S.inv) { g.moveTo(X(i.ca), Y(i.T)); g.lineTo(X(i.cb), Y(i.T)); } g.stroke();
  if (S.D?.line || S.key === 'feC') { S.D.line ??= [];  g.setLineDash([5, 4]); g.beginPath(); for (const [T, a, b] of [...S.D.line, ...(S.key === 'feC' ? [[770, 0, .46], [210, .0, 6.7]] : [])]) { g.moveTo(X(a), Y(T)); g.lineTo(X(b), Y(T)); } g.stroke(); g.setLineDash([]); }
  g.textAlign = 'center'; g.textBaseline = 'middle';
  for (const o of comps) { const t = o.ps.map(S.label).join(' + '), tw = g.measureText(t).width+8; let best = 0, at; const P = o.pts.map(p => [Y(p[0]), Math.max(L, X(p[1])), Math.min(L+W, X(p[2]))]).filter(p => p[0] > Tt && p[0] < Tt+H);
    for (let i = 0; i < P.length; i += 2) { const cx = (P[i][1]+P[i][2])/2, wd = P[i][2]-P[i][1]; if (wd < tw) continue; let a = i, b = i; while (a > 0 && P[a-1][1] < cx-tw/3 && P[a-1][2] > cx+tw/3) a--; while (b < P.length-1 && P[b+1][1] < cx-tw/3 && P[b+1][2] > cx+tw/3) b++;
      const up = Math.min(P[i][0]-P[b][0], P[a][0]-P[i][0]), sc = Math.min(wd/tw, 3)*Math.min(up, 60); if (up >= 7 && sc > best) { best = sc; at = [cx, P[i][0]]; } }
    if (at) { g.fillStyle = rgb(ink); used.push([at[0]-tw/2, at[1], tw]); g.fillText(t, ...at); continue; }
    if (o.ps.length === 1) { calls.push([t, o, P]); continue; }
    let b = 0; P.forEach(p => { const wd = p[2]-p[1], up = Math.abs(P[0][0]-P[P.length-1][0]); if (up > 14 && wd > 9 && wd-Math.abs(p[0]-(P[0][0]+P[P.length-1][0])/2)*.25 > b) { b = wd-Math.abs(p[0]-(P[0][0]+P[P.length-1][0])/2)*.25; at = [(p[1]+p[2])/2, p[0]]; } });
    if (at) { nums.push(t); g.fillStyle = rgb(ink); used.push([at[0]-6, at[1], 12]); g.fillText(nums.length, ...at); } }
  regs(nums);
  /* sorot satu fasa */
  if (st.hl) { g.save(); g.globalAlpha = .68; g.fillStyle = rgb(bg); g.beginPath(); g.rect(L, Tt, W, H); for (const o of comps) if (o.ps.length === 1 && o.ps[0] === st.hl) { const p = o.pts.map(q => [Y(q[0]), X(q[1]), X(q[2])]); p.forEach((q, i) => g[i ? 'lineTo' : 'moveTo'](q[1]-1.5, q[0])); [...p].reverse().forEach(q => g.lineTo(q[2]+1.5, q[0])); g.closePath(); } g.fill('evenodd'); g.restore(); }
  calls.sort((p, q) => q[2].length-p[2].length); const seen = {};
  for (const [t, o, Q] of calls) { const P = Q.filter(p => p[2]-p[1] > -.5); if (!P.length || S.liq(o.ps[0]) || (seen[t] || 0) > 1) continue; const wm = Math.max(...P.map(p => p[2]-p[1])), ok = P.filter(p => p[2]-p[1] >= wm*.75), at = ok[ok.length >> 1], x = (at[1]+at[2])/2, y = at[0], tw = g.measureText(t).width+10; let hit = null;
    for (const [dx, dy] of [[-34,-30],[34,-30],[-34,30],[34,30],[-52,-58],[52,-58],[-52,58],[52,58],[-80,-24],[80,-24],[-80,40],[80,40],[-70,-92],[70,-92],[-70,92],[-110,-60],[-110,60],[-120,-120],[110,-60],[-150,-20]]) { const cx = x+dx, cy = y+dy; if (cx-tw/2 < L+2 || cx+tw/2 > L+W-2 || cy < Tt+12 || cy > Tt+H-12 || used.some(u => cx-tw/2 < u[0]+u[2]+4 && u[0] < cx+tw/2+4 && Math.abs(u[1]-cy) < 21)) continue; hit = [cx, cy]; break; }
    if (!hit) continue; seen[t] = (seen[t] || 0)+1; const [cx, cy] = hit; used.push([cx-tw/2, cy, tw]); g.strokeStyle = rgb(ink); g.lineWidth = 1.3; g.beginPath(); g.moveTo(x, y); g.lineTo(cx, cy); g.stroke(); g.beginPath(); g.arc(x, y, 3, 0, 7); g.fillStyle = rgb(ink); g.fill(); g.beginPath(); g.roundRect(cx-tw/2, cy-11, tw, 22, 5); g.fillStyle = rgb(mix(col(o.ps[0]), bg, .35)); g.fill(); g.stroke(); g.fillStyle = rgb(ink); g.fillText(t, cx, cy); }
  if (st.names) names(g, LN, X, Y, L, Tt, W, H, used);
  /* titik & tie line */
  const px = X(st.c), T = effT(), py = Y(T);
  g.strokeStyle = rgb(ink); g.setLineDash([4, 4]); g.lineWidth = 1.2; g.beginPath(); g.moveTo(px, Tt); g.lineTo(px, Tt+H); g.stroke(); g.setLineDash([]);
  if (cur.s.two && !st.noT) { const [a, b] = cur.s.two; g.lineWidth = 3; g.strokeStyle = 'rgb(207,61,16)'; g.beginPath(); g.moveTo(X(a.hi), py); g.lineTo(X(b.lo), py); g.stroke(); for (const c of [a.hi, b.lo]) { g.beginPath(); g.arc(X(c), py, 4.5, 0, 7); g.fillStyle = 'rgb(207,61,16)'; g.fill(); } }
  if (!st.noT) { g.beginPath(); g.arc(px, py, 7.5, 0, 7); g.fillStyle = '#fff'; g.fill(); g.lineWidth = 4; g.strokeStyle = 'rgb(207,61,16)'; g.stroke(); }
  g.restore();
  g.strokeStyle = rgb(ink); g.lineWidth = 1.5; g.strokeRect(L, Tt, W, H); g.fillStyle = rgb(dim); g.font = '500 13px Barlow, sans-serif'; g.textBaseline = 'top'; g.textAlign = 'center';
  for (const v of ticks(x0, x1, w < 500 ? 5 : 9)) g.fillText(String(v).replace('.', ','), X(v), Tt+H+6);
  g.fillText(`wt% ${S.b}`, L+W/2, Tt+H+24); g.textAlign = 'left'; g.fillText(S.a, L, Tt+H+24); g.textAlign = 'right'; g.fillText(st.zoom ? '' : S.max === 6.7 ? 'Fe₃C' : S.max < 100 ? '' : S.b, L+W, Tt+H+24);
  g.textBaseline = 'middle'; for (const v of ticks(y0, y1, 7)) if (Y(v) > Tt+16) g.fillText(v, L-6, Y(v)); g.fillText('°C', L-6, Tt+4); later('ov', overlay, 15);
}
function names(g, LN, X, Y, L, Tt, W, H, used) {
  g.font = '700 13px Barlow, sans-serif'; g.textAlign = 'left'; const bx = [X(st.c)-12, Y(effT()), 24]; if (!st.noT) used.push(bx);
  const put = (t, xs, c, ver) => { const tw = g.measureText(t).width; for (const [x0, y] of xs) for (const [dx, dy] of ver ? [[-tw/2, -11], [-tw/2, 12], [6, -11], [-tw-6, -11], [6, 12], [-tw-6, 12]] : [[8, 0], [-tw-8, 0], [-tw/2, -12], [-tw/2, 12], [10, -12], [10, 12]]) { const x = x0+dx, v = y+dy; if (x < L+2 || x+tw > L+W-2 || v < Tt+8 || v > Tt+H-8 || used.some(u => x < u[0]+u[2]+3 && u[0] < x+tw+3 && Math.abs(u[1]-v) < 15)) continue; used.push([x, v, tw]); g.lineWidth = 4; g.strokeStyle = rgb(bg); g.strokeText(t, x, v); g.fillStyle = rgb(c); g.fillText(t, x, v); return true; } };
  const inn = p => p[0] > L && p[0] < L+W && p[1] > Tt && p[1] < Tt+H, F = S.key === 'feC';
  for (const i of S.inv) { const a = Math.max(L, X(i.ca)), b = Math.min(L+W, X(i.cb)), y = Y(i.T), p = [X(i.c), y]; if (inn(p)) { g.beginPath(); g.arc(p[0], p[1], 4, 0, 7); g.fillStyle = rgb(ink); g.fill(); } if (y < Tt || y > Tt+H || b-a < 12) continue; const s = [.75, .55, .35, .9].map(f => [a+(b-a)*f, y]).map(q => [q[0], q[1]]), n = i.nm+(F && i.nm === 'Eutektoid' ? ' (A1)' : ''); put(`${n} ${fmt(i.T, 0)} °C`, [p, ...s], ink, 1) || put(n, [p, ...s], ink, 1); }
  const cnt = {}, mxl = {A4:1, Solvus:4}; const ord = {A3:0, Acm:0, A4:0, Liquidus:1, Solidus:2, Solvus:3}; for (const l of Object.values(LN).sort((a, b) => ord[a.nm]-ord[b.nm])) { const p = l.p.filter(inn); if (p.length < 4 || Math.hypot(p[0][0]-p[p.length-1][0], p[0][1]-p[p.length-1][1]) < 16 || (cnt[l.nm] || 0) >= (mxl[l.nm] || 9)) continue; if (put(l.nm, [.5, .35, .65, .2, .8].map(f => p[Math.floor(f*(p.length-1))]), LC[l.nm] ? mix(LC[l.nm], ink, .3) : ink)) cnt[l.nm] = (cnt[l.nm] || 0)+1; }
  if (F) { put('A2 770 °C', [[X(.23), Y(770)], [X(.46), Y(770)]], ink, 1); put('A0 210 °C', [[X(5.2), Y(210)], [X(1), Y(210)]], ink, 1); }
  g.font = '600 14px Barlow, sans-serif';
}
const regs = l => $('regs').innerHTML = l.map((t, i) => `<span><b>${i+1}</b> ${t}</span>`).join('');
/* segitiga */
function triGeom(w) { const m = 34, s = Math.min(w-2*m, 760, (stageH()-62)/.866), x0 = (w-s)/2, h = s*.866; return {s, h, x0, P:x => [x0+s*(x[1]+x[2]/2), 26+h*(1-x[2])], inv:(px, py) => { const c = 1-(py-26)/h, b = (px-x0)/s-c/2; return [1-b-c, b, c]; }}; }
function drawMulti() {
  const cv = $('dia'), w0 = cv.clientWidth, G = triGeom(w0), [g, w] = fit(cv, (G.h+62)/w0, 900), P = G.P, d = st.mode === '4' ? xs()[3] : 0, l = M.els;
  view = {inv:(px, py) => G.inv(px, py), pos:x => P(x.slice(0, 3).map(v => v/Math.max(1e-9, x[0]+x[1]+x[2]))), box:[0, 0, w, G.h+60], w, h:G.h+62}; const reg = {};
  const poly = (pts, c, sk) => { g.beginPath(); pts.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](...P(p))); g.closePath(); g.fillStyle = c; g.fill(); g.strokeStyle = sk || c; g.lineWidth = sk ? 1.3 : .8; g.stroke(); };
  const ctr = v => [0, 1, 2].map(j => (v[0].x[j]+v[1].x[j]+v[2].x[j])/3), area = v => Math.abs((v[1].x[0]-v[0].x[0])*(v[2].x[1]-v[0].x[1])-(v[2].x[0]-v[0].x[0])*(v[1].x[1]-v[0].x[1]));
  const add = (k, ps, c, a) => { const r = reg[k] ??= {ps, a:0, l:[]}; r.a += a; r.l.push([c, a]); };
  if (st.mode === '3') {
    for (const t of sec) if (t.cl.length < 3) { const ps = t.cl.map(k => k[0].ph); if (area(t.v) < 1e-7) continue; poly(t.v.map(v => v.x), rgb(regCol(ps))); add(t.key, ps, ctr(t.v), area(t.v)); }
    g.strokeStyle = rgb(mix(ink, bg, .45)); g.lineWidth = .8;
    const tl = sec.filter(t => t.cl.length === 2), sk = Math.ceil(tl.length/70); tl.forEach((t, i) => { if (i%sk) return; const [a, b] = t.cl; g.beginPath(); g.moveTo(...P(a[0].x)); g.lineTo(...P(b[0].x)); g.stroke(); });
    for (const t of sec) if (t.cl.length === 3) { const ps = t.cl.map(k => k[0].ph); poly(t.v.map(v => v.x), rgb(regCol(ps)), rgb(ink)); add(t.key+(area(t.v) > .01 ? t.v.map(v => v.id).join() : ''), ps, ctr(t.v), area(t.v)); }
    /* batas daerah fasa tunggal */
    const ed = new Map(); for (const t of sec) for (let i = 0; i < 3; i++) { const a = t.v[i], b = t.v[(i+1)%3], k = a.id < b.id ? a.id+'_'+b.id : b.id+'_'+a.id; (ed.get(k) || ed.set(k, {a, b, k:[]}).get(k)).k.push(t.cl.length === 1 ? t.key : '2'); }
    g.strokeStyle = rgb(ink); g.lineWidth = 1.7; g.beginPath(); for (const e of ed.values()) if (e.k.length === 2 && e.k[0] !== e.k[1]) { g.moveTo(...P(e.a.x)); g.lineTo(...P(e.b.x)); } g.stroke();
  } else { const r = G.s/sl.N/1.732; g.save(); g.beginPath(); [[1,0,0],[0,1,0],[0,0,1]].forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](...P(p))); g.closePath(); g.clip();
    for (const q of sl) { const [x, y] = P(q.x); g.beginPath(); for (let i = 0; i < 6; i++) g[i ? 'lineTo' : 'moveTo'](x+r*1.03*Math.sin(i*Math.PI/3), y+r*1.03*Math.cos(i*Math.PI/3)); g.closePath(); { const k = q.ps.join(), j = [...k].reduce((a, c) => (a*31+c.charCodeAt(0))%997, 7); g.fillStyle = rgb(q.ps.length === 1 ? regCol(q.ps) : mix(avg(q.ps.map(col)), bg, .25+j%5*.09)); } g.fill(); add(q.ps.join(' + '), q.ps, q.x, 1/sl.length); } g.restore(); }
  g.textAlign = 'center'; g.textBaseline = 'middle'; const used = [], nums = [];
  for (const r of Object.values(reg).sort((a, b) => b.a-a.a)) { if (r.a < (st.mode === '4' ? .012 : .004)) continue; const m = [0, 1, 2].map(j => r.l.reduce((s, [c, a]) => s+c[j]*a, 0)/r.a), c = r.l.reduce((b, q) => { const e = q[0].reduce((s, v, j) => s+(v-m[j])**2, 0); return e < b[1] ? [q[0], e] : b; }, [0, 9])[0], [x, y] = P(c), nm = r.ps.map(pname).join(' + '), tn = g.measureText(nm).width; const num = tn > G.s*Math.sqrt(r.a)*.95, t = num ? String(nums.length+1) : nm, tw = g.measureText(t).width;
    if (used.some(u => Math.abs(u[0]-x) < (u[2]+tw)/2+4 && Math.abs(u[1]-y) < 17)) continue; const X = Math.max(tw/2+4, Math.min(w-tw/2-4, x)); used.push([X, y, tw]); if (num) nums.push(nm); halo(g, t, X, y); }
  regs(nums);
  g.strokeStyle = rgb(ink); g.lineWidth = 2; g.beginPath(); [[1,0,0],[0,1,0],[0,0,1]].forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](...P(p))); g.closePath(); g.stroke();
  g.fillStyle = rgb(dim); g.font = '500 13px Barlow, sans-serif'; for (const n of [20, 40, 60, 80]) { const v = n/100/(1-d); if (v > .97) continue; let p = P([1-v, v, 0]); g.fillText(n, p[0], p[1]+13); p = P([0, 1-v, v]); g.fillText(n, p[0]+15, p[1]); p = P([v, 0, 1-v]); g.fillText(n, p[0]-15, p[1]); }
  g.fillStyle = rgb(ink); g.font = '700 18px Barlow, sans-serif'; let p = P([1,0,0]); g.fillText(l[0], p[0]-8, p[1]+16); p = P([0,1,0]); g.fillText(l[1], p[0]+8, p[1]+16); p = P([0,0,1]); g.fillText(l[2], p[0], p[1]-14);
  if (d || st.mode === '4') { g.font = '600 14px Barlow, sans-serif'; g.textAlign = 'left'; g.fillText(`Irisan ${l[3]} = ${fmt(d*100)} at%`, 4, 10); }
  if (st.mode === '3' && cur.ph.length > 1) { const v = cur.ph.map(q => P(q.x)); g.strokeStyle = 'rgb(207,61,16)'; g.fillStyle = 'rgb(207,61,16)'; g.lineWidth = 2.5; g.beginPath(); v.forEach((q, i) => g[i ? 'lineTo' : 'moveTo'](...q)); g.closePath(); g.stroke(); v.forEach(q => { g.beginPath(); g.arc(...q, 4.5, 0, 7); g.fill(); }); }
  const x = xs(), q = P(x.slice(0, 3).map(v => v/Math.max(1e-9, 1-d))); g.beginPath(); g.arc(...q, 7.5, 0, 7); g.fillStyle = '#fff'; g.fill(); g.strokeStyle = 'rgb(207,61,16)'; g.lineWidth = 4; g.stroke();
  if (st.mode === '4') drawTetra(); later('ov', overlay, 15);
}
const rotp = ([x, y, z], [a, b]) => { const u = x*Math.cos(a)+z*Math.sin(a), v = -x*Math.sin(a)+z*Math.cos(a); return [u, y*Math.cos(b)-v*Math.sin(b), y*Math.sin(b)+v*Math.cos(b)]; };
const TV = [[-.5,-.35,.289],[.5,-.35,.289],[0,-.35,-.577],[0,.466,0]];
function drawTetra() {
  if (!dots) return; const [g, w, h] = fit($('dia2'), .85, 460), s = Math.min(w, h)*.86, P = x => { const v = [0, 1, 2].map(j => x.reduce((a, c, i) => a+c*TV[i][j], 0)), r = rotp(v, st.rot); return [w/2+r[0]*s, h/2+8-r[1]*s, r[2]]; }, d = xs()[3];
  const cor = [0,1,2,3].map(i => [0,1,2,3].map(j => +(i === j)));
  g.strokeStyle = rgb(ink); g.lineWidth = 1.6; for (let i = 0; i < 4; i++) for (let j = i+1; j < 4; j++) { g.beginPath(); g.moveTo(...P(cor[i]).slice(0, 2)); g.lineTo(...P(cor[j]).slice(0, 2)); g.stroke(); }
  dots.map(q => [P(q.x), q]).sort((a, b) => a[0][2]-b[0][2]).forEach(([p, q]) => { g.beginPath(); g.arc(p[0], p[1], s*.017*(1+p[2]*.5), 0, 7); g.fillStyle = rgb(q.ps.length === 1 ? col(q.ps[0]) : mix(avg(q.ps.map(col)), bg, .45)); g.fill(); });
  const t = [0,1,2].map(i => P(cor[i].map((v, j) => j === 3 ? d : v*(1-d)))); g.beginPath(); t.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](p[0], p[1])); g.closePath(); g.setLineDash([6, 4]); g.lineWidth = 2; g.strokeStyle = 'rgb(207,61,16)'; g.stroke(); g.setLineDash([]);
  const q = P(xs()); g.beginPath(); g.arc(q[0], q[1], 7, 0, 7); g.fillStyle = '#fff'; g.fill(); g.lineWidth = 4; g.stroke();
  g.font = '700 18px Barlow, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; cor.forEach((c, i) => { const p = P(c), dx = p[0]-w/2, dy = p[1]-h/2, n = Math.hypot(dx, dy) || 1; halo(g, M.els[i], p[0]+dx/n*15, p[1]+dy/n*15); });
}
const pinch = new Map();
function drag(cv, f, once) { let p; cv.addEventListener('pointerdown', e => { p = [e.clientX, e.clientY]; cv.setPointerCapture(e.pointerId); if (once) f(e.offsetX, e.offsetY); }); cv.addEventListener('pointermove', e => { if (!p) return; once ? f(e.offsetX, e.offsetY) : f(e.clientX-p[0], e.clientY-p[1]); p = [e.clientX, e.clientY]; }); for (const n of ['pointerup', 'pointercancel']) cv.addEventListener(n, () => p = null); }
drag($('dia'), (x, y) => { if (!view || pinch.size > 1) return; if (!multi()) { const [c, T] = view.inv(x, y); st.c = +Math.max(0, Math.min(S.max, c)).toFixed(S.max < 10 ? 2 : 1); if (!st.noT) st.T = Math.round(Math.max(S.T[0], Math.min(S.T[1], T))); }
  else { let v = view.inv(x, y).map(a => Math.max(0, a)); const s = v.reduce((a, b) => a+b), n = nEl(), d = n === 4 ? st.x4[3] : 0; v = v.map(a => a/s*(100-d)); st['x'+n] = n === 4 ? [...v, d] : v; } update(true); }, true);
drag($('dia2'), (dx, dy) => { st.rot = [st.rot[0]+dx*.01, Math.max(-1.4, Math.min(1.4, st.rot[1]+dy*.01))]; drawTetra(); });

/* ---------- mikrostruktur ---------- */
const hash = (a, b, s) => { let h = Math.imul(a, 374761393) ^ Math.imul(b, 668265263) ^ Math.imul(s, 1274126177); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0)/4294967296; };
function voro(x, y, s) { const X = Math.floor(x), Y = Math.floor(y); let d1 = 9, d2 = 9, id = 0, cx = 0, cy = 0; for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) { const a = X+i, b = Y+j, px = a+.12+.76*hash(a, b, s), py = b+.12+.76*hash(a, b, s+7), d = Math.hypot(x-px, y-py); if (d < d1) { d2 = d1; d1 = d; id = hash(a, b, s+3); cx = x-px; cy = y-py; } else if (d < d2) d2 = d; } return {d1, d2, id, cx, cy, gb:d2-d1}; }
const noise = (x, y, s) => { const X = Math.floor(x), Y = Math.floor(y), f = x-X, g = y-Y, u = f*f*(3-2*f), v = g*g*(3-2*g), h = (a, b) => hash(a, b, s); return (h(X, Y)*(1-u)+h(X+1, Y)*u)*(1-v)+(h(X, Y+1)*(1-u)+h(X+1, Y+1)*u)*v; };
/* spec: {kind, base, a, b, f, ...} ; ambang memakai kuantil sehingga luas = fraksi */
function paint(cv, sp) {
  const n = cv.width, g = cv.getContext('2d'), im = g.createImageData(n, n), D = im.data, MK = new Uint8Array(n*n), z = 6.5/(sp.zoom || 1), F = new Float32Array(n*n), wht = [250,250,248], blk = [34,38,42];
  const lite = c => mix(c, wht, .5), dk = c => mix(c, blk, .35), at = (x, y) => [x/n*z, y/n*z];
  const den = (x, y) => { const w = voro(x*1.15+.35*noise(x*1.5, y*1.5, 5), y*1.15+.35*noise(x*1.5+9, y*1.5, 6), 11), t = Math.atan2(w.cy, w.cx)+w.id*3; return w.d1*(1-.3*Math.cos(4*t)) - Math.min(w.gb, .3)*.5; };
  const fld = {isl:den, gb:(x, y) => voro(x*.8+.12*noise(x*4, y*4, 2), y*.8+.12*noise(x*4+5, y*4, 3), 21).gb, cell:(x, y) => voro(x*1.6, y*1.6, 21).id, ppt:(x, y) => Math.min(voro(x*4.5, y*4.5, 31).d1, voro(x*.8, y*.8, 21).gb*2.2+.08), plate:(x, y) => { const w = voro(x*.9, y*.9, 41), t = w.id*3.14; return Math.abs(w.cx*Math.sin(t)-w.cy*Math.cos(t))*3+Math.abs(w.cx*Math.cos(t)+w.cy*Math.sin(t))*.35; }}[sp.field];
  let th = 0; if (fld) { for (let i = 0; i < n*n; i++) { const [x, y] = at(i%n, i/n|0); F[i] = fld(x, y); } const s = Float32Array.from(F).sort(); th = s[Math.min(n*n-1, Math.max(0, Math.round(sp.f*n*n)))]; if (sp.f <= 0) th = -9; if (sp.f >= 1) th = 99; }
  let cl = 0; const grain = (c, x, y, k = .8, tw) => { const w = voro(x*k, y*k, 21); if (w.gb < .035) { if (!fld) cl = 2; return dk(dk(c)); } let s = mix(lite(c), c, w.id*.55); if (tw && w.id > .45) { const t = w.id*9, q = w.cx*Math.cos(t)+w.cy*Math.sin(t); if (Math.abs(q-.05) < .11) { if (!fld) cl = 3; s = mix(s, wht, .35); } } return s; };
  const lam = (c1, c2, f, x, y) => { const w = voro(x*.8, y*.8, 21), t = w.id*3.14, q = (w.cx*Math.cos(t)+w.cy*Math.sin(t))*(n < 200 ? 32 : 58)+1.6*noise(x*3, y*3, 8); const on = Math.cos(q) > Math.cos(Math.PI*f); if (!fld && sp.field !== 'mix') cl = on ? 4 : 5; return on ? dk(c2) : lite(c1); };
  const fill = (m, x, y) => m.k === 'g' ? grain(m.c, x, y, m.z, m.tw) : m.k === 'lam' ? lam(m.c, m.c2, m.f, x, y) : m.k === 'L' ? mix(m.c, [255,226,150], noise(x*.7, y*.7, 4)*.55) : m.k === 'led' ? voro(x*3.4, y*3.4, 51).d1 < Math.sqrt(m.f/Math.PI)*1.02 ? m.hot ? lite(m.c) : lam(m.c, m.c2, .12, x, y) : lite(m.c2) : m.c && m.k === 'dk' ? dk(m.c) : lite(m.c);
  for (let i = 0; i < n*n; i++) { const [x, y] = at(i%n, i/n|0); let c; cl = fld && F[i] < th ? 0 : 1;
    if (sp.field === 'mix') { let v = voro(x*1.3, y*1.3, 21), q = v.id, k = 0; while (k < sp.m.length-1 && q > sp.m[k].f) q -= sp.m[k++].f; cl = v.gb < .04 ? 9 : k; c = v.gb < .04 ? blk : fill({...sp.m[k], k:'p'}, x, y); }
    else c = !fld ? fill(sp.b, x, y) : F[i] < th ? fill(sp.a, x, y) : F[i] < th+sp.f*.03 && sp.field === 'isl' ? dk(dk(sp.a.c)) : fill(sp.b, x, y);
    MK[i] = cl; D[i*4] = c[0]; D[i*4+1] = c[1]; D[i*4+2] = c[2]; D[i*4+3] = 255; }
  g.putImageData(im, 0, 0); return MK;
}
const G1 = (p, tw) => ({k:'g', c:col(p), z:.8, tw});
/* fraksi mikrokonstituen dari reaksi eutektik/eutektoid yang sudah dilewati */
function passed(T, c) { return S.inv.filter(i => (i.nm === 'Eutektik' || i.nm === 'Eutektoid') && i.T > T && c > i.ca+1e-6 && c < i.cb-1e-6).sort((a, b) => a.T-b.T)[0]; }
function micro(q) {
  const ph = q.ph.filter(p => p.f > 1e-4), nm = multi() ? p => p === 'LIQ' ? 'Cairan' : M.sol(p) ? 'Larutan padat '+p : p : S.full, liq = p => p === 'L' || p === 'LIQ', part = ph.map(p => ({n:nm(p.p), f:p.f, c:col(p.p)}));
  if (ph.length === 1) { const p = ph[0].p; return liq(p) ? {sp:{b:{k:'L', c:HOT}}, part, t:'Cair seluruhnya, belum ada butir.'} : {sp:{b:G1(p, (multi() ? p : S.struct(p)) === 'FCC')}, part, t:'Satu fasa: butir-butir seragam yang dipisahkan batas butir.'}; }
  const L = ph.find(p => liq(p.p));
  if (L) { const so = ph.filter(p => !liq(p.p)); return {sp:{field:'isl', f:1-L.f, a:{k:'p', c:avg(so.map(p => col(p.p)))}, b:{k:'L', c:HOT}}, part, t:`Dendrit ${so.map(p => pname(p.p)).join(' dan ')} tumbuh di dalam cairan.`}; }
  if (!multi()) { const [A, B] = ph, i = passed(q.T, q.c);
    if (i && A.p === i.a && B.p === i.b) { const e = i.c, left = q.c < e, pr = left ? A : B, w = left ? (e-q.c)/(e-i.ca) : (q.c-e)/(i.cb-e), ca = i.ca, fb = (e-ca)/(i.cb-ca), lamm = {k:'lam', c:col(i.a), c2:col(i.b), f:fb}, fe = S.key === 'feC';
      const en = fe ? i.nm === 'Eutektoid' ? 'Perlit' : 'Ledeburit' : `${i.nm} ${pname(i.a)} + ${pname(i.b)}`, pp = [{n:`${nm(pr.p)} ${i.nm === 'Eutektoid' ? 'proeutektoid' : 'primer'}`, f:w, c:col(pr.p)}, {n:en, f:1-w, c:mix(col(i.a), col(i.b), .5)}], mc = {i, w, pr, left, en};
      if (fe && q.c > 2.14) { const eu = S.inv.find(v => v.nm === 'Eutektik'), hypo = q.c < eu.c, wp = hypo ? (eu.c-q.c)/(eu.c-2.14) : (q.c-eu.c)/(6.7-eu.c); const hot = i.nm === 'Eutektik', led = {k:'led', c:col(hot ? 'γ' : 'α'), c2:col('Fe₃C'), f:.45, hot};
        return {sp:{field:hypo ? 'isl' : 'plate', f:wp, a:hypo ? hot ? {k:'p', c:col('γ')} : {...lamm, f:.12} : {k:'p', c:col('Fe₃C')}, b:led}, part:[{n:hypo ? hot ? 'Austenit primer' : 'Bekas austenit primer (kini perlit + Fe₃C)' : 'Sementit primer', f:wp, c:col(hypo ? hot ? 'γ' : 'α' : 'Fe₃C')}, {n:'Ledeburit', f:1-wp, c:mix(col('α'), col('Fe₃C'), .6)}], t:'Besi cor putih: '+(hypo ? hot ? 'dendrit austenit' : 'dendrit bekas austenit' : 'pelat sementit primer')+' di dalam ledeburit.', mc}; }
      if (w < .015) return {sp:{b:lamm}, part:pp.slice(1), t:`${en}: lapisan ${pname(i.a)} dan ${pname(i.b)} berselang-seling.`, mc};
      const od = i.nm === 'Eutektoid'; return {sp:{field:od ? w > .35 ? 'cell' : 'gb' : 'isl', f:w, a:od && w > .35 ? {k:'g', c:col(pr.p), z:1.6} : {k:'p', c:col(pr.p)}, b:lamm}, part:pp, t:od ? `${nm(pr.p)} terbentuk lebih dulu di batas butir, sisanya menjadi ${en[0].toLowerCase()+en.slice(1)}.` : `${nm(pr.p)} primer di dalam matriks eutektik berlapis.`, mc}; } }
  const s = [...ph].sort((a, b) => b.f-a.f);
  if (s[0].f > .62) return {sp:{field:'ppt', f:1-s[0].f, a:{k:'dk', c:avg(s.slice(1).map(p => col(p.p)))}, b:G1(s[0].p)}, part, t:`Matriks ${pname(s[0].p)} dengan endapan ${s.slice(1).map(p => pname(p.p)).join(', ')} di dalam dan di batas butir.`};
  return {sp:{field:'mix', m:s.map(p => ({f:p.f, c:col(p.p)}))}, part, t:`Campuran butir ${s.map(p => pname(p.p)).join(', ')}.`};
}

/* ---------- keterangan pada gambar mikrostruktur ---------- */
/* titik terdalam tiap kelas (transformasi jarak), lalu label di sudut dengan garis penunjuk */
function annotate(box, mask, n, names, round) {
  box.querySelectorAll('.an,.anl').forEach(e => e.remove()); if (st.nolab) return; const N = 90, G = new Int8Array(N*N), T = [];
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) G[j*N+i] = mask[Math.floor((j+.5)/N*n)*n+Math.floor((i+.5)/N*n)];
  for (const k in names) { if (!names[k]) continue; const d = new Float32Array(N*N), at = (i, j) => i < 0 || j < 0 || i >= N || j >= N ? 0 : d[j*N+i]; for (let q = 0; q < N*N; q++) d[q] = G[q] === +k ? 99 : 0;
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) if (d[j*N+i]) d[j*N+i] = Math.min(at(i-1, j)+1, at(i, j-1)+1, at(i-1, j-1)+1.4, at(i+1, j-1)+1.4, 99);
    let b = 0, p = null; for (let j = N-1; j >= 0; j--) for (let i = N-1; i >= 0; i--) if (d[j*N+i]) { const v = d[j*N+i] = Math.min(d[j*N+i], at(i+1, j)+1, at(i, j+1)+1, at(i+1, j+1)+1.4, at(i-1, j+1)+1.4), r = Math.hypot(i/N-.5, j/N-.5); if (r > (round ? .37 : .38) || r < .1) continue; const s = Math.min(v, 9)-T.reduce((m, t) => Math.max(m, 4-Math.hypot(t.p[0]-i/N, t.p[1]-j/N)*16), 0)+r*2; if (s > b) { b = s; p = [(i+.5)/N, (j+.5)/N]; } } if (p) T.push({p, t:names[k]}); }
  const C = [[0, 0], [1, 0], [0, 1], [1, 1]], free = new Set([0, 1, 2, 3]), L = []; for (const t of T.slice(0, 4)) { let m = null; for (const c of free) { const e = Math.hypot(C[c][0]-t.p[0], C[c][1]-t.p[1]); if (!m || e < m[1]) m = [c, e]; } free.delete(m[0]); L.push([t, C[m[0]]]); }
  box.insertAdjacentHTML('beforeend', `<svg class="anl" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${L.map(([t, c]) => { const x = c[0] ? 82 : 18, y = c[1] ? 94 : 6, l = `M${x} ${y}L${t.p[0]*100} ${t.p[1]*100}`; return `<path class="o" d="${l}"/><path d="${l}"/>`; }).join('')}</svg>${L.map(([t, c]) => `<i class="an pt2" style="left:${t.p[0]*100}%;top:${t.p[1]*100}%"></i><button class="an ${c[0] ? 'r' : 'l'} ${c[1] ? 'b' : 't'} gl" data-g="${esc(t.t[2] || t.t[0].split(' ')[0])}"><b>${t.t[0]}</b><span>${t.t[1]}</span></button>`).join('')}`);
}
/* arti tiap kelas pada gambar setimbang */
function readMic(q, m) { const sp = m.sp, ph = q.ph.filter(p => p.f > 1e-4), nm = p => p === 'L' || p === 'LIQ' ? 'Cairan' : S?.key === 'feC' && !multi() ? S.D.nm[p] : pname(p), solid = ph.filter(p => p.p !== 'L' && p.p !== 'LIQ'), g = p => S?.key === 'feC' && !multi() ? S.D.nm[p].split(' ')[0] : (pname(p).match(/[αβγδεζηθσ]/) || ['Fasa'])[0]+(pname(p).match(/[αβγδεζηθσ]/) ? ' (' : '');
  if (!sp.field) { if (ph.length === 1) { const p = ph[0].p; return sp.b.k === 'L' ? {1:['Cairan','polos, belum ada butir','L']} : {1:[`Butir ${nm(p)}`,'bidang polos',g(p)], 2:['Batas butir','garis gelap tipis','Batas butir'], 3:sp.b.tw ? ['Kembaran (twin)','pita lurus pucat','Kembaran'] : null}; }
    const i = m.mc.i; return {4:[nm(i.b),'garis gelap',g(i.b)], 5:[nm(i.a),'garis terang',g(i.a)]}; }
  if (sp.field === 'mix') { const s = [...ph].sort((a, b) => b.f-a.f); return Object.fromEntries(s.slice(0, 4).map((p, k) => [k, [nm(p.p), k ? 'butir warna lain' : 'butir terbanyak', g(p.p)]])); }
  if (sp.field === 'ppt') { const s = [...ph].sort((a, b) => b.f-a.f); return {0:[s.slice(1).map(p => nm(p.p)).join(' + '),'titik kecil dan di batas butir',g(s[1].p)], 1:[nm(s[0].p),'latar, butir besar',g(s[0].p)]}; }
  if (sp.b.k === 'L') return {0:[`Dendrit ${solid.map(p => nm(p.p)).join(' + ')}`,'bentuk bercabang','Primer'], 1:['Cairan','jingga, belum beku','L']};
  if (sp.b.k === 'led') return {0:sp.field === 'plate' ? ['Sementit primer','pelat panjang','Sementit'] : sp.b.hot ? ['Austenit primer','bercabang, polos','Austenit'] : ['Perlit','bekas dendrit austenit','Perlit'], 1:['Ledeburit','abu-abu, banyak sementit','Ledeburit']};
  const i = m.mc.i, od = i.nm === 'Eutektoid', fe = S.key === 'feC'; return {0:[od ? nm(m.mc.pr.p) : `${nm(m.mc.pr.p)} primer`, sp.field === 'gb' ? 'di batas butir' : od ? 'butir polos' : 'bercabang, polos', od ? g(m.mc.pr.p) : 'Primer'], 1:[fe && od ? 'Perlit' : i.nm,'garis-garis',fe && od ? 'Perlit' : i.nm]}; }
function lens(m = micro(cur)) { const cv = $('micro'), k = paint(cv, {...m.sp, zoom:st.lens}); annotate($('lensbox'), k, cv.width, readMic(cur, m), true); }
const SHAPE = {F:'butir terang polos', Z:'jaring gelap di batas butir', lam:'garis-garis', lath:'bilah rapat', plate:'jarum tajam', temper:'bilah dengan bintik karbida', upper:'bilah dengan garis gelap', lower:'jarum halus', sph:'bola-bola kecil', A:'bercak kuning polos'};

/* ---------- panel hasil ---------- */
function panels() {
  live(); const m = micro(cur), mv = $('micro'), mn = st.play ? 210 : 420; if (mv.width !== mn) mv.width = mv.height = mn; lens(m);
  const cn = multi() ? M.els.map((e, i) => `${fmt(xs()[i]*100)}% ${e}`).join(', ')+' (at)' : `${S.a}–${fmt(st.c, S.max < 10 ? 2 : 1)} wt% ${S.b}`;
  $('mdesc').textContent = `${cn}, ${st.noT ? 'didinginkan lambat sampai suhu ruang' : fmt(cur.T, 0)+' °C'}. ${m.t}`;
  $('parts').innerHTML = m.part.map(p => `<div class="pt"><i style="background:${rgb(p.c)}"></i><span>${p.n}</span><b>${fmt(p.f*100)}%</b></div>`).join('');
  $('props').innerHTML = propHTML(cur, m); if (st.play) return; calc(m); crystal();
}
const rhoOf = (p, wtB) => p === 'Fe₃C' ? 7.69 : S.a === 'Fe' && S.b === 'C' ? 7.87 : 100/((100-wtB)/E[S.a].rho+wtB/E[S.b].rho);
function calc(m) {
  const o = [], bl = (h, b) => o.push(`<div><h3>${h}</h3>${b}</div>`), eq = s => `<p class="eq">${s}</p>`, ph = cur.ph;
  if (!multi()) { const dg = S.max < 10 ? 3 : 1, f = v => fmt(v, dg), [A, B] = ph, n = S.label, c0 = st.c, at = w2a(c0, S.a, S.b);
    if (B) { const D = f(B.c-A.c);
      bl('Lever rule', `<p>Ujung tie line pada ${fmt(cur.T, 0)} °C: C${sub(n(A.p))} = ${f(A.c)} dan C${sub(n(B.p))} = ${f(B.c)} wt% ${S.b}.</p>`
        +eq(`W${sub(n(A.p))} = ${frac(`C${sub(n(B.p))} − C${sub(0)}`, `C${sub(n(B.p))} − C${sub(n(A.p))}`)} = ${frac(`${f(B.c)} − ${f(c0)}`, D)} = <b>${fmt(A.f, 3)}</b>`)+eq(`W${sub(n(B.p))} = ${frac(`C${sub(0)} − C${sub(n(A.p))}`, `C${sub(n(B.p))} − C${sub(n(A.p))}`)} = ${frac(`${f(c0)} − ${f(A.c)}`, D)} = <b>${fmt(B.f, 3)}</b>`));
      const r1 = rhoOf(A.p, A.c), r2 = rhoOf(B.p, B.c), v = (A.f/r1)/(A.f/r1+B.f/r2);
      bl('Fraksi volume', `<p>Densitas perkiraan: ρ${sub(n(A.p))} = ${fmt(r1, 2)} dan ρ${sub(n(B.p))} = ${fmt(r2, 2)} g/cm³.</p>`+eq(`V${sub(n(A.p))} = ${frac(`W${sub(n(A.p))}/ρ${sub(n(A.p))}`, `W${sub(n(A.p))}/ρ${sub(n(A.p))} + W${sub(n(B.p))}/ρ${sub(n(B.p))}`)} = <b>${fmt(v, 3)}</b>`)+eq(`V${sub(n(B.p))} = <b>${fmt(1-v, 3)}</b>`));
    } else bl('Komposisi fasa', `<p>Hanya ada satu fasa, ${S.full(A.p)}, jadi W = 1 dan komposisinya sama dengan paduan: ${f(c0)} wt% ${S.b}.</p>`);
    if (m.mc) { const {i, w, pr, left, en} = m.mc, e = i.c, k = left ? i.ca : i.cb;
      bl('Mikrokonstituen', `<p>Dihitung tepat di ${i.nm.toLowerCase()} ${fmt(i.T, 0)} °C, komposisi ${f(e)} wt% ${S.b}.</p>`+eq(`W′${sub(n(pr.p))} = ${left ? frac(`${f(e)} − ${f(c0)}`, `${f(e)} − ${f(k)}`) : frac(`${f(c0)} − ${f(e)}`, `${f(k)} − ${f(e)}`)} = <b>${fmt(w, 3)}</b>`)+eq(`W${sub(en)} = 1 − ${fmt(w, 3)} = <b>${fmt(1-w, 3)}</b>`)); }
    bl('Konversi wt% ke at%', eq(`C′${sub(S.b)} = ${frac(`${f(c0)} × ${fmt(E[S.a].M, 2)}`, `${f(c0)} × ${fmt(E[S.a].M, 2)} + ${f(100-c0)} × ${fmt(E[S.b].M, 2)}`)} × 100 = <b>${fmt(at, 2)} at%</b>`));
    gibbs(2);
    bl('Reaksi invarian', S.inv.length ? `<table>${[...S.inv].sort((a, b) => b.T-a.T).map(i => `<tr><td>${i.nm}</td><td>${fmt(i.T, 0)} °C</td><td>${i.up ? `${n(i.p)} (${f(i.c)}) → ${n(i.a)} (${f(i.ca)}) + ${n(i.b)} (${f(i.cb)})` : `${n(i.a)} (${f(i.ca)}) + ${n(i.b)} (${f(i.cb)}) → ${n(i.p)} (${f(i.c)})`}</td></tr>`).join('')}</table><p class="sm dim">Angka dalam kurung adalah wt% ${S.b}.</p>` : '<p>Tidak ada, sistem ini isomorfus.</p>');
  } else { const l = M.els, x = xs(), wt = v => { const s = v.reduce((a, c, i) => a+c*E[l[i]].M, 0); return v.map((c, i) => c*E[l[i]].M/s*100); }, ms = ph.map(p => p.f*p.x.reduce((a, c, i) => a+c*E[l[i]].M, 0)), tm = ms.reduce((a, b) => a+b);
    bl('Komposisi tiap fasa', `<div class="scroll"><table><tr><th>at%</th>${l.map(e => `<th>${e}</th>`).join('')}</tr>${ph.map(p => `<tr><td>${pname(p.p)}</td>${p.x.map(v => `<td>${fmt(v*100)}</td>`).join('')}</tr>`).join('')}<tr><td>Paduan</td>${x.map(v => `<td>${fmt(v*100)}</td>`).join('')}</tr><tr><td>Paduan, wt%</td>${wt(x).map(v => `<td>${fmt(v)}</td>`).join('')}</tr></table></div>`);
    bl('Neraca massa', `<p>Fraksi tiap fasa dicari supaya semua unsur seimbang, perluasan dari lever rule.</p>`+eq(`x${sub('0,'+l[0])} = ${ph.map(p => `${fmt(p.f, 3)} × ${fmt(p.x[0], 3)}`).join(' + ')} = <b>${fmt(ph.reduce((a, p) => a+p.f*p.x[0], 0), 3)}</b>`)+`<table><tr><th>Fasa</th><th>Fraksi mol</th><th>Fraksi massa</th></tr>${ph.map((p, i) => `<tr><td>${pname(p.p)}</td><td>${fmt(p.f, 3)}</td><td>${fmt(ms[i]/tm, 3)}</td></tr>`).join('')}</table>`);
    gibbs(l.length);
  }
  function gibbs(c) { const P = ph.length, F = c+1-P; bl('Aturan fasa Gibbs', `<p>Tekanan tetap 1 atm: ${c} komponen, ${P} fasa.</p>`+eq(`F = C + 1 − P = ${c} + 1 − ${P} = <b>${F}</b>`)+`<p>${F > 0 ? `Ada ${F} variabel yang masih bisa diubah tanpa mengubah jumlah fasa.` : 'Invarian: suhu dan komposisi fasa terkunci.'}</p>`); }
  $('calc').innerHTML = o.join('');
}

/* ---------- kristal ---------- */
function crystal() {
  const l = cur.ph.filter(p => p.f > 1e-3), u = l.map(p => p.p); if (!u.includes(cphase)) cphase = (l.find(p => p.p !== 'L' && p.p !== 'LIQ') || l[0]).p;
  $('cphs').innerHTML = [...new Set(u)].map(p => `<button data-p="${p}" aria-pressed="${p === cphase}">${pname(p)}</button>`).join('');
  const q = l.find(p => p.p === cphase), liq = cphase === 'L' || cphase === 'LIQ', s = liq ? 'LIQ' : multi() ? M.sol(cphase) ? cphase : M.cps.find(c => c.id === cphase).st : S.struct(cphase);
  const comp = multi() ? M.els.map((e, i) => [e, q.x[i]]) : (x => [[S.a, 1-x], [S.b, x]])(w2a(q.c, S.a, S.b)/100), P = PROTO[s], c = cell(s, comp), rows = [['Struktur', P[0]]], cm = [...comp].sort((a, b) => b[1]-a[1]);
  if (P[1]) rows.push(['Atom per sel', P[1]]); if (P[2]) rows.push(['Bilangan koordinasi', P[2]]); if (P[3]) rows.push(['APF', fmt(P[3], 2)]);
  if (c) rows.push(['Jari-jari atom rata-rata', fmt(c.r, 4)+' nm'], ['Parameter kisi a', fmt(c.a, 4)+' nm']); if (c?.c) rows.push(['Parameter kisi c', fmt(c.c, 4)+' nm']);
  if (s === 'D011') rows.push(['Parameter kisi', 'a 0,509; b 0,674; c 0,452 nm'], ['Densitas', '7,69 g/cm³']);
  if (c) rows.push(['Densitas teoretis', fmt(c.rho, 2)+' g/cm³']); rows.push(['Komposisi', cm.filter(e => e[1] > .0005).map(([e, x]) => `${fmt(x*100)} at% ${e}`).join(', ')]);
  const F = {FCC:['a = 2R√2'], BCC:['a = 4R/√3'], HCP:['a = 2R']}[s];
  $('cinfo').innerHTML = `<table>${rows.map(r => `<tr><td>${r[0]}</td><td>${r[1]}</td></tr>`).join('')}</table>${c && F ? `<p style="margin-top:12px">${F[0]}, lalu ρ = ${frac('nA', 'V<sub>C</sub>N<sub>A</sub>')}. Jari-jari dianggap rata-rata menurut komposisi (hukum Vegard).</p>` : ''}`;
  cellGeo = geo(s, comp, cm); drawCell();
  const es = multi() ? M.els : [S.a, S.b], pr = []; for (let i = 0; i < es.length; i++) for (let j = i+1; j < es.length; j++) pr.push([E[es[i]], E[es[j]]]);
  $('hr').innerHTML = `<h3>Aturan Hume-Rothery</h3><div class="scroll"><table><tr><th>Pasangan</th><th>Beda jari-jari</th><th>Struktur</th><th>Beda keelektro&shy;negatifan</th><th>Valensi</th><th>Perkiraan</th></tr>${pr.map(([a, b]) => { const r = Math.abs(a.r-b.r)/a.r*100; if (b.s === 'C') return `<tr><td>${a.s}–C</td><td>r C/Fe ${fmt(b.r/a.r, 2)}</td><td>–</td><td>${fmt(Math.abs(a.chi-b.chi), 2)}</td><td>–</td><td>Interstisi, larut sangat terbatas</td></tr>`; const n = (r < 15)+(a.st === b.st)+(Math.abs(a.chi-b.chi) < .4)+(a.val === b.val); return `<tr><td>${a.s}–${b.s}</td><td>${fmt(r)}%</td><td>${a.st} / ${b.st}</td><td>${fmt(Math.abs(a.chi-b.chi), 2)}</td><td>${a.val} / ${b.val}</td><td>${r >= 15 ? 'Larut terbatas' : n === 4 ? 'Bisa larut sempurna' : n === 3 ? 'Kelarutan cukup besar' : 'Larut terbatas'}</td></tr>`; }).join('')}</table></div>`;
}
$('cphs').onclick = e => { if (e.target.dataset.p) { cphase = e.target.dataset.p; crystal(); } };
let cellGeo;
function geo(s, comp, cm) {
  const cor = [], C = [0, 1]; for (const x of C) for (const y of C) for (const z of C) cor.push([x, y, z]);
  const face = [[.5,.5,0],[.5,.5,1],[.5,0,.5],[.5,1,.5],[0,.5,.5],[1,.5,.5]], tet = [[.25,.25,.25],[.75,.75,.25],[.75,.25,.75],[.25,.75,.75]], tet2 = tet.map(([x, y, z]) => [1-x, y, z]);
  const sub = comp.filter(e => e[0] !== 'C'), tot = sub.reduce((a, e) => a+e[1], 0); let k = 0;
  const pick = () => { let r = (k++*.618+.31)%1*tot; for (const [e, x] of sub) { if (r < x) return e; r -= x; } return sub[0][0]; };
  const all = P => P.map(p => [p, pick()]), of = (P, e) => P.map(p => [p, e]), [a, b] = [cm[0][0], (cm[1] || cm[0])[0]];
  let at, lat = [1, 1, 1], r = .2, hex;
  if (s === 'FCC' || s === 'FCT') { at = all([...cor, ...face]); if (comp.some(e => e[0] === 'C' && e[1] > 1e-5)) at.push([[.5,.5,.5], 'C']); }
  else if (s === 'BCC') { at = all([...cor, [.5,.5,.5]]); r = .24; if (comp.some(e => e[0] === 'C' && e[1] > 1e-5)) at.push([[.5,.5,1], 'C']); }
  else if (s === 'DIA') { at = all([...cor, ...face, ...tet]); r = .13; }
  else if (s === 'BCT') { at = all([...cor, [.5,.5,.5], [0,.5,.25], [1,.5,.25], [.5,0,.75], [.5,1,.75]]); lat = [1, .546, 1]; at = at.map(([p, e]) => [[p[0], p[2], p[1]], e]); r = .15; }
  else if (s === 'L12') at = [...of(cor, b), ...of(face, a)];
  else if (s === 'B2') { at = [...of(cor, a), [[.5,.5,.5], b]]; r = .24; }
  else if (s === 'L10') at = [...of([...cor, ...face.slice(0, 2)], a), ...of(face.slice(2), b)];
  else if (s === 'C1') { at = [...of([...cor, ...face], b), ...of([...tet, ...tet2], a)]; r = .13; }
  else if (s === 'HCP') { at = []; hex = 1; const h = 1.633; for (const y of [0, h]) { at.push([[0, y, 0], pick()]); for (let i = 0; i < 6; i++) at.push([[Math.cos(i*Math.PI/3), y, Math.sin(i*Math.PI/3)], pick()]); } for (let i = 0; i < 3; i++) at.push([[.577*Math.cos((i*2+.5)*Math.PI/3), h/2, .577*Math.sin((i*2+.5)*Math.PI/3)], pick()]); at = at.map(([p, e]) => [[p[0]*.5, p[1]*.5-h/4, p[2]*.5], e]); r = .13; }
  else return null;
  if (!hex) at = at.map(([p, e]) => [p.map((v, i) => (v-.5)*lat[i]), e]);
  const ed = [], n = hex ? null : cor.map(p => p.map((v, i) => (v-.5)*lat[i]));
  if (hex) for (let i = 0; i < 6; i++) { ed.push([at[1+i][0], at[1+(i+1)%6][0]], [at[8+i][0], at[8+(i+1)%6][0]], [at[1+i][0], at[8+i][0]]); }
  else for (let i = 0; i < 8; i++) for (let j = i+1; j < 8; j++) if (cor[i].filter((v, q) => v !== cor[j][q]).length === 1) ed.push([n[i], n[j]]);
  return {at, ed, r, els:comp.map(e => e[0])};
}
function drawCell() {
  const [g, w, h] = fit($('cell'), .8, 380); g.textAlign = 'center'; g.textBaseline = 'middle';
  if (!cellGeo) { g.fillStyle = rgb(dim); g.font = '500 16px Barlow, sans-serif'; const t = cphase === 'L' || cphase === 'LIQ' ? ['Cairan tidak punya sel satuan.'] : ['Sel satuan ini terlalu kompleks', 'atau belum pasti, jadi tidak digambar.']; t.forEach((s, i) => g.fillText(s, w/2, h/2+i*24-10)); return; }
  const s = Math.min(w, h)*.5, G = cellGeo, P = p => { const r = rotp(p, st.cr), z = 1+r[2]*.12; return [w/2+r[0]*s*z, h/2-r[1]*s*z, r[2]]; }, ec = e => e === 'C' ? [50,54,58] : [[72,142,196],[224,140,62],[84,176,130],[176,120,190]][G.els.indexOf(e)];
  g.strokeStyle = rgb(dim); g.lineWidth = 1.5; for (const [a, b] of G.ed) { g.beginPath(); g.moveTo(...P(a).slice(0, 2)); g.lineTo(...P(b).slice(0, 2)); g.stroke(); }
  G.at.map(([p, e]) => [P(p), e]).sort((a, b) => a[0][2]-b[0][2]).forEach(([p, e]) => { const r = s*G.r*(e === 'C' ? .42 : 1)*(1+p[2]*.12)*.72, c = ec(e), q = g.createRadialGradient(p[0]-r*.35, p[1]-r*.4, r*.1, p[0], p[1], r); q.addColorStop(0, rgb(mix(c, [255,255,255], .65))); q.addColorStop(.6, rgb(c)); q.addColorStop(1, rgb(mix(c, [0,0,0], .35))); g.fillStyle = q; g.beginPath(); g.arc(p[0], p[1], r, 0, 7); g.fill(); });
  g.textAlign = 'left'; g.font = '600 15px Barlow, sans-serif'; [...new Set(G.at.map(a => a[1]))].forEach((e, i) => { g.fillStyle = rgb(ec(e)); g.beginPath(); g.arc(12, 14+i*22, 7, 0, 7); g.fill(); g.fillStyle = rgb(ink); g.fillText(e, 25, 15+i*22); });
}
drag($('cell'), (dx, dy) => { st.cr = [st.cr[0]+dx*.01, Math.max(-1.5, Math.min(1.5, st.cr[1]+dy*.01))]; drawCell(); });

/* ---------- jalur pendinginan & fraksi ---------- */
function strip() {
  let seg = [];
  if (!multi()) { for (const r of S.rows) { const k = state(S, r.T, st.c).ph.map(p => p.p).join('+'), q = seg[seg.length-1]; q && q.k === k ? q.b = r.T : seg.push({k, a:r.T, b:r.T}); } seg = seg.filter(s => s.b-s.a > 3); }
  else { const N = 34, hi = Math.max(...M.els.map(e => E[e].Tm))*1.03-273, D = []; for (let i = 0; i <= N; i++) { const T = 25+(hi-25)*i/N, ph = equil(M, xs(), T+273.15, true).phases; D.push({T, ph}); const k = [...new Set(ph.map(p => p.ph))].sort().join('+'), q = seg[seg.length-1]; q && q.k === k ? q.b = T : seg.push({k, a:T, b:T}); } drawFrac(D); }
  if (seg.length > 6) seg = [seg[0], ...seg.slice(1, -1).sort((a, b) => (b.b-b.a)-(a.b-a.a)).slice(0, 4), seg[seg.length-1]].sort((a, b) => a.a-b.a);
  const box = $('strip'); box.innerHTML = '';
  seg.reverse().forEach((s, i, l) => { const T = i === l.length-1 ? Math.round(s.a) : Math.round((s.a+s.b)/2), q = multi() ? multiState(T) : binState(T, st.c), m = micro(q), b = document.createElement('button'), c = document.createElement('canvas'), t = document.createElement('span'); c.width = c.height = 120; t.innerHTML = `<b>${T} °C</b><br>${[...new Set(q.ph.map(p => pname(p.p)))].join(' + ')}<br><em>${props(q, m).w}</em>`; b.append(c, t); b.onclick = () => { st.noT = false; multi() ? st['T'+st.mode] = T : st.T = T; update(true); $('dia').scrollIntoView({block:'nearest'}); }; box.append(b); paint(c, m.sp); });
}
let lastD; function drawFrac(D) { if (D) lastD = D; D = lastD; if (!D) return; const [g, w, h] = fit($('frac'), .55, 320), L = 40, W = w-L-12, H = h-44, T0 = D[0].T, T1 = D[D.length-1].T, X = T => L+(T-T0)/(T1-T0)*W, Y = f => 10+H*(1-f), ps = [...new Set(D.flatMap(d => d.ph.map(p => p.ph)))], base = D.map(() => 0);
  for (const p of ps) { const v = D.map(d => d.ph.filter(q => q.ph === p).reduce((a, q) => a+q.f, 0)); g.beginPath(); D.forEach((d, i) => g[i ? 'lineTo' : 'moveTo'](X(d.T), Y(base[i]))); for (let i = D.length-1; i >= 0; i--) g.lineTo(X(D[i].T), Y(base[i]+v[i])); g.closePath(); g.fillStyle = rgb(mix(col(p), bg, .2)); g.fill(); g.strokeStyle = rgb(bg); g.lineWidth = 1.5; g.stroke();
    const m = v.indexOf(Math.max(...v)), run = v.map((q, i) => [q, i]).filter(q => q[0] > v[m]*.8).map(q => q[1]), k = run[run.length >> 1]; if (v[k] > .1) { g.fillStyle = rgb(ink); g.textAlign = 'center'; g.textBaseline = 'middle'; const t = pname(p), tw = g.measureText(t).width/2+3; g.fillText(t, Math.max(L+tw, Math.min(w-12-tw, X(D[k].T))), Y(base[k]+v[k]/2)); } v.forEach((q, i) => base[i] += q); }
  g.fillStyle = rgb(dim); g.font = '500 13px Barlow, sans-serif'; g.textBaseline = 'top'; g.textAlign = 'center'; for (const t of ticks(T0, T1, 5)) g.fillText(t+' °C', Math.min(w-22, X(t)), H+16); g.textAlign = 'right'; g.textBaseline = 'middle'; for (const f of [0, .5, 1]) g.fillText(f*100+'%', L-5, Y(f));
}

/* ---------- garis & titik kritis ---------- */
const LC = {Liquidus:[196,40,8], Solidus:[24,84,160]};
function edgeName(p, q) { if (S.liq(p) && q) return 'Liquidus'; if (S.liq(q)) return 'Solidus'; if (S.key === 'feC') { const k = p+q; if (k === 'γα') return 'A3'; if (k === 'γFe₃C') return 'Acm'; if (k === 'γδ' || k === 'δγ') return 'A4'; if (k === 'αγ') return ''; } return 'Solvus'; }
/* suhu-suhu kritis paduan pada komposisi c */
function critical() {
  const o = [], key = T => state(S, T, st.c).ph.map(p => p.p).sort().join('|'), has = k => k.split('|').some(S.liq); let a = S.rows[0].T, ka = key(a);
  const ev = (T, ka, kb) => { const iv = S.inv.find(i => Math.abs(i.T-T) < 1 && st.c >= i.ca-.01 && st.c <= i.cb+.01), only = k => !k.includes('|') && has(k), ks = ka.split('|'), kt = kb.split('|'), n = [];
    if (only(kb)) n.push('Liquidus'); if (has(kb) && !has(ka)) n.push('Solidus');
    if (iv) n.push(iv.nm+(S.key === 'feC' && iv.nm === 'Eutektoid' ? ' (A1)' : '')); else if (!n.length) { const g = S.key === 'cuZn' && Math.abs(T-454) < 1 ? 'Pengurutan β′' : S.key !== 'feC' ? '' : kb === 'γ' ? ks.includes('α') ? 'A3' : ks.includes('Fe₃C') ? 'Acm' : 'A4' : ka === 'γ' ? 'A4' : ''; n.push(g || 'Solvus'); }
    o.push({T, n:n.join(', '), d:`${kt.map(S.label).join(' + ')} → ${ks.map(S.label).join(' + ')}`}); };
  const cut = (l, kl, h, kh) => { if (kl === kh) return; if (h-l < .01) return ev((l+h)/2, kl, kh); const m = (l+h)/2, km = key(m); cut(l, kl, m, km); cut(m, km, h, kh); };
  for (const r of S.rows.slice(1)) { const kb = key(r.T); cut(a, ka, r.T, kb); a = r.T; ka = kb; }
  if (S.key === 'feC') { if (st.c < 2.14) { const a3 = o.find(v => v.n === 'A3'); o.push({T:a3 && a3.T < 770 ? a3.T : 770, n:a3 && a3.T < 770 ? 'A2 (berimpit A3)' : 'A2', d:'Titik Curie ferit, feromagnetik di bawahnya', skip:st.c > .76}); } o.push({T:210, n:'A0', d:'Titik Curie sementit'}); }
  return o.filter(v => !v.skip).sort((a, b) => b.T-a.T);
}
function lineTable() {
  { const b = document.querySelector('[data-p=linebox]'); b.hidden = multi(); if (multi()) { if (st.pane === 'linebox') pane('mic'); return; } } const c = st.c, k = S.key === 'feC' ? c < .022 ? 'Besi (di bawah kelarutan karbon ferit)' : c < .755 ? 'Baja hipoeutektoid' : c <= .765 ? 'Baja eutektoid' : c <= 2.14 ? 'Baja hipereutektoid' : c < 4.295 ? 'Besi cor hipoeutektik' : c <= 4.305 ? 'Besi cor eutektik' : 'Besi cor hipereutektik'
    : (() => { const e = S.inv.find(i => i.nm === 'Eutektik' && c > i.ca && c < i.cb); return e ? Math.abs(c-e.c) < .3 ? 'Paduan eutektik' : c < e.c ? 'Paduan hipoeutektik' : 'Paduan hipereutektik' : 'Tidak melewati reaksi eutektik'; })();
  $('lines').innerHTML = `<p><b>${k}</b>, ${fmt(c, S.max < 10 ? 2 : 1)} wt% ${S.b}. Suhu yang dilewati saat mendingin:</p><table>${critical().map(v => `<tr><td>${v.n.split(', ').map(t => glink(t, t.replace(/ \(.*/, '').replace(/^Pengurutan.*/, 'β (beta)'))).join(', ')}</td><td>${fmt(v.T, 0)} °C</td><td>${v.d}</td></tr>`).join('')}</table>`;
}

/* ---------- TTT / CCT ---------- */
const HC = {F:[206,222,220], Z:[62,68,78], P:[120,160,168], B:[214,168,84], M:[112,136,186], TM:[156,122,98], A:[244,216,120], S:[190,206,206], SS:[72,142,196]};
const MEDIA = [['Tungku', .02],['Udara', 1],['Udara tiup', 5],['Oli', 40],['Air', 150],['Brine', 300]];
const RECIPE = {'Contoh bertahap':[[650,8],[400,1000]],'Perlit kasar':[[690,20000]],'Perlit halus':[[570,300]],'Austemper (bainit)':[[350,10000]],'Martemper':[[230,30]],'Quench langsung':[],'Quench + temper':[[25,60],[500,3600]],'Sferoidisasi':[[700,90000]]};
const ha = v => v < 1 ? fmt(v, 2)+' s' : v < 120 ? fmt(v, v < 10 ? 1 : 0)+' s' : v < 7200 ? fmt(v/60, 0)+' menit' : v < 172800 ? fmt(v/3600, 1)+' jam' : fmt(v/86400, 1)+' hari';
let hs, hview, cctC = {};
const H = () => st.heat, isSteel = () => !multi() && S.key === 'feC';
$('goheat').onclick = () => { pane('heat'); $('itabs').scrollIntoView({block:'nearest'}); };
$('hmode').onclick = e => { const m = e.target.dataset.h; if (m) { H().mode = m; heat(true); } };
$('hgrade').innerHTML = '<option value="">Komposisi sendiri</option>'+Object.keys(GRADES).map(g => `<option>${g}</option>`).join('');
$('hgrade').onchange = e => { const g = GRADES[e.target.value]; if (!g) return; st.c = g[0]; H().q = g.slice(1); H().Ta = g[0] > .9 ? 850 : g[0] < .3 ? 920 : 860; update(true); };
$('hrec').innerHTML = '<option value="">Pilih resep</option>'+Object.keys(RECIPE).map(g => `<option>${g}</option>`).join('');
$('hrec').onchange = e => { const r = RECIPE[e.target.value]; if (r) { H().steps = r.map(v => [...v]); heat(true); } };
$('hmed').innerHTML = MEDIA.map(([n, r]) => `<button data-r="${r}">${n}</button>`).join('');
$('hmed').onclick = e => { if (e.target.dataset.r) { H().rate = +e.target.dataset.r; heat(true); } };
$('hrate').oninput = e => { H().rate = +(10**e.target.value).toPrecision(2); heat(); }; $('hrate-n').onchange = e => { H().rate = Math.max(.001, Math.min(3000, +e.target.value || 1)); heat(true); };
['Mn','Si','Cr','Ni','Mo'].forEach((k, i) => $('h'+k).onchange = e => { H().q[i] = Math.max(0, Math.min([2,1.5,2,4,1][i], +e.target.value || 0)); $('hgrade').value = ''; heat(true); });
$('hC').onchange = e => { st.c = Math.max(.05, Math.min(2.1, +e.target.value || .4)); $('hgrade').value = ''; update(true); };
$('hTa').onchange = e => { H().Ta = Math.max(100, Math.min(1140, +e.target.value || 850)); heat(true); }; $('hta').onchange = e => { H().ta = Math.max(1, Math.min(6000, +e.target.value || 30)); heat(true); }; $('htb').onchange = e => { H().tb = Math.max(1, +e.target.value || 25); heat(true); };
$('hadd').onclick = () => { if (H().steps.length < 5) { H().steps.push([400, 600]); heat(true); } };
$('hsteps').onchange = e => { const [i, k] = e.target.dataset.i.split('-').map(Number); H().steps[i][k] = k ? Math.max(0, +e.target.value*(H().steps[i][2] || 1)) : Math.max(20, Math.min(1100, +e.target.value || 25)); heat(true); };
$('hsteps').onclick = e => { const i = e.target.dataset.del; if (i != null) { H().steps.splice(+i, 1); heat(true); } };
$('hsteel').onclick = () => { st.mode = 'umum'; st.key = 'feC'; load(true); pane('heat'); };
const isoPath = T0 => { let t = 0, T = T0; const p = [[0, T0]]; for (const [U, d] of [...H().steps, [25, 0]]) { t += Math.abs(T-U)/2000; T = U; p.push([t, T]); if (d) { t += d; p.push([t, T]); } } return p; };

function heat(full) {
  const h = H(); if (!h.open) return;
  const stl = isSteel(), bad = multi() ? 'TTT/CCT di sini dihitung dari paduan biner atau dari baja. Untuk baja dengan Mn, Si, Cr, Ni, dan Mo, pakai versi baja.' : stl && (st.c < .05 || st.c > 2.1) ? 'TTT/CCT berlaku untuk baja, yaitu 0,05–2,1 wt% C. Geser komposisi di diagram fasa.' : '';
  hs = bad ? null : stl ? steel({C:st.c, Mn:h.q[0], Si:h.q[1], Cr:h.q[2], Ni:h.q[3], Mo:h.q[4]}, h.Ta, h.ta) : ageing(S, st.c);
  /* jenis paduan berganti: ganti juga jadwal tahannya */
  const kind = stl ? 'baja' : S?.title; if (hs && h.kind !== undefined && h.kind !== kind || hs && !stl && h.kind === undefined) { if (stl) h.steps = [[650, 8], [400, 1000]]; else { const T = Math.round(hs.T0*.06)*10; h.steps = [[T, Math.max(1, Math.round(hs.t1(T)*4))]]; } } if (hs) h.kind = kind;
  const msg = bad || (!hs ? 'Komposisi ini tidak punya larutan padat tunggal yang lalu mengendap saat dingin, jadi tidak ada kurva C. Coba komposisi di dalam batas solvus, misalnya Al–4 wt% Cu.' : stl && !hs.ok ? `Suhu ${fmt(h.Ta, 0)} °C masih di bawah A1 (${fmt(hs.A1, 0)} °C), jadi belum ada austenit. Naikkan suhu austenitisasi.` : '');
  $('hmsg').hidden = !msg; $('hmsgt').textContent = msg; $('hsteel').hidden = stl; $('hbody').hidden = !!msg && !(stl && !bad); $('hout').hidden = $('hcalcs').hidden = $('ttt').hidden = !!msg; $('htemp').style.display = msg ? 'none' : ''; $('halloy').hidden = !stl; $('hsol').hidden = stl;
  if ($('hbody').hidden) return;
  document.querySelectorAll('#hmode button').forEach(b => b.setAttribute('aria-pressed', b.dataset.h === h.mode)); if (!stl && h.mode === 'temper') { h.mode = 'ttt'; return heat(full); } document.querySelector('[data-h=temper]').hidden = !stl; $('htemp').hidden = h.mode !== 'temper'; $('hdia').hidden = h.mode === 'temper'; $('hiso').hidden = h.mode !== 'ttt'; $('hcct').hidden = h.mode !== 'cct';
  $('hrec').parentElement.hidden = !stl; document.querySelectorAll('#hmed button').forEach(b => b.setAttribute('aria-pressed', +b.dataset.r === h.rate));
  const set = (i, v) => { if (document.activeElement !== $(i) || full) $(i).value = v; }; set('hC', +st.c.toFixed(2)); ['Mn','Si','Cr','Ni','Mo'].forEach((k, i) => set('h'+k, h.q[i])); set('hTa', h.Ta); set('hta', h.ta); set('htb', h.tb); $('hrate').value = Math.log10(h.rate); set('hrate-n', h.rate);
  if (full) $('hsteps').innerHTML = h.steps.map((s, i) => { const u = s[1] >= 7200 ? [3600, 'jam'] : s[1] >= 300 ? [60, 'menit'] : [1, 'detik']; s[2] = u[0]; return `<div class="stp"><label>Tahan di (°C)<input type="number" id="stp${i}a" data-i="${i}-0" value="${s[0]}"></label><label>Holding time (${u[1]})<input type="number" id="stp${i}b" data-i="${i}-1" value="${+(s[1]/u[0]).toFixed(2)}"></label><button data-del="${i}" aria-label="Hapus tahap ${i+1}">Hapus</button></div>`; }).join('')+'<p class="sm dim">Setelah tahap terakhir, didinginkan cepat ke 25 °C.</p>';
  if (stl) { const rec = Math.max(15, h.tb/25*60), lo = st.c <= .76 ? hs.Ae+30 : hs.A1+30, hi = lo+30; $('hhint').textContent = `Aturan praktis: austenitisasi ${fmt(lo, 0)}–${fmt(hi, 0)} °C selama ${fmt(rec, 0)} menit untuk tebal ${fmt(h.tb, 0)} mm (sekitar 1 jam tiap 25 mm).${h.ta < rec ? ' Waktu tahanmu lebih pendek, jadi inti bisa belum merata.' : ''} Perkiraan ukuran butir austenit ASTM ${fmt(hs.G, 1)}.`; }
  else $('hsol').textContent = `Pelarutan (solution treatment) di ${fmt(hs.T0, 0)}–${fmt(hs.top, 0)} °C supaya hanya ada fasa ${S.label(hs.par)}, lalu quench, lalu tahan (aging). Diagram ini perkiraan kualitatif dari difusi ${hs.so} dalam ${hs.host}.`;
  if (msg) return; h.mode === 'temper' ? temper(full) : drawTTT(); if (full) heatOut(); else later('hout', heatOut, 60);
}
const T00 = () => isSteel() ? H().Ta : Math.round((hs.T0+hs.top)/2);
const cPath = r => coolPath(hs, r, T00()), offs = r => (T00()-(isSteel() ? hs.Ae : hs.T0))/r;
function cct() {
  const k = JSON.stringify([S.key || S.title, st.c, H().q, H().Ta, H().ta]); if (cctC.k === k) return cctC; const o = {k, s:{F:[],Z:[],P:[],B:[],Y:[]}, e:[], m:[]};
  for (let l = -3; l <= 3.4; l += .13) { const r = 10**l, of = Math.max(0, offs(r));
    if (isSteel()) { const q = runSteel(hs, cPath(r)); for (const p in q.first) o.s[p].push([q.first[p][0]-of, q.first[p][1]]); if (q.done && q.x.M < .01) o.e.push([q.done[0]-of, q.done[1]]); if (q.Mst) o.m.push([q.Mst[0]-of, q.Mst[1]]); }
    else { const P = cPath(r); let th = 0, a = 0, b = 0; for (let T = P[0][1]; T > 25; T -= 2) { const t = hs.t1(T); if (isFinite(t)) th += 2/r/t; const tm = (P[0][1]-T)/r-of; if (!a && th >= 1) { a = 1; o.s.Y.push([tm, T]); } if (!b && th >= END) { b = 1; o.e.push([tm, T]); } } } }
  return cctC = o; }
function drawTTT() {
  const [g, w, h] = fit($('ttt'), innerWidth < 600 ? 1.25 : $('ttt').clientWidth < 620 ? 1.02 : .62, 640), L = 44, Rr = 14, Tt = 30, B = 42, W = w-L-Rr, Hh = h-Tt-B, stl = isSteel(), m = H().mode, top = Math.max(T00(), stl ? hs.Ae+40 : hs.T0+30)+20, l0 = -1, l1 = stl ? 5.3 : 7.3;
  const X = t => L+(Math.log10(Math.max(t, .1))-l0)/(l1-l0)*W, Y = T => Tt+(top-T)/top*Hh; hview = (x, y) => [10**(l0+(x-L)/W*(l1-l0)), top*(1-(y-Tt)/Hh)];
  g.save(); g.beginPath(); g.rect(L, Tt, W, Hh); g.clip(); g.fillStyle = rgb(mix(stl ? HC.A : HC.SS, bg, .72)); g.fillRect(L, Tt, W, Hh);
  const used = [], queue = [], lab = (...v) => queue.push(v), put = (t, x, y, c, al = 'left') => { g.font = '600 14px Barlow, sans-serif'; g.textAlign = 'left'; g.textBaseline = 'middle'; const tw = g.measureText(t).width; x = al === 'center' ? x-tw/2 : al === 'right' ? x-tw : x; x = Math.max(L+4, Math.min(L+W-tw-4, x)); y = Math.max(Tt+9, Math.min(Tt+Hh-9, y)); for (const d of [0, 17, -17, 34, -34]) if (!used.some(u => x < u[0]+u[2]+4 && u[0] < x+tw+4 && Math.abs(u[1]-y-d) < 16)) { y += d; used.push([x, y, tw]); halo(g, t, x, y); return; } };
  const curve = (pts, c, lw = 2.2, dash = []) => { if (pts.length < 2) return; g.strokeStyle = rgb(c); g.lineWidth = lw; g.setLineDash(dash); g.beginPath(); pts.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](X(p[0]), Y(p[1]))); g.stroke(); g.setLineDash([]); };
  const dk = c => mix(c, ink, .5), NM = {F:'Ferit', Z:'Sementit', P:'Perlit', B:'Bainit', Y:'Endapan'}, hor = (T, t, c = ink, dn = -9) => { if (T < 5 || T > top) return; curve([[.1, T], [10**l1, T]], c, 1.4, [6, 4]); lab(t, L+W-4, Y(T)+dn, c, 'right'); };
  if (stl) { hor(hs.Ae, hs.hyper ? `Acm ${fmt(hs.Ae, 0)} °C` : hs.Ae-hs.A1 > 6 ? `A3 ${fmt(hs.Ae, 0)} °C` : ''); hor(hs.A1, `A1 ${fmt(hs.A1, 0)} °C`, ink, hs.Ae-hs.A1 > 6 ? 10 : -9); } else hor(hs.T0, `Solvus ${fmt(hs.T0, 0)} °C`);
  if (stl && hs.Ms > 0) { g.fillStyle = rgb(mix(HC.M, bg, .5)); g.fillRect(L, Y(hs.Ms), W, Hh); hor(hs.Ms, `Ms ${fmt(hs.Ms, 0)} °C, martensit mulai`, dk(HC.M)); hor(hs.Ms-63, 'M50, separuh'); hor(hs.Ms-209, 'M90, hampir selesai'); lab('Martensit', L+8, Y(hs.Ms-32)); } if (stl) lab('Austenit stabil', L+8, Y(hs.Ae+16));
  const f1 = stl ? hs.t1 : {Y:hs.t1};
  if (m === 'ttt') for (const k of stl ? ['P', 'B', 'F', 'Z'] : ['Y']) { const p = []; for (let T = 30; T < top; T += 3) { const t = f1[k](T); if (isFinite(t) && t < 1e9 && (!stl || T > hs.Ms)) p.push([t, T]); } if (p.length < 3) continue; const c = HC[k === 'Y' ? 'P' : k];
      if ('PBY'.includes(k)) { g.beginPath(); p.forEach((q, i) => g[i ? 'lineTo' : 'moveTo'](X(q[0]), Y(q[1]))); [...p].reverse().forEach(q => g.lineTo(X(q[0]*END), Y(q[1]))); g.closePath(); g.globalAlpha = .55; g.fillStyle = rgb(mix(c, bg, .15)); g.fill(); g.globalAlpha = 1; curve(p, dk(c)); curve(p.map(q => [q[0]*(Math.log(2)/K1)**(1/AVN), q[1]]), dk(c), 1.4, [5, 4]); curve(p.map(q => [q[0]*END, q[1]]), dk(c)); }
      else curve(p, dk(k === 'F' ? [120,150,146] : c), 2, [2, 3]);
      const n = p.reduce((a, b) => b[0] < a[0] ? b : a); if (k === 'P' || k === 'B') { const f = f1[k], z = k === 'P' ? [[clp(hs.A1-45, 655, 690),'Perlit kasar (coarse)'],[620,'Perlit'],[550,'Perlit halus (fine)']] : [[clp(hs.Bs-70, 385, 450),'Bainit atas (upper)'],[(Math.max(hs.Ms, 200)+350)/2,'Bainit bawah (lower)']]; for (const [T, nm] of z) if (isFinite(f(T)) && T > hs.Ms+(k === 'B' ? 25 : 6) && (k === 'P' ? T < hs.A1-8 : T < hs.Bs)) lab(nm, Math.min(X(Math.min(f(T)*END, 10**l1))+9, L+W), Y(T), c); } else lab(NM[k], k === 'F' || k === 'Z' ? X(n[0])-6 : X(n[0]*3.4), Y(n[1]+(k === 'F' || k === 'Z' ? 45 : 0)), c, k === 'F' || k === 'Z' ? 'right' : 'center'); if ('PBY'.includes(k)) { lab('Mulai', X(n[0])-6, Y(n[1]-16), c, 'right'); if (k === 'Y') lab('Selesai', X(n[0]*END)+6, Y(n[1]), c); } }
  else { const c = cct(); for (const k in c.s) { const p = c.s[k]; if (p.length > 1) { curve(p, dk(HC[k === 'Y' ? 'P' : k]), 2.6); const n = p[Math.floor(p.length*(k === 'P' ? .62 : .45))]; lab(NM[k]+' mulai', X(n[0])+8, Y(n[1])-8, HC[k]); } } curve(c.e, ink, 2.2, [6, 4]); if (c.e.length > 1) { const n = c.e[c.e.length >> 1]; lab('Selesai', X(n[0])+8, Y(n[1])+10); }
    for (const [n, r] of MEDIA) { const P = []; const z = stl ? hs.Ae : hs.T0; for (let T = z-1; T > 25; T -= 8) P.push([(z-T)/r, T]); curve(P, dim, 1); const T = Math.max(stl ? 40 : 40, 60); lab(n, X((z-T)/r), Y(T), dim, 'center'); } }
  const P = [], pt = m === 'ttt' ? isoPath(T00()) : cPath(H().rate), of = m === 'ttt' ? 0 : offs(H().rate); for (let i = 1; i < pt.length; i++) for (let j = 0; j <= 30; j++) { const a = pt[i-1], b = pt[i]; P.push([a[0]+(b[0]-a[0])*j/30-of, a[1]+(b[1]-a[1])*j/30]); } curve(P, bg, 6); curve(P, [207,61,16], 3.4);
  const rank = t => /^(Ms|Perlit|Bainit|Ferit|Sementit|Endapan)/.test(t) ? 0 : /°C/.test(t) ? 1 : 2; queue.map((v, i) => [rank(v[0]), i, v]).sort((p, q) => p[0]-q[0] || p[1]-q[1]).forEach(v => put(...v[2]));
  g.restore(); g.strokeStyle = rgb(ink); g.lineWidth = 1.5; g.strokeRect(L, Tt, W, Hh); g.fillStyle = rgb(dim); g.font = '500 13px Barlow, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'top';
  for (let l = Math.ceil(l0); l <= l1; l++) { const e = '10'+String(l).replace(/./g, q => '⁰¹²³⁴⁵⁶⁷⁸⁹'[q] || '⁻'); g.fillText(l === 0 ? '1' : l === 1 ? '10' : l === -1 ? '0,1' : e, X(10**l), Tt+Hh+6); } g.fillText('Waktu (detik, skala log)', L+W/2, Tt+Hh+23); g.textBaseline = 'bottom'; for (const [t, n] of [[60,'1 menit'],[3600,'1 jam'],[86400,'1 hari']]) { g.fillText(n, Math.min(X(t), w-24), Tt-4); }
  g.textAlign = 'right'; g.textBaseline = 'middle'; for (const v of ticks(0, top, 8)) g.fillText(v, L-6, Y(v));
}
drag($('ttt'), (x, y) => { if (!hview || !hs) return; const [t, T] = hview(x, y); if (H().mode === 'ttt') { const s = H().steps, v = [Math.round(Math.max(25, Math.min(T00()-5, T))), +Math.max(.1, t).toPrecision(2)]; s.length > 1 ? s.splice(0, 1, v) : H().steps = [v]; } else H().rate = +Math.max(.001, Math.min(3000, ((isSteel() ? hs.Ae : hs.T0)-T)/t)).toPrecision(2); if (H().rate > 0) heat(true); }, true);

/* tekstur konstituen hasil perlakuan panas */
function paintH(cv, parts) {
  let dot = 0; const n = cv.width, g = cv.getContext('2d'), im = g.createImageData(n, n), D = im.data, MK = new Uint8Array(n*n), z = 5.2, gbF = parts.filter(p => p.gb), mx = parts.filter(p => !p.gb), fg = gbF.reduce((a, p) => a+p.f, 0), sum = mx.reduce((a, p) => a+p.f, 0), F = new Float32Array(n*n), W = [255,255,252], K = [30,34,40];
  const gf = (x, y) => voro(x*.85+.12*noise(x*4, y*4, 2), y*.85+.12*noise(x*4+5, y*4, 3), 21).gb; let th = -1; if (fg > .002) { for (let i = 0; i < n*n; i++) F[i] = gf(i%n/n*z, (i/n|0)/n*z); th = Float32Array.from(F).sort()[Math.min(n*n-1, Math.floor(fg*n*n))]; }
  const rot = (x, y, a) => [x*Math.cos(a)+y*Math.sin(a), -x*Math.sin(a)+y*Math.cos(a)];
  const tex = (p, x, y, w) => { const c = HC[p.k], pk = voro(x*1.5, y*1.5, 33), ang = Math.floor(pk.id*4)*.785+w.id*3, [u, v] = rot(x, y, ang);
    switch (p.tx) { case 'lam': { const q = Math.cos(rot(w.cx, w.cy, w.id*3.14)[0]*p.sp+1.6*noise(x*3, y*3, 8)); return q > .78 ? K.map((a, i) => a+30+c[i]*.1) : mix(HC.F, W, .25); }
      case 'lath': { const l = voro(u*1.6, v*11, 61); return l.gb < .1 ? mix(c, K, .55) : mix(mix(c, W, .45), c, l.id); }
      case 'plate': { const l = voro(u*1.1, v*5.5, 62); return l.d1 < .5-.12*l.id ? mix(c, K, .15+.3*l.id) : mix(HC.A, W, .35); }
      case 'temper': { const l = voro(u*1.6, v*11, 61), s = voro(x*17/(p.sz || 1), y*17/(p.sz || 1), 63); return s.d1 < .24 ? mix(c, K, .8) : mix(mix(c, W, .3), c, l.id); }
      case 'upper': { const l = voro(u*2.2, v*8, 64); return l.gb < .17 && noise(u*9, v*4, 9) > .32 ? mix(c, K, .75) : mix(c, W, .5-.2*l.id); }
      case 'lower': { const l = voro(u*2.4, v*13, 65); return l.d1 < .42 ? mix(c, K, .3+.4*l.id) : mix(c, W, .4); }
      case 'sph': { const s = voro(x*7, y*7, 66); return s.d1 < .24 ? mix(HC.Z, W, .1) : w.gb < .03 ? K : mix(HC.F, W, .3); }
      case 'ppt': { const s = voro(x*(p.fine ? 13 : 6), y*(p.fine ? 13 : 6), 67); if (w.gb < .035) return mix(c, K, .6); dot = s.d1 < .32*Math.sqrt(p.y); return dot ? K.map(a => a+20) : mix(mix(c, W, .5), c, w.id*.5); } }
    return mix(c, W, .3); };
  for (let i = 0; i < n*n; i++) { const x = i%n/n*z, y = (i/n|0)/n*z, w = voro(x*.85, y*.85, 21); let c, cl = 0; dot = 0;
    if (th > 0 && F[i] < th) { let q = noise(x*1.5, y*1.5, 71)*fg, k = 0; while (k < gbF.length-1 && q > gbF[k].f) q -= gbF[k++].f; cl = parts.indexOf(gbF[k]); const b = voro(x*2.4, y*2.4, 72); c = b.gb < .035 && gbF[k].k === 'F' ? mix(HC.F, K, .55) : gbF[k].k === 'F' ? mix(HC.F, W, .4) : HC.Z; }
    else { let q = voro(x*2.1, y*2.1, 73).id*sum, k = 0; while (k < mx.length-1 && q > mx[k].f) q -= mx[k++].f; cl = parts.indexOf(mx[k]); c = mx.length ? tex(mx[k], x, y, w) : mix(HC.F, W, .4); }
    MK[i] = dot ? 20 : cl; D[i*4] = c[0]; D[i*4+1] = c[1]; D[i*4+2] = c[2]; D[i*4+3] = 255; }
  g.putImageData(im, 0, 0); return MK;
}
function hparts(r) { const x = r.x, Pt = r.T.P, Bt = r.T.B, Cm = hs.Cg, ca = 1+.045*Cm, L = [];
  if (x.F > .002) L.push({k:'F', gb:1, f:x.F, n:hs.init.F > .002 ? 'Ferit (sebagian belum larut)' : 'Ferit proeutektoid', s:'BCC', t:r.T.F});
  if (x.Z > .002) L.push({k:'Z', gb:1, f:x.Z, n:hs.init.Z > .002 ? 'Sementit (sebagian belum larut)' : 'Sementit proeutektoid', s:'Ortorombik', t:r.T.Z});
  if (x.P > .002) r.sph ? L.push({k:'S', tx:'sph', f:x.P, n:'Sferoidit', s:'BCC + bola Fe₃C', t:Pt}) : L.push({k:'P', tx:'lam', sp:Pt > 650 ? 34 : Pt > 590 ? 52 : 78, f:x.P, n:Pt > 650 ? 'Perlit kasar' : Pt > 590 ? 'Perlit' : 'Perlit halus', s:'BCC + Fe₃C ortorombik, lamelar', t:Pt});
  if (x.B > .002) L.push({k:'B', tx:Bt > 350 ? 'upper' : 'lower', f:x.B, n:Bt > 350 ? 'Bainit atas' : 'Bainit bawah', s:'BCC + Fe₃C halus', t:Bt});
  if (x.M > .002) r.temper ? L.push({k:'TM', tx:'temper', f:x.M, n:r.hj < 11 ? 'Martensit temper suhu rendah' : 'Martensit temper', g:'Martensit temper', sz:Math.max(.55, Math.min(1.7, (r.hj-6)/7)), s:'BCC + Fe₃C sangat halus'}) : L.push({k:'M', tx:Cm > .8 ? 'plate' : 'lath', f:x.M, n:Cm > 1 ? 'Martensit pelat' : Cm > .6 ? 'Martensit campuran bilah dan pelat' : 'Martensit bilah (lath)', s:`BCT, c/a = ${fmt(ca, 3)}`});
  if (x.A > .002) L.push({k:'A', f:x.A, n:'Austenit sisa', g:'Austenit sisa', s:'FCC'});
  return L; }
function heatOut() {
  if (!hs) return; const m = H().mode, path = m === 'temper' ? tempPath() : m === 'ttt' ? isoPath(T00()) : cPath(H().rate), T0 = T00(), eq = s => `<p class="eq">${s}</p>`, bl = [], add = (h, b) => bl.push(`<div><h3>${h}</h3>${b}</div>`), how = m === 'temper' ? `quench dari ${fmt(T0, 0)} °C, lalu temper ${fmt(TP().T, 0)} °C selama ${ha(TP().t*60)}${TP().n > 1 ? ', '+TP().n+' kali' : ''}` : m === 'cct' ? `didinginkan ${fmt(H().rate, H().rate < 1 ? 3 : 0)} °C/s dari ${fmt(T0, 0)} °C` : H().steps.length ? `dari ${fmt(T0, 0)} °C, `+H().steps.map(s => `tahan ${fmt(s[0], 0)} °C selama ${ha(s[1])}`).join(', lalu ')+', lalu quench' : `quench langsung dari ${fmt(T0, 0)} °C`;
  const avr = (nm, t1, T, t) => { const k = K1/t1**AVN, y = 1-Math.exp(-k*t**AVN); add('Avrami, '+nm, `<p>Pada ${fmt(T, 0)} °C selama ${ha(t)}: mulai (1%) ${ha(t1)}, separuh ${ha(t1*(Math.log(2)/K1)**(1/AVN))}, selesai (99%) ${ha(t1*END)}. Dihitung dari austenit penuh.</p>`.replace('Dihitung dari austenit penuh.', isSteel() ? 'Dihitung seolah mulai dari austenit penuh.' : '')+eq(`y = 1 − exp(−kt<sup>n</sup>), n = ${fmt(AVN)}, k = ${sci(k)}`)+eq(`y = <b>${fmt(y, 3)}</b>`)); };
  if (!isSteel()) { $('hprop').innerHTML = $('ttab').innerHTML = $('cctab').innerHTML = ''; const r = runAge(hs, path), Te = r.T || 25, e = hs.eq(Math.min(Te, hs.T0-3)), min = e.find(p => p.p !== hs.par) || e[1], f = min.f*r.y, fine = Te < hs.T0*.55, pn = S.label(min.p), same = S.struct(min.p);
    annotate($('hbox'), paintH($('hmic'), [{k:'SS', tx:'ppt', f:1, y:Math.max(0, Math.min(1, f*5)), fine}]), $('hmic').width, {0:[S.label(hs.par)+(r.y < .5 ? ' lewat jenuh' : ''), 'latar, butir besar', 'Larutan padat'], 20:f > .002 ? ['Endapan '+pn, 'titik-titik kecil', 'Aging'] : null}); $('hdesc').textContent = `${S.a}–${fmt(st.c)} wt% ${S.b}, ${how}.`;
    $('hparts').innerHTML = `<table><tr><th>Konstituen</th><th>Fraksi</th><th>Struktur kristal</th></tr><tr><td>${S.label(hs.par)}${r.y < .5 ? ' (lewat jenuh)' : ''}</td><td>${fmt((1-f)*100)}%</td><td>${PROTO[S.struct(hs.par)][0]}</td></tr><tr><td>Endapan ${pn}</td><td>${fmt(f*100)}%</td><td>${PROTO[same][0]}</td></tr></table><p style="margin-top:10px">${r.y < .01 ? 'Belum mengendap: larutan padat lewat jenuh, masih agak lunak dan siap di-aging.' : r.y < .99 ? `Pengendapan ${fmt(r.y*100, 0)}% selesai.` : `Pengendapan selesai${fine ? ', endapan halus, jadi paduan lebih kuat dan keras' : ', endapan cenderung kasar, jadi kekuatannya turun lagi (overaging)'}.`} Fasa antara seperti zona GP belum dimodelkan.</p>`; $('hhv').innerHTML = '';
    let n = [1e99]; for (let T = 30; T < hs.T0; T += 3) { const t = hs.t1(T); if (t < n[0]) n = [t, T]; } add('Hidung kurva C', `<p>Paling cepat mengendap di sekitar <b>${fmt(n[1], 0)} °C</b>, mulai setelah ${ha(n[0])}. Quench harus melewati suhu ini lebih cepat.</p>`+eq(`D = ${sci(hs.D0)} exp(−${fmt(hs.Q)} kJ/RT)`)+`<p class="sm dim">${hs.tab ? 'Data difusi Callister.' : 'Data difusi estimasi dari titik lebur.'}</p>`); if (m === 'ttt') for (const s of H().steps) if (isFinite(hs.t1(s[0])) && s[1] > 0) avr('endapan', hs.t1(s[0]), s[0], s[1]);
    $('hcalc').innerHTML = bl.join(''); return; }
  const r = runSteel(hs, path), x = r.x, hv = hardness(hs, r), hrc = toHRC(hv), Cm = hs.Cg, L = hparts(r);
  annotate($('hbox'), paintH($('hmic'), L), $('hmic').width, Object.fromEntries(L.map((p, i) => [i, p.f > .03 ? [p.n.replace(/ \(.*| campuran.*/g, ''), SHAPE[p.tx] || SHAPE[p.k], p.g || p.n.split(' ')[0]] : null]))); const main = [...L].sort((a, b) => b.f-a.f)[0];
  $('hdesc').textContent = `Baja ${fmt(st.c, 2)} wt% C, ${how}. Hasil utamanya ${main.n[0].toLowerCase()+main.n.slice(1)}.`;
  $('hparts').innerHTML = `<table><tr><th>Struktur</th><th>Fraksi</th><th>Kristal</th></tr>${L.map(p => `<tr><td><i class="sw" style="background:${rgb(HC[p.k])}"></i>${glink(p.n, p.g || p.n.split(' ')[0])}${p.t ? `<br><span class="sm dim">terbentuk sekitar ${fmt(p.t, 0)} °C</span>` : ''}<br><span class="sm">${words(hProp(p, r))}</span></td><td>${fmt(p.f*100)}%</td><td>${p.s}</td></tr>`).join('')}</table>`;
  $('hprop').innerHTML = `<h3 style="margin-top:16px">Sifat hasil akhirnya, pada suhu ruang</h3>${bars(hMix(L, r))}<p class="sm dim" style="margin-top:6px">Skala perbandingan, bukan hasil uji.</p>`; quick();
  $('hhv').innerHTML = `<p style="margin-top:14px">Perkiraan kekerasan</p><p class="big">${fmt(hv, 0)} HV</p><p>${hrc ? `sekitar ${fmt(hrc, 0)} HRC` : 'di bawah 20 HRC'}${x.M > .5 && !r.temper && Cm > .3 ? '. Keras tetapi getas, sebaiknya di-temper.' : ''}</p>`;
  const q = hs.q, cr = critRate(hs);
  add('Suhu kritis baja ini', `<table><tr><td>${hs.hyper ? 'Acm' : 'A3'}</td><td>${fmt(hs.Ae, 0)} °C</td></tr><tr><td>A1</td><td>${fmt(hs.A1, 0)} °C</td></tr><tr><td>Bs, bainit mulai</td><td>${fmt(hs.Bs, 0)} °C</td></tr><tr><td>Ms, martensit mulai</td><td>${fmt(hs.Ms, 0)} °C</td></tr><tr><td>M50 / M90</td><td>${fmt(hs.Ms-63, 0)} / ${fmt(hs.Ms-209, 0)} °C</td></tr></table>`);
  add('Laju pendinginan kritis', `<p class="big">${cr > 3000 ? '> 3.000' : fmt(cr, cr < 10 ? 1 : 0)} °C/s</p><p>Laju terendah agar hampir tidak ada ferit, perlit, atau bainit yang terbentuk.</p>`);
  add('Ms menurut Andrews', eq(`Ms = 539 − 423C − 30,4Mn − 17,7Ni − 12,1Cr − 7,5Mo`)+`<p>Dengan C = ${fmt(Cm, 2)}, Mn = ${fmt(q.Mn, 2)}, Ni = ${fmt(q.Ni, 2)}, Cr = ${fmt(q.Cr, 2)}, Mo = ${fmt(q.Mo, 2)}: <b>${fmt(hs.Ms, 0)} °C</b>.${Cm > 1 ? ' Di atas 1% C dipakai penurunan yang lebih landai.' : ''}</p>`);
  if (x.M > .002) add('Fraksi martensit, Koistinen–Marburger', eq(`f = 1 − exp[−0,011(Ms − T)]`)+`<p>Berlaku untuk austenit yang tersisa. Ms efektifnya ${fmt(r.Mst[1], 0)} °C, jadi terbentuk ${fmt(x.M*100)}% martensit dan tersisa ${fmt(x.A*100)}% austenit.</p>`);
  if (m === 'ttt') for (const s of H().steps) { const T = s[0], b = hs.t1.B(T), p = hs.t1.P(T); if (s[1] > 0 && T > hs.Ms && isFinite(Math.min(b, p))) avr(p < b ? 'perlit' : 'bainit', Math.min(b, p), T, s[1]); }
  if (m === 'temper') { const hb = hv*.95, q0 = runSteel(hs, tempPath(25)), h0 = hardness(hs, q0); add('Sebelum dan sesudah temper', `<table><tr><th></th><th>Setelah quench</th><th>Setelah temper</th></tr><tr><td>Kekerasan</td><td>${fmt(h0, 0)} HV</td><td>${fmt(hv, 0)} HV</td></tr><tr><td>Martensit</td><td>${fmt(q0.x.M*100, 0)}%</td><td>${fmt(x.M*100, 0)}% (temper)</td></tr><tr><td>Austenit sisa</td><td>${fmt(q0.x.A*100)}%</td><td>${fmt(x.A*100)}%</td></tr></table>${q0.x.M < .8 ? '<p>Quench-nya belum menghasilkan martensit penuh, jadi efek temper lebih kecil. Pilih media lebih cepat atau baja paduan.</p>' : ''}`); add('Kekuatan tarik, dari kekerasan', eq(`TS (MPa) = 3,45 × HB ≈ 3,45 × ${fmt(hb, 0)} = <b>${fmt(3.45*hb, 0)} MPa</b>`)+'<p>Rumus Callister untuk baja. HB diperkirakan 0,95 × HV, dan hasilnya kurang tepat untuk baja yang sangat keras.</p>'); }
  if (r.temper) add('Parameter temper, Hollomon–Jaffe', eq(`P = T(20 + log t)/1000 = <b>${fmt(r.hj)}</b>`)+'<p>T dalam K dan t dalam jam. Makin besar P, makin lunak dan makin ulet.</p>');
  $('hcalc').innerHTML = bl.join('');
}

/* ---------- mikrostruktur di atas diagram ---------- */
const mc = () => st.mic, sysK = () => multi() ? st.els[nEl()].join() : S.key || S.title; let hov = null;
const phs = q => [...new Set(q.ph.filter(p => p.f > 1e-3).map(p => pname(p.p)))].join(' + ');
function vseg(c) { const o = []; for (const r of S.rows) { const k = state(S, r.T, c).ph.map(p => p.p).join('+'), q = o[o.length-1]; q && q.k === k ? q.b = r.T : o.push({k, a:r.T, b:r.T}); }
  let l = o.filter(s => s.b-s.a > 3); if (l.length > 6) l = l.map((s, i) => [s, i === 0 || i === l.length-1 ? 1e9 : s.b-s.a]).sort((a, b) => b[1]-a[1]).slice(0, 6).map(v => v[0]).sort((a, b) => a.a-b.a);
  return l.map((s, i) => ({T:Math.round(i ? (s.a+s.b)/2 : Math.min((s.a+s.b)/2, s.a+(s.b-s.a)*.4)), c})); }
function hseg(T) { const cut = new Set([0, S.max]); for (const s of S.at(T)) { cut.add(s.lo); cut.add(s.hi); } const eu = S.inv.filter(i => /^Eutekt/.test(i.nm) && i.T > T).map(i => i.c); eu.forEach(c => cut.add(c)); if (S.key === 'feC' && T < 1147) cut.add(2.14);
  const v = [...cut].sort((a, b) => a-b), o = []; for (let i = 1; i < v.length; i++) o.push({T, c:(v[i]+v[i-1])/2, w:v[i]-v[i-1]}); for (const c of eu) { const s = state(S, T, c); if (s.two) o.push({T, c, w:S.max*.05}); }
  return o.filter(p => p.w > S.max*.012).sort((a, b) => b.w-a.w).slice(0, innerWidth < 600 ? 5 : 7).sort((a, b) => a.c-b.c); }
const spread = (v, s, a, b) => { const o = v.map((x, i) => [x, i]).sort((p, q) => p[0]-q[0] || p[1]-q[1]); o.forEach(p => p[0] = Math.max(a, Math.min(b, p[0]))); for (let i = 1; i < o.length; i++) o[i][0] = Math.max(o[i][0], o[i-1][0]+s); let m = b; for (let i = o.length-1; i >= 0; i--) { o[i][0] = Math.min(o[i][0], m); m = o[i][0]-s; } const r = []; o.forEach(q => r[q[1]] = q[0]); return r; };
function overlay() {
  const ov = $('ov'); if (!view?.pos) { ov.innerHTML = ''; return; } const [L, Tt, W, Hh] = view.box, small = W < 420, M2 = mc();
  const here = hov || (multi() ? {x:st['x'+st.mode]} : {T:effT(), c:st.c}), pos = p => multi() ? view.pos(p.x) : view.pos(p.T, p.c), inb = q => q[0] >= L-2 && q[0] <= L+W+2 && q[1] >= Tt-2 && q[1] <= Tt+Hh+2;
  const calcQ = p => { if (multi()) { const T = effT(); return {T, ph:equil(M, p.x.map(v => v/100), T+273.15).phases.map(q => ({p:q.ph, f:q.f, x:q.x}))}; } return binState(p.T, p.c); };
  let html = '', svg = ''; const jobsP = [], n0 = S?.max < 10 ? 2 : 1;
  const thumb = (p, x, y, sz, a, cap, al, attr = '') => { svg += `<line x1="${a[0]}" y1="${a[1]}" x2="${x}" y2="${y}"/><circle cx="${a[0]}" cy="${a[1]}" r="4"/>`; html += `<div class="th ${al}" style="left:${x-sz/2}px;top:${y-sz/2}px;--s:${sz}px"><button ${attr} aria-label="Pindah ke titik ini"><canvas width="${sz*1.6|0}" height="${sz*1.6|0}"></canvas></button><span>${cap}</span></div>`; jobsP.push(p); };
  if (!multi() && M2.line === 'v') { const l = vseg(st.c).map(p => [p, pos(p)]).filter(v => inb(v[1])), sz = Math.min(small ? 54 : 78, Hh/Math.max(1, l.length)-5), px = pos({T:S.T[0], c:st.c})[0], rt = px < L+W*.52, x = rt ? px+sz/2+(small ? 18 : 30) : px-sz/2-(small ? 18 : 30), ys = spread(l.map(v => v[1][1]).sort((p, q) => p-q), sz+4, Tt+sz/2, Tt+Hh-sz/2);
    l.sort((p, q) => p[1][1]-q[1][1]); l.forEach(([p, a], i) => thumb(p, x, ys[i], sz, a, `<b>${p.T} °C</b><br>${phs(calcQ(p))}`, rt ? 'r' : 'l', `data-t="${p.T}" data-c="${p.c}"`)); }
  if (!multi() && M2.line === 'h') { const T = effT(), l = hseg(T).map(p => [p, pos(p)]).filter(v => inb(v[1])), sz = Math.min(small ? 50 : 74, W/Math.max(1, l.length)-12), py = Math.max(Tt, Math.min(Tt+Hh, pos({T, c:0})[1])), up = py > Tt+Hh*.45, y = up ? Math.max(Tt+sz/2, py-sz/2-58) : py+sz/2+20, xs2 = spread(l.map(v => v[1][0]), sz+11, L+sz/2+4, L+W-sz/2-4);
    l.forEach(([p, a], i) => thumb(p, xs2[i], y, sz, a, `<b>${fmt(p.c, n0)}%</b><br>${phs(calcQ(p))}`, 'b', `data-t="${p.T}" data-c="${p.c}"`)); }
  const taken = []; M2.pins.filter(p => p.k === sysK()).forEach(p => { const a = pos(p); if (!inb(a)) return; const sz = small ? 52 : 72, cl = (x, y) => [Math.max(L+sz/2, Math.min(L+W-sz/2, x)), Math.max(Tt+sz/2, Math.min(Tt+Hh-sz/2-34, y))], s1 = a[0] < L+W/2 ? 1 : -1, op = [[s1, -.55], [-s1, -.55], [s1, .9], [-s1, .9], [s1, -2], [-s1, -2], [2.4*s1, -.55], [2.4*s1, 1]].map(([i, j]) => cl(a[0]+i*(sz/2+16), a[1]+j*sz)), [x, y] = op.find(q => !taken.some(t => Math.abs(t[0]-q[0]) < sz+16 && Math.abs(t[1]-q[1]) < sz+34)) || op[0]; taken.push([x, y]); const i = M2.pins.indexOf(p);
    thumb(p, x, y, sz, a, multi() ? phs(calcQ(p)) : `<b>${fmt(p.T, 0)} °C, ${fmt(p.c, n0)}%</b><br>${phs(calcQ(p))}`, 'b', multi() ? `data-x="${p.x.join()}"` : `data-t="${p.T}" data-c="${p.c}"`); html = html.replace(/<\/span><\/div>$/, `</span><button class="rm" data-rm="${i}" aria-label="Lepas pin">×</button></div>`); });
  const bh = hov ? 270 : 326, a = pos(here), ax = Math.max(L, Math.min(L+W, a[0])), ay = Math.max(Tt, Math.min(Tt+Hh, a[1])), rt = ax < L+W/2, dn = ay < Tt+Hh/2, hz = rt ? `left:${ax+16}px` : `right:${view.w-ax+16}px`, vt = dn ? `top:${ay+10}px` : `bottom:${view.h-ay+10}px`, bt = `top:${Math.max(2, Math.min(view.h-bh, ay-bh/2))}px`;
  if (M2.show && !M2.line || hov) { const q = calcQ(here), m = micro(q); html += `<div class="bub" style="left:${Math.max(2, Math.min(view.w-162, rt ? ax+16 : ax-174))}px;${bt}"><canvas width="200" height="200" id="bmic"></canvas><p><b>${phs(q)}</b><br>${multi() ? fmt(q.T, 0)+' °C' : `${fmt(here.T, 0)} °C, ${fmt(here.c, n0)}% ${S.b}`}</p><ul>${Object.values(readMic(q, m)).filter(Boolean).slice(0, 3).map(v => `<li><b>${v[0]}</b>: ${v[1]}</li>`).join('')}</ul>${hov ? '' : '<div class="row"><button data-a="pin">Pin</button><button data-a="hide">Tutup</button></div>'}</div>`; ov.innerHTML = `<svg>${svg}</svg>`+html; paint($('bmic'), m.sp); }
  else { if (M2.bub && !M2.line && !st.play) html += `<button class="see" data-a="show" style="left:${Math.max(L+2, Math.min(L+W-46, ax+(rt ? 20 : -64)))}px;top:${Math.max(Tt+2, Math.min(Tt+Hh-48, ay-(dn ? -14 : 58)))}px" aria-label="Lihat mikrostruktur di titik ini"><svg viewBox="0 0 20 20" width="24" height="24" style="position:static" aria-hidden="true"><path d="M8 2a6 6 0 1 0 3.500 10.900L16 17.500l1.500-1.500-4.600-4.500A6 6 0 0 0 8 2zm0 2a4 4 0 1 1 0 8 4 4 0 0 1 0-8z" fill="currentColor" fill-rule="evenodd"/></svg></button>`; ov.innerHTML = `<svg>${svg}</svg>`+html; }
  ov.querySelectorAll('.th canvas').forEach((c, i) => paint(c, micro(calcQ(jobsP[i])).sp));
  $('mshow').setAttribute('aria-pressed', M2.show && !M2.line); $('mv').setAttribute('aria-pressed', M2.line === 'v'); $('mh').setAttribute('aria-pressed', M2.line === 'h'); $('mv').hidden = $('mh').hidden = multi(); $('mclr').hidden = !M2.pins.some(p => p.k === sysK());
}
const pinNow = () => { const k = sysK(), l = mc().pins; if (l.filter(p => p.k === k).length >= 8) l.splice(l.findIndex(p => p.k === k), 1); l.push(multi() ? {k, x:[...st['x'+st.mode]]} : {k, T:effT(), c:st.c}); mc().show = false; mc().bub = false; mc().line = null; overlay(); };
$('ov').onclick = e => { const b = e.target.closest('button'); if (!b) return; const d = b.dataset, m = mc(); if (d.a === 'show') { m.show = true; overlay(); } else if (d.a === 'hide') { m.show = m.bub = false; overlay(); } else if (d.a === 'pin') pinNow(); else if (d.rm != null) { m.pins.splice(+d.rm, 1); overlay(); }
  else if (d.t) { if (m.line !== 'h' || !st.noT) { st.T = +d.t; st.noT = false; } st.c = +(+d.c).toFixed(S.max < 10 ? 3 : 1); update(true); } else if (d.x) { st['x'+st.mode] = d.x.split(',').map(Number); update(true); } };
$('mshow').onclick = () => { const m = mc(); m.show = !(m.show && !m.line); m.line = null; overlay(); }; $('mpin').onclick = pinNow;
for (const [i, v] of [['mv','v'],['mh','h']]) $(i).onclick = () => { mc().line = mc().line === v ? null : v; mc().show = false; overlay(); };
$('mclr').onclick = () => { mc().pins = mc().pins.filter(p => p.k !== sysK()); overlay(); };
$('dia').addEventListener('pointermove', e => { if (e.pointerType !== 'mouse' || e.buttons || !mc().show || mc().line || !view) return; const v = view.inv(e.offsetX, e.offsetY); if (multi()) { if (v.some(a => a < 0)) { hov = null; return; } const d = st.mode === '4' ? st.x4[3] : 0; hov = {x:[...v.map(a => a*(100-d)), ...(d || st.mode === '4' ? [d] : [])]}; } else { if (v[0] < 0 || v[0] > S.max || v[1] < S.T[0] || v[1] > S.T[1]) { hov = null; return; } hov = {c:v[0], T:v[1]}; } later('hov', overlay, 25); });
$('dia').addEventListener('pointerleave', () => { if (hov) { hov = null; later('hov', overlay, 25); } });
$('dia').addEventListener('pointerdown', () => { hov = null; stop(); st.paused = false; if (st.hl) { st.hl = null; $('phcard').hidden = true; chipOn(); } mc().bub = false; clearTimeout(jobs.bub); });

/* ---------- cangkang aplikasi: cahaya suhu, panel, putar, zoom, chip fasa ---------- */
const GLOW = [[25,[29,45,58]],[400,[38,42,50]],[560,[86,24,20]],[720,[142,30,14]],[900,[200,56,14]],[1080,[232,98,22]],[1280,[250,156,48]],[1480,[255,206,104]],[1700,[255,236,190]]];
const glow = T => { let i = 1; while (i < GLOW.length-1 && T > GLOW[i][0]) i++; const [a, b] = [GLOW[i-1], GLOW[i]]; return mix(a[1], b[1], Math.max(0, Math.min(1, (T-a[0])/(b[0]-a[0])))); };
function live() { if (!cur) return; const T = cur.T, c = glow(T), li = c.map(v => (v/255)**2.2), dark = li[0]*.21+li[1]*.72+li[2]*.07 > .2, s = $('top').style; s.setProperty('--glow', rgb(c)); s.setProperty('--on', dark ? '#1b1005' : '#fff');
  $('lT').textContent = fmt(T, 0)+' °C'; $('lP').textContent = phs(cur); $('lC').textContent = multi() ? M.els.join('–') : `${S.a}–${fmt(st.c, S.max < 10 ? 2 : 1)} wt% ${S.b}`;
  const kp = [...new Set(cur.ph.filter(p => p.f > 1e-3).map(p => p.p))], m = micro(cur), nl = cur.ph.filter(p => p.p !== 'L' && p.p !== 'LIQ'); window.mur?.({T, glow:rgb(c), liq:1-nl.reduce((s, p) => s+p.f, 0), keys:kp, has:k => kp.includes(k), names:phs(cur), en:m.mc?.en, fe:!multi() && S.key === 'feC', zn:!multi() && S.key === 'feZn', c:st.c, comp:multi() ? kp.some(p => !M.sol(p)) : !['FCC','BCC','HCP','BCT','DIA','LIQ'].includes(S.struct(kp[0])), minor:Math.min(...cur.ph.map(p => p.f)), play:st.play, id:sysK()+kp.join()+st.c.toFixed(1)}); }
const PANES = ['mic','linebox','calcs','cryst','heat','diff'];
function pane(id) { st.pane = id; H().open = id === 'heat'; for (const p of PANES) $(p).hidden = p !== id; document.querySelectorAll('#itabs button').forEach(b => { const on = b.dataset.p === id; b.setAttribute('aria-selected', on); if (on) { const t = $('itabs'); t.scrollTo({left:b.offsetLeft-t.clientWidth/2+b.offsetWidth/2, behavior:'smooth'}); } });
  if (!cur) return; if (id === 'mic' && multi()) drawFrac(); if (id === 'cryst') drawCell(); if (id === 'heat') heat(true); if (id === 'diff') diffusion(); if (id === 'linebox') lineTable(); }
$('itabs').onclick = e => { const p = e.target.closest('button')?.dataset.p; if (p) pane(p); };
$('lens').oninput = e => { st.lens = +e.target.value; if (cur) lens(); };
$('labb').onclick = () => { st.nolab = !st.nolab; $('labb').setAttribute('aria-pressed', !st.nolab); lens(); if (H().open) heatOut(); };
/* putar pendinginan */
let raf = 0; const icon = on => { $('play').setAttribute('aria-pressed', on); $('playt').textContent = on ? 'Jeda' : 'Putar pendinginan'; $('playi').setAttribute('d', on ? 'M5 3h4v14H5zM11 3h4v14h-4z' : 'M5 3l12 7-12 7z'); };
function stop(fin) { if (!st.play) return; st.play = false; cancelAnimationFrame(raf); clearTimeout(raf); icon(false); if (fin !== false && cur) update(true); }
$('play').onclick = () => { if (st.play) { st.paused = true; return stop(); } st.noT = false; st.hl = null; const k = multi() ? 'T'+st.mode : 'T'; let hi, lo = 25;
  if (multi()) hi = Math.max(...M.els.map(e => E[e].Tm))-240; else { const r = S.rows.find(r => r.iv.length && state(S, r.T, st.c).ph.every(p => S.liq(p.p))); hi = Math.min(S.T[1], (r ? r.T : S.T[1])+50); lo = S.T[0]; }
  if (!st.paused || st[k] <= lo+15 || st[k] > hi) st[k] = Math.round(hi); st.paused = false; st.play = true; mc().show = false; if (mc().line === 'h') mc().line = null; icon(true); if (st.pane !== 'mic') pane('mic');
  if (multi()) { const dT = (hi-lo)/28, go = () => { if (!st.play) return; st[k] = Math.round(Math.max(lo, st[k]-dT)); update(); raf = setTimeout(() => st[k] <= lo ? stop() : go(), Math.max(160, (window.murHold || 0)-performance.now())); }; go(); return; }
  let last = performance.now(), f = 0; const go = t => { if (!st.play) return; if (t < (window.murHold || 0)) last = t; else if (t-last > 45) { const v = (hi-lo)/11000*Math.min(120, t-last); last = t; st.T = Math.max(lo, st.T-v); update(); if (st.T <= lo) { st.T = Math.round(lo); return stop(); } } raf = requestAnimationFrame(go); }; raf = requestAnimationFrame(go); };
/* zoom bebas: tombol, trackpad, cubit dua jari */
function zoomAt(f, px, py) { if (multi() || !view?.win) return; const [a, b, c, d] = view.win, [X0, Y0] = px == null ? [st.c, effT()] : view.inv(px, py), M0 = S.max, [t0, t1] = S.T, w = Math.min(M0, Math.max(M0/60, (b-a)/f)), h = Math.min(t1-t0, Math.max((t1-t0)/40, (d-c)/f)); if (w >= M0*.995 && h >= (t1-t0)*.995) { st.zoom = false; return update(); }
  const x = Math.max(0, Math.min(M0-w, X0-(X0-a)/(b-a)*w)), y = Math.max(t0, Math.min(t1-h, Y0-(Y0-c)/(d-c)*h)); st.zoom = 'w'; st.win = [x, x+w, y, y+h]; later('zm', () => update(), 8); }
$('zin').onclick = () => zoomAt(1.6); $('zout').onclick = () => zoomAt(1/1.6); $('zre').onclick = () => { st.zoom = false; update(); };
$('dia').addEventListener('wheel', e => { if (!e.ctrlKey && !e.metaKey || multi()) return; e.preventDefault(); zoomAt(Math.exp(-e.deltaY*.01), e.offsetX, e.offsetY); }, {passive:false});
{ const d = $('dia'); let D0 = 0; const two = () => { const [p, q] = [...pinch.values()]; return [Math.hypot(p[0]-q[0], p[1]-q[1]), (p[0]+q[0])/2, (p[1]+q[1])/2]; };
  d.addEventListener('pointerdown', e => { pinch.set(e.pointerId, [e.offsetX, e.offsetY]); if (pinch.size === 2) D0 = two()[0]; });
  d.addEventListener('pointermove', e => { if (!pinch.has(e.pointerId)) return; pinch.set(e.pointerId, [e.offsetX, e.offsetY]); if (pinch.size === 2) { const [r, x, y] = two(); if (Math.abs(r/D0-1) > .03) { zoomAt(r/D0, x, y); D0 = r; } } });
  for (const n of ['pointerup', 'pointercancel']) d.addEventListener(n, e => pinch.delete(e.pointerId)); }
$('dia').addEventListener('keydown', e => { const d = {ArrowUp:[1,0], ArrowDown:[-1,0], ArrowLeft:[0,-1], ArrowRight:[0,1]}[e.key]; if (!d || multi()) return; e.preventDefault(); const f = e.shiftKey ? 10 : 1; st.noT = false; st.T = Math.max(S.T[0], Math.min(S.T[1], st.T+d[0]*5*f)); st.c = Math.max(0, Math.min(S.max, +(st.c+d[1]*S.max/200*f).toFixed(3))); update(true); });
$('fullb').onclick = () => { const on = document.body.classList.toggle('full'); $('fullb').setAttribute('aria-pressed', on); $('fullb').textContent = on ? 'Keluar layar penuh' : 'Layar penuh'; scrollTo(0, 0); redraw(); };
addEventListener('keydown', e => { if (e.key === 'Escape' && document.body.classList.contains('full') && !$('gdlg').open) $('fullb').click(); });
/* chip fasa */
const READ = {α:'alfa', β:'beta', '′':' aksen', γ:'gama', δ:'delta', ε:'epsilon', ζ:'zeta', η:'eta', θ:'teta', Γ:'gama besar', σ:'sigma', '₁':' satu', '₂':' dua'};
const say = p => { const t = pname(p), m = t.match(/^([αβγδεζηθΓσ])(′|₁|₂)?/) || t.match(/\(([αβγδεζηθΓσ])(′|₁|₂)?\)/); return m ? READ[m[1]]+(m[2] ? READ[m[2]] : '') : p === 'Fe₃C' ? 'teta' : ''; };
const plist = () => multi() ? [...M.phs, ...M.cps.map(c => c.id)] : [...new Set(S.rows.flatMap(r => r.iv.map(v => v.p)))];
const chipOn = () => document.querySelectorAll('#phbar button').forEach(b => b.setAttribute('aria-pressed', b.dataset.p === st.hl));
function chips() { const l = plist(); $('phbar').innerHTML = l.map((p, i) => `<button data-i="${i}" data-p="${p}"><i style="background:${rgb(col(p))}"></i><b>${pname(p)}</b>${say(p) ? `<span>${say(p)}</span>` : ''}</button>`).join(''); chipOn(); }
$('phbar').onclick = e => { const b = e.target.closest('button'); if (!b) return; stop(); const p = b.dataset.p, card = $('phcard'); if (st.hl === p) { st.hl = null; card.hidden = true; chipOn(); return multi() ? 0 : drawBin(); } st.hl = p; chipOn();
  const s = p === 'L' || p === 'LIQ' ? 'LIQ' : multi() ? M.sol(p) ? p : M.cps.find(c => c.id === p).st : S.struct(p); let ex = '';
  if (!multi()) { const R = S.rows.flatMap(r => r.iv.filter(v => v.p === p).map(v => [r.T, v.lo, v.hi])), T0 = Math.min(...R.map(v => v[0])), T1 = Math.max(...R.map(v => v[0])), c0 = Math.min(...R.map(v => v[1])), c1 = Math.max(...R.map(v => v[2])), n = S.max < 10 ? 3 : 1, w = Math.max(...R.map(v => v[2]-v[1])), G = R.filter(v => v[2]-v[1] >= w*.7), m = G[G.length >> 1];
    ex = `<p>Ada pada ${fmt(c0, n)}–${fmt(c1, n)} wt% ${S.b}, ${T0 <= S.T[0]+1 ? 'sampai' : fmt(T0, 0)+'–'}${T0 <= S.T[0]+1 ? ' ' : ''}${T1 >= S.T[1]-1 ? 'suhu tertinggi di diagram' : fmt(T1, 0)+' °C'}.${c1-c0 < S.max*.004 ? ' Daerahnya sangat sempit, hampir berupa garis.' : ''}</p>`; st.T = Math.round(m[0]); st.c = +((m[1]+m[2])/2).toFixed(3); st.noT = false; if (st.zoom === 's') st.zoom = false; mc().show = false; mc().bub = false; update(true); }
  const nm = multi() ? p : S.D?.nm[p] || S.full(p), sy = pname(p).match(/[αβγδεζηθσ]/); card.innerHTML = `<div><b style="font-size:20px">${pname(p)}</b>${say(p) ? ` <span class="dim">dibaca ${say(p)}</span>` : ''}</div><p>${s === 'LIQ' ? 'Cairan' : nm}. ${s === 'Kompleks' ? 'Struktur kristalnya kompleks' : 'Struktur: '+PROTO[s][0]}.</p>${ex}${glink('Lihat di glosarium', S?.key === 'feC' && !multi() && S.D.nm[p] ? S.D.nm[p].split(' ')[0] : sy ? sy[0]+' (' : s === 'LIQ' ? 'L' : s)}`; if (s !== 'LIQ') { const cp = multi() ? M.sol(p) ? null : M.els.map((e, i) => [e, M.cps.find(c => c.id === p).x[i]]) : compOf({c:st.c}); if (cp) { const v = phaseProp(p, cp); card.insertAdjacentHTML('beforeend', `<h3 style="margin-top:10px">Sifat umum pada suhu ruang</h3>${bars(v)}`); } } card.hidden = false; };

/* ---------- sifat mekanik kualitatif, skala 0-10: [keras, kuat, ulet, tangguh] ---------- */
const PB = {FCC:[2.6,3.2,9,9], BCC:[3.6,4.4,7.5,7], HCP:[3,3.6,4.5,4.5], DIA:[9,3,.2,.2], BCT:[1.2,1.2,9,7], A7:[1.6,1.2,.8,.8], FCT:[.6,.6,10,8], A12:[8,4,.6,.5], B2:[7,5.5,2.5,2], L12:[5.5,6.5,4,4], L10:[6,5.5,2,2], D011:[10,3,0,0]}, CPD = [8.5,3.2,.7,.5];
const SOFT = {Pb:.35, Sn:.45, In:.3, Zn:.75, Cd:.55, Bi:.6, Al:.75, Mg:.85, Ag:.85, Au:.8, W:1.9, Mo:1.6, Cr:1.4, Ta:1.2, Nb:1.15, V:1.2, Co:1.4, Ti:1.4, Zr:1.2, Ni:1.25, Mn:1.4};
const clp = (v, a = 0, b = 10) => Math.max(a, Math.min(b, v));
function phaseProp(p, comp) { const s = multi() ? M.sol(p) ? p : M.cps.find(c => c.id === p)?.st : S.struct(p); if (!multi() && S.key === 'feC') { if (p === 'α' || p === 'δ') return [2,2.6,9,8]; if (p === 'γ') return [2.8,3.8,9.2,9.6]; }
  if (!multi() && S.key === 'feZn') { const z = {Γ:[7,3.4,.6,.5], 'Γ₁':[8.6,3.2,.4,.3], δ:[6.2,3.6,1,.9], ζ:[4.4,3,1.5,1.5], η:[1.6,2,6,5.5]}[p]; if (z) return z; }
  const b = PB[s] || CPD; if (!['FCC','BCC','HCP','BCT','A7','FCT'].includes(s)) return b; const k = comp.reduce((a, [e, x]) => a+x*(SOFT[e] || 1), 0), mx = Math.max(...comp.map(c => c[1])), ss = Math.min(1, (1-mx)*3); return [b[0]*k*(1+.55*ss), b[1]*k*(1+.55*ss), b[2]*(1-.12*ss), b[3]*(1-.1*ss)].map(v => clp(v)); }
const compOf = q => multi() ? M.els.map((e, i) => [e, q.x[i]]) : (x => [[S.a, 1-x], [S.b, x]])(w2a(q.c, S.a, S.b)/100);
let solC = {}; function solidusK(q) { if (multi()) return xs().reduce((a, x, i) => a+x*E[M.els[i]].Tm, 0)*.88; const k = sysK()+q.c; if (solC.k === k) return solC.v; let v = 300; for (const r of S.rows) { if (state(S, r.T, q.c).ph.some(p => S.liq(p.p))) break; v = r.T+273; } solC = {k, v}; return v; }
/* q = keadaan {T, ph}; hasil: skor, kata, catatan suhu */
function props(q, m) { const liq = q.ph.filter(p => p.p === 'L' || p.p === 'LIQ').reduce((a, p) => a+p.f, 0); if (liq > .98) return {liq:1, w:'cair', note:'Masih cair, jadi belum punya kekuatan atau kekerasan.'};
  if (liq > .02) return {liq, w:'setengah padat', note:`Masih ada ${fmt(liq*100, 0)}% cairan, jadi kekuatannya sangat rendah dan mudah retak bila ditarik.`};
  const R0 = q.ph.map(p => [phaseProp(p.p, compOf(p)), p.f]), s = [0,1,2,3].map(i => R0.reduce((a, [v, f]) => a+v[i]*f, 0)), br = Math.min(1, R0.reduce((a, [v, f]) => a+(v[2] < 2 ? v[2] < .3 && v[3] > 0 ? 2.6*f : f : 0), 0)), lam = m?.mc ? 1-m.mc.w : 0, multiP = R0.length > 1;
  if (lam) { s[0] += 2.4*lam; s[1] += 3*lam; } else if (multiP && br < .25) { s[0] += 5*br; s[1] += 7*br; }
  const pen = br >= .999 ? 1 : clp(1-1.9*br-(m?.mc && !m.mc.left && br ? .3*m.mc.w+.12 : 0)-.12*lam, .05, 1); s[2] *= pen; s[3] *= pen;
  const th = (q.T+273)/solidusK(q), k = th < .33 ? 1 : clp(1-1.35*(th-.33), .08, 1), u = br > .6 ? .15 : 1; const r = [s[0]*k, s[1]*k, s[2]+(10-s[2])*(1-k)*.7*u, s[3]+(10-s[3])*(1-k)*.45*u].map(v => clp(v)); if (br < .5 && q.ph.length === 1) r[2] = Math.max(r[2], s[2]);
  const note = th > .72 ? 'Sangat panas: jauh lebih lunak daripada saat suhu ruang dan mudah dibentuk, misalnya ditempa atau diroll.' : th > .5 ? 'Sudah melunak karena panas. Bila dibebani lama, logam bisa mulur perlahan (creep).' : th > .38 ? 'Mulai melunak karena panas, kekuatannya turun sedikit demi sedikit.' : 'Panasnya belum banyak berpengaruh, sifatnya mirip saat suhu ruang.'; return {r, w:words(r), note, base:s.map(v => clp(v)), th}; }
const lvl = (v, l) => l[v < 2.2 ? 0 : v < 4 ? 1 : v < 6 ? 2 : v < 8 ? 3 : 4];
const LV = [['lunak','agak lunak','kekerasan sedang','keras','sangat keras'],['lemah','agak lemah','kekuatan sedang','kuat','sangat kuat'],['getas','kurang ulet','cukup ulet','ulet','sangat ulet'],['mudah retak','kurang tangguh','cukup tangguh','tangguh','sangat tangguh']];
const words = r => `${lvl(r[0], LV[0])}, ${lvl(r[2], LV[2])}`;
const PN = [['Kekerasan','tahan gores dan tekan'],['Kekuatan','tahan ditarik'],['Keuletan','bisa ditarik dan ditekuk tanpa putus'],['Ketangguhan','tahan benturan dan retak']];
const bars = (r, base) => `<div class="prop">${PN.map((n, i) => `<div><span>${glink(n[0])}<small>${n[1]}</small></span><b>${lvl(r[i], LV[i])}</b><i><u style="width:${clp(r[i]*10, 3, 100)}%"></u>${base && Math.abs(base[i]-r[i]) > .5 ? `<s style="left:${clp(base[i]*10, 1, 99)}%"></s>` : ''}</i></div>`).join('')}</div>`;
const WHY = {'Perlit':'Lapisan Fe₃C yang keras menahan ferit yang lunak, jadi perlit lebih kuat dari ferit tetapi kurang ulet.', 'Ledeburit':'Banyak sementit yang saling tersambung, jadi keras dan getas.'};
function propHTML(q, m) { const p = props(q, m); if (!p.r) return `<h3>Sifat pada ${fmt(q.T, 0)} °C</h3><p>${p.note}</p>`; const hyp = S?.key === 'feC' && !multi() && m.mc && st.c > .78 && st.c < 2.14 ? ' Sementit di batas butir membuat retak mudah merambat.' : '';
  return `<h3>Sifat pada ${fmt(q.T, 0)} °C</h3>${bars(p.r, p.base)}<p style="margin-top:8px"><b>${p.w[0].toUpperCase()+p.w.slice(1)}.</b> ${p.note}${m.mc && WHY[m.mc.en] ? ' '+WHY[m.mc.en] : ''}${hyp}${S?.key === 'feC' && !multi() && q.T < 60 && st.c < .3 ? ' Pada suhu di bawah nol, ferit bisa berubah menjadi getas.' : ''}</p><p class="sm dim">Skala perbandingan, bukan hasil uji.${p.th > .38 ? ' Garis tegak kecil menandai nilainya saat suhu ruang untuk struktur yang sama.' : ''}</p>`; }
/* sifat struktur hasil perlakuan panas */
function hProp(p, r) { const T = p.t || 0; switch (p.k) { case 'F': return [2,2.6,9,8]; case 'Z': return [10,3,0,0]; case 'A': return [2.8,3.8,8.5,8]; case 'S': return [2.2,3.2,9,8.5]; case 'P': return T > 650 ? [3,4,5.5,4.5] : T > 590 ? [4,5.2,4.8,4.2] : [5,6.5,4.2,3.8];
  case 'B': return T > 350 ? [5.2,6.3,3.8,3.2] : [6.7,8,4.4,5.8]; case 'M': return hs.Cg > .6 ? [9.6,7,.4,.4] : hs.Cg > .3 ? [8.4,8,1.2,1.2] : [6.2,7.6,3.4,3.8];
  case 'TM': { const j = clp((r.hj-9)/9, 0, 1), tt = H().mode === 'temper' ? TP().T : 0, h0 = hs.Cg > .6 ? 9 : hs.Cg > .3 ? 7.8 : 6; return [h0*(1-.6*j), 8.8-4*j, 2+6*j, clp(2.6+6*j-(tt >= 230 && tt <= 370 ? 1.5 : 0))]; } } return [3,3,5,5]; }
function hMix(L, r) { const s = [0,1,2,3].map(i => L.reduce((a, p) => a+hProp(p, r)[i]*p.f, 0)), z = L.find(p => p.k === 'Z'), h = clp(hardness(hs, r)/80); s[0] = h; if (z) { const k = clp(1-6*z.f, .3, 1); s[2] *= k; s[3] *= k; } return s; }
const shortN = L => [...L].sort((a, b) => b.f-a.f).filter((p, i) => i === 0 || p.f > .08).slice(0, 2).map(p => p.n.replace(/ \(.*| proeutektoid| campuran.*/g, '').replace('Martensit bilah', 'Martensit').replace('Martensit pelat', 'Martensit')).join(' + ');
/* tabel cepat: suhu tahan (TTT) dan media (CCT) */
function quick() { const row = (nm, r, attr) => { const L = hparts(r), p = hMix(L, r), v = hardness(hs, r), k = toHRC(v); return `<tr ${attr}><td><button class="gl2">${nm}</button></td><td>${shortN(L)}</td><td>${fmt(v, 0)} HV${k ? `<br><span class="dim">${fmt(k, 0)} HRC</span>` : ''}</td><td>${words(p)}</td></tr>`; }, head = a => `<tr><th>${a}</th><th>Struktur</th><th>Kekerasan</th><th>Sifat</th></tr>`;
  if (H().mode === 'cct') $('cctab').innerHTML = `<h3 style="margin-top:18px">Hasil tiap media pendingin</h3><table>${head('Media')}${MEDIA.map(([n, r]) => row(n, runSteel(hs, cPath(r)), `data-r="${r}"`)).join('')}</table>`;
  else if (H().mode === 'ttt') { const Ts = [[690,'coarse pearlite'],[620,'pearlite'],[560,'fine pearlite'],[430,'upper bainite'],[Math.max(300, Math.round((hs.Ms+18)/10)*10),'lower bainite']].filter(([T]) => T > hs.Ms+5 && T < hs.A1-8), go = T => { const t = Math.min(hs.t1.P(T), hs.t1.B(T))*END*3; return clp(t, 1, 4e5); };
    $('ttab').innerHTML = `<h3 style="margin-top:18px">Ditahan di suhu berapa, jadinya apa</h3><table>${head('Suhu')}${Ts.filter(([T]) => isFinite(go(T))).map(([T]) => { const t = go(T), P = [[0, T00()], [.1, T], [.1+t, T], [.5+t, 25]]; return row(T+' °C', runSteel(hs, P), `data-t="${T}" data-s="${Number(t.toPrecision(2))}"`); }).join('')}${row(`Di bawah Ms (${fmt(hs.Ms, 0)} °C)`, runSteel(hs, [[0, T00()], [.1, 25]]), 'data-q="1"')}</table><p class="sm dim" style="margin-top:6px">Ketuk suhunya untuk memakai jalur itu. Lama tahan dibuat cukup sampai transformasi selesai.</p>`; } }
$('ttab').onclick = e => { const r = e.target.closest('tr'); if (!r || !e.target.closest('button')) return; H().steps = r.dataset.q ? [] : [[+r.dataset.t, +r.dataset.s]]; heat(true); };
$('cctab').onclick = e => { const r = e.target.closest('tr'); if (r && e.target.closest('button')) { H().rate = +r.dataset.r; heat(true); } };

/* tombol lensa baru muncul setelah satu titik diketuk, lalu hilang sendiri */
$('dia').addEventListener('pointerup', () => { if (mc().show || mc().line || st.play) return; mc().bub = true; later('ov', overlay, 40); later('bub', () => { mc().bub = false; overlay(); }, 6000); });

/* ---------- referensi ---------- */
function showRef(on) { $('app').hidden = on; $('refs').hidden = !on; if (on) { stop(); document.querySelectorAll('#tabs button').forEach(b => b.setAttribute('aria-selected', b.dataset.m === 'ref')); scrollTo(0, 0); } }
{ const ks = Object.keys(SRC), no = c => ks.indexOf(c)+1; $('rlist').innerHTML = REFS.map(x => `<div><h3>${x[0]}</h3><p>${x[1]}</p><p class="dim">${x[2]}</p><p>Sumber: ${x[3].map(c => `<a href="#src-${c}">[${no(c)}]</a>`).join(' ')}</p></div>`).join('');
  $('rsrc').innerHTML = ks.map(c => `<li id="src-${c}">${SRC[c][0]} <span class="dim">${SRC[c][2]}.</span>${SRC[c][1] ? ` <a href="${SRC[c][1]}" target="_blank" rel="noopener">Buka sumber</a>` : ''}</li>`).join('');
  $('rlist').onclick = e => { const l = e.target.closest('a'); if (l) { e.preventDefault(); const t = $(l.getAttribute('href').slice(1)); t.scrollIntoView({block:'center'}); t.classList.add('hit'); setTimeout(() => t.classList.remove('hit'), 1600); } };
  document.querySelectorAll('.toref').forEach(b => b.onclick = () => showRef(true)); }

/* ---------- glosarium ---------- */
const esc = s => s.replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c])), norm = s => s.toLowerCase().replace(/₀|₁|₂|₃/g, c => '₀₁₂₃'.indexOf(c));
const glink = (t, q) => `<button class="gl" data-g="${esc(q || t)}">${t}</button>`;
function glos(q = '') {
  const n = norm(q.trim()), hit = GLOS.filter(g => !n || norm(g.slice(0, 4).join(' ')).includes(n)).sort((a, b) => n ? (norm(b[0]).startsWith(n)-norm(a[0]).startsWith(n)) || (norm(b[0]).includes(n)-norm(a[0]).includes(n)) || (norm(b[1]).includes(n)-norm(a[1]).includes(n)) : 0);
  let h = ''; if (!n && !multi() && S) { const ps = [...new Set(S.rows.flatMap(r => r.iv.map(v => v.p)))]; h += `<h3>Fasa di diagram ${S.title}</h3><table>${ps.map(p => `<tr><td><i class="sw" style="background:${rgb(col(p))}"></i><b>${S.label(p)}</b></td><td>${S.D?.nm[p] || (S.liq(p) ? 'Cairan' : S.full(p))}</td><td>${S.liq(p) ? '–' : PROTO[S.struct(p)][0]}</td></tr>`).join('')}</table><h3>Huruf Yunani</h3><table>${GREEK.map(x => `<tr><td><b>${x[0]}</b></td><td>${x[1]}</td><td>${x[2]}</td></tr>`).join('')}</table><h3>Arti α di tiap diagram</h3><table>${Object.values(LIB).filter(d => d.ph.α).map(d => `<tr><td>${d.t}</td><td>${d.nm.α}</td><td>${d.ph.α}</td></tr>`).join('')}</table>`; }
  const card = g => `<div class="gt"${g[4] ? ` data-tx='${JSON.stringify(g[4])}'` : ''}>${g[4] ? '<canvas width="110" height="110"></canvas>' : ''}<div><b>${g[0]}</b><span class="eqv">${g[1]}</span><p>${g[3]}</p></div></div>`;
  h += n ? hit.map(card).join('') || '<p>Belum ada istilah itu. Coba kata lain, misalnya "ferit" atau "A3".</p>' : [...new Set(hit.map(g => g[2]))].map(k => `<h3>${k}</h3>${hit.filter(g => g[2] === k).map(card).join('')}`).join('');
  $('glist').innerHTML = h; $('glist').querySelectorAll('[data-tx]').forEach(d => { const t = JSON.parse(d.dataset.tx); paintH(d.querySelector('canvas'), t.gb ? [{...t, f:1}] : [{...t, f:1}]); }); $('glist').scrollTop = 0; }
const openG = q => { theme(); $('gq').value = q || ''; $('gdlg').showModal(); glos(q); };
$('gopen').onclick = () => openG(''); $('gclose').onclick = () => $('gdlg').close(); $('gq').oninput = e => glos(e.target.value); $('gdlg').onclick = e => { if (e.target === $('gdlg')) $('gdlg').close(); };
document.addEventListener('click', e => { const b = e.target.closest?.('.gl'); if (b) openG(b.dataset.g); });

/* ---------- tempering ---------- */
const TP = () => H().tp, tempPath = (T = TP().T, t = TP().t*60, n = TP().n) => { const r = TP().r, Ta = H().Ta; let c = (Ta-25)/r; const p = [[0, Ta], [c, 25]]; c += 1; p.push([c, 25]); for (let i = 0; i < n; i++) { c += (T-25)/50; p.push([c, T]); c += t; p.push([c, T]); c += (T-25)/50; p.push([c, 25]); } return p; };
const STG = [[0, 100, 'Pelepasan tegangan', 'Karbon mulai berkumpul di cacat kristal. Struktur masih martensit.'],[100, 250, 'Tahap 1', 'Karbida ε yang sangat halus muncul. Kekerasan masih tinggi, tegangan sisa berkurang.'],[200, 300, 'Tahap 2', 'Austenit sisa terurai menjadi ferit dan karbida.'],[250, 450, 'Tahap 3', 'Karbida ε digantikan sementit, dan martensit kehilangan bentuk tetragonalnya.'],[450, 600, 'Tahap 4', 'Sementit membulat dan membesar. Bila ada Mo atau V, karbida paduan ikut terbentuk.'],[600, 760, 'Sferoidisasi', 'Karbida menjadi bola dan ferit mengkristal ulang. Sangat lunak dan ulet.']];
const OX = [[220,'Kuning pucat','#ead98b'],[240,'Kuning jerami','#dcb955'],[255,'Cokelat','#a8703a'],[275,'Ungu','#77508a'],[295,'Biru tua','#33508f'],[320,'Biru muda','#7ba4c8'],[371,'Abu-abu','#8b9196']];
let tview;
const hvT = (T, t = TP().t*60) => hardness(hs, runSteel(hs, tempPath(T, t)));
$('tT').oninput = e => { TP().T = +e.target.value; heat(); }; $('tT-n').onchange = e => { TP().T = Math.max(25, Math.min(Math.floor(hs.A1)-5, +e.target.value || 25)); heat(true); };
$('tt').onchange = e => { TP().t = Math.max(1, Math.min(6000, +e.target.value || 60)); heat(true); }; $('tn').onchange = e => { TP().n = +e.target.value; heat(true); }; $('tr').onchange = e => { TP().r = +e.target.value; heat(true); }; $('tg').onchange = e => { TP().goal = Math.max(15, Math.min(66, +e.target.value || 45)); heat(true); };
drag($('temp'), (x, y) => { if (!tview || !hs) return; TP().T = Math.round(Math.max(25, Math.min(hs.A1-5, tview(x)))/5)*5; heat(); }, true);
let tcv = {}; function drawTemp() {
  const [g, w, h] = fit($('temp'), innerWidth < 600 ? .95 : .6, 460), L = 46, Rr = 44, Tt = 14, B = 44, W = w-L-Rr, Hh = h-Tt-B, Tm = Math.min(720, hs.A1), k = JSON.stringify([hs.q, H().Ta, H().ta, TP().r, TP().t, TP().n]);
  if (tcv.k !== k) { const mk = t => { const o = []; for (let T = 25; T <= Tm; T += 25) o.push([T, hvT(T, t)]); return o; }; tcv = {k, l:[[600, '10 menit'],[36000, '10 jam']].map(([t, n]) => [n, mk(t)]), m:mk(TP().t*60)}; }
  const top = Math.max(350, ...tcv.l.flatMap(v => v[1].map(p => p[1])))*1.06, X = T => L+(T-25)/(Tm-25)*W, Y = v => Tt+(top-v)/(top-100)*Hh; tview = x => 25+(x-L)/W*(Tm-25);
  g.fillStyle = rgb(mix(HC.TM, bg, .82)); g.fillRect(L, Tt, W, Hh); const band = (a, b, t, y) => { b = Math.min(b, Tm); g.fillStyle = rgb(mix([207,61,16], bg, .72)); g.fillRect(X(a), Tt, X(b)-X(a), Hh); g.font = '600 13px Barlow, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; halo(g, t, (X(a)+X(b))/2, y); };
  band(230, 370, 'Rawan getas', Tt+Hh-14); if (hs.q.Cr+hs.q.Ni > .7) band(375, 575, 'Rawan TE', Tt+Hh-32);
  const line = (p, c, lw, d = []) => { g.strokeStyle = rgb(c); g.lineWidth = lw; g.setLineDash(d); g.beginPath(); p.forEach((q, i) => g[i ? 'lineTo' : 'moveTo'](X(q[0]), Y(q[1]))); g.stroke(); g.setLineDash([]); };
  tcv.l.forEach(([n, p], i) => { line(p, dim, 1.4, [5, 4]); const q = p[Math.floor(p.length*(i ? .42 : .66))]; g.font = '600 13px Barlow, sans-serif'; g.textAlign = i ? 'right' : 'left'; g.textBaseline = 'middle'; halo(g, n, X(q[0])+(i ? -6 : 6), Y(q[1])+(i ? 12 : -12)); }); line(tcv.m, [207,61,16], 3.4);
  const T = TP().T, v = hvT(T); g.strokeStyle = rgb(ink); g.lineWidth = 1.2; g.setLineDash([4, 4]); g.beginPath(); g.moveTo(X(T), Tt+Hh); g.lineTo(X(T), Y(v)); g.stroke(); g.setLineDash([]); g.beginPath(); g.arc(X(T), Y(v), 7.5, 0, 7); g.fillStyle = '#fff'; g.fill(); g.lineWidth = 4; g.strokeStyle = 'rgb(207,61,16)'; g.stroke();
  g.strokeStyle = rgb(ink); g.lineWidth = 1.5; g.strokeRect(L, Tt, W, Hh); g.fillStyle = rgb(dim); g.font = '500 13px Barlow, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'top'; for (const t of ticks(25, Tm, w < 500 ? 5 : 8)) g.fillText(t, X(t), Tt+Hh+6); g.fillText('Suhu temper (°C)', L+W/2, Tt+Hh+24); g.textBaseline = 'middle'; g.textAlign = 'right'; for (const t of ticks(100, top, 6)) if (Y(t) > Tt+18) g.fillText(t, L-6, Y(t)); g.fillText('HV', L-6, Tt+6); g.textAlign = 'left'; for (const [a, b] of HRC) if (b%10 === 0 && a < top*.97) g.fillText(b, L+W+6, Y(a)); g.fillText('HRC', L+W+6, Tt+6);
}
function temper(full) {
  const t = TP(); t.T = Math.min(t.T, Math.floor(hs.A1)-5); $('tT').max = Math.floor(hs.A1)-5; $('tT').value = t.T; if (document.activeElement !== $('tT-n') || full) $('tT-n').value = t.T; $('tt').value = t.t; $('tn').value = t.n; $('tr').value = t.r; $('tg').value = t.goal; drawTemp();
  const ox = OX.reduce((a, o) => t.T >= o[0]-10 ? o : a, null), act = STG.filter(s => t.T >= s[0] && t.T < s[1]);
  $('tinfo').innerHTML = `<h3>Yang terjadi pada ${fmt(t.T, 0)} °C</h3>${act.map(s => `<p style="margin-top:6px"><b>${s[2]}.</b> ${s[3]}</p>`).join('')}${t.T >= 230 && t.T <= 370 ? '<p style="margin-top:6px"><b>Hati-hati,</b> rentang 230–370 °C bisa menurunkan ketangguhan (getas martensit temper).</p>' : ''}${t.T > 370 && t.T < 575 && hs.q.Cr+hs.q.Ni > .7 ? `<p style="margin-top:6px"><b>Hati-hati,</b> baja Cr–Ni bisa mengalami getas temper di 375–575 °C. Dinginkan cepat setelah temper.${hs.q.Mo >= .15 ? ' Mo di baja ini membantu mencegahnya.' : ''}</p>` : ''}${ox && t.T < 400 ? `<p style="margin-top:6px"><i class="sw" style="background:${ox[2]}"></i>Warna oksida permukaan kira-kira ${ox[1].toLowerCase()}.</p>` : ''}`;
  if (!full) return; const need = ip(HRC.map(v => [v[1], v[0]]), t.goal), hq = hvT(25); let a = 100, b = hs.A1-10; for (let i = 0; i < 18; i++) { const m = (a+b)/2; hvT(m) > need ? a = m : b = m; }
  $('tgoal').innerHTML = hq < need ? `Baja ini setelah quench hanya sekitar ${fmt(toHRC(hq) || 20, 0)} HRC, jadi ${fmt(t.goal, 0)} HRC tidak tercapai.` : a > hs.A1-12 ? 'Kekerasan serendah itu butuh waktu lebih lama atau anil.' : a < 102 ? 'Cukup temper pada suhu sekitar 100 °C atau lebih rendah.' : `Pakai suhu temper sekitar <b>${fmt(Math.round(a/5)*5, 0)} °C</b> selama ${ha(t.t*60)}.`;
  const box = $('tstrip'); box.innerHTML = ''; for (const T of [25, 200, 350, 500, 650]) { const r = runSteel(hs, tempPath(T)), v = hardness(hs, r), bt = document.createElement('button'), c = document.createElement('canvas'), s = document.createElement('span'); c.width = c.height = 120; s.innerHTML = `<b>${T === 25 ? 'Tanpa temper' : T+' °C'}</b><br>${toHRC(v) ? fmt(toHRC(v), 0)+' HRC' : fmt(v, 0)+' HV'}`; bt.append(c, s); bt.onclick = () => { TP().T = T; heat(true); }; box.append(bt); paintH(c, hparts(r)); }
}
/* ---------- difusi ---------- */
const sci = v => { if (!v) return '0'; const e = Math.floor(Math.log10(Math.abs(v))); return `${fmt(v/10**e, 2)} × 10<sup>${e}</sup>`.replace('-', '−'); };
$('dpair').innerHTML = DIF.map(([a, b], i) => `<option value="${i}">${a} dalam ${b}</option>`).join('')+'<option value="est">Paduan di diagram (estimasi)</option>'; $('dpair').value = 1;
function diffusion() {
  const v = id => +$(id).value, k = $('dpair').value, find = $('dfind').value; let d0, q, nt = '';
  if (k === 'est') { const l = multi() ? M.els : [S.a, S.b], i = multi() ? xs().indexOf(Math.max(...xs())) : 0, h = E[l[i]]; d0 = 5e-5; q = 18*R*h.Tm/1000; nt = `<br>Perkiraan kasar: Q ≈ 18RT<sub>m</sub> untuk matriks ${h.s}, D<sub>0</sub> ≈ 5 × 10<sup>−5</sup> m²/s.`; } else [, , d0, q] = DIF[k];
  const T = v('dT'), D = Dval(d0, q, T), cs = v('dCs'), c0 = v('dC0');
  $('dD').innerHTML = sci(D)+' m²/s'; $('deq').innerHTML = `D = D<sub>0</sub> exp(−Q<sub>d</sub>/RT) = ${sci(d0)} × exp(−${fmt(q*1000, 0)} / (8,314 × ${fmt(T+273, 0)}))${nt}`;
  $('l-c').hidden = find === 'c'; $('l-x').hidden = find === 'x'; $('l-t').hidden = find === 't';
  let cx = v('dCx'), x = v('dx')/1000, t = v('dt')*3600, r, s; const rat = (cx-c0)/(cs-c0);
  if (find !== 'c' && !(rat > 0 && rat < 1)) { r = 'Periksa angka'; s = 'C<sub>x</sub> harus berada di antara C<sub>0</sub> dan C<sub>s</sub>.'; x = x || .001; t = t || 3600; }
  else if (find === 'c') { const z = x/(2*Math.sqrt(D*t)); cx = cs-(cs-c0)*erf(z); r = `C<sub>x</sub> = ${fmt(cx, 3)} wt%`; s = `z = x / 2√(Dt) = ${fmt(z, 3)} dan erf(z) = ${fmt(erf(z), 4)}`; }
  else { const z = ierf(1-rat); if (find === 't') { t = (x/(2*z))**2/D; const j = t/3600; r = j > 1e5 ? `t = ${sci(j/8766)} tahun` : `t = ${fmt(j, j < 10 ? 2 : 1)} jam`; } else { x = 2*z*Math.sqrt(D*t); r = `x = ${fmt(x*1000, 3)} mm`; } s = `erf(z) = 1 − ${fmt(rat, 4)} = ${fmt(1-rat, 4)}, jadi z = ${fmt(z, 3)}`; }
  $('dres').innerHTML = r; $('dstep').innerHTML = `<p>${frac('C<sub>x</sub> − C<sub>0</sub>', 'C<sub>s</sub> − C<sub>0</sub>')} = 1 − erf(${frac('x', '2√(Dt)')})</p><p>${s}</p>`;
  const J = D*(v('fA')-v('fB'))/(v('fd')/1000); $('fres').innerHTML = `J = −D ${frac('ΔC', 'Δx')} = <b>${sci(J)} kg/m²·s</b>`;
  const [g, w, h] = fit($('prof'), .62, 320), L = 44, W = w-L-12, H = h-58, xm = Math.max(3.6*Math.sqrt(D*t), x*1.3, 1e-9), lo = Math.min(cs, c0), hi = Math.max(cs, c0, lo+1e-6), X = a => L+a/xm*W, Y = c => 12+H*(1-(c-lo)/(hi-lo)*.94);
  g.beginPath(); g.moveTo(L, 12+H); for (let i = 0; i <= 100; i++) { const a = xm*i/100; g.lineTo(X(a), Y(cs-(cs-c0)*erf(a/(2*Math.sqrt(D*t))))); } g.lineTo(L+W, 12+H); g.closePath(); g.fillStyle = rgb(mix(HOT, bg, .35)); g.fill();
  g.strokeStyle = rgb(ink); g.lineWidth = 1.5; g.beginPath(); g.moveTo(L, 12); g.lineTo(L, 12+H); g.lineTo(L+W, 12+H); g.stroke(); if (cx >= lo && cx <= hi) { g.setLineDash([4, 4]); g.beginPath(); g.moveTo(L, Y(cx)); g.lineTo(X(x), Y(cx)); g.lineTo(X(x), 12+H); g.stroke(); g.setLineDash([]); g.beginPath(); g.arc(X(x), Y(cx), 6, 0, 7); g.fillStyle = 'rgb(207,61,16)'; g.fill(); }
  g.fillStyle = rgb(dim); g.font = '500 13px Barlow, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'top'; const um = xm < 5e-4, f = um ? xm < 5e-7 ? 1e9 : 1e6 : 1e3, un = um ? xm < 5e-7 ? 'nm' : 'µm' : 'mm'; for (const a of ticks(0, xm*f, 5)) g.fillText(String(a).replace('.', ','), X(a/f), 12+H+5); g.fillText(`Kedalaman (${un})`, L+W/2, 12+H+23); g.textAlign = 'right'; g.textBaseline = 'middle'; for (const c of ticks(lo, hi, 4)) g.fillText(String(c).replace('.', ','), L-6, Y(c)); g.textAlign = 'left'; g.fillText('wt%', L+6, 8);
}
$('diff').addEventListener('input', () => { diffusion(); });

const VALS = [['Cu–Ag eutektik','Cu','Ag',779],['Al–Si eutektik','Al','Si',577],['Pb–Sn eutektik','Pb','Sn',183],['Al–Zn eutektik','Al','Zn',381],['Bi–Sn eutektik','Bi','Sn',139],['Cu–Pb monotektik','Cu','Pb',955],['Ag–Pb eutektik, prediksi','Ag','Pb',304],['Cd–Zn eutektik, prediksi','Cd','Zn',266]].map(([n, x, y, d]) => [n, Math.round(scan(calcSys(x, y)).inv.find(i => i.nm.toLowerCase() === n.split(/[ ,]/)[1]).T), d]);
$('val').innerHTML = '<tr><th>Reaksi</th><th>Model</th><th>Data</th></tr>'+VALS.map(r => `<tr><td>${r[0]}</td><td>${r[1]} °C</td><td>${r[2]} °C</td></tr>`).join('');
const redraw = () => { theme(); if (cur) { multi() ? (sec || sl) && drawMulti() : drawBin(); drawCell(); if (multi()) drawFrac(); if (H().open && hs && !$('ttt').hidden) { heat(true); } } diffusion(); };
const hro = new ResizeObserver(() => document.documentElement.style.setProperty('--hh', $('top').offsetHeight+'px')); hro.observe($('top'));
let lw = 0; const ro = new ResizeObserver(() => { if (innerWidth+innerHeight/9999 !== lw) { lw = innerWidth+innerHeight/9999; later('rs', redraw, 80); } }); ro.observe(document.body);
const mo = new MutationObserver(() => { redraw(); if (cur) panels(); }); mo.observe(document.documentElement, {attributes:true, attributeFilter:['data-theme']});
matchMedia('(prefers-color-scheme:dark)').addEventListener('change', redraw); document.fonts?.ready.then(redraw);
const FI = ['dpair','dT','dfind','dCs','dC0','dCx','dx','dt','fA','fB','fd'], start = d => { if (d?.mode) { st = {...st, ...d}; st.heat.tp ??= {T:400, t:60, n:1, r:5000, goal:45}; for (const i of FI) if (d.form?.[i] != null) $(i).value = d.form[i]; st.play = false; load(false); } else load(true); mc().bub = false; pane(st.pane || 'mic'); $('lens').value = st.lens || 1; diffusion(); };
window.claude?.hot?.snapshot?.(() => ({...st, form:Object.fromEntries(FI.map(i => [i, $(i).value]))}));
window.claude?.hot?.ready ? window.claude.hot.ready(start) : start(window.claude?.hot?.data ?? {});
}
