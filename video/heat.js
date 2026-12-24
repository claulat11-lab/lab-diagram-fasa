/* Kinetika transformasi: baja (bentuk Li-Kirkaldy, disetel ulang) dan endapan pada paduan lain.
   Setiap produk punya t1(T) = waktu sampai 1%; kemajuan memakai Avrami + aturan aditivitas Scheil. */
const AVN = 2.5, K1 = -Math.log(.99), Rc = 1.987;
const GRADES = {'Eutektoid (1080)':[.76,.75,.2,0,0,0],'1045':[.45,.75,.2,0,0,0],'1020':[.2,.45,.2,0,0,0],'4140':[.4,.85,.25,.95,0,.2],'4340':[.4,.7,.25,.8,1.8,.25],'52100':[1,.35,.25,1.45,0,0]};
/* q = {C,Mn,Si,Cr,Ni,Mo}, Ta = suhu austenitisasi, ta = waktu tahan (menit) */
function steel(q, Ta, ta) {
  const fe = steel.fe ??= litSys('feC'), sh3 = -30*q.Mn+44.7*q.Si-15.2*q.Ni+31.5*q.Mo, A1 = 727-10.7*q.Mn+29.1*q.Si+16.9*q.Cr-16.9*q.Ni, d = A1-727+(q.C > .76 ? 45*q.Cr : 0);
  const seg = fe.D.seg.find(s => s[0] === 'γ'), inv1 = (t, c) => { for (let i = 1; i < t.length; i++) { const [a, u] = t[i-1], [b, v] = t[i]; if ((c-u)*(c-v) <= 0) return a+(b-a)*(c-u)/(v-u); } return 727; };
  const up = q.C < .76 ? inv1(seg[3].slice(0, 5), q.C) : inv1(seg[4].slice(0, 4), q.C), Ae = Math.max(A1, up+(q.C < .76 ? sh3 : d));
  const s = {q, Ta, ta, A1, Ae, hyper:q.C > .76, ok:Ta > A1, warn:''};
  /* keadaan awal pada suhu austenitisasi */
  const st = state(fe, Math.min(1140, Math.max(727.5, Ta-(q.C < .76 && Ta > A1 ? Math.min(sh3, Ta-728) : d))), q.C), g = st.ph.find(p => p.p === 'γ');
  s.init = {F:0, Z:0}; let Cg = q.C;
  if (Ta < Ae && g) { Cg = g.c; const o = st.ph.find(p => p.p !== 'γ'); if (o) s.init[o.p === 'α' ? 'F' : 'Z'] = o.f; }
  s.G = Math.max(1, Math.min(10, 8.5-(Ta-850)/55-.9*Math.log10(Math.max(1, ta)/30)));
  s.Cg = Cg; const c = Math.min(Cg, 1.1), G = s.G;
  s.Bs = 637-58*c-35*q.Mn-15*q.Ni-34*q.Cr-41*q.Mo;
  s.ms = x => 539-423*Math.min(x, 1)-30.4*q.Mn-17.7*q.Ni-12.1*q.Cr-7.5*q.Mo - Math.max(0, x-1)*120; s.Ms = s.ms(Cg);
  const S1 = .105, ex = (Q, T) => Math.exp(-Q/(Rc*(T+273.15)));
  const FC = Math.exp(.8*(q.Cr+q.Ni+q.Mo)+1+6.31*c+1.78*q.Mn+.31*q.Si+1.12*q.Ni+2.7*q.Cr+4.06*q.Mo), PC = 20*Math.exp(-4.25+4.12*Math.min(c, .8)+4.36*q.Mn+.44*q.Si+1.71*q.Ni+3.33*q.Cr+5.19*Math.sqrt(q.Mo)), BC = Math.exp(-7.76+4*Math.min(c, .9)+.85*q.Mn+.55*q.Ni+.9*q.Cr+.36*q.Mo);
  const cAcm = T => .76+(T-A1)*.0027, cA3 = T => Math.max(0, .76*(Ae > A1 ? (Ae-T)/(Ae-A1) : 0));
  s.max = {F:T => { if (Cg >= .76) return 0; if (T >= Ae) return 0; const e = T > A1 ? Math.max(Cg, Cg+(.76-Cg)*(Ae-T)/(Ae-A1)) : cAcm(T); return Math.max(0, (e-Cg)/(e-.02)); },
    Z:T => { if (Cg <= .78 || T >= Ae) return 0; const e = T > A1 ? Math.max(.76, .76+(Cg-.76)*(T-A1)/(Ae-A1)) : .76+(A1-T)*.004; return Math.max(0, (Cg-e)/(6.7-e)); }};
  s.t1 = {F:T => T < Ae && T > 400 && s.max.F(T) > .01 ? S1*FC/(2**(.41*G)*(Ae-T)**3*ex(23500, T)) : Infinity,
    Z:T => T < Ae && T > 500 && s.max.Z(T) > .002 ? S1*PC*.5/(2**(.32*G)*(Ae-T)**3*ex(23500, T)) : Infinity,
    P:T => T < A1 && T > 470 ? S1*PC/(2**(.32*G)*(A1-T)**3*ex(23500, T)) : Infinity,
    B:T => T < s.Bs ? S1*BC/(2**(.29*G)*(s.Bs-T)**2*ex(27500, T)) : Infinity};
  return s;
}
const END = (Math.log(100)/K1)**(1/AVN); /* t(99%)/t(1%) */
/* path: [[t,T],...] linear di antara titik */
function runSteel(s, path) {
  const x = {F:s.init.F, Z:s.init.Z, P:0, B:0, M:0, TM:0}, th = {F:0, Z:0, P:0, B:0}, sumT = {F:0, Z:0, P:0, B:0}, first = {}, A = () => Math.max(0, 1-x.F-x.Z-x.P-x.B-x.M); let Aq = null, hj = 0, sph = 0, done = null, Mst = null; const F0 = x.F, Z0 = x.Z;
  const curMs = () => { const a = A()+x.M; if (a < .003) return -300; const cc = (s.Cg*(1-F0-Z0)-.02*(x.F-F0)-6.7*(x.Z-Z0)-Math.min(.76, s.Cg)*x.P-Math.min(s.Cg, .8)*x.B)/a; return s.ms(Math.max(.02, Math.min(1.3, cc))); };
  const step = (T, dt, t, hold) => {
    for (const k of ['F', 'Z', 'P', 'B']) { const t1 = s.t1[k](T); if (!isFinite(t1) || T < s.Ms && k !== 'B') continue; const a = th[k], b = a+dt/t1; th[k] = b; const h = 1-Math.exp(-K1*(b**AVN-a**AVN)); let d = k === 'F' || k === 'Z' ? Math.max(0, s.max[k](T)*(1-F0-Z0)-(x[k]-s.init[k]))*h : A()*h; d = Math.min(d, A()); x[k] += d; sumT[k] += d*T; if (!first[k] && x[k]-(s.init[k] || 0) >= (k === 'Z' ? .003 : .01)) first[k] = [t, T]; }
    const Ms = curMs(); if (T < Ms && A() > 1e-4) { const tot = A()+x.M, m = tot*(1-Math.exp(-.011*(Ms-T))); if (m > x.M) { x.M = m; Mst ??= [t, Ms]; } }
    if (hold && x.M > .005 && T > 120 && dt > 0) { const u = (T+273)/1000; const eq = hj ? 3600*10**(hj/u-20) : 0; hj = u*(20+Math.log10((eq+dt)/3600)); }
    if (T > 640 && T < s.A1 && x.P+x.M > .02) sph += dt;
    if (!done && A() < .01) done = [t, T]; };
  for (let i = 1; i < path.length; i++) { const [a, Ta] = path[i-1], [b, Tb] = path[i], dur = b-a; if (dur <= 0) continue;
    if (Math.abs(Tb-Ta) < 1) { let p = 0; const n = 160, m = Math.min(1e-3, dur/10); for (let j = 1; j <= n; j++) { const e = m*(dur/m)**(j/n); step(Ta, e-p, a+e, true); p = e; } }
    else { const n = Math.ceil(Math.abs(Tb-Ta)/2); for (let j = 1; j <= n; j++) step(Ta+(Tb-Ta)*(j-.5)/n, dur/n, a+dur*j/n); } }
  const avT = k => x[k]-(s.init[k] || 0) > 1e-4 ? sumT[k]/(x[k]-(s.init[k] || 0)) : null;
  return {x:{...x, A:A()}, T:{F:avT('F'), Z:avT('Z'), P:avT('P'), B:avT('B')}, first, done, Mst, hj, temper:hj > 9.2, sph:sph > 6e4};
}
function hardness(s, r) { const q = s.q, C = Math.min(s.Cg, .8), x = r.x, H = {F:90+30*q.Mn+50*q.Si+12*q.Ni, Z:1000, P:r.sph ? 185 : (200+Math.max(0, 700-(r.T.P || 650))*1.35)*(.75+.33*C), B:Math.max(220, (1150-1.85*(r.T.B || 400))*(.6+.5*C)), M:Math.min(900, 220+980*C+11*q.Mn+16*q.Cr), A:200};
  if (r.hj > 8) { const f = ip([[8,1],[9.5,.86],[11.8,.66],[14,.5],[16.3,.39],[18.5,.3],[21,.25]], r.hj), al = Math.max(0, Math.min(1, (r.hj-10)/5)); H.M = Math.min(H.M, Math.max(150, H.M*f+al*(30*q.Mn+40*q.Si+40*q.Cr+120*q.Mo+12*q.Ni))); } let hv = 0; for (const k in H) hv += x[k]*H[k]; return hv; }
const HRC = [[240,20],[266,25],[302,30],[345,35],[392,40],[446,45],[513,50],[595,55],[697,60],[832,65],[940,68]];
const toHRC = v => v < 240 ? null : ip(HRC, v);
const coolPath = (s, r, T0 = s.Ta) => [[0, T0], [(T0-25)/r, 25]];
/* laju kritis: laju terkecil yang menyisakan martensit penuh */
function critRate(s, f = r => r.x.F-s.init.F+r.x.Z-s.init.Z+r.x.P+r.x.B < .01) { let a = -3, b = 5; for (let i = 0; i < 24; i++) { const m = (a+b)/2; f(runSteel(s, coolPath(s, 10**m, s.Ae))) ? b = m : a = m; } return 10**b; }

/* Paduan non-baja: endapan dari larutan padat jenuh. sys biner, c wt% */
function ageing(S, c) {
  let T0 = null, par = null; const rows = S.rows;
  for (let i = rows.length-1; i > 0; i--) { const u = state(S, rows[i].T, c), d = state(S, rows[i-1].T, c); if (u.ph.length === 1 && !S.liq(u.ph[0].p) && d.ph.length === 2 && !d.ph.some(p => S.liq(p.p))) { T0 = (rows[i].T+rows[i-1].T)/2; par = u.ph[0].p; break; } }
  if (T0 === null || T0 < 80) return null;
  const x = w2a(c, S.a, S.b)/100, hA = x < .5, h = E[hA ? S.a : S.b], so = hA ? S.b : S.a, dt = DIF.find(d => d[0] === so && d[1] === h.s), D0 = dt ? dt[2] : 5e-5, Q = dt ? dt[3] : 18*R*h.Tm/1000;
  const D = T => Dval(D0, Q, T), t1 = T => T < T0-2 ? 9e-16/D(T)*((T0+273)/(T0-T))**2 : Infinity;
  let top = T0; for (const r of rows) if (r.T > T0) { const v = state(S, r.T, c).ph; if (v.length === 1 && v[0].p === par) top = r.T; else break; }
  return {T0, par, top, D0, Q, host:h.s, so, tab:!!dt, t1, eq:T => state(S, T, c).ph};
}
function runAge(a, path) { let th = 0, y = 0, hT = null, w = 0; const st = (T, dt) => { const t = a.t1(T); if (!isFinite(t)) { if (T > a.T0) { th = 0; y = 0; w = 0; } return; } const b = th+dt/t, h = 1-Math.exp(-K1*(b**AVN-th**AVN)); th = b; const d = (1-y)*h; y += d; w += d*T; };
  for (let i = 1; i < path.length; i++) { const [p, A] = path[i-1], [q, B] = path[i], n = Math.abs(A-B) < 1 ? 1 : Math.ceil(Math.abs(A-B)/2); if (q > p) for (let j = 0; j < n; j++) st(A+(B-A)*(j+.5)/n, (q-p)/n); }
  hT = y > 1e-4 ? w/y : null; return {y, T:hT}; }
if (typeof module !== 'undefined') module.exports = {steel, runSteel, hardness, toHRC, critRate, coolPath, ageing, runAge, GRADES, END};
