#version 300 es
precision highp float;
precision highp int;
uniform sampler2D uPrev; uniform vec2 uRes; uniform int uFrame;
out vec4 outColor;
const float PI = 3.14159265;
uint seed;
float rnd() { seed = seed * 747796405u + 2891336453u; uint w = ((seed >> ((seed >> 28u) + 4u)) ^ seed) * 277803737u; w = (w >> 22u) ^ w; return float(w) / 4294967296.0; }
float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
float fbm(vec2 p) { float s = 0., a = .5; for (int i = 0; i < 5; i++) { s += a * noise(p); p = p * 2.03 + 17.; a *= .5; } return s; }
mat2 rot(float a) { float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }
float box(vec3 p, vec3 b, float r) { vec3 q = abs(p) - b + r; return length(max(q, 0.)) + min(max(q.x, max(q.y, q.z)), 0.) - r; }
float smin(float a, float b, float k) { float h = max(k - abs(a - b), 0.) / k; return min(a, b) - h * h * k * .25; }

// ---- Instruments. One unit is 10 cm. ----
const float DH = 2.55, BH = 2.45;                       // drum heights
float dayanR(float y) { float t = clamp(y / DH, 0., 1.); return mix(.93, .74, t) + .05 * sin(PI * t); }
float bayanR(float y) { float t = clamp(y / BH, 0., 1.);
  return t < .7 ? .56 + .66 * sin(PI * .5 * pow(t / .7, .75)) : 1.22 - .10 * pow((t - .7) / .3, 2.); }
vec3 toDayan(vec3 p) { p -= vec3(1.42, .16, .1); p.yz = rot(.10) * p.yz; p.xy = rot(-.03) * p.xy; return p; }
vec3 toBayan(vec3 p) { p -= vec3(-1.35, .12, .25); p.yz = rot(.12) * p.yz; p.xy = rot(.04) * p.xy; return p; }
vec3 toHarm(vec3 p) { p -= vec3(.75, .0, -4.6); p.xz = rot(.20) * p.xz; return p; }

// Rope-like braid round the rim.
float gajra(vec3 p, float R, float y, float r, float strands) {
  vec2 q = vec2(length(p.xz) - R, p.y - y); float a = atan(p.z, p.x);
  float ph = atan(q.y, q.x) + a * strands;
  return (length(q) - r - r * .17 * cos(3. * ph)) * .55; }
// Straps that zigzag between the rim and the base ring.
float straps(vec3 p, float a, float R, float y, float lo, float hi, float w, float y0, float peg) {
  if (y < lo - .1 || y > hi + .1) return 1e3;
  float t = (hi - y) / (hi - lo), d = PI / 8., r = length(p.xz), best = 1e3;
  for (int s = -1; s <= 1; s += 2) {
    float u = a - float(s) * .5 * t * d, i = floor(u / d + .5); u -= i * d;
    // A strap that crosses a peg is held away from the shell by it, along its whole length.
    float at = i * d + float(s) * .5 * d * (hi - y0) / (hi - lo), k = PI / 4.;
    float over = abs(mod(at + .5 * k, k) - .5 * k) < .2 ? 1. : 0.;
    float lift = peg * over * clamp(y > y0 ? (hi - y) / (hi - y0) : (y - lo) / (y0 - lo), 0., 1.);
    vec2 q = abs(vec2(u * r, r - (R + .012 + lift))) - vec2(w, .008);
    best = min(best, length(max(q, 0.)) + min(max(q.x, q.y), 0.) - .012); }
  return max(best, max(lo - y, y - hi)); }

int gMat; // set by mapM
void add(inout float d, float e, int m) { if (e < d) { d = e; gMat = m; } }

void dayan(vec3 w, inout float d) {
  vec3 p = toDayan(w); float bound = length(p - vec3(0, 1.3, 0)) - 1.85;
  if (bound > .5) { add(d, bound, 1); return; }
  float r = length(p.xz), a = atan(p.z, p.x), R = dayanR(p.y);
  add(d, max((r - R) * .9, max(-p.y, p.y - DH + .04)) - .02, 1);
  add(d, max(length(vec2(max(r - .70, 0.), p.y - DH)) - .045, -1.), 2);                    // head
  add(d, max(r - .775 + .02 * smoothstep(DH - .1, DH, p.y), abs(p.y - DH + .14) - .14) - .02, 2);  // skin over the rim
  add(d, gajra(p, .80, DH - .17, .095, 9.), 3);
  add(d, gajra(p, .90, .10, .055, 7.), 3);
  float k = PI / 4., ga = mod(a + .5 * k, k) - .5 * k;                                      // tuning pegs
  float y0 = 1.28;
  add(d, straps(p, a, R, p.y, .12, DH - .2, .036, y0, .27) * .55, 3);
  vec3 g = vec3(r * cos(ga) - (dayanR(y0) + .135), p.y - y0, r * sin(ga));
  vec2 c = abs(vec2(length(g.xy), g.z)) - vec2(.112, .235);
  add(d, min(max(c.x, c.y), 0.) + length(max(c, 0.)) - .018, 4);
}
void bayan(vec3 w, inout float d) {
  vec3 p = toBayan(w); float bound = length(p - vec3(0, 1.25, 0)) - 1.95;
  if (bound > .5) { add(d, bound, 5); return; }
  float r = length(p.xz), a = atan(p.z, p.x), R = bayanR(p.y);
  add(d, max((r - R) * .62, max(-p.y, p.y - BH + .04)) - .015, 5);
  add(d, length(vec2(max(r - 1.10, 0.), p.y - BH)) - .045, 6);
  add(d, max((r - R - .015) * .8, abs(p.y - BH + .15) - .15) - .02, 6);
  add(d, gajra(p, 1.215, BH - .19, .10, 13.), 3);
  add(d, gajra(p, .66, .12, .06, 7.), 3);
  add(d, straps(p, a, R, p.y, .16, BH - .2, .032, 1.2, 0.) * .5, 3);
}
float ring(vec3 p, float R) { p.y -= .24; vec2 q = vec2(length(p.xz) - R, p.y * 1.12); float a = atan(p.z, p.x);
  float ph = atan(q.y, q.x) + a * 5.; return (length(q) - .25 - .010 * cos(4. * ph)) * .8; }
const float KW = .222; // width of a white key
void harmonium(vec3 w, inout float d) {
  vec3 p = toHarm(w); float bound = box(p - vec3(0, 1.3, -.1), vec3(3.3, 1.5, 2.1), 0.);
  if (bound > .5) { add(d, bound, 7); return; }
  add(d, box(p - vec3(0, .86, 0), vec3(3.02, .74, 1.45), .05), 7);                          // case
  add(d, box(p - vec3(0, .10, 0), vec3(3.12, .10, 1.55), .03), 7);                          // plinth
  add(d, box(p - vec3(0, 1.62, 0), vec3(3.10, .045, 1.52), .03), 7);
  add(d, box(p - vec3(0, 1.98, -.55), vec3(3.02, .34, .92), .05), 7);                       // sound box
  add(d, box(p - vec3(0, 2.34, -.55), vec3(3.08, .035, .98), .03), 7);
  add(d, box(vec3(abs(p.x) - 2.80, p.y - 1.80, p.z - .92), vec3(.22, .18, .56), .04), 7);   // cheeks
  add(d, box(p - vec3(0, 1.70, 1.44), vec3(2.6, .09, .05), .02), 7);                        // key slip
  float i = clamp(floor(p.x / KW + .5), -11., 11.);                                         // 23 white keys
  add(d, box(p - vec3(i * KW, 1.80, .90), vec3(KW * .5 - .008, .055, .49), .015), 8);
  float j = clamp(floor(p.x / KW), -11., 10.), o = mod(j + 11., 7.);
  if (o != 2. && o != 6.) add(d, box(p - vec3((j + .5) * KW, 1.90, .70), vec3(.062, .075, .30), .02), 9);
  float s = clamp(floor(p.x / .62 + .5), -3., 3.);                                          // stops
  vec3 q = p - vec3(s * .62, 1.12, 1.50); float kn = length(q.xy);
  add(d, min(max(kn - .035, abs(q.z) - .12), length(vec3(q.xy, (q.z - .15) * 1.4)) - .095) * .65, 10);
  add(d, box(p - vec3(0, 1.45, -1.78), vec3(2.85, 1.10, .10 + .05 * abs(fract(p.y * 5.) * 2. - 1.)), .02) * .7, 11); // bellows
}
float mapM(vec3 p) {
  float d = 1e3; gMat = 0;
  add(d, p.y, 20);
  add(d, box(p - vec3(-.1, .02, .5), vec3(5.2, .035, 2.75), .03) - .002 * sin(p.x * 60.) * sin(p.z * 60.), 21);
  add(d, p.z + 9.5, 22);
  dayan(p, d); bayan(p, d);
  add(d, ring(p - vec3(1.42, .04, .1), .86), 12);
  add(d, ring(p - vec3(-1.35, .04, .25), .74), 12);
  harmonium(p, d);
  return d;
}
vec3 normalAt(vec3 p, float e) { vec2 h = vec2(1, -1) * .5773; e = max(e, .0009);
  return normalize(h.xyy * mapM(p + h.xyy * e) + h.yyx * mapM(p + h.yyx * e) + h.yxy * mapM(p + h.yxy * e) + h.xxx * mapM(p + h.xxx * e)); }
float march(vec3 o, vec3 d, float far) { float t = .004; for (int i = 0; i < 170; i++) { float h = mapM(o + d * t);
    if (h < .0006 + t * .00008) return t; t += h * .92; if (t > far) break; } return -1.; }

vec3 wood(vec2 q, vec3 dark, vec3 light) { float n = fbm(q * vec2(9., .9)); float g = fbm(vec2(q.x * 34. + n * 3., q.y * 1.6)); return mix(dark, light, clamp(.75 * g + .5 * n - .1, 0., 1.)); }
// albedo, roughness, metal, coat
void material(int m, vec3 w, out vec3 col, out float rough, out float metal, out float coat) {
  rough = .5; metal = 0.; coat = .0; col = vec3(.5);
  if (m == 1) { vec3 p = toDayan(w); col = wood(vec2(atan(p.z, p.x) * .9, p.y), vec3(.10, .028, .012), vec3(.30, .105, .042)); rough = .22; coat = .9; }
  else if (m == 2 || m == 6) { vec3 p = m == 2 ? toDayan(w) : toBayan(w); float R = m == 2 ? .74 : 1.11, r = length(p.xz);
    vec2 c = m == 2 ? vec2(0) : vec2(.20, -.20); float sr = m == 2 ? .335 : .40, s = length(p.xz - c);
    float a = atan(p.z, p.x), f = fbm(p.xz * 7.);
    col = mix(vec3(.74, .58, .39), vec3(.83, .70, .52), f);                                 // skin
    float edge = R * (m == 2 ? .74 : .80);
    if (r > edge) col *= mix(.80, .90, f);                                                  // outer ring of skin
    col *= 1. - .45 * smoothstep(.018, .0, abs(r - edge));
    col *= 1. - .25 * smoothstep(sr + .09, sr, s);
    rough = .55; coat = .15;
    float e = sr + .004 * sin(a * 9.);
    if (s < e) { float rr = s / sr; col = vec3(.020, .018, .018) * (1. + .7 * fbm(p.xz * 40.)); col *= 1. + .5 * smoothstep(.4, .0, abs(fract(rr * 7. + .15 * f) - .5)); rough = .42; coat = .25; } }
  else if (m == 3) { float n = fbm(w.xy * 14. + w.z * 9.); col = mix(vec3(.50, .33, .19), vec3(.74, .55, .36), n); rough = .6; coat = .1; }
  else if (m == 4) { col = mix(vec3(.42, .22, .10), vec3(.62, .36, .18), fbm(w.xy * vec2(6., 30.))); rough = .35; coat = .5; }
  else if (m == 5) { vec3 p = toBayan(w); float n = fbm(vec2(atan(p.z, p.x) * 8., p.y * 5.)); col = mix(vec3(.80, .43, .27), vec3(.93, .58, .38), n); metal = 1.; rough = .17 + .12 * n; }
  else if (m == 7) { vec3 p = toHarm(w); vec3 n = abs(p); col = wood(vec2(p.y + p.z * .8, p.x * .7), vec3(.085, .026, .012), vec3(.27, .095, .040)); rough = .25; coat = .8; }
  else if (m == 8) { col = vec3(.80, .74, .62); rough = .22; coat = .7; }
  else if (m == 9) { col = vec3(.018, .014, .013); rough = .25; coat = .8; }
  else if (m == 10) { col = vec3(.80, .72, .58); rough = .3; coat = .6; }
  else if (m == 11) { col = vec3(.09, .016, .013); rough = .7; }
  else if (m == 12) { float a = atan(w.z - .1, w.x - (w.x > 0. ? 1.42 : -1.35)); float n = noise(w.xz * 60.); float s = smoothstep(.40, .46, abs(fract(a * 14. / (2. * PI) + w.y * 1.0) - .5));
    col = mix(vec3(.105, .014, .012), vec3(.46, .30, .13), s) * (.8 + .4 * n); rough = .85; }
  else if (m == 20) { float b = floor(w.z / .95); vec2 q = vec2(w.z, w.x * .35 + b * 7.3); col = wood(q, vec3(.075, .030, .015), vec3(.23, .105, .050)); col *= .85 + .3 * hash(vec2(b, 3.));
    col *= 1. - .75 * smoothstep(.02, .0, abs(fract(w.z / .95) - .0) * .95); rough = .32; coat = .45; }
  else if (m == 21) { vec2 q = w.xz - vec2(-.1, .5); float n = noise(q * 48.); col = vec3(.74, .65, .51) * (.86 + .22 * n); float e = min(5.2 - abs(q.x), 2.75 - abs(q.y));
    float s = max(smoothstep(.02, .0, abs(e - .42) - .10), smoothstep(.02, .0, abs(e - .66) - .025)); col = mix(col, vec3(.125, .020, .016) * (.8 + .4 * n), s); rough = .95; }
  else if (m == 22) { col = vec3(.52, .40, .29) * (.86 + .28 * fbm(w.xy * .8)); rough = .95; }
}
// A tall window on the left, and a weak warm room light everywhere else.
const vec3 LC = vec3(-9.5, 6.2, 3.8), LU = vec3(1.3, 0, 3.2), LV = vec3(0, 3.4, 0);
const vec3 LE = vec3(1.0, .86, .68) * 13.0;
vec3 room(vec3 d) { vec3 c = mix(vec3(.10, .070, .048), vec3(.24, .18, .13), smoothstep(-.2, 1., d.y));
  vec3 n = normalize(cross(LU, LV)); return c; }
float windowHit(vec3 o, vec3 d) { vec3 n = normalize(cross(LU, LV)); float t = dot(LC - o, n) / dot(d, n); if (t < 0.) return -1.; vec3 q = o + d * t - LC;
  float u = dot(q, LU) / dot(LU, LU), v = dot(q, LV) / dot(LV, LV); return abs(u) < 1. && abs(v) < 1. ? t : -1.; }
vec3 cosDir(vec3 n) { float a = 2. * PI * rnd(), z = 2. * rnd() - 1.; return normalize(n + vec3(sqrt(1. - z * z) * vec2(cos(a), sin(a)), z) * .999); }
vec3 glossy(vec3 r, float rough) { float a = 2. * PI * rnd(), z = 2. * rnd() - 1., k = pow(rnd(), .333); return normalize(r + rough * rough * 1.2 * k * vec3(sqrt(1. - z * z) * vec2(cos(a), sin(a)), z)); }

vec3 trace(vec3 o, vec3 d) {
  vec3 sum = vec3(0), thr = vec3(1); bool spec = true;
  for (int b = 0; b < 5; b++) {
    float t = march(o, d, 40.), tw = windowHit(o, d);
    if (tw > 0. && (t < 0. || tw < t)) { if (spec) sum += thr * min(LE, vec3(9.)); break; }
    if (t < 0.) { sum += thr * room(d); break; }
    vec3 p = o + d * t; mapM(p); int m = gMat; vec3 n = normalAt(p, t * .0004); if (dot(n, d) > 0.) n = -n;
    vec3 col; float rough, metal, coat; material(m, p, col, rough, metal, coat);
    float f = pow(1. - max(dot(n, -d), 0.), 5.), F = metal > .5 ? 1. : coat * (.045 + .955 * f * (1. - .6 * rough));
    o = p + n * .003;
    if (rnd() < F) { d = glossy(reflect(d, n), rough); if (dot(d, n) < 0.) d = reflect(d, n); if (metal > .5) thr *= col + (1. - col) * f; spec = true; continue; }
    thr *= col; spec = false;
    vec3 q = LC + LU * (2. * rnd() - 1.) + LV * (2. * rnd() - 1.), l = q - o; float r2 = dot(l, l); l /= sqrt(r2);
    float c = dot(n, l), cl = abs(dot(l, normalize(cross(LU, LV))));
    if (c > 0. && march(o, l, sqrt(r2) - .05) < 0.) sum += thr * LE * c * cl * 4. * length(LU) * length(LV) / (r2 * PI);
    d = cosDir(n);
    float s = max(thr.r, max(thr.g, thr.b)); if (b > 1) { if (rnd() > s) break; thr /= s; }
  }
  return min(sum, vec3(3.5));
}
void main() {
  ivec2 px = ivec2(gl_FragCoord.xy);
  seed = uint(px.x) * 1973u + uint(px.y) * 9277u + uint(uFrame) * 26699u + 1u; rnd(); rnd();
  vec2 uv = (gl_FragCoord.xy + vec2(rnd(), rnd()) - .5 - .5 * uRes) / uRes.y;
  vec3 ro = vec3(-1.6, 6.6, 13.2), ta = vec3(.18, 1.32, -.4), f = normalize(ta - ro), r = normalize(cross(f, vec3(0, 1, 0))), u = cross(r, f);
  vec3 rd = normalize(f * 2.55 + uv.x * r + uv.y * u);
  float focus = length(vec3(0, 2.3, .6) - ro); vec3 fp = ro + rd * focus / dot(rd, f); float a = 2. * PI * rnd(), l = .17 * sqrt(rnd());
  ro += (r * cos(a) + u * sin(a)) * l; rd = normalize(fp - ro);
  vec3 c = trace(ro, rd); if (any(isnan(c)) || any(isinf(c))) c = vec3(0);
  outColor = vec4(c, 1) + (uFrame > 0 ? texelFetch(uPrev, px, 0) : vec4(0));
}
