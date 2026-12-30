// Βαριά αριθμητική για τον Θάνατο: ύφασμα που πέφτει πάνω σε σώμα (PBD), και ακτίνες για σκιές και εικόνες.
//   gcc -O3 -march=native -ffast-math -fopenmp -shared -fPIC cloth.c -o cloth.so -lm
#include <math.h>
#include <stdlib.h>
#include <string.h>
typedef struct { float x, y, z; } V;
static inline V sub(V a, V b) { return (V){a.x - b.x, a.y - b.y, a.z - b.z}; }
static inline V add(V a, V b) { return (V){a.x + b.x, a.y + b.y, a.z + b.z}; }
static inline V mul(V a, float k) { return (V){a.x * k, a.y * k, a.z * k}; }
static inline float dot(V a, V b) { return a.x * b.x + a.y * b.y + a.z * b.z; }
static inline V cross(V a, V b) { return (V){a.y * b.z - a.z * b.y, a.z * b.x - a.x * b.z, a.x * b.y - a.y * b.x}; }

// ---- Ύφασμα ----
// p: θέσεις, w: 0 καρφωμένο, c: ζεύγη, r: μήκη, s: σκληρότητα, cap: κάψουλες (a, b, ra, rb), belt: (y, ημιάξονες x z, κέντρο z) ανά κορυφή ή 0
// under: σημεία και κάθετες του ρούχου από κάτω (nu), th: πάχος
static int *head, *nxt; static V *UP, *UN; static float H0 = 0.05f;
#define HS 65536
static unsigned key(int x, int y, int z) { return ((unsigned)(x * 73856093) ^ (unsigned)(y * 19349663) ^ (unsigned)(z * 83492791)) & (HS - 1); }
void sim(int n, V *p, float *w, int nc, int *c, float *r, float *s, int ncap, float *cap, float *belt, V *wind, int nu, V *up, V *un, float th, int steps, int iters, float damp, float fric) {
  V *o = malloc(n * sizeof(V)); memcpy(o, p, n * sizeof(V));
  float h = 1 / 90.f;
  if (nu) {
    head = malloc(HS * sizeof(int)); nxt = malloc(nu * sizeof(int)); memset(head, -1, HS * sizeof(int)); UP = up; UN = un;
    for (int i = 0; i < nu; i++) { unsigned k = key(floorf(up[i].x / H0), floorf(up[i].y / H0), floorf(up[i].z / H0)); nxt[i] = head[k]; head[k] = i; }
  }
  for (int st = 0; st < steps; st++) {
    float T = st * h, gust = 0.75f + 0.45f * sinf(T * 1.7f);
    for (int i = 0; i < n; i++) {
      if (w[i] == 0) continue;
      V v = mul(sub(p[i], o[i]), damp); float l = sqrtf(dot(v, v)); if (l > 0.03f) v = mul(v, 0.03f / l);
      o[i] = p[i];
      float q = 1 + 0.6f * sinf(p[i].x * 5.1f + p[i].y * 3.3f + T * 2.3f) * sinf(p[i].z * 4.3f - p[i].y * 2.1f + T);
      p[i] = add(p[i], add(v, mul((V){wind[i].x * q * gust, wind[i].y * q - 9.8f, wind[i].z * q * gust}, h * h)));
    }
    for (int it = 0; it < iters; it++) {
      #define ONE(k) { int a = c[2 * (k)], b = c[2 * (k) + 1]; float wa = w[a], wb = w[b], ws = wa + wb; if (ws > 0) { \
        V d = sub(p[b], p[a]); float l = sqrtf(dot(d, d)) + 1e-9f, e = (l - r[k]) / l * s[k] / ws; \
        p[a] = add(p[a], mul(d, e * wa)); p[b] = sub(p[b], mul(d, e * wb)); } }
      if (it & 1) for (int k = nc - 1; k >= 0; k--) ONE(k)
      else for (int k = 0; k < nc; k++) ONE(k)
      if (it % 4 != 3 && it != iters - 1) continue;
      for (int i = 0; i < n; i++) {
        if (w[i] == 0) continue;
        V q = p[i]; int hit = 0;
        for (int k = 0; k < ncap; k++) {
          float *C = cap + 8 * k; V a = {C[0], C[1], C[2]}, b = {C[3], C[4], C[5]}, ab = sub(b, a), aq = sub(q, a);
          float t = dot(aq, ab) / (dot(ab, ab) + 1e-9f); t = t < 0 ? 0 : t > 1 ? 1 : t;
          V d = sub(aq, mul(ab, t)); float R = C[6] + (C[7] - C[6]) * t, l = sqrtf(dot(d, d)) + 1e-9f;
          if (l < R) { q = add(q, mul(d, R / l - 1)); hit = 1; }
        }
        float *B = belt + 4 * i;
        if (B[1] > 0) { float x = q.x / B[1], z = (q.z - B[3]) / B[2], l = sqrtf(x * x + z * z); if (l > 1) { q.x = x / l * B[1]; q.z = z / l * B[2] + B[3]; } }
        if (nu && it == iters - 1) {
          int X = floorf(q.x / H0), Y = floorf(q.y / H0), Z = floorf(q.z / H0), bi = -1; float bd = H0 * H0;
          for (int dx = -1; dx < 2; dx++) for (int dy = -1; dy < 2; dy++) for (int dz = -1; dz < 2; dz++)
            for (int j = head[key(X + dx, Y + dy, Z + dz)]; j >= 0; j = nxt[j]) { V d = sub(q, UP[j]); float l = dot(d, d); if (l < bd) bd = l, bi = j; }
          if (bi >= 0) { float e = dot(sub(q, UP[bi]), UN[bi]); if (e < th) { q = add(q, mul(UN[bi], th - e)); hit = 1; } }
        }
        if (q.y < 0.015f) { q.y = 0.015f; hit = 1; }
        if (hit) o[i] = add(o[i], mul(sub(q, o[i]), fric));
        p[i] = q;
      }
    }
  }
  free(o); if (nu) free(head), free(nxt);
}

// ---- Ακτίνες ----
typedef struct { V lo, hi; int l, n; } N;
static N *B; static int nb; static int *ord; static V *P; static int *F; static V *cen;
static int ax; static int cmp(const void *a, const void *b) { float x = ((float *)&cen[*(int *)a])[ax], y = ((float *)&cen[*(int *)b])[ax]; return x < y ? -1 : x > y; }
static void rec(int me, int a, int n) {
  V lo = {1e9, 1e9, 1e9}, hi = {-1e9, -1e9, -1e9}, cl = lo, ch = hi;
  #define MM(l, h, v) l.x = fminf(l.x, v.x), l.y = fminf(l.y, v.y), l.z = fminf(l.z, v.z), h.x = fmaxf(h.x, v.x), h.y = fmaxf(h.y, v.y), h.z = fmaxf(h.z, v.z)
  for (int i = a; i < a + n; i++) { for (int k = 0; k < 3; k++) MM(lo, hi, P[F[3 * ord[i] + k]]); MM(cl, ch, cen[ord[i]]); }
  B[me].lo = lo; B[me].hi = hi; B[me].l = a; B[me].n = n;
  if (n <= 4) return;
  V d = sub(ch, cl); ax = d.x > d.y ? (d.x > d.z ? 0 : 2) : (d.y > d.z ? 1 : 2);
  qsort(ord + a, n, sizeof(int), cmp);
  int c = nb; nb += 2; B[me].n = 0; B[me].l = c; rec(c, a, n / 2); rec(c + 1, a + n / 2, n - n / 2);
}
void bvh(int nv, V *v, int nf, int *f) {
  free(B); free(ord); free(P); free(F); free(cen);
  B = malloc(sizeof(N) * (2 * nf + 2)); ord = malloc(4 * nf); P = malloc(sizeof(V) * nv); memcpy(P, v, sizeof(V) * nv); F = malloc(12 * nf); memcpy(F, f, 12 * nf); cen = malloc(sizeof(V) * nf);
  for (int i = 0; i < nf; i++) ord[i] = i, cen[i] = mul(add(add(P[f[3 * i]], P[f[3 * i + 1]]), P[f[3 * i + 2]]), 1 / 3.f);
  nb = 1; rec(0, 0, nf);
}
static float hitt(V o, V d, float tm, int any, int *id, float *bu, float *bv) {
  V iv = {1 / d.x, 1 / d.y, 1 / d.z}; int st[96], sp = 0; st[sp++] = 0; *id = -1;
  while (sp) {
    N *q = &B[st[--sp]];
    float a = (q->lo.x - o.x) * iv.x, b = (q->hi.x - o.x) * iv.x, t0 = fminf(a, b), t1 = fmaxf(a, b);
    a = (q->lo.y - o.y) * iv.y; b = (q->hi.y - o.y) * iv.y; t0 = fmaxf(t0, fminf(a, b)); t1 = fminf(t1, fmaxf(a, b));
    a = (q->lo.z - o.z) * iv.z; b = (q->hi.z - o.z) * iv.z; t0 = fmaxf(t0, fminf(a, b)); t1 = fminf(t1, fmaxf(a, b));
    if (t1 < fmaxf(t0, 0) || t0 > tm) continue;
    if (!q->n) { st[sp++] = q->l; st[sp++] = q->l + 1; continue; }
    for (int i = q->l; i < q->l + q->n; i++) {
      int *f = F + 3 * ord[i]; V e1 = sub(P[f[1]], P[f[0]]), e2 = sub(P[f[2]], P[f[0]]), h = cross(d, e2); float det = dot(e1, h);
      if (fabsf(det) < 1e-14f) continue;
      float inv = 1 / det; V s = sub(o, P[f[0]]); float u = dot(s, h) * inv; if (u < 0 || u > 1) continue;
      V qq = cross(s, e1); float v = dot(d, qq) * inv; if (v < 0 || u + v > 1) continue;
      float t = dot(e2, qq) * inv; if (t > 1e-5f && t < tm) { tm = t; *id = ord[i]; *bu = u; *bv = v; if (any) return t; }
    }
  }
  return tm;
}
void trace(int n, V *o, V *d, float *t, int *id, float *uv) {
  #pragma omp parallel for schedule(dynamic, 512)
  for (int i = 0; i < n; i++) t[i] = hitt(o[i], d[i], 1e8f, 0, id + i, uv + 2 * i, uv + 2 * i + 1);
}
// πόσος ουρανός φαίνεται: rays ακτίνες ως maxd μέτρα, με λίγο περισσότερο βάρος από ψηλά
void ao(int n, V *p, V *nn, int rays, float maxd, float bias, float *out) {
  #pragma omp parallel for schedule(dynamic, 256)
  for (int i = 0; i < n; i++) {
    V N_ = nn[i], t = fabsf(N_.y) < 0.9f ? cross(N_, (V){0, 1, 0}) : cross(N_, (V){1, 0, 0}); t = mul(t, 1 / sqrtf(dot(t, t) + 1e-12f)); V b = cross(N_, t);
    float s = 0, W = 0, rot = (i * 0.61803f - floorf(i * 0.61803f)) * 6.2832f; V o = add(p[i], mul(N_, bias));
    for (int k = 0; k < rays; k++) {
      float u = (k + 0.5f) / rays, r = sqrtf(u), a = k * 2.399963f + rot, z = sqrtf(1 - u);
      V d = add(add(mul(t, r * cosf(a)), mul(b, r * sinf(a))), mul(N_, z)); int id; float x, y; float w = 1 + 0.5f * d.y, h = hitt(o, d, maxd, 0, &id, &x, &y);
      W += w; s += id < 0 ? w : w * 0.85f * (h / maxd) * (h / maxd);
    }
    out[i] = s / W;
  }
}
