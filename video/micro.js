/* Pelukis mikrostruktur, sama dengan yang dipakai aplikasi. */
const mix = (a, b, t) => a.map((v, i) => v*(1-t)+b[i]*t);
const HC = {F:[206,222,220], Z:[62,68,78], P:[120,160,168], B:[214,168,84], M:[112,136,186], TM:[156,122,98], A:[244,216,120], S:[190,206,206], SS:[72,142,196]};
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
