/* Mesin termodinamika: data unsur, diagram literatur, model larutan, kesetimbangan 2-4 komponen.
   Semua suhu internal model dalam Kelvin; antarmuka memakai derajat Celsius. */
const R = 8.314;

/* sym: nama, massa atom, densitas g/cm3, jari-jari nm, struktur ruang, struktur saat melebur, Tm K, dHm J/mol,
   Miedema phi, n^(1/3), V^(2/3), R/P, logam transisi?, elektronegativitas, valensi, stabilitas [FCC,BCC,HCP] = [a,b] -> a+bT J/mol */
const EL = {
  Ag:['Perak',107.87,10.49,.1445,'FCC','FCC',1235,11297,4.35,1.36,4.72,.15,1,1.93,1,[[0,0],[3400,-1.05],[300,.3]]],
  Al:['Aluminium',26.98,2.70,.1431,'FCC','FCC',933.5,10711,4.20,1.39,4.64,1.9,0,1.61,3,[[0,0],[10083,-4.813],[5481,-1.8]]],
  Au:['Emas',196.97,19.32,.1442,'FCC','FCC',1337.3,12552,5.15,1.57,4.70,.3,1,2.54,1,[[0,0],[4250,-1.1],[241,1.6]]],
  Bi:['Bismut',208.98,9.79,.170,'A7','A7',544.5,11297,4.15,1.16,7.2,2.3,0,2.02,5,[[9900,-12.5],[11297,-13.9],[9900,-11.8]]],
  Cd:['Kadmium',112.41,8.65,.1490,'HCP','HCP',594.2,6192,4.05,1.24,5.53,1.4,0,1.69,2,[[1500,-.5],[3000,-1.5],[0,0]]],
  Co:['Kobalt',58.93,8.90,.1253,'HCP','FCC',1768,16200,5.10,1.75,3.55,1,1,1.88,2,[[427.6,-.615],[2938,-.714],[0,0]]],
  Cr:['Krom',52.00,7.19,.1249,'BCC','BCC',2180,21004,4.65,1.73,3.74,1,1,1.66,3,[[7284,.163],[0,0],[4438,0]]],
  Cu:['Tembaga',63.55,8.94,.1278,'FCC','FCC',1357.8,13263,4.45,1.47,3.70,.3,1,1.90,1,[[0,0],[4017,-1.255],[600,.2]]],
  Fe:['Besi',55.85,7.87,.1241,'BCC','BCC',1811,13807,4.93,1.77,3.69,1,1,1.83,2,['Fe',[0,0],'FeH']],
  Ge:['Germanium',72.64,5.32,.122,'DIA','DIA',1211.4,36945,4.55,1.37,4.6,2.1,0,2.01,4,[[36000,-22.3],[34100,-23.5],[35000,-21.5]]],
  In:['Indium',114.82,7.31,.163,'FCT','FCT',429.7,3283,3.90,1.17,6.3,1.9,0,1.78,3,[[400,-.2],[800,-.8],[533,-.687]]],
  Mg:['Magnesium',24.31,1.74,.160,'HCP','HCP',923,8477,3.45,1.17,5.81,.4,0,1.31,2,[[2600,-.9],[3100,-2.1],[0,0]]],
  Mn:['Mangan',54.94,7.44,.127,'A12','BCC',1519,12909,4.45,1.61,3.78,1,1,1.55,2,[[3700,-2.69],[5600,-4.037],[4500,-2.69]]],
  Mo:['Molibdenum',95.94,10.22,.1363,'BCC','BCC',2896,37480,4.65,1.77,4.45,1,1,2.16,4,[[15200,.63],[0,0],[11550,0]]],
  Nb:['Niobium',92.91,8.57,.1430,'BCC','BCC',2750,30000,4.05,1.64,4.89,1,1,1.6,5,[[13500,1.7],[0,0],[10000,2.4]]],
  Ni:['Nikel',58.69,8.90,.1246,'FCC','FCC',1728,17480,5.20,1.75,3.52,1,1,1.91,2,[[0,0],[8715,-3.556],[1046,1.255]]],
  Pb:['Timbal',207.2,11.35,.1750,'FCC','FCC',600.6,4774,4.10,1.15,6.9,2.1,0,2.33,2,[[0,0],[2400,-1.1],[300,1]]],
  Pd:['Paladium',106.4,12.02,.1376,'FCC','FCC',1828,16736,5.45,1.67,4.29,1,1,2.20,2,[[0,0],[10500,-1.8],[2000,.1]]],
  Pt:['Platina',195.08,21.45,.1387,'FCC','FCC',2041,22175,5.65,1.78,4.36,1,1,2.28,2,[[0,0],[15000,-2.4],[2500,.1]]],
  Sb:['Antimon',121.76,6.69,.159,'A7','A7',903.8,19874,4.40,1.26,6.6,2.3,0,2.05,5,[[19874,-13.7],[19874,-15.1],[19874,-13]]],
  Si:['Silikon',28.09,2.33,.118,'DIA','DIA',1687,50208,4.70,1.50,4.2,2.1,0,1.90,4,[[51000,-21.8],[47000,-22.5],[49200,-20.8]]],
  Sn:['Timah',118.71,7.27,.151,'BCT','BCT',505.1,7029,4.15,1.24,6.4,2.1,0,1.96,4,[[5510,-8.46],[4400,-6],[3900,-4.4]]],
  Ta:['Tantalum',180.95,16.6,.1430,'BCC','BCC',3290,36568,4.05,1.63,4.89,1,1,1.5,5,[[16000,1.7],[0,0],[12000,2.4]]],
  Ti:['Titanium',47.87,4.51,.1445,'HCP','BCC',1941,14146,3.80,1.52,4.82,1,1,1.54,4,[[6000,-.1],[4170,-3.61],[0,0]]],
  V:['Vanadium',50.94,6.1,.1321,'BCC','BCC',2183,21500,4.25,1.64,4.12,1,1,1.63,5,[[7500,1.7],[0,0],[4000,2.4]]],
  W:['Tungsten',183.84,19.3,.1371,'BCC','BCC',3695,52314,4.80,1.81,4.50,1,1,2.36,4,[[19300,.63],[0,0],[14750,0]]],
  Zn:['Seng',65.41,7.13,.1332,'HCP','HCP',692.7,7322,4.10,1.32,4.38,1.4,0,1.65,2,[[2970,-1.57],[2887,-2.51],[0,0]]],
  Zr:['Zirkonium',91.22,6.51,.159,'HCP','BCC',2128,20998,3.45,1.41,5.81,1,1,1.33,4,[[7600,-.9],[4103,-3.612],[0,0]]],
};
const E = {};
for (const s in EL) { const [name,M,rho,r,st,hs,Tm,Hm,phi,n,V,rp,tm,chi,val,lat] = EL[s];
  E[s] = {s,name,M,rho,r,st,hs,Tm,Hm,phi,n,V,rp,tm,chi,val,lat}; }
E.C = {s:'C',name:'Karbon',M:12.01,rho:2.25,r:.071,st:'Interstisi',chi:2.55,val:4};

const LAT = ['FCC','BCC','HCP'];
const feFcc = T => T < 1185 ? 5.6*Math.pow(1185-T,1.0) - 5.6*(1185-T)*(1-Math.min(1,(1185-T)/900))*.93
  : T < 1667 ? -62*(1-((T-1426)/241)**2) : .514*(T-1667);
/* energi unsur e murni dalam struktur ph, relatif terhadap fasa stabilnya di 298 K */
function gPure(e, ph, T) {
  const d = E[e];
  if (ph === 'LIQ') return gPure(e, d.hs, T) + d.Hm*(1 - T/d.Tm);
  const i = LAT.indexOf(ph);
  if (i >= 0) { const l = d.lat[i];
    if (l === 'Fe') return feFcc(T);
    if (l === 'FeH') return feFcc(T) - 2243 + 4.309*T;
    return l[0] + l[1]*T; }
  if (ph === 'BCT' && e === 'Pb') return 489 + 3.52*T;
  return d.st === ph ? 0 : 20000;
}

/* Parameter Redlich-Kister pendekatan dari penilaian CALPHAD; pasangan urut abjad. [L0a,L0b,L1a,L1b,L2a,L2b] */
const RK = {
  'Ag-Cu':{LIQ:[17323,-4.46,1654,-2.35],FCC:[33819,-8.12,-5602,1.33]},
  'Cu-Ni':{LIQ:[12048,1.3,-1862,.94],FCC:[8048,3.42,-2041,1]},
  'Pb-Sn':{LIQ:[6204,.68,791,-1.5],FCC:[7145,-2.3],BCT:[19700,-15.9]},
  'Al-Si':{LIQ:[-11340,-1.234,-3531,1.36,2265],FCC:[-3143,.393],DIA:[90000,0]},
  'Al-Zn':{LIQ:[10465,-3.393],FCC:[7297,.475,6613,-4.59,-3097,3.31],HCP:[18821,-8.95]},
  'Al-Mg':{LIQ:[-12000,8.57,1894,-3,2000],FCC:[4971,-3.5,900,.42],HCP:[1950,-2,1480,-2.1]},
  'Fe-Ni':{LIQ:[-16911,5.16,10180,-4.15],FCC:[-12054,3.27,11082,-4.45],BCC:[-957,-1.29,1789,-1.93]},
  'Cr-Fe':{LIQ:[-14550,6.65],BCC:[20500,-9.68],FCC:[10833,-7.48,1410]},
  'Cr-Ni':{LIQ:[318,-7.33,16941,-6.37],FCC:[8030,-12.88,33080,-16.04],BCC:[17170,-11.82,34418,-11.86]},
  'Cu-Fe':{LIQ:[33800,-2.19,-1530,1.15],FCC:[48232,-8.25,8861,-5.29],BCC:[39258,-4.15]},
  'Ag-Au':{LIQ:[-16402,1.14],FCC:[-15599,0]},
  'Au-Cu':{LIQ:[-27900,-1,4730],FCC:[-28000,7.9,6000]},
  'Ge-Si':{LIQ:[6610,-.35],DIA:[3500,0]},
  'Bi-Sb':{LIQ:[2230,.05],A7:[8000,-6]},
  'Bi-Sn':{LIQ:[490,.97,-30,-.23],BCT:[3500,0],A7:[19720,0]},
  'Bi-Pb':{LIQ:[-4554,-.29],FCC:[-4894,1.5],A7:[12000,0],HCP:[-8000,0]},
  'Cu-Zn':{LIQ:[-40696,12.65,4403,-6.55],FCC:[-42804,10.02,2936,-3.05,9034,-5.39],BCC:[-51596,13.06,7562,-6.45,30744,-29.92],HCP:[-14432,-10.8]},
  'Al-Cu':{LIQ:[-66622,8.1,46800,-20,-2812],FCC:[-53520,2,38590,-2,1170],BCC:[-73554,4,51500,-11.84]},
  'Nb-Ti':{LIQ:[7406,0],BCC:[13045,0],HCP:[11742,0]},
  'Ti-V':{LIQ:[1400,0],BCC:[10500,-1.5,2025,0],HCP:[20000,0]},
  'Ti-Zr':{LIQ:[-968,0],BCC:[-4346,5.49],HCP:[5133,0]},
  'Cu-Pb':{LIQ:[27190,-4.21,2230,-.54],FCC:[60000,0]},
  'Mo-W':{LIQ:[0,0],BCC:[1000,0]},
};
/* Senyawa yang dikenal: [rumus, {unsur:jumlah}, suhu lebur/urai C, prototipe] -> energi dikalibrasi pada suhu itu */
const CP = {
  'Al-Cu':[['Al₂Cu (θ)',[2,1],591,'C16'],['AlCu (η)',[1,1],624,'Kompleks']],
  'Al-Mg':[['Al₁₂Mg₁₇ (γ)',[12,17],460,'A12'],['Al₃Mg₂ (β)',[3,2],451,'Kompleks']],
  'Al-Ni':[['NiAl (β)',[1,1],1638,'B2'],['Ni₃Al (γ′)',[1,3],1395,'L12'],['Al₃Ni₂',[3,2],1133,'Kompleks'],['Al₃Ni',[3,1],854,'Kompleks']],
  'Al-Ti':[['TiAl (γ)',[1,1],1460,'L10'],['Al₃Ti',[3,1],1390,'D022'],['Ti₃Al (α₂)',[1,3],1180,'D019']],
  'Al-Fe':[['Fe₂Al₅ (η)',[5,2],1169,'Kompleks'],['FeAl₃ (θ)',[3,1],1157,'Kompleks']],
  'Fe-Ti':[['Fe₂Ti',[2,1],1427,'C14'],['FeTi',[1,1],1317,'B2']],
  'Ni-Ti':[['Ni₃Ti',[3,1],1380,'D024'],['NiTi',[1,1],1310,'B2'],['NiTi₂',[1,2],984,'Kompleks']],
  'Mg-Si':[['Mg₂Si (β)',[2,1],1085,'C1']],'Mg-Sn':[['Mg₂Sn',[2,1],770,'C1']],'Mg-Pb':[['Mg₂Pb',[2,1],538,'C1']],'Ge-Mg':[['Mg₂Ge',[1,2],1117,'C1']],
  'Mg-Zn':[['MgZn₂ (η)',[1,2],590,'C14'],['Mg₂Zn₁₁',[2,11],381,'Kompleks']],
  'Cu-Sn':[['Cu₃Sn (ε)',[3,1],676,'Kompleks'],['Cu₆Sn₅ (η)',[6,5],415,'B81']],
  'Ag-Sn':[['Ag₃Sn (ε)',[3,1],480,'Kompleks']],'Au-Sn':[['AuSn (δ)',[1,1],419,'B81'],['AuSn₂',[1,2],309,'Kompleks'],['AuSn₄',[1,4],257,'Kompleks']],
  'Cu-Mg':[['Cu₂Mg',[2,1],797,'C15'],['CuMg₂',[1,2],568,'Kompleks']],
  'Cu-Zn':[['Cu₅Zn₈ (γ)',[5,8],835,'D82']],
  'Fe-Zn':[['Fe₃Zn₁₀ (Γ)',[3,10],782,'D82'],['FeZn₁₀ (δ)',[1,10],665,'Kompleks'],['FeZn₁₃ (ζ)',[1,13],530,'Kompleks']],
  'Cr-Fe':[['FeCr (σ)',[1,1],820,'D8b']],
  'Fe-Nb':[['Fe₂Nb',[2,1],1646,'C14']],'Fe-Si':[['FeSi',[1,1],1410,'B20']],
  'Fe-Sn':[['FeSn',[1,1],770,'Kompleks'],['FeSn₂',[1,2],513,'C16']],
  'Ni-Sn':[['Ni₃Sn₂',[3,2],1264,'B81'],['Ni₃Sn',[3,1],1174,'D019'],['Ni₃Sn₄',[3,4],798,'Kompleks']],
  'Ni-Si':[['Ni₂Si',[2,1],1306,'Kompleks'],['NiSi',[1,1],992,'Kompleks']],
  'Si-Ti':[['Ti₅Si₃',[3,5],2130,'Kompleks'],['TiSi₂',[2,1],1480,'Kompleks']],
  'Mo-Si':[['Mo₅Si₃',[5,3],2180,'Kompleks'],['MoSi₂',[1,2],2020,'C11b']],
  'Cu-Si':[['Cu₃Si',[3,1],859,'Kompleks']],
  'Mg-Ni':[['MgNi₂',[1,2],1147,'C36'],['Mg₂Ni',[2,1],760,'Kompleks']],
};
/* tanpa senyawa pada kesetimbangan (atau hanya pengurutan suhu rendah yang diabaikan) */
const NOCP = new Set(['Ag-Cu','Cu-Ni','Pb-Sn','Al-Si','Al-Zn','Fe-Ni','Cr-Ni','Cu-Fe','Ag-Au','Au-Cu','Ge-Si','Bi-Sb','Bi-Sn','Bi-Pb','Nb-Ti','Ti-V','Ti-Zr','Cu-Pb','Mo-W']);

const pk = (a, b) => a < b ? a+'-'+b : b+'-'+a;
/* Miedema: energi antarmuka, dikembalikan sebagai [L0, L1] untuk a<b */
function miedema(a, b, solid) {
  const A = E[a], B = E[b];
  const P = A.tm && B.tm ? 14.2 : A.tm || B.tm ? 12.35 : 10.7;
  const rp = A.tm !== B.tm ? A.rp*B.rp*(solid ? 1 : .73) : 0;
  const f = 2*P/(1/A.n + 1/B.n)*(9.4*(A.n-B.n)**2 - (A.phi-B.phi)**2 - rp)*1000;
  const h = x => f*A.V*B.V/((1-x)*A.V + x*B.V);
  return [h(.5), (h(0) - h(1))/2];
}
const cacheRK = {};
function rk(a, b, ph) {
  const k = pk(a, b), key = k+ph; if (cacheRK[key]) return cacheRK[key];
  const [p, q] = k.split('-'), o = RK[k];
  let v = o && o[ph];
  if (!v) {
    const el = 1100e3*((E[p].r - E[q].r)/((E[p].r + E[q].r)/2))**2;
    if (o && ph !== 'LIQ') v = [o.LIQ[0] + 12000 + el, o.LIQ[1]];
    else { const [l0, l1] = miedema(p, q, false); v = [l0 + (ph === 'LIQ' ? 0 : el), 0, l1, 0]; }
  }
  v = [...v]; while (v.length < 6) v.push(0);
  return cacheRK[key] = v;
}

/* ---- Sistem hasil model, 2 sampai 4 unsur ---- */
function makeSys(els) {
  const n = els.length, phs = ['LIQ', ...LAT];
  for (const e of els) if (!phs.includes(E[e].st)) phs.push(E[e].st);
  const S = {els, n, phs, cps:[]}, pairs = [];
  for (let i = 0; i < n; i++) for (let j = i+1; j < n; j++) pairs.push(els[i] < els[j] ? [i, j] : [j, i]);
  const pr = {}; for (const p of phs) pr[p] = pairs.map(([i, j]) => [i, j, ...rk(els[i], els[j], p)]);
  S.g = (ph, x, T) => {
    let g = 0;
    for (let i = 0; i < n; i++) { const c = x[i]; if (c > 0) g += c*(S.pure(ph, i, T) + R*T*Math.log(c)); }
    for (const [i, j, a, b, c, d, e, f] of pr[ph]) { const w = x[i]*x[j]; if (w) { const y = x[i]-x[j]; g += w*(a+b*T + (c+d*T)*y + (e+f*T)*y*y); } }
    return g;
  };
  S.sol = id => phs.includes(id); S.gc = (c, T) => c.a + c.b*T;
  let pT = null, pC = {};
  S.pure = (ph, i, T) => { if (pT !== T) { pT = T; pC = {}; for (const p of phs) pC[p] = els.map(e => gPure(e, p, T)); } return pC[ph][i]; };
  S.tier = 'kalibrasi';
  if (pairs.some(([i, j]) => !RK[pk(els[i], els[j])])) S.tier = 'sebagian';
  for (const [i, j] of pairs) {
    const a = els[i], b = els[j], k = pk(a, b), vec = (u, v) => { const x = Array(n).fill(0); x[i] = u/(u+v); x[j] = v/(u+v); return x; };
    if (CP[k]) {
      const sub = n === 2 ? S : makeSys([a, b]);
      if (n > 2) for (const c of sub.cps) S.cps.push({...c, x:vec(c.x[0], c.x[1])});
      else for (const [nm, [u, v], Tc, st] of CP[k]) {
        const x = vec(u, v), T = Tc+273.15, h = equil(S, x, T).g;
        S.cps.push({id:nm, x, a:h - 1*T, b:1, st, known:true});
      }
    } else if (!NOCP.has(k)) {
      if (!RK[k]) S.tier = 'prediksi';
      const [l0, l1] = miedema(a, b, true);
      for (const [u, v] of [[3,1],[2,1],[1,1],[1,2],[1,3]]) {
        const x = u/(u+v), y = v/(u+v), H = x*y*(l0 + l1*(x-y))*(1 + 8*(x*y)**2);
        if (H < -4000) { const sb = m => m > 1 ? '₁₂₃'[m-1] : '';
          S.cps.push({id:a+sb(u)+b+sb(v), x:vec(u, v), a:H, b:1.5, st:'?', known:false}); }
      }
    }
  }
  S.gid = (id, x, T) => phs.includes(id) ? S.g(id, x, T) : S.gc(S.cps.find(c => c.id === id), T);
  return S;
}

/* ---- Minimisasi energi Gibbs: program linear dengan pembangkitan kolom ---- */
const lats = {};
function lattice(n, N) {
  const k = n+'_'+N; if (lats[k]) return lats[k];
  const out = [], rec = (p, left) => { if (p.length === n-1) { out.push([...p, left].map(v => v/N)); return; } for (let i = 0; i <= left; i++) rec([...p, i], left-i); };
  rec([], N); return lats[k] = out;
}
function cloud(S, T) {
  const N = S.n === 2 ? 200 : S.n === 3 ? 48 : 20;
  if (S._cl && S._cl.T === T && S._cl.k === S.cps.length) return S._cl.p;
  const p = lattice(S.n, N).map(x => { let g = Infinity, ph; for (const q of S.phs) { const v = S.g(q, x, T); if (v < g) { g = v; ph = q; } } return {x, g, ph}; });
  for (const c of S.cps) p.push({x:c.x, g:S.gc(c, T), ph:c.id});
  S._cl = {T, p, k:S.cps.length}; return p;
}
function inv(M) { const n = M.length, A = M.map((r, i) => [...r, ...r.map((_, j) => i === j ? 1 : 0)]);
  for (let c = 0; c < n; c++) { let p = c; for (let r = c+1; r < n; r++) if (Math.abs(A[r][c]) > Math.abs(A[p][c])) p = r;
    if (Math.abs(A[p][c]) < 1e-13) return null; [A[c], A[p]] = [A[p], A[c]]; const d = A[c][c]; for (let j = 0; j < 2*n; j++) A[c][j] /= d;
    for (let r = 0; r < n; r++) if (r !== c) { const f = A[r][c]; if (f) for (let j = 0; j < 2*n; j++) A[r][j] -= f*A[c][j]; } }
  return A.map(r => r.slice(n)); }
/* dua titik fasa sama menyatu bila energi di tengahnya tidak lebih tinggi dari talinya */
const joined = (S, a, b, T) => a.ph === b.ph && (!S.sol(a.ph) || S.g(a.ph, a.x.map((v, i) => (v+b.x[i])/2), T) <= (a.g+b.g)/2 + 1e-6);
function equil(S, C, T, rough) {
  const n = S.n; let c = C.map(v => Math.max(v, 1e-5)); const s = c.reduce((a, b) => a+b); c = c.map(v => v/s);
  const pts = cloud(S, T);
  let B = c.map((_, i) => { const x = c.map((_, j) => i === j ? 1 : 0); let m = null; for (const q of S.phs) { const g = S.g(q, x, T); if (!m || g < m.g) m = {x, g, ph:q}; } return m; }), I, lam, mu;
  const setup = () => { I = inv(c.map((_, r) => B.map(b => b.x[r]))); if (!I) return false; lam = I.map(r => r.reduce((a, v, j) => a+v*c[j], 0)); mu = c.map((_, j) => B.reduce((a, b, i) => a+b.g*I[i][j], 0)); return true; };
  const run = P => { for (let it = 0; it < 150; it++) {
      let best = -1e-4, e = null;
      for (const p of P) { let r = p.g; for (let j = 0; j < n; j++) r -= mu[j]*p.x[j]; if (r < best) { best = r; e = p; } }
      if (!e) return;
      let k = -1, m = Infinity; const d = I.map(r => r.reduce((a, v, j) => a+v*e.x[j], 0));
      for (let i = 0; i < n; i++) if (d[i] > 1e-11 && lam[i]/d[i] < m) { m = lam[i]/d[i]; k = i; }
      if (k < 0) return; const old = B[k]; B[k] = e; if (!setup()) { B[k] = old; setup(); return; } } };
  setup(); run(pts);
  if (!rough) for (let h = (n === 2 ? .005 : n === 3 ? 1/48 : .05)/2, r = 0; r < 7; r++, h /= 2) {
    const P = []; for (const b of B) if (S.sol(b.ph)) for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if (i !== j) for (const f of [1, .5]) {
      const x = [...b.x], d = Math.min(h*f, x[j]*.9); if (d <= 0) continue; x[i] += d; x[j] -= d; P.push({x, g:S.g(b.ph, x, T), ph:b.ph}); }
    run(P); }
  const cl = [];
  B.forEach((b, i) => { if (lam[i] < 2e-4) return; const q = cl.find(k => joined(S, k.m[0], b, T)); q ? (q.m.push(b), q.l.push(lam[i])) : cl.push({ph:b.ph, m:[b], l:[lam[i]]}); });
  const out = cl.map(k => { const f = k.l.reduce((a, b) => a+b); return {ph:k.ph, f, x:c.map((_, j) => k.m.reduce((a, b, i) => a+b.x[j]*k.l[i], 0)/f)}; });
  const tot = out.reduce((a, b) => a+b.f, 0); out.forEach(o => o.f /= tot);
  return {phases:out.sort((a, b) => b.f-a.f), g:mu.reduce((a, m, j) => a+m*c[j], 0)};
}
/* Penampang isotermal terner: selubung konveks bawah lewat triangulasi bertahap */
function section(S, T) {
  const pts = cloud(S, T).slice(), V = [], ci = [0, 1, 2].map(i => pts.findIndex(p => p.x[i] === 1));
  const plane = (a, b, c) => { const M = inv([a.x, b.x, c.x]); return M && [0, 1, 2].map(j => M[j][0]*a.g + M[j][1]*b.g + M[j][2]*c.g); };
  const mk = (a, b, c) => { const area = Math.abs((b.x[0]-a.x[0])*(c.x[1]-a.x[1]) - (c.x[0]-a.x[0])*(b.x[1]-a.x[1])); if (area < 1e-9) return null; const m = plane(a, b, c); return m && {v:[a, b, c], m}; };
  let tr = [mk(...ci.map(i => pts[i]))];
  pts.forEach((p, i) => p.id = i);
  const ord = pts.filter((_, i) => !ci.includes(i)).map((p, i) => [((i+1)*2654435761)%4294967296, p]).sort((a, b) => a[0]-b[0]);
  const push = p => {
    const keep = [], ed = new Map(); let hit = false;
    for (const t of tr) { const m = t.m; if (p.g < m[0]*p.x[0]+m[1]*p.x[1]+m[2]*p.x[2] - 1e-6) { hit = true;
        for (let i = 0; i < 3; i++) { const a = t.v[i], b = t.v[(i+1)%3], k = a.id < b.id ? a.id*1e6+b.id : b.id*1e6+a.id; ed.has(k) ? ed.set(k, null) : ed.set(k, [a, b]); } } else keep.push(t); }
    if (!hit) return; tr = keep;
    for (const e of ed.values()) if (e) { const t = mk(e[0], e[1], p); if (t) tr.push(t); }
  };
  for (const [, p] of ord) push(p);
  const group = () => { for (const t of tr) if (!t.key) { const cl = []; for (const v of t.v) { const q = cl.find(k => joined(S, k[0], v, T)); q ? q.push(v) : cl.push([v]); } t.cl = cl; t.key = cl.map(k => k[0].ph).sort().join(' + '); } };
  group();
  /* haluskan batas: tambah titik di sekitar ujung tie line, langkah dibagi dua tiap putaran */
  let id = pts.length; const seen = new Set();
  for (let h = 1/96, k = 0; k < 3; k++, h /= 2) {
    const vs = new Set(); for (const t of tr) if (t.cl.length > 1) for (const v of t.v) if (S.sol(v.ph)) vs.add(v);
    for (const v of vs) for (const [i, j] of [[0,1],[1,2],[2,0],[1,0],[2,1],[0,2]]) { const x = [...v.x]; x[i] += h; x[j] -= h; if (x[j] < -1e-9) continue; if (x[j] < 1e-9) x[j] = 0; const key = v.ph+Math.round(x[0]*1e5)+'_'+Math.round(x[1]*1e5); if (seen.has(key)) continue; seen.add(key); push({x, g:S.g(v.ph, x, T), ph:v.ph, id:id++}); }
    group();
  }
  return tr;
}

/* ---- Diagram biner: satu bentuk data untuk literatur maupun model ----
   at(T°C) -> daftar rentang fasa tunggal [{p,lo,hi}] dalam wt% unsur kedua */
const w2a = (w, a, b) => { const u = w/E[b].M, v = (100-w)/E[a].M; return 100*u/(u+v); };
const a2w = (x, a, b) => { const u = x*E[b].M, v = (100-x)*E[a].M; return 100*u/(u+v); };
const ip = (t, T) => { if (T <= t[0][0]) return t[0][1]; for (let i = 1; i < t.length; i++) if (T <= t[i][0]) { const [a, b] = t[i-1], [c, d] = t[i]; return b+(d-b)*(T-a)/(c-a); } return t[t.length-1][1]; };
const k0 = [[0,0]], k100 = [[0,100]];
const LIB = {
  feC:{t:'Fe–Fe₃C',s:'Besi–karbida besi, dasar semua baja',a:'Fe',b:'C',max:6.7,T:[25,1600],c0:.4,T0:726,ph:{L:'LIQ',α:'BCC',γ:'FCC',δ:'BCC','Fe₃C':'D011'},nm:{α:'Ferit',γ:'Austenit',δ:'Ferit δ','Fe₃C':'Sementit'},seg:[
    ['α',0,912,k0,[[25,.0001],[400,.002],[600,.01],[727,.022],[912,0]]],
    ['γ',727,1493,[[727,.76],[770,.46],[820,.22],[870,.08],[912,0],[1394,0],[1493,.17]],[[727,.76],[900,1.23],[1000,1.55],[1147,2.14],[1250,1.55],[1350,1.0],[1493,.17]]],
    ['δ',1394,1538,k0,[[1394,0],[1493,.09],[1538,0]]],
    ['L',1147,1e4,[[1147,4.3],[1250,3.45],[1350,2.45],[1430,1.45],[1493,.53],[1538,0]],[[1147,4.3],[1200,5.7],[1227,6.7]]],
    ['Fe₃C',0,1227,[[0,6.7]],[[0,6.7]]]]},
  feZn:{t:'Fe–Zn',s:'Lapisan galvanis dan galvannealed',a:'Fe',b:'Zn',max:100,T:[25,1600],c0:90,T0:450,ph:{L:'LIQ',α:'BCC',γ:'FCC',Γ:'D82','Γ₁':'Kompleks',δ:'Kompleks',ζ:'Kompleks',η:'HCP'},nm:{α:'Ferit',γ:'Austenit',Γ:'Gamma, Fe₃Zn₁₀','Γ₁':'Gamma-1, Fe₅Zn₂₁',δ:'Delta, FeZn₁₀',ζ:'Zeta, FeZn₁₃',η:'Eta, Zn'},seg:[
    ['γ',912,1394,k0,[[912,0],[1000,3],[1150,4.2],[1300,2.8],[1394,0]]],
    ['α',0,1538,[[912,0],[1000,4.5],[1150,6.3],[1300,4],[1394,0]],[[25,4],[300,7],[450,15],[600,28],[782,46],[1000,31],[1200,20],[1400,8.5],[1538,0]]],
    ['Γ',0,782,[[25,72],[450,72],[782,76]],[[25,76.5],[450,76.5],[550,77.5],[665,79],[782,76]]],
    ['Γ₁',0,550,[[25,80.5],[450,80.5],[550,81.5]],[[25,83],[450,83],[550,81.5]]],
    ['δ',0,665,[[25,88.5],[450,88.5],[550,87.6],[665,88.5]],[[25,93],[450,93],[530,92.5],[665,88.5]]],
    ['ζ',0,530,[[25,93.8],[450,93.8],[530,94]],[[25,95],[450,95],[530,94]]],
    ['η',0,419.5,[[25,99.999],[419.5,99.97]],k100],
    ['L',419.5,1e4,[[419.5,99.98],[530,97.9],[665,93.5],[782,89],[1000,78],[1200,60],[1400,32],[1538,0]],k100]]},
  cuNi:{t:'Cu–Ni',s:'Isomorfus, larut sempurna',a:'Cu',b:'Ni',max:100,T:[1000,1550],c0:35,T0:1250,ph:{L:'LIQ',α:'FCC'},nm:{α:'Larutan padat α'},seg:[
    ['α',0,1455,[[1085,0],[1150,14.5],[1200,28],[1250,42.5],[1300,57],[1350,71],[1400,84.5],[1455,100]],k100],
    ['L',1085,1e4,k0,[[1085,0],[1150,9.5],[1200,20],[1250,31.5],[1300,44.5],[1350,59],[1400,76],[1455,100]]]]},
  pbSn:{t:'Pb–Sn',s:'Eutektik, solder',a:'Pb',b:'Sn',max:100,T:[25,350],c0:40,T0:150,ph:{L:'LIQ',α:'FCC',β:'BCT'},nm:{α:'Kaya Pb',β:'Kaya Sn'},seg:[
    ['α',0,327,k0,[[25,1.9],[50,2.7],[100,5],[150,11],[183,18.3],[250,9.8],[327,0]]],
    ['L',183,1e4,[[183,61.9],[220,46.5],[250,34.5],[280,22],[327,0]],[[183,61.9],[210,82],[232,100]]],
    ['β',0,232,[[25,99.98],[100,99.7],[150,99],[183,97.8],[232,100]],k100]]},
  cuAg:{t:'Cu–Ag',s:'Eutektik, paduan brazing',a:'Cu',b:'Ag',max:100,T:[200,1150],c0:30,T0:778,ph:{L:'LIQ',α:'FCC',β:'FCC'},nm:{α:'Kaya Cu',β:'Kaya Ag'},seg:[
    ['α',0,1085,k0,[[200,.1],[400,.8],[600,3],[700,5.3],[779,8],[900,6],[1000,3.2],[1085,0]]],
    ['L',779,1e4,[[779,71.9],[850,54],[900,40.5],[950,29],[1000,18],[1085,0]],[[779,71.9],[850,84],[900,91.5],[962,100]]],
    ['β',0,962,[[200,99.8],[400,98.7],[600,95.8],[700,93.4],[779,91.2],[850,94.6],[900,97],[962,100]],k100]]},
  cuZn:{t:'Cu–Zn',s:'Kuningan, banyak peritektik',a:'Cu',b:'Zn',max:100,T:[25,1150],c0:40,T0:600,ph:{L:'LIQ',α:'FCC',β:'BCC',"β′":'B2',γ:'D82',δ:'Kompleks',ε:'HCP',η:'HCP'},nm:{α:'Kuningan α',β:'Kuningan β',"β′":'β′ (teratur)',γ:'Cu₅Zn₈',ε:'CuZn₅',η:'Kaya Zn'},line:[[454,39,57.5]],seg:[
    ['α',0,1085,k0,[[25,34],[200,36],[454,39],[600,37.5],[750,35],[903,32.5],[950,26],[1000,17.5],[1050,8],[1085,0]]],
    ["β′",0,454,[[25,46.5],[454,45.5]],[[25,50.5],[454,48.9]]],
    ['β',454,903,[[454,45.5],[600,42],[750,38.8],[903,36.8]],[[454,48.9],[600,50.5],[750,53],[835,56.5],[870,48],[903,36.8]]],
    ['γ',0,835,[[25,57.5],[600,57.6],[750,58],[835,59.8]],[[25,68],[454,68.5],[558,70],[700,69.8],[780,65],[835,59.8]]],
    ['δ',558,700,[[558,74],[598,73.4],[700,72.4]],[[558,74],[598,76.5],[700,72.4]]],
    ['ε',0,598,[[25,78.5],[424,78],[558,78.3],[598,78.6]],[[25,86],[424,87.5],[598,78.6]]],
    ['η',0,424,[[25,99.3],[200,98.8],[424,97.3]],[[25,100],[419.5,100],[424,97.3]]],
    ['L',419.5,1e4,[[419.5,100],[424,98.3],[598,88],[700,80.5],[780,69],[835,59.8],[870,50],[903,37.5],[950,30.5],[1000,21.5],[1050,11],[1085,0]],k100]]},
  alSi:{t:'Al–Si',s:'Eutektik, paduan cor',a:'Al',b:'Si',max:100,T:[25,1500],c0:7,T0:576,ph:{L:'LIQ',α:'FCC',Si:'DIA'},nm:{α:'Kaya Al',Si:'Silikon'},seg:[
    ['α',0,660,k0,[[25,.01],[300,.08],[400,.25],[500,.8],[577,1.65],[660,0]]],
    ['L',577,1e4,[[577,12.6],[620,6.8],[660,0]],[[577,12.6],[700,20.5],[800,28],[1000,45],[1200,65],[1350,84],[1414,100]]],
    ['Si',0,1414,[[0,99.95]],k100]]},
  alCu:{t:'Al–Cu',s:'Sisi kaya Al, pengerasan presipitasi',a:'Al',b:'Cu',max:53.7,T:[25,700],c0:4,T0:200,ph:{L:'LIQ',α:'FCC',θ:'C16'},nm:{α:'Kaya Al',θ:'Al₂Cu'},seg:[
    ['α',0,660,k0,[[25,.02],[200,.2],[300,.55],[400,1.5],[500,4.05],[548,5.65],[600,3.1],[660,0]]],
    ['L',548,1e4,[[548,33.2],[600,21.5],[630,12],[660,0]],[[548,33.2],[575,43],[591,52.5],[592,53.7]]],
    ['θ',0,591,[[25,53.2],[548,52.5],[591,52.5]],[[0,53.7]]]]},
};
function litSys(key) {
  const D = LIB[key], S = {key, lit:true, tier:'literatur', a:D.a, b:D.b, max:D.max, T:D.T, title:D.t, D};
  S.at = T => D.seg.filter(s => T >= s[1] && T < s[2]).map(s => ({p:s[0], lo:Math.min(ip(s[3], T), D.max), hi:Math.min(ip(s[4], T), D.max)})).filter(s => s.hi >= s.lo-1e-9).sort((x, y) => x.lo-y.lo || x.hi-y.hi);
  S.struct = p => D.ph[p]; S.liq = p => p === 'L'; S.label = p => p; S.full = p => D.nm[p] ? `${p} (${D.nm[p]})` : p === 'L' ? 'L (Cairan)' : p;
  return S;
}
function calcSys(a, b) {
  const M = makeSys([a, b]), N = 200, xs = [0, 1e-6, 1e-5, 1e-4, 1e-3]; for (let i = 1; i < N; i++) xs.push(i/N); xs.push(.999, .9999, .99999, .999999, 1);
  const pr = xs.map(x => [1-x, x]), S = {lit:false, a, b, max:100, tier:M.tier, title:a+'–'+b, M};
  const Tmx = Math.max(E[a].Tm, E[b].Tm, ...(CP[pk(a, b)] || []).map(c => c[2]+273)) - 273.15;
  S.T = [25, Math.ceil(Tmx*1.08/50)*50];
  S.at = Tc => {
    const T = Tc+273.15, P = [];
    for (let i = 0; i < xs.length; i++) { let g = Infinity, ph; for (const q of M.phs) { const v = M.g(q, pr[i], T); if (v < g) { g = v; ph = q; } } P.push({x:xs[i], g, ph, i}); }
    for (const c of M.cps) P.push({x:c.x[1], g:M.gc(c, T), ph:c.id, i:-1});
    P.sort((u, v) => u.x-v.x || v.g-u.g);
    const h = [];
    for (const p of P) { if (h.length && Math.abs(h[h.length-1].x-p.x) < 1e-12) { if (p.g >= h[h.length-1].g) continue; h.pop(); }
      while (h.length > 1) { const u = h[h.length-2], v = h[h.length-1]; if ((v.g-u.g)*(p.x-u.x) >= (p.g-u.g)*(v.x-u.x) - 1e-10) h.pop(); else break; } h.push(p); }
    const iv = []; let c = null;
    for (const p of h) { if (c && c.p === p.ph && p.i >= 0 && p.i-c.i <= 1) { c.hi = p.x; c.i = p.i; } else iv.push(c = {p:p.ph, lo:p.x, hi:p.x, i:p.i}); }
    /* perhalus titik singgung bersama */
    for (let k = 0; k+1 < iv.length; k++) { const u = iv[k], v = iv[k+1], su = M.sol(u.p), sv = M.sol(v.p); let x = u.hi, y = v.lo; const z = (x+y)/2, w = .55/N;
      const G = (id, t, s) => s ? M.g(id, [1-t, t], T) : M.gid(id, null, T);
      const f = (p, q) => (G(u.p, p, su)*(q-z) + G(v.p, q, sv)*(z-p))/(q-p);
      const min1 = (fn, l, r) => { for (let i = 0; i < 16; i++) { const a = l+(r-l)*.382, b = l+(r-l)*.618; fn(a) < fn(b) ? r = b : l = a; } return (l+r)/2; };
      if (v.lo-u.hi > 2/N) for (let r = 0; r < 4; r++) { if (su) x = min1(t => f(t, y), Math.max(0, u.hi-2*w), Math.min(z, u.hi+2*w)); if (sv) y = min1(t => f(x, t), Math.max(z, v.lo-2*w), Math.min(1, v.lo+2*w)); }
      u.hi2 = x; v.lo2 = y; }
    return iv.map(s => { let lo = s.lo2 ?? s.lo, hi = s.hi2 ?? s.hi; if (lo > hi) lo = hi = (lo+hi)/2; return {p:s.p, lo:a2w(lo*100, a, b), hi:a2w(hi*100, a, b)}; });
  };
  while (S.T[1] < Tmx+700 && S.at(S.T[1]).some(v => v.p !== 'LIQ')) S.T[1] += 50;
  S.liq = p => p === 'LIQ'; S.struct = p => M.sol(p) ? p : M.cps.find(c => c.id === p).st;
  S.label = p => p === 'LIQ' ? 'L' : greek([a, b], p); S.full = p => p === 'LIQ' ? 'L (Cairan)' : M.sol(p) ? `Larutan padat ${greek([a, b], p)}` : `Senyawa ${p}`;
  return S;
}
/* huruf Yunani yang lazim untuk larutan padat berbasis Fe, Ti, dan Zr */
function greek(els, p) { const fe = els.includes('Fe'), ti = els.some(x => x === 'Ti' || x === 'Zr'); if (fe && !ti) return {BCC:'α (BCC)', FCC:'γ (FCC)', HCP:'ε (HCP)'}[p] || p; if (ti && !fe) return {HCP:'α (HCP)', BCC:'β (BCC)'}[p] || p; return p; }
/* keadaan pada satu titik */
function state(S, T, c) {
  const iv = S.at(T), e = 1e-7;
  for (const s of iv) if (c >= s.lo-e && c <= s.hi+e) return {one:s, ph:[{p:s.p, f:1, c}]};
  for (let i = 0; i+1 < iv.length; i++) if (c > iv[i].hi && c < iv[i+1].lo) { const u = iv[i], v = iv[i+1], f = (v.lo-c)/(v.lo-u.hi); return {two:[u, v], ph:[{p:u.p, f, c:u.hi}, {p:v.p, f:1-f, c:v.lo}]}; }
  return {ph:[{p:iv[0].p, f:1, c}], one:iv[0]};
}
const sig = iv => iv.map(s => s.p).join('|');
/* pindai seluruh suhu, cari reaksi invarian dengan biseksi */
function scan(S) {
  if (S.rows) return S;
  const [t0, t1] = S.T, st = (t1-t0)/(S.lit ? 320 : 240), rows = [], inv = []; let pT = t0, p = S.at(t0+.001); rows.push({T:t0, iv:p});
  const lost = (A, B) => A.filter(s => { const m = B.filter(q => q.p === s.p); const mine = A.filter(q => q.p === s.p); if (mine.length <= m.length) return false; return !m.some(q => q.lo <= s.hi+.5 && q.hi >= s.lo-.5); });
  const gap = (iv, s) => { const c = (s.lo+s.hi)/2; for (let i = 0; i+1 < iv.length; i++) if (c > iv[i].hi-.3 && c < iv[i+1].lo+.3 && iv[i+1].lo-iv[i].hi > .25) return [iv[i], iv[i+1]]; };
  const split = (l, L, h, H, d) => {
    if (sig(L) === sig(H)) return;
    if (h-l < .02 || d > 24) { rows.push({T:l, iv:L}, {T:h, iv:H}); const T = (l+h)/2;
      for (const [src, oth, up] of [[lost(H, L), L, 1], [lost(L, H), H, 0]]) for (const s of src) { const g = gap(oth, s); if (!g) continue; const [a, b] = g; if (inv.some(v => Math.abs(v.T-T) < .1 && Math.abs(v.cb-b.lo) < .2)) continue; const q = S.liq(s.p), n = S.liq(a.p)+S.liq(b.p);
        const nm = up ? q ? n ? 'Monotektik' : 'Eutektik' : a.p === s.p || b.p === s.p ? 'Monotektoid' : 'Eutektoid' : n === 2 ? 'Sintektik' : n ? 'Peritektik' : 'Peritektoid';
        inv.push({T, nm, p:s.p, c:(s.lo+s.hi)/2, a:a.p, b:b.p, ca:a.hi, cb:b.lo, up}); }
      return; }
    const m = (l+h)/2, X = S.at(m); split(l, L, m, X, d+1); split(m, X, h, H, d+1); };
  for (let T = t0+st; T <= t1+1e-6; T += st) { const q = S.at(T); split(pT, p, T, q, 0); rows.push({T, iv:q}); p = q; pT = T; }
  rows.sort((a, b) => a.T-b.T); S.rows = rows; S.inv = inv; return S;
}

/* ---- Difusi (Callister, tabel data difusi) ---- */
const DIF = [['C','α-Fe (BCC)',6.2e-7,80],['C','γ-Fe (FCC)',2.3e-5,148],['Fe','α-Fe (BCC)',2.8e-4,251],['Fe','γ-Fe (FCC)',5.0e-5,284],['Cu','Cu',7.8e-5,211],['Zn','Cu',2.4e-5,189],['Al','Al',2.3e-4,144],['Cu','Al',6.5e-5,136],['Mg','Al',1.2e-4,131],['Cu','Ni',2.7e-5,256]];
const Dval = (d0, q, Tc) => d0*Math.exp(-q*1000/(R*(Tc+273.15)));
function erf(x) { const s = Math.sign(x); x = Math.abs(x); if (x > 5) return s; let t = x, u = x; for (let n = 1; n < 120; n++) { u *= -x*x/n; t += u/(2*n+1); } return s*t*2/Math.sqrt(Math.PI); }
function ierf(y) { let a = -4, b = 4; for (let i = 0; i < 60; i++) { const m = (a+b)/2; erf(m) < y ? a = m : b = m; } return (a+b)/2; }

/* ---- Kristal ---- */
const CA = {Zn:1.856, Cd:1.886, Ti:1.587, Mg:1.624, Zr:1.593, Co:1.623};
const PROTO = {LIQ:['Cairan, tanpa keteratamaan jarak jauh'],FCC:['FCC, kubus pusat muka',4,12,.74],BCC:['BCC, kubus pusat badan',2,8,.68],HCP:['HCP, heksagonal tumpukan rapat',6,12,.74],DIA:['Kubus intan',8,4,.34],BCT:['Tetragonal pusat badan (β-Sn)',4,6,null],A7:['Rombohedral (A7)',6,3,null],FCT:['Tetragonal pusat muka (In)',4,12,null],A12:['Kubus kompleks (α-Mn, A12)',58,null,null],
  L12:['L1₂, FCC teratur (tipe Cu₃Au)',4],B2:['B2, BCC teratur (tipe CsCl)',2],L10:['L1₀, FCC teratur tetragonal (tipe CuAu)',4],C1:['C1, antifluorit',12],D011:['Ortorombik D0₁₁ (sementit)',16],D82:['Kubus kompleks D8₂ (kuningan γ)',52],D8b:['Tetragonal D8b (fasa sigma)',30],C14:['Laves C14, heksagonal',12],C15:['Laves C15, kubus',24],C36:['Laves C36, heksagonal',24],C16:['Tetragonal C16 (tipe Al₂Cu)',12],D019:['D0₁₉, HCP teratur',8],D022:['D0₂₂, tetragonal',8],D024:['D0₂₄, heksagonal',16],B81:['B8₁, heksagonal (tipe NiAs)',4],B20:['B20, kubus (tipe FeSi)',8],C11b:['C11b, tetragonal (tipe MoSi₂)',6],Kompleks:['Struktur kompleks'],'?':['Belum pasti; perlu XRD']};
/* larutan: parameter kisi dari jari-jari rata-rata, densitas dari nA/(Vc NA) */
function cell(st, comp) {
  let r = 0, M = 0; for (const [e, x] of comp) { r += x*E[e].r; M += x*E[e].M; }
  const inter = comp.find(([e]) => e === 'C');
  if (inter) { const y = inter[1], s = 1-y; r = 0; for (const [e, x] of comp) if (e !== 'C') r += x/s*E[e].r; M = M/s; }
  let rr = 0; for (const [e, x] of comp) if (e !== 'C') { const cn8 = E[e].st === 'BCC'; rr += x*E[e].r*(st === 'BCC' ? cn8 ? 1 : .97 : cn8 ? 1.03 : 1); } rr /= inter ? 1-inter[1] : 1;
  let a, c, V, n;
  if (st === 'FCC') { a = 2*Math.SQRT2*rr; V = a**3; n = 4; }
  else if (st === 'BCC') { a = 4*rr/Math.sqrt(3); V = a**3; n = 2; }
  else if (st === 'HCP') { a = 2*rr; let q = 0; for (const [e, x] of comp) q += x*(CA[e] || 1.633); c = q*a; V = 3*Math.sqrt(3)/2*a*a*c; n = 6; }
  else if (st === 'DIA') { a = 8*rr/Math.sqrt(3); V = a**3; n = 8; }
  else return null;
  if (inter && st === 'FCC') a += 0, V = a**3;
  return {a, c, V, n, r:rr, rho:n*M/(V*1e-21*6.022e23)};
}
if (typeof module !== 'undefined') module.exports = {E, LIB, litSys, calcSys, scan, state, makeSys, equil, section, Dval, erf, ierf, cell, a2w, w2a, sig, DIF, CP, RK, feFcc};
