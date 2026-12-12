(() => {
  "use strict";

  // ---- Shared Minimal 3D Matrix Math (column-major Float32Array) ----
  function mat4Create() {
    const m = new Float32Array(16);
    m[0] = 1; m[5] = 1; m[10] = 1; m[15] = 1;
    return m;
  }

  function mat4Perspective(out, fovy, aspect, near, far) {
    const f = 1.0 / Math.tan(fovy / 2);
    const nf = 1 / (near - far);
    out.fill(0);
    out[0] = f / aspect;
    out[5] = f;
    out[10] = (far + near) * nf;
    out[11] = -1;
    out[14] = (2 * far * near) * nf;
    return out;
  }

  function mat4LookAt(out, eye, center, up) {
    let zx = eye[0] - center[0];
    let zy = eye[1] - center[1];
    let zz = eye[2] - center[2];
    let len = Math.hypot(zx, zy, zz) || 1;
    zx /= len; zy /= len; zz /= len;

    let xx = up[1] * zz - up[2] * zy;
    let xy = up[2] * zx - up[0] * zz;
    let xz = up[0] * zy - up[1] * zx;
    len = Math.hypot(xx, xy, xz) || 1;
    xx /= len; xy /= len; xz /= len;

    const yx = zy * xz - zz * xy;
    const yy = zz * xx - zx * xz;
    const yz = zx * xy - zy * xx;

    out[0] = xx; out[1] = yx; out[2] = zx; out[3] = 0;
    out[4] = xy; out[5] = yy; out[6] = zy; out[7] = 0;
    out[8] = xz; out[9] = yz; out[10] = zz; out[11] = 0;
    out[12] = -(xx * eye[0] + xy * eye[1] + xz * eye[2]);
    out[13] = -(yx * eye[0] + yy * eye[1] + yz * eye[2]);
    out[14] = -(zx * eye[0] + zy * eye[1] + zz * eye[2]);
    out[15] = 1;
    return out;
  }

  function mat4FromTransform(out, tx, ty, tz, rx, ry, rz, sx, sy, sz) {
    const cx = Math.cos(rx), sxr = Math.sin(rx);
    const cy = Math.cos(ry), syr = Math.sin(ry);
    const cz = Math.cos(rz), szr = Math.sin(rz);

    const r00 = cy * cz + syr * sxr * szr;
    const r01 = cz * syr * sxr - cy * szr;
    const r02 = cx * syr;
    const r10 = cx * szr;
    const r11 = cx * cz;
    const r12 = -sxr;
    const r20 = cy * sxr * szr - cz * syr;
    const r21 = cy * cz * sxr + syr * szr;
    const r22 = cx * cy;

    out[0] = r00 * sx; out[1] = r10 * sx; out[2] = r20 * sx; out[3] = 0;
    out[4] = r01 * sy; out[5] = r11 * sy; out[6] = r21 * sy; out[7] = 0;
    out[8] = r02 * sz; out[9] = r12 * sz; out[10] = r22 * sz; out[11] = 0;
    out[12] = tx; out[13] = ty; out[14] = tz; out[15] = 1;
    return out;
  }

  function hexToRgb(hex) {
    const h = String(hex || "#FFFFFF").replace("#", "");
    return [
      parseInt(h.slice(0, 2), 16) / 255,
      parseInt(h.slice(2, 4), 16) / 255,
      parseInt(h.slice(4, 6), 16) / 255
    ];
  }

  // ---- Shared Procedural 3D Mesh Builder ----
  class MeshBuilder {
    constructor() {
      this.pos = [];
      this.norm = [];
      this.col = [];
      this.idx = [];
    }

    addVertex(x, y, z, nx, ny, nz, rgb) {
      const nLen = Math.hypot(nx, ny, nz) || 1;
      const i = this.pos.length / 3;
      this.pos.push(x, y, z);
      this.norm.push(nx / nLen, ny / nLen, nz / nLen);
      this.col.push(rgb[0], rgb[1], rgb[2]);
      return i;
    }

    addTri(a, b, c) {
      this.idx.push(a, b, c);
    }

    transformPoint(x, y, z, rx, ry, rz) {
      if (!rx && !ry && !rz) return [x, y, z];
      let px = x, py = y, pz = z;
      if (rx) {
        const c = Math.cos(rx), s = Math.sin(rx);
        const ny = py * c - pz * s;
        const nz = py * s + pz * c;
        py = ny; pz = nz;
      }
      if (ry) {
        const c = Math.cos(ry), s = Math.sin(ry);
        const nx = px * c + pz * s;
        const nz = -px * s + pz * c;
        px = nx; pz = nz;
      }
      if (rz) {
        const c = Math.cos(rz), s = Math.sin(rz);
        const nx = px * c - py * s;
        const ny = px * s + py * c;
        px = nx; py = ny;
      }
      return [px, py, pz];
    }

    addSphere(cx, cy, cz, rx, ry, rz, segU, segV, hex, vStart = 0, vEnd = Math.PI) {
      const rgb = hexToRgb(hex);
      const startIndex = this.pos.length / 3;
      const cols = segU + 1;

      for (let v = 0; v <= segV; v += 1) {
        const phi = vStart + (v / segV) * (vEnd - vStart);
        const sinP = Math.sin(phi);
        const cosP = Math.cos(phi);
        for (let u = 0; u <= segU; u += 1) {
          const theta = (u / segU) * Math.PI * 2;
          const cosT = Math.cos(theta);
          const sinT = Math.sin(theta);
          const nx = sinP * cosT;
          const ny = cosP;
          const nz = sinP * sinT;
          this.addVertex(
            cx + nx * rx,
            cy + ny * ry,
            cz + nz * rz,
            nx / (rx || 1),
            ny / (ry || 1),
            nz / (rz || 1),
            rgb
          );
        }
      }

      for (let v = 0; v < segV; v += 1) {
        for (let u = 0; u < segU; u += 1) {
          const a = startIndex + v * cols + u;
          const b = a + cols;
          const c = b + 1;
          const d = a + 1;
          this.addTri(a, d, b);
          this.addTri(d, c, b);
        }
      }
    }

    addTorus(cx, cy, cz, R, r, segU, segV, hex, rotX = 0, rotY = 0, rotZ = 0, vStart = 0, vEnd = Math.PI * 2) {
      const rgb = hexToRgb(hex);
      const startIndex = this.pos.length / 3;
      const cols = segU + 1;

      for (let v = 0; v <= segV; v += 1) {
        const phi = vStart + (v / segV) * (vEnd - vStart);
        const cosP = Math.cos(phi);
        const sinP = Math.sin(phi);
        for (let u = 0; u <= segU; u += 1) {
          const theta = (u / segU) * Math.PI * 2;
          const cosT = Math.cos(theta);
          const sinT = Math.sin(theta);

          const lx = (R + r * cosP) * cosT;
          const ly = r * sinP;
          const lz = (R + r * cosP) * sinT;
          const lnx = cosP * cosT;
          const lny = sinP;
          const lnz = cosP * sinT;

          const p = this.transformPoint(lx, ly, lz, rotX, rotY, rotZ);
          const n = this.transformPoint(lnx, lny, lnz, rotX, rotY, rotZ);
          this.addVertex(cx + p[0], cy + p[1], cz + p[2], n[0], n[1], n[2], rgb);
        }
      }

      for (let v = 0; v < segV; v += 1) {
        for (let u = 0; u < segU; u += 1) {
          const a = startIndex + v * cols + u;
          const b = a + cols;
          const c = b + 1;
          const d = a + 1;
          this.addTri(a, b, d);
          this.addTri(d, b, c);
        }
      }
    }

    addCylinder(cx, cy, cz, rTop, rBot, h, seg, hex, opts = {}) {
      const rgb = hexToRgb(hex);
      const rx = opts.rotX || 0;
      const ry = opts.rotY || 0;
      const rz = opts.rotZ || 0;
      const wavyAmp = opts.wavyAmp || 0;
      const wavyFreq = opts.wavyFreq || 6;
      const halfH = h / 2;
      const slope = (rBot - rTop) / (h || 1);

      const startIndex = this.pos.length / 3;
      for (let i = 0; i <= seg; i += 1) {
        const t = (i / seg) * Math.PI * 2;
        const cosT = Math.cos(t);
        const sinT = Math.sin(t);
        const wave = wavyAmp ? Math.sin(t * wavyFreq) * wavyAmp : 0;
        const pTop = this.transformPoint((rTop + wave) * cosT, halfH + wave * 0.45, (rTop + wave) * sinT, rx, ry, rz);
        const pBot = this.transformPoint((rBot + wave) * cosT, -halfH - wave * 0.45, (rBot + wave) * sinT, rx, ry, rz);
        const n = this.transformPoint(cosT, slope, sinT, rx, ry, rz);
        this.addVertex(cx + pTop[0], cy + pTop[1], cz + pTop[2], n[0], n[1], n[2], rgb);
        this.addVertex(cx + pBot[0], cy + pBot[1], cz + pBot[2], n[0], n[1], n[2], rgb);
      }

      for (let i = 0; i < seg; i += 1) {
        const a = startIndex + i * 2;
        const b = a + 1;
        const c = a + 2;
        const d = a + 3;
        this.addTri(a, c, b);
        this.addTri(c, d, b);
      }

      if (opts.caps !== false) {
        if (rTop > 0.001) {
          const topCenter = this.transformPoint(0, halfH, 0, rx, ry, rz);
          const topN = this.transformPoint(0, 1, 0, rx, ry, rz);
          const ci = this.addVertex(cx + topCenter[0], cy + topCenter[1], cz + topCenter[2], topN[0], topN[1], topN[2], rgb);
          const rimStart = this.pos.length / 3;
          for (let i = 0; i <= seg; i += 1) {
            const t = (i / seg) * Math.PI * 2;
            const wave = wavyAmp ? Math.sin(t * wavyFreq) * wavyAmp : 0;
            const pt = this.transformPoint((rTop + wave) * Math.cos(t), halfH + wave * 0.45, (rTop + wave) * Math.sin(t), rx, ry, rz);
            this.addVertex(cx + pt[0], cy + pt[1], cz + pt[2], topN[0], topN[1], topN[2], rgb);
          }
          for (let i = 0; i < seg; i += 1) {
            this.addTri(ci, rimStart + i + 1, rimStart + i);
          }
        }
        if (rBot > 0.001) {
          const botCenter = this.transformPoint(0, -halfH, 0, rx, ry, rz);
          const botN = this.transformPoint(0, -1, 0, rx, ry, rz);
          const ci = this.addVertex(cx + botCenter[0], cy + botCenter[1], cz + botCenter[2], botN[0], botN[1], botN[2], rgb);
          const rimStart = this.pos.length / 3;
          for (let i = 0; i <= seg; i += 1) {
            const t = (i / seg) * Math.PI * 2;
            const wave = wavyAmp ? Math.sin(t * wavyFreq) * wavyAmp : 0;
            const pt = this.transformPoint((rBot + wave) * Math.cos(t), -halfH - wave * 0.45, (rBot + wave) * Math.sin(t), rx, ry, rz);
            this.addVertex(cx + pt[0], cy + pt[1], cz + pt[2], botN[0], botN[1], botN[2], rgb);
          }
          for (let i = 0; i < seg; i += 1) {
            this.addTri(ci, rimStart + i, rimStart + i + 1);
          }
        }
      }
    }

    addBox(cx, cy, cz, sx, sy, sz, hex, rotX = 0, rotY = 0, rotZ = 0) {
      const rgb = hexToRgb(hex);
      const hx = sx / 2, hy = sy / 2, hz = sz / 2;
      const faces = [
        { n: [0, 0, 1], v: [[-hx, -hy, hz], [hx, -hy, hz], [hx, hy, hz], [-hx, hy, hz]] },
        { n: [0, 0, -1], v: [[hx, -hy, -hz], [-hx, -hy, -hz], [-hx, hy, -hz], [hx, hy, -hz]] },
        { n: [0, 1, 0], v: [[-hx, hy, hz], [hx, hy, hz], [hx, hy, -hz], [-hx, hy, -hz]] },
        { n: [0, -1, 0], v: [[-hx, -hy, -hz], [hx, -hy, -hz], [hx, -hy, hz], [-hx, -hy, hz]] },
        { n: [1, 0, 0], v: [[hx, -hy, hz], [hx, -hy, -hz], [hx, hy, -hz], [hx, hy, hz]] },
        { n: [-1, 0, 0], v: [[-hx, -hy, -hz], [-hx, -hy, hz], [-hx, hy, hz], [-hx, hy, -hz]] }
      ];
      for (const face of faces) {
        const n = this.transformPoint(face.n[0], face.n[1], face.n[2], rotX, rotY, rotZ);
        const start = this.pos.length / 3;
        for (const corner of face.v) {
          const p = this.transformPoint(corner[0], corner[1], corner[2], rotX, rotY, rotZ);
          this.addVertex(cx + p[0], cy + p[1], cz + p[2], n[0], n[1], n[2], rgb);
        }
        this.addTri(start, start + 1, start + 2);
        this.addTri(start, start + 2, start + 3);
      }
    }

    addWedge(length, width, thickness, hex) {
      const rgb = hexToRgb(hex);
      const halfT = thickness / 2;
      const halfW = width / 2;
      const tip = [0, 0, length * 0.62];
      const bl = [-halfW, 0, -length * 0.38];
      const br = [halfW, 0, -length * 0.38];

      const pushQuad = (a, b, c, d, n) => {
        const s = this.pos.length / 3;
        this.addVertex(a[0], a[1], a[2], n[0], n[1], n[2], rgb);
        this.addVertex(b[0], b[1], b[2], n[0], n[1], n[2], rgb);
        this.addVertex(c[0], c[1], c[2], n[0], n[1], n[2], rgb);
        this.addVertex(d[0], d[1], d[2], n[0], n[1], n[2], rgb);
        this.addTri(s, s + 1, s + 2);
        this.addTri(s, s + 2, s + 3);
      };

      let s = this.pos.length / 3;
      this.addVertex(tip[0], halfT, tip[2], 0, 1, 0, rgb);
      this.addVertex(br[0], halfT, br[2], 0, 1, 0, rgb);
      this.addVertex(bl[0], halfT, bl[2], 0, 1, 0, rgb);
      this.addTri(s, s + 1, s + 2);

      s = this.pos.length / 3;
      this.addVertex(tip[0], -halfT, tip[2], 0, -1, 0, rgb);
      this.addVertex(bl[0], -halfT, bl[2], 0, -1, 0, rgb);
      this.addVertex(br[0], -halfT, br[2], 0, -1, 0, rgb);
      this.addTri(s, s + 1, s + 2);

      pushQuad([bl[0], -halfT, bl[2]], [bl[0], halfT, bl[2]], [br[0], halfT, br[2]], [br[0], -halfT, br[2]], [0, 0, -1]);
      pushQuad([tip[0], -halfT, tip[2]], [tip[0], halfT, tip[2]], [bl[0], halfT, bl[2]], [bl[0], -halfT, bl[2]], [-0.86, 0, 0.5]);
      pushQuad([br[0], -halfT, br[2]], [br[0], halfT, br[2]], [tip[0], halfT, tip[2]], [tip[0], -halfT, tip[2]], [0.86, 0, 0.5]);
    }

    addStar3D(cx, cy, cz, rOuter, rInner, depth, hex) {
      const rgb = hexToRgb(hex);
      const pts = [];
      for (let i = 0; i < 10; i += 1) {
        const a = (i * Math.PI) / 5 - Math.PI / 2;
        const r = i % 2 === 0 ? rOuter : rInner;
        pts.push([Math.cos(a) * r, Math.sin(a) * r]);
      }

      for (const side of [1, -1]) {
        const czTip = cz + side * depth;
        for (let i = 0; i < 10; i += 1) {
          const p1 = pts[i];
          const p2 = pts[(i + 1) % 10];
          const v0 = [cx, cy, czTip];
          const v1 = side > 0 ? [cx + p1[0], cy + p1[1], cz] : [cx + p2[0], cy + p2[1], cz];
          const v2 = side > 0 ? [cx + p2[0], cy + p2[1], cz] : [cx + p1[0], cy + p1[1], cz];
          const ux = v1[0] - v0[0], uy = v1[1] - v0[1], uz = v1[2] - v0[2];
          const vx = v2[0] - v0[0], vy = v2[1] - v0[1], vz = v2[2] - v0[2];
          const nx = uy * vz - uz * vy;
          const ny = uz * vx - ux * vz;
          const nz = ux * vy - uy * vx;
          const s = this.pos.length / 3;
          this.addVertex(v0[0], v0[1], v0[2], nx, ny, nz, rgb);
          this.addVertex(v1[0], v1[1], v1[2], nx, ny, nz, rgb);
          this.addVertex(v2[0], v2[1], v2[2], nx, ny, nz, rgb);
          this.addTri(s, s + 1, s + 2);
        }
      }
    }

    upload(glCtx) {
      const posBuf = glCtx.createBuffer();
      glCtx.bindBuffer(glCtx.ARRAY_BUFFER, posBuf);
      glCtx.bufferData(glCtx.ARRAY_BUFFER, new Float32Array(this.pos), glCtx.STATIC_DRAW);

      const normBuf = glCtx.createBuffer();
      glCtx.bindBuffer(glCtx.ARRAY_BUFFER, normBuf);
      glCtx.bufferData(glCtx.ARRAY_BUFFER, new Float32Array(this.norm), glCtx.STATIC_DRAW);

      const colBuf = glCtx.createBuffer();
      glCtx.bindBuffer(glCtx.ARRAY_BUFFER, colBuf);
      glCtx.bufferData(glCtx.ARRAY_BUFFER, new Float32Array(this.col), glCtx.STATIC_DRAW);

      const idxBuf = glCtx.createBuffer();
      glCtx.bindBuffer(glCtx.ELEMENT_ARRAY_BUFFER, idxBuf);
      glCtx.bufferData(glCtx.ELEMENT_ARRAY_BUFFER, new Uint16Array(this.idx), glCtx.STATIC_DRAW);

      return { posBuf, normBuf, colBuf, idxBuf, count: this.idx.length };
    }
  }

  function deleteMesh(glCtx, mesh) {
    if (!glCtx || !mesh) return;
    glCtx.deleteBuffer(mesh.posBuf);
    glCtx.deleteBuffer(mesh.normBuf);
    glCtx.deleteBuffer(mesh.colBuf);
    glCtx.deleteBuffer(mesh.idxBuf);
  }

  // ---- Shared GLSL Shaders ----
  const BG_VS = `
    attribute vec2 aPos;
    varying vec2 vUv;
    void main() {
      vUv = aPos * 0.5 + 0.5;
      gl_Position = vec4(aPos, 0.999, 1.0);
    }
  `;

  const BG_FS = `
    precision mediump float;
    varying vec2 vUv;
    uniform vec3 uTopCol;
    uniform vec3 uMidCol;
    uniform vec3 uBotCol;
    uniform vec3 uGlowCol;
    uniform float uTime;
    void main() {
      vec3 grad = vUv.y > 0.5
        ? mix(uMidCol, uTopCol, (vUv.y - 0.5) * 2.0)
        : mix(uBotCol, uMidCol, vUv.y * 2.0);
      vec2 center = vec2(0.5 + sin(uTime * 0.25) * 0.05, 0.56 + cos(uTime * 0.2) * 0.04);
      float glow = smoothstep(0.75, 0.0, length(vUv - center));
      vec3 col = mix(grad, uGlowCol, glow * 0.30);
      gl_FragColor = vec4(col, 1.0);
    }
  `;

  const MESH_VS = `
    attribute vec3 aPos;
    attribute vec3 aNormal;
    attribute vec3 aColor;
    uniform mat4 uProj;
    uniform mat4 uView;
    uniform mat4 uModel;
    varying vec3 vNormal;
    varying vec3 vWorldPos;
    varying vec3 vColor;
    void main() {
      vec4 wp = uModel * vec4(aPos, 1.0);
      vWorldPos = wp.xyz;
      vNormal = normalize(mat3(uModel) * aNormal);
      vColor = aColor;
      gl_Position = uProj * uView * wp;
    }
  `;

  const MESH_FS = `
    precision mediump float;
    varying vec3 vNormal;
    varying vec3 vWorldPos;
    varying vec3 vColor;
    uniform vec3 uCamPos;
    uniform vec3 uSkyAmbient;
    uniform vec3 uGroundAmbient;
    uniform vec3 uRimColor;
    uniform vec3 uFogColor;
    uniform float uSpecStrength;
    uniform float uFogStart;
    uniform float uFogEnd;
    void main() {
      vec3 N = normalize(vNormal);
      vec3 V = normalize(uCamPos - vWorldPos);
      vec3 L1 = normalize(vec3(0.58, 0.85, 0.64));
      vec3 L2 = normalize(vec3(-0.72, 0.28, 0.55));

      float diff1 = max(dot(N, L1), 0.0);
      float diff2 = max(dot(N, L2), 0.0) * 0.36;
      vec3 hemi = mix(uGroundAmbient, uSkyAmbient, N.y * 0.5 + 0.5);

      vec3 H = normalize(L1 + V);
      float spec = pow(max(dot(N, H), 0.0), 34.0) * uSpecStrength;
      float rim = pow(1.0 - max(dot(N, V), 0.0), 2.8) * 0.36;

      vec3 lit = vColor * (hemi * 0.62 + vec3(1.0, 0.98, 0.94) * diff1 * 0.72 + vec3(0.95, 0.88, 1.0) * diff2)
               + vec3(1.0, 0.99, 0.95) * spec
               + uRimColor * rim;

      float dist = length(uCamPos - vWorldPos);
      float fog = smoothstep(uFogStart, uFogEnd, dist);
      vec3 finalCol = mix(lit, uFogColor, fog * 0.78);
      gl_FragColor = vec4(finalCol, 1.0);
    }
  `;

  function compileShader(glCtx, type, src) {
    const sh = glCtx.createShader(type);
    glCtx.shaderSource(sh, src);
    glCtx.compileShader(sh);
    if (!glCtx.getShaderParameter(sh, glCtx.COMPILE_STATUS)) {
      console.error("WebGL shader error:", glCtx.getShaderInfoLog(sh));
      glCtx.deleteShader(sh);
      return null;
    }
    return sh;
  }

  function createProgram(glCtx, vsSrc, fsSrc) {
    const vs = compileShader(glCtx, glCtx.VERTEX_SHADER, vsSrc);
    const fs = compileShader(glCtx, glCtx.FRAGMENT_SHADER, fsSrc);
    if (!vs || !fs) return null;
    const prog = glCtx.createProgram();
    glCtx.attachShader(prog, vs);
    glCtx.attachShader(prog, fs);
    glCtx.linkProgram(prog);
    if (!glCtx.getProgramParameter(prog, glCtx.LINK_STATUS)) {
      console.error("WebGL link error:", glCtx.getProgramInfoLog(prog));
      return null;
    }
    return prog;
  }

  // ---- Customizable 3D Food Character Builder ----
  const FLAVOR_PALETTES = {
    stroberi: { main: "#FF6BA5", light: "#FFB2D0", accent: "#E83878", shoe: "#D93E22" },
    cokelat:  { main: "#7A4224", light: "#B8784E", accent: "#FFE066", shoe: "#5C2E16" },
    matcha:   { main: "#42B566", light: "#9CE3AE", accent: "#FFE066", shoe: "#1E7842" },
    blueberry:{ main: "#4689FF", light: "#A3C8FF", accent: "#FFE066", shoe: "#1B52B8" },
    mangga:   { main: "#FFB52E", light: "#FFE28A", accent: "#E84B2C", shoe: "#CC6A00" },
    taro:     { main: "#9666FF", light: "#CFB5FF", accent: "#FFE066", shoe: "#5B32B8" }
  };

  function buildCustomCharacterMesh(glCtx, cfg = {}) {
    const base = cfg.base || "donat";
    const pal = FLAVOR_PALETTES[cfg.flavor] || FLAVOR_PALETTES.stroberi;
    const hat = cfg.hat || "koki";
    const accessory = cfg.accessory || "dasi";
    const mood = cfg.mood || "ceria";

    const mb = new MeshBuilder();
    let anchors = {
      eyeY: 0.34, eyeZ: 0.72, eyeSpread: 0.26,
      cheekY: 0.16, cheekZ: 0.66, cheekSpread: 0.45,
      hatY: 1.02,
      armX: 0.88, armY: -0.04,
      tieY: -0.26, tieZ: 0.76,
      wingX: 0.72, wingY: 0.12, wingZ: -0.58
    };

    if (base === "donat") {
      // Standing adorable plump 3D donut hero!
      mb.addTorus(0, 0.14, 0, 0.68, 0.38, 28, 18, "#E89E4A", Math.PI / 2, 0, 0);
      // Glossy front icing glaze
      mb.addTorus(0, 0.14, 0.08, 0.68, 0.39, 28, 14, pal.main, Math.PI / 2, 0, 0);
      // Cream filling puff inside the center so face sits super cleanly & cutely!
      mb.addSphere(0, 0.14, 0.02, 0.48, 0.48, 0.34, 18, 12, "#FFF6DE");
      // Colorful sprinkles around the donut ring
      const spCols = ["#FFE054", "#4CC9FF", "#FFFFFF", "#FF5C77", "#5CE08D"];
      for (let i = 0; i < 16; i += 1) {
        const a = (i / 16) * Math.PI * 2;
        const rx = Math.cos(a) * 0.72;
        const ry = 0.14 + Math.sin(a) * 0.72;
        mb.addBox(rx, ry, 0.48, 0.13, 0.05, 0.05, spCols[i % spCols.length], 0, 0, a + 0.5);
      }
      // Cute stubby shoes
      mb.addSphere(-0.34, -0.96, 0.08, 0.22, 0.15, 0.3, 12, 10, pal.shoe);
      mb.addSphere(0.34, -0.96, 0.08, 0.22, 0.15, 0.3, 12, 10, pal.shoe);
      anchors = {
        eyeY: 0.24, eyeZ: 0.34, eyeSpread: 0.20,
        cheekY: 0.08, cheekZ: 0.34, cheekSpread: 0.34,
        hatY: 1.18,
        armX: 1.06, armY: 0.06,
        tieY: -0.34, tieZ: 0.49,
        wingX: 0.92, wingY: 0.24, wingZ: -0.32
      };
    } else if (base === "burger") {
      // Heroic 3D stacked cheeseburger buddy!
      mb.addCylinder(0, -0.56, 0, 0.84, 0.74, 0.24, 22, "#E49A45");
      mb.addCylinder(0, -0.35, 0, 0.96, 0.96, 0.11, 24, "#45C45B", { wavyAmp: 0.09, wavyFreq: 9 });
      mb.addCylinder(0, -0.15, 0, 0.86, 0.84, 0.28, 22, "#6F361C");
      mb.addBox(0, 0.04, 0, 1.32, 0.08, 1.32, "#FFC828", 0, Math.PI / 4, 0.03);
      // Special flavor sauce ring!
      mb.addTorus(0, 0.16, 0, 0.76, 0.12, 22, 10, pal.main);
      // Plump domed top bun tinted softly toward hero palette glaze
      mb.addSphere(0, 0.22, 0, 0.90, 0.66, 0.90, 24, 14, "#ECA043", 0, Math.PI * 0.54);
      // Cute sesame seeds
      const seeds = [[-0.25, 0.82, 0.18], [0.26, 0.81, 0.16], [0, 0.86, -0.12], [-0.45, 0.70, -0.22], [0.46, 0.70, -0.18]];
      for (const [sx, sy, sz] of seeds) mb.addSphere(sx, sy, sz, 0.06, 0.03, 0.04, 8, 6, "#FFF2C6");
      // Shoes
      mb.addSphere(-0.34, -0.84, 0.1, 0.22, 0.15, 0.3, 12, 10, pal.shoe);
      mb.addSphere(0.34, -0.84, 0.1, 0.22, 0.15, 0.3, 12, 10, pal.shoe);
      anchors = {
        eyeY: 0.48, eyeZ: 0.78, eyeSpread: 0.24,
        cheekY: 0.34, cheekZ: 0.76, cheekSpread: 0.44,
        hatY: 0.86,
        armX: 0.96, armY: -0.06,
        tieY: -0.14, tieZ: 0.88,
        wingX: 0.78, wingY: 0.14, wingZ: -0.68
      };
    } else if (base === "eskrim") {
      // Adorable 3D Ice Cream Cone Hero!
      mb.addCylinder(0, -0.46, 0, 0.58, 0.10, 1.08, 20, "#DF9E4F");
      mb.addTorus(0, 0.06, 0, 0.58, 0.08, 20, 10, "#C98537");
      // Plump flavor ice cream scoop head
      mb.addSphere(0, 0.42, 0, 0.76, 0.68, 0.76, 22, 14, pal.main);
      for (let i = 0; i < 8; i += 1) {
        const a = (i / 8) * Math.PI * 2;
        mb.addSphere(Math.cos(a) * 0.56, 0.10, Math.sin(a) * 0.56, 0.22, 0.18, 0.22, 10, 8, pal.light);
      }
      // Cute shoes under the cone
      mb.addSphere(-0.26, -1.00, 0.08, 0.2, 0.14, 0.28, 12, 10, pal.shoe);
      mb.addSphere(0.26, -1.00, 0.08, 0.2, 0.14, 0.28, 12, 10, pal.shoe);
      anchors = {
        eyeY: 0.50, eyeZ: 0.70, eyeSpread: 0.24,
        cheekY: 0.34, cheekZ: 0.66, cheekSpread: 0.44,
        hatY: 1.06,
        armX: 0.72, armY: -0.08,
        tieY: -0.16, tieZ: 0.50,
        wingX: 0.62, wingY: 0.18, wingZ: -0.58
      };
    } else {
      // Boba Milk Tea Knight Hero!
      mb.addCylinder(0, -0.10, 0, 0.72, 0.54, 1.28, 22, pal.light);
      mb.addCylinder(0, -0.26, 0, 0.69, 0.55, 0.88, 22, pal.main);
      // Dark tapioca pearls at bottom
      for (let i = 0; i < 10; i += 1) {
        const a = (i / 10) * Math.PI * 2;
        mb.addSphere(Math.cos(a) * 0.48, -0.56 + (i % 2) * 0.14, Math.sin(a) * 0.48, 0.11, 0.11, 0.11, 10, 8, "#2C1810");
      }
      // Cream dome lid + chunky boba straw
      mb.addTorus(0, 0.54, 0, 0.73, 0.06, 22, 10, "#FFF9EE");
      mb.addSphere(0, 0.54, 0, 0.70, 0.42, 0.70, 20, 12, "#FFF4E4", 0, Math.PI * 0.5);
      mb.addCylinder(0.36, 0.94, -0.08, 0.09, 0.09, 0.86, 12, "#FF5E78", { rotZ: -0.28 });
      // Cute shoes
      mb.addSphere(-0.28, -0.84, 0.1, 0.21, 0.14, 0.28, 12, 10, pal.shoe);
      mb.addSphere(0.28, -0.84, 0.1, 0.21, 0.14, 0.28, 12, 10, pal.shoe);
      anchors = {
        eyeY: 0.18, eyeZ: 0.66, eyeSpread: 0.24,
        cheekY: 0.02, cheekZ: 0.63, cheekSpread: 0.43,
        hatY: 0.92,
        armX: 0.78, armY: -0.12,
        tieY: -0.26, tieZ: 0.66,
        wingX: 0.66, wingY: 0.08, wingZ: -0.58
      };
    }

    // ---- Cute 3D Arms & Mittens ----
    mb.addCylinder(-anchors.armX, anchors.armY, 0.06, 0.09, 0.09, 0.36, 10, "#FFF4D6", { rotZ: 0.65 });
    mb.addSphere(-anchors.armX - 0.14, anchors.armY - 0.12, 0.10, 0.15, 0.15, 0.15, 10, 8, "#FFFFFF");
    mb.addCylinder(anchors.armX, anchors.armY, 0.06, 0.09, 0.09, 0.36, 10, "#FFF4D6", { rotZ: -0.65 });
    mb.addSphere(anchors.armX + 0.14, anchors.armY - 0.12, 0.10, 0.15, 0.15, 0.15, 10, 8, "#FFFFFF");

    // ---- Eyes, Rosy Cheeks & Smile (by mood) ----
    const es = anchors.eyeSpread;
    if (mood === "keren") {
      // Cool dark star-shades look
      mb.addBox(-es, anchors.eyeY, anchors.eyeZ + 0.04, 0.32, 0.20, 0.08, "#16264D");
      mb.addBox(es, anchors.eyeY, anchors.eyeZ + 0.04, 0.32, 0.20, 0.08, "#16264D");
      mb.addBox(0, anchors.eyeY + 0.02, anchors.eyeZ + 0.04, 0.22, 0.05, 0.06, "#FFE066");
      mb.addBox(-es - 0.06, anchors.eyeY + 0.04, anchors.eyeZ + 0.085, 0.08, 0.04, 0.02, "#7CD2FF");
      mb.addBox(es - 0.06, anchors.eyeY + 0.04, anchors.eyeZ + 0.085, 0.08, 0.04, 0.02, "#7CD2FF");
    } else {
      const eyeR = mood === "imut" ? 0.145 : 0.125;
      mb.addSphere(-es, anchors.eyeY, anchors.eyeZ, eyeR, eyeR, 0.09, 12, 10, "#16264D");
      mb.addSphere(es, anchors.eyeY, anchors.eyeZ, eyeR, eyeR, 0.09, 12, 10, "#16264D");
      // Glossy white eye highlights
      mb.addSphere(-es + 0.04, anchors.eyeY + 0.04, anchors.eyeZ + 0.075, 0.045, 0.045, 0.03, 8, 6, "#FFFFFF");
      mb.addSphere(es + 0.04, anchors.eyeY + 0.04, anchors.eyeZ + 0.075, 0.045, 0.045, 0.03, 8, 6, "#FFFFFF");
      if (mood === "imut") {
        mb.addSphere(-es - 0.04, anchors.eyeY - 0.04, anchors.eyeZ + 0.07, 0.026, 0.026, 0.02, 8, 6, "#FFFFFF");
        mb.addSphere(es - 0.04, anchors.eyeY - 0.04, anchors.eyeZ + 0.07, 0.026, 0.026, 0.02, 8, 6, "#FFFFFF");
      }
    }

    // Rosy cheeks + cute smile curve
    const cheekScale = mood === "imut" ? 0.13 : 0.095;
    mb.addSphere(-anchors.cheekSpread, anchors.cheekY, anchors.cheekZ, cheekScale, cheekScale * 0.65, 0.05, 10, 8, "#FF7898");
    mb.addSphere(anchors.cheekSpread, anchors.cheekY, anchors.cheekZ, cheekScale, cheekScale * 0.65, 0.05, 10, 8, "#FF7898");
    mb.addTorus(0, anchors.cheekY + 0.04, anchors.cheekZ + 0.04, 0.11, 0.028, 14, 8, "#16264D", 0, 0, Math.PI, 0, Math.PI);

    // ---- 3D Hats / Toppers ----
    const hy = anchors.hatY;
    if (hat === "koki") {
      // Fluffy Chef Toque Hat with crimson ribbon!
      mb.addCylinder(0, hy + 0.06, 0, 0.40, 0.36, 0.18, 18, "#D93E22");
      mb.addCylinder(0, hy + 0.24, 0, 0.44, 0.38, 0.24, 18, "#FFFFFF");
      mb.addSphere(0, hy + 0.46, 0, 0.38, 0.28, 0.36, 14, 10, "#FFFFFF");
      mb.addSphere(-0.28, hy + 0.38, 0.06, 0.24, 0.22, 0.24, 12, 8, "#FFFFFF");
      mb.addSphere(0.28, hy + 0.38, 0.06, 0.24, 0.22, 0.24, 12, 8, "#FFFFFF");
      mb.addSphere(0, hy + 0.38, -0.22, 0.24, 0.22, 0.24, 12, 8, "#FFFFFF");
    } else if (hat === "mahkota") {
      // Golden Royal Crown with ruby gems!
      mb.addCylinder(0, hy + 0.12, 0, 0.42, 0.34, 0.24, 18, "#FFD13B");
      for (let i = 0; i < 6; i += 1) {
        const a = (i / 6) * Math.PI * 2;
        mb.addCylinder(Math.cos(a) * 0.36, hy + 0.32, Math.sin(a) * 0.36, 0.02, 0.11, 0.22, 8, "#FFE066");
        mb.addSphere(Math.cos(a) * 0.36, hy + 0.44, Math.sin(a) * 0.36, 0.06, 0.06, 0.06, 8, 6, i % 2 === 0 ? "#E62238" : "#3AA6FF");
      }
    } else if (hat === "ceri") {
      // Whipped cream rosette + giant glossy cherry on top!
      mb.addTorus(0, hy + 0.06, 0, 0.28, 0.14, 18, 10, "#FFFDF5");
      mb.addSphere(0, hy + 0.28, 0, 0.22, 0.22, 0.22, 14, 10, "#E32234");
      mb.addCylinder(0.08, hy + 0.54, 0, 0.025, 0.03, 0.30, 8, "#3B8E3A", { rotZ: -0.35 });
    } else if (hat === "bintang") {
      // Golden 3D Star Antenna Halo!
      mb.addCylinder(0, hy + 0.18, 0, 0.04, 0.05, 0.36, 10, "#FFE066");
      mb.addStar3D(0, hy + 0.48, 0, 0.32, 0.14, 0.12, "#FFD94A");
    }

    // ---- 3D Accessories ----
    if (accessory === "kacamata") {
      mb.addTorus(-es, anchors.eyeY, anchors.eyeZ + 0.06, 0.18, 0.036, 16, 8, "#FFE066", Math.PI / 2, 0, 0);
      mb.addTorus(es, anchors.eyeY, anchors.eyeZ + 0.06, 0.18, 0.036, 16, 8, "#FFE066", Math.PI / 2, 0, 0);
      mb.addBox(0, anchors.eyeY, anchors.eyeZ + 0.06, 0.14, 0.04, 0.04, "#FFE066");
    } else if (accessory === "dasi") {
      // Cute 3D Crimson Bow-Tie
      mb.addSphere(0, anchors.tieY, anchors.tieZ, 0.09, 0.08, 0.07, 10, 8, "#FFE066");
      mb.addBox(-0.18, anchors.tieY, anchors.tieZ, 0.24, 0.18, 0.07, "#D93E22", 0, 0, 0.18);
      mb.addBox(0.18, anchors.tieY, anchors.tieZ, 0.24, 0.18, 0.07, "#D93E22", 0, 0, -0.18);
    } else if (accessory === "sayap") {
      // Adorable 3D Mini Angel Wings on the back!
      mb.addSphere(-anchors.wingX, anchors.wingY + 0.10, anchors.wingZ, 0.36, 0.20, 0.10, 12, 8, "#FFFFFF");
      mb.addSphere(-anchors.wingX + 0.08, anchors.wingY - 0.12, anchors.wingZ, 0.26, 0.14, 0.09, 10, 8, "#FFF4DE");
      mb.addSphere(anchors.wingX, anchors.wingY + 0.10, anchors.wingZ, 0.36, 0.20, 0.10, 12, 8, "#FFFFFF");
      mb.addSphere(anchors.wingX - 0.08, anchors.wingY - 0.12, anchors.wingZ, 0.26, 0.14, 0.09, 10, 8, "#FFF4DE");
    }

    return mb.upload(glCtx);
  }

  function buildPedestalMesh(glCtx) {
    const mb = new MeshBuilder();
    // Cute scalloped bakery cake turntable stand!
    mb.addCylinder(0, -1.24, 0, 1.38, 1.48, 0.26, 28, "#FFF7E6");
    mb.addTorus(0, -1.11, 0, 1.38, 0.07, 28, 10, "#FFE066");
    mb.addCylinder(0, -1.46, 0, 0.65, 0.92, 0.28, 22, "#F5B800");
    return mb.upload(glCtx);
  }

  // ---- Background 3D Food Models ----
  function buildDonutMesh(glCtx, glazeHex, sprinklePalette) {
    const mb = new MeshBuilder();
    mb.addTorus(0, 0, 0, 0.92, 0.44, 28, 18, "#E79D4C");
    mb.addTorus(0, 0.06, 0, 0.92, 0.465, 28, 12, glazeHex, 0, 0, 0, -0.25, Math.PI + 0.25);
    const sprinkleCount = 24;
    for (let i = 0; i < sprinkleCount; i += 1) {
      const theta = (i / sprinkleCount) * Math.PI * 2 + (i % 2) * 0.12;
      const phi = 0.85 + ((i * 7) % 5) * 0.34;
      const R = 0.92;
      const r = 0.485;
      const sx = (R + r * Math.cos(phi)) * Math.cos(theta);
      const sy = 0.07 + r * Math.sin(phi);
      const sz = (R + r * Math.cos(phi)) * Math.sin(theta);
      mb.addBox(sx, sy, sz, 0.16, 0.055, 0.055, sprinklePalette[i % sprinklePalette.length], 0.4, theta + 0.6, (i % 3) * 0.5);
    }
    return mb.upload(glCtx);
  }

  function buildBurgerMesh(glCtx) {
    const mb = new MeshBuilder();
    mb.addCylinder(0, -0.58, 0, 1.02, 0.92, 0.28, 24, "#E69B46");
    mb.addSphere(0, -0.68, 0, 0.96, 0.16, 0.96, 22, 8, "#D48430", Math.PI * 0.5, Math.PI);
    mb.addCylinder(0, -0.34, 0, 1.12, 1.12, 0.12, 28, "#45C45B", { wavyAmp: 0.11, wavyFreq: 9 });
    mb.addCylinder(0, -0.14, 0, 1.04, 1.02, 0.32, 24, "#6F361C");
    mb.addBox(0, 0.06, 0, 1.56, 0.09, 1.56, "#FFC828", 0, Math.PI / 4, 0.04);
    mb.addCylinder(0, 0.18, 0, 0.92, 0.92, 0.14, 22, "#E83B2E");
    mb.addSphere(0, 0.24, 0, 1.05, 0.68, 1.05, 24, 14, "#ECA043", 0, Math.PI * 0.54);
    const seeds = [
      [0, 0.91, 0], [0.38, 0.82, 0.15], [-0.36, 0.83, 0.18],
      [0.2, 0.84, -0.36], [-0.22, 0.83, -0.34], [0.56, 0.72, -0.2],
      [-0.55, 0.72, -0.18], [0.05, 0.77, 0.54], [-0.46, 0.75, 0.45]
    ];
    for (const [sx, sy, sz] of seeds) mb.addSphere(sx, sy, sz, 0.07, 0.032, 0.045, 8, 6, "#FFF2C6");
    return mb.upload(glCtx);
  }

  function buildIceCreamMesh(glCtx) {
    const mb = new MeshBuilder();
    mb.addCylinder(0, -0.78, 0, 0.58, 0.04, 1.48, 20, "#DF9E4F");
    mb.addTorus(0, -0.05, 0, 0.56, 0.07, 20, 10, "#C98537");
    mb.addSphere(0, 0.24, 0, 0.66, 0.58, 0.66, 20, 14, "#FF7DA8");
    for (let i = 0; i < 7; i += 1) {
      const a = (i / 7) * Math.PI * 2;
      mb.addSphere(Math.cos(a) * 0.5, -0.02, Math.sin(a) * 0.5, 0.2, 0.16, 0.2, 10, 8, "#FF7DA8");
    }
    mb.addSphere(0.08, 0.82, -0.04, 0.52, 0.48, 0.52, 20, 14, "#FFF5DC");
    mb.addSphere(0.12, 1.32, -0.04, 0.17, 0.17, 0.17, 14, 10, "#E32234");
    mb.addCylinder(0.18, 1.54, -0.04, 0.022, 0.028, 0.26, 8, "#3B8E3A", { rotZ: -0.35 });
    return mb.upload(glCtx);
  }

  function buildCupcakeMesh(glCtx) {
    const mb = new MeshBuilder();
    mb.addCylinder(0, -0.52, 0, 0.78, 0.56, 0.88, 22, "#4EA5FF", { wavyAmp: 0.04, wavyFreq: 11 });
    mb.addSphere(0, -0.05, 0, 0.78, 0.34, 0.78, 20, 10, "#F0B76A", 0, Math.PI * 0.55);
    mb.addTorus(0, 0.16, 0, 0.52, 0.27, 22, 12, "#FF85B3");
    mb.addTorus(0, 0.44, 0, 0.35, 0.23, 20, 12, "#FFA6C8");
    mb.addSphere(0, 0.68, 0, 0.28, 0.28, 0.28, 16, 12, "#FFD1E2");
    mb.addSphere(0, 0.96, 0, 0.17, 0.17, 0.17, 14, 10, "#E52538");
    mb.addStar3D(0.36, 0.62, 0.22, 0.18, 0.08, 0.06, "#FFE054");
    return mb.upload(glCtx);
  }

  function buildPizzaMesh(glCtx) {
    const mb = new MeshBuilder();
    mb.addWedge(2.1, 1.65, 0.19, "#FFD045");
    mb.addBox(0, -0.09, -0.78, 1.66, 0.12, 0.28, "#D88F42");
    mb.addCylinder(0, 0.06, -0.82, 0.23, 0.23, 1.72, 16, "#E39B45", { rotZ: Math.PI / 2 });
    const peps = [[0, 0.12, 0.58], [-0.34, 0.12, -0.02], [0.34, 0.12, 0.02], [-0.44, 0.12, -0.48], [0.22, 0.12, -0.46]];
    for (const [px, py, pz] of peps) mb.addCylinder(px, py, pz, 0.21, 0.21, 0.06, 14, "#D63128");
    mb.addBox(-0.1, 0.14, 0.22, 0.14, 0.04, 0.18, "#3BA84D", 0, 0.5, 0);
    mb.addBox(0.14, 0.14, -0.22, 0.14, 0.04, 0.16, "#3BA84D", 0, -0.7, 0);
    return mb.upload(glCtx);
  }

  function buildPuddingMesh(glCtx) {
    const mb = new MeshBuilder();
    mb.addCylinder(0, -0.64, 0, 1.15, 0.9, 0.1, 24, "#FFFDF5");
    mb.addCylinder(0, -0.14, 0, 0.62, 0.86, 0.92, 24, "#FFE072");
    mb.addCylinder(0, 0.34, 0, 0.58, 0.66, 0.18, 24, "#7E3512");
    mb.addSphere(0, 0.42, 0, 0.58, 0.12, 0.58, 20, 8, "#8F3D15", 0, Math.PI * 0.5);
    for (let i = 0; i < 8; i += 1) {
      const a = (i / 8) * Math.PI * 2;
      const drop = 0.12 + (i % 3) * 0.11;
      mb.addSphere(Math.cos(a) * 0.66, 0.26 - drop * 0.5, Math.sin(a) * 0.66, 0.09, drop, 0.09, 10, 8, "#7E3512");
    }
    mb.addSphere(0, 0.58, 0, 0.25, 0.18, 0.25, 14, 10, "#FFFDF8");
    mb.addSphere(0, 0.78, 0, 0.15, 0.15, 0.15, 12, 10, "#E62238");
    return mb.upload(glCtx);
  }

  function buildBobaMesh(glCtx) {
    const mb = new MeshBuilder();
    mb.addCylinder(0, -0.1, 0, 0.66, 0.48, 1.42, 22, "#F3CFA2");
    for (let i = 0; i < 10; i += 1) {
      const a = (i / 10) * Math.PI * 2;
      mb.addSphere(Math.cos(a) * 0.44, -0.62 + (i % 2) * 0.14, Math.sin(a) * 0.44, 0.11, 0.11, 0.11, 10, 8, "#2F1912");
    }
    mb.addTorus(0, 0.61, 0, 0.67, 0.06, 22, 10, "#FFF9EE");
    mb.addSphere(0, 0.61, 0, 0.65, 0.42, 0.65, 20, 12, "#FFEFE0", 0, Math.PI * 0.5);
    mb.addCylinder(0.14, 1.08, 0, 0.1, 0.1, 1.1, 14, "#FF5E78", { rotZ: -0.22 });
    return mb.upload(glCtx);
  }

  function buildStarMesh(glCtx, hex) {
    const mb = new MeshBuilder();
    mb.addStar3D(0, 0, 0, 0.52, 0.23, 0.18, hex);
    return mb.upload(glCtx);
  }

  function buildBentoBaseMesh(glCtx) {
    const mb = new MeshBuilder();
    mb.addBox(0, -0.38, 0, 2.5, 1.05, 1.72, "#D93E22");
    mb.addBox(0, -0.88, 0, 2.58, 0.14, 1.8, "#F5B800");
    mb.addBox(0, 0.14, 0, 2.58, 0.12, 1.8, "#FFE066");
    mb.addBox(0, 0.12, 0, 2.26, 0.1, 1.48, "#FFF2B2");
    mb.addBox(0, -0.06, 0.92, 0.56, 0.44, 0.14, "#FFE066");
    mb.addStar3D(0, -0.06, 1.03, 0.2, 0.09, 0.06, "#FFF9D6");
    return mb.upload(glCtx);
  }

  function buildBentoLidMesh(glCtx) {
    const mb = new MeshBuilder();
    mb.addBox(0, 0.26, 0.88, 2.56, 0.52, 1.78, "#E84B2C");
    mb.addBox(0, 0.54, 0.88, 2.34, 0.16, 1.56, "#FFE066");
    mb.addTorus(0, 0.72, 0.88, 0.34, 0.14, 18, 12, "#FF7AA8");
    mb.addBox(0, 0.06, 1.78, 0.44, 0.16, 0.1, "#F5B800");
    return mb.upload(glCtx);
  }

  // ---- Helper to setup a WebGL Shader Pipeline ----
  function createRenderer(canvasEl) {
    if (!canvasEl) return null;
    const glCtx = canvasEl.getContext("webgl", {
      antialias: true,
      alpha: false,
      depth: true,
      powerPreference: "high-performance"
    }) || canvasEl.getContext("experimental-webgl", { antialias: true, alpha: false, depth: true });
    if (!glCtx) return null;

    const bgProg = createProgram(glCtx, BG_VS, BG_FS);
    const meshProg = createProgram(glCtx, MESH_VS, MESH_FS);
    if (!bgProg || !meshProg) return null;

    const quadBuf = glCtx.createBuffer();
    glCtx.bindBuffer(glCtx.ARRAY_BUFFER, quadBuf);
    glCtx.bufferData(glCtx.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), glCtx.STATIC_DRAW);

    return {
      gl: glCtx,
      bgProg,
      meshProg,
      quadBuf,
      bgLocs: {
        aPos: glCtx.getAttribLocation(bgProg, "aPos"),
        uTopCol: glCtx.getUniformLocation(bgProg, "uTopCol"),
        uMidCol: glCtx.getUniformLocation(bgProg, "uMidCol"),
        uBotCol: glCtx.getUniformLocation(bgProg, "uBotCol"),
        uGlowCol: glCtx.getUniformLocation(bgProg, "uGlowCol"),
        uTime: glCtx.getUniformLocation(bgProg, "uTime")
      },
      meshLocs: {
        aPos: glCtx.getAttribLocation(meshProg, "aPos"),
        aNormal: glCtx.getAttribLocation(meshProg, "aNormal"),
        aColor: glCtx.getAttribLocation(meshProg, "aColor"),
        uProj: glCtx.getUniformLocation(meshProg, "uProj"),
        uView: glCtx.getUniformLocation(meshProg, "uView"),
        uModel: glCtx.getUniformLocation(meshProg, "uModel"),
        uCamPos: glCtx.getUniformLocation(meshProg, "uCamPos"),
        uSkyAmbient: glCtx.getUniformLocation(meshProg, "uSkyAmbient"),
        uGroundAmbient: glCtx.getUniformLocation(meshProg, "uGroundAmbient"),
        uRimColor: glCtx.getUniformLocation(meshProg, "uRimColor"),
        uFogColor: glCtx.getUniformLocation(meshProg, "uFogColor"),
        uSpecStrength: glCtx.getUniformLocation(meshProg, "uSpecStrength"),
        uFogStart: glCtx.getUniformLocation(meshProg, "uFogStart"),
        uFogEnd: glCtx.getUniformLocation(meshProg, "uFogEnd")
      },
      projMat: mat4Create(),
      viewMat: mat4Create(),
      modelMat: mat4Create()
    };
  }

  function drawMeshWithRenderer(r, mesh, tx, ty, tz, rx, ry, rz, sx, sy, sz) {
    const glCtx = r.gl;
    mat4FromTransform(r.modelMat, tx, ty, tz, rx, ry, rz, sx, sy, sz);
    glCtx.uniformMatrix4fv(r.meshLocs.uModel, false, r.modelMat);

    glCtx.bindBuffer(glCtx.ARRAY_BUFFER, mesh.posBuf);
    glCtx.vertexAttribPointer(r.meshLocs.aPos, 3, glCtx.FLOAT, false, 0, 0);
    glCtx.enableVertexAttribArray(r.meshLocs.aPos);

    glCtx.bindBuffer(glCtx.ARRAY_BUFFER, mesh.normBuf);
    glCtx.vertexAttribPointer(r.meshLocs.aNormal, 3, glCtx.FLOAT, false, 0, 0);
    glCtx.enableVertexAttribArray(r.meshLocs.aNormal);

    glCtx.bindBuffer(glCtx.ARRAY_BUFFER, mesh.colBuf);
    glCtx.vertexAttribPointer(r.meshLocs.aColor, 3, glCtx.FLOAT, false, 0, 0);
    glCtx.enableVertexAttribArray(r.meshLocs.aColor);

    glCtx.bindBuffer(glCtx.ELEMENT_ARRAY_BUFFER, mesh.idxBuf);
    glCtx.drawElements(glCtx.TRIANGLES, mesh.count, glCtx.UNSIGNED_SHORT, 0);
  }

  // =========================================================================
  // 1. MAIN FULL-SCREEN 3D FOOD WORLD (#world-3d)
  // =========================================================================
  const worldCanvas = document.getElementById("world-3d");
  const worldR = createRenderer(worldCanvas);

  const worldState = {
    theme: "light",
    paused: false,
    sceneMode: "opening",
    width: window.innerWidth,
    height: window.innerHeight,
    time: 0,
    lastFrame: 0,
    warpEndTime: 0,
    pointerX: 0,
    pointerY: 0,
    targetPointerX: 0,
    targetPointerY: 0,
    celebratePulse: 0,
    chestOpenProgress: 0,
    chestOpening: false,
    chestCallback: null,
    foods: [],
    burstStars: [],
    heroConfig: null,
    heroMesh: null,
    heroFlip: 0
  };

  let worldMeshes = null;

  function initWorldMeshes() {
    if (!worldR) return;
    const glCtx = worldR.gl;
    worldMeshes = {
      donutPink: buildDonutMesh(glCtx, "#FF6BA5", ["#FFE054", "#4CC9FF", "#5CE08D", "#FFFFFF"]),
      donutChoco: buildDonutMesh(glCtx, "#6B3820", ["#FFE054", "#FF85B3", "#FFFFFF", "#FF9A3C"]),
      burger: buildBurgerMesh(glCtx),
      iceCream: buildIceCreamMesh(glCtx),
      cupcake: buildCupcakeMesh(glCtx),
      pizza: buildPizzaMesh(glCtx),
      pudding: buildPuddingMesh(glCtx),
      boba: buildBobaMesh(glCtx),
      starGold: buildStarMesh(glCtx, "#FFD94A"),
      starPink: buildStarMesh(glCtx, "#FF6FA8"),
      bentoBase: buildBentoBaseMesh(glCtx),
      bentoLid: buildBentoLidMesh(glCtx)
    };

    const specs = [
      { kind: "donutPink", x: -7.4, y: 3.1, z: -3.2, s: 1.25, rx: 0.55, ry: 0.2, rz: 0.15, vx: 0.42, vy: 0.65, phase: 0.2 },
      { kind: "burger", x: 7.5, y: 2.9, z: -3.6, s: 1.18, rx: 0.24, ry: -0.4, rz: -0.1, vx: 0.25, vy: 0.58, phase: 1.4 },
      { kind: "iceCream", x: -7.8, y: -2.6, z: -2.4, s: 1.18, rx: 0.18, ry: 0.3, rz: 0.22, vx: 0.2, vy: 0.72, phase: 2.3 },
      { kind: "pizza", x: 7.8, y: -2.4, z: -2.8, s: 1.18, rx: 0.52, ry: -0.5, rz: -0.25, vx: 0.3, vy: 0.62, phase: 3.1 },
      { kind: "cupcake", x: -4.6, y: 4.5, z: -6.8, s: 1.12, rx: 0.22, ry: 0.4, rz: 0.1, vx: 0.18, vy: 0.54, phase: 4.2 },
      { kind: "pudding", x: 4.9, y: 4.4, z: -7.2, s: 1.16, rx: 0.28, ry: -0.2, rz: -0.08, vx: 0.16, vy: 0.5, phase: 5.0 },
      { kind: "boba", x: -5.2, y: -4.2, z: -6.2, s: 1.12, rx: 0.14, ry: 0.2, rz: -0.18, vx: 0.14, vy: 0.64, phase: 0.9 },
      { kind: "donutChoco", x: 5.4, y: -4.0, z: -6.6, s: 1.15, rx: 0.62, ry: 0.5, rz: 0.12, vx: 0.38, vy: 0.7, phase: 1.9 },
      { kind: "burger", x: -11.4, y: 0.4, z: -9.5, s: 1.35, rx: 0.22, ry: 0.8, rz: 0.1, vx: 0.2, vy: 0.44, phase: 2.8 },
      { kind: "cupcake", x: 11.6, y: 0.2, z: -9.8, s: 1.35, rx: 0.2, ry: -0.7, rz: -0.1, vx: 0.18, vy: 0.48, phase: 3.7 },
      { kind: "pizza", x: -1.8, y: 5.8, z: -12.4, s: 1.28, rx: 0.45, ry: 0.3, rz: 0.2, vx: 0.26, vy: 0.5, phase: 4.5 },
      { kind: "iceCream", x: 2.2, y: -5.4, z: -11.6, s: 1.24, rx: 0.18, ry: -0.3, rz: 0.2, vx: 0.18, vy: 0.56, phase: 5.4 },
      { kind: "donutPink", x: -13.0, y: 5.6, z: -15.0, s: 1.45, rx: 0.6, ry: 0.1, rz: 0.2, vx: 0.32, vy: 0.5, phase: 0.5 },
      { kind: "pudding", x: 13.4, y: -5.2, z: -15.5, s: 1.45, rx: 0.3, ry: 0.4, rz: -0.1, vx: 0.16, vy: 0.45, phase: 2.1 },
      { kind: "boba", x: 0.4, y: 6.4, z: -17.5, s: 1.5, rx: 0.18, ry: 0.9, rz: 0.14, vx: 0.15, vy: 0.48, phase: 3.4 },
      { kind: "starGold", x: -3.2, y: 2.4, z: -5.5, s: 0.58, rx: 0.1, ry: 0.4, rz: 0.2, vx: 0.5, vy: 1.1, phase: 1.1 },
      { kind: "starPink", x: 3.4, y: -2.2, z: -5.2, s: 0.54, rx: 0.2, ry: 0.1, rz: -0.2, vx: 0.45, vy: 1.0, phase: 2.6 },
      { kind: "starGold", x: 9.8, y: 4.8, z: -11.0, s: 0.72, rx: 0.1, ry: 0.3, rz: 0.1, vx: 0.4, vy: 0.9, phase: 4.8 }
    ];
    worldState.foods = specs.map((item) => ({ ...item, baseZ: item.z, spinBoost: 0 }));
  }

  function spawnWorldBurst(ox, oy, oz, count = 20) {
    const kinds = ["starGold", "starPink", "donutPink", "cupcake"];
    for (let i = 0; i < count; i += 1) {
      const theta = Math.random() * Math.PI * 2;
      const speed = 2.4 + Math.random() * 4.6;
      worldState.burstStars.push({
        kind: i < count * 0.72 ? (i % 2 === 0 ? "starGold" : "starPink") : kinds[i % kinds.length],
        x: ox, y: oy, z: oz,
        vx: Math.cos(theta) * speed,
        vy: 3.2 + Math.random() * 4.5,
        vz: Math.sin(theta) * speed * 0.6,
        rx: Math.random() * 6,
        ry: Math.random() * 6,
        scale: i < count * 0.72 ? (0.42 + Math.random() * 0.26) : 0.34,
        life: 1.0
      });
    }
  }

  function resizeWorld() {
    if (!worldCanvas || !worldR) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    worldState.width = window.innerWidth;
    worldState.height = window.innerHeight;
    worldCanvas.width = Math.max(1, Math.round(worldState.width * dpr));
    worldCanvas.height = Math.max(1, Math.round(worldState.height * dpr));
    worldR.gl.viewport(0, 0, worldCanvas.width, worldCanvas.height);
  }

  function renderWorldFrame(dt) {
    if (!worldR || !worldMeshes) return;
    const glCtx = worldR.gl;
    const now = performance.now();
    const isWarping = now < worldState.warpEndTime;
    const isDark = worldState.theme === "dark";

    if (!worldState.paused) {
      worldState.time += dt * (isWarping ? 2.6 : 1.0);
      worldState.pointerX += (worldState.targetPointerX - worldState.pointerX) * Math.min(1, dt * 5.5);
      worldState.pointerY += (worldState.targetPointerY - worldState.pointerY) * Math.min(1, dt * 5.5);
      if (worldState.celebratePulse > 0) worldState.celebratePulse = Math.max(0, worldState.celebratePulse - dt * 1.4);
      if (worldState.heroFlip > 0) worldState.heroFlip = Math.max(0, worldState.heroFlip - dt * 1.6);
    }

    glCtx.clear(glCtx.COLOR_BUFFER_BIT | glCtx.DEPTH_BUFFER_BIT);

    // 1. Studio sky pass
    glCtx.disable(glCtx.DEPTH_TEST);
    glCtx.disable(glCtx.CULL_FACE);
    glCtx.useProgram(worldR.bgProg);
    glCtx.bindBuffer(glCtx.ARRAY_BUFFER, worldR.quadBuf);
    glCtx.vertexAttribPointer(worldR.bgLocs.aPos, 2, glCtx.FLOAT, false, 0, 0);
    glCtx.enableVertexAttribArray(worldR.bgLocs.aPos);
    if (isDark) {
      glCtx.uniform3f(worldR.bgLocs.uTopCol, 0.10, 0.08, 0.22);
      glCtx.uniform3f(worldR.bgLocs.uMidCol, 0.19, 0.13, 0.32);
      glCtx.uniform3f(worldR.bgLocs.uBotCol, 0.13, 0.09, 0.24);
      glCtx.uniform3f(worldR.bgLocs.uGlowCol, 0.96, 0.58, 0.26);
    } else {
      glCtx.uniform3f(worldR.bgLocs.uTopCol, 0.72, 0.90, 1.0);
      glCtx.uniform3f(worldR.bgLocs.uMidCol, 1.0, 0.95, 0.85);
      glCtx.uniform3f(worldR.bgLocs.uBotCol, 1.0, 0.85, 0.72);
      glCtx.uniform3f(worldR.bgLocs.uGlowCol, 1.0, 0.98, 0.86);
    }
    glCtx.uniform1f(worldR.bgLocs.uTime, worldState.time);
    glCtx.drawArrays(glCtx.TRIANGLE_STRIP, 0, 4);

    // 2. 3D Food World pass
    glCtx.enable(glCtx.DEPTH_TEST);
    glCtx.depthFunc(glCtx.LEQUAL);
    glCtx.enable(glCtx.CULL_FACE);
    glCtx.cullFace(glCtx.BACK);
    glCtx.useProgram(worldR.meshProg);

    const aspect = worldState.width / Math.max(1, worldState.height);
    const fov = aspect < 0.8 ? 1.02 : 0.82;
    mat4Perspective(worldR.projMat, fov, aspect, 0.4, 90.0);

    const warpZoom = isWarping ? Math.sin(((worldState.warpEndTime - now) / 900) * Math.PI) * 2.4 : 0;
    const camX = worldState.pointerX * 1.65 + Math.sin(worldState.time * 0.32) * 0.45;
    const camY = -worldState.pointerY * 1.15 + Math.cos(worldState.time * 0.28) * 0.28;
    const camZ = 10.6 - warpZoom;
    mat4LookAt(worldR.viewMat, [camX, camY, camZ], [0, 0, -2.5], [0, 1, 0]);

    glCtx.uniformMatrix4fv(worldR.meshLocs.uProj, false, worldR.projMat);
    glCtx.uniformMatrix4fv(worldR.meshLocs.uView, false, worldR.viewMat);
    glCtx.uniform3f(worldR.meshLocs.uCamPos, camX, camY, camZ);
    glCtx.uniform1f(worldR.meshLocs.uFogStart, 20.0);
    glCtx.uniform1f(worldR.meshLocs.uFogEnd, 52.0);

    if (isDark) {
      glCtx.uniform3f(worldR.meshLocs.uSkyAmbient, 0.88, 0.78, 1.0);
      glCtx.uniform3f(worldR.meshLocs.uGroundAmbient, 0.48, 0.32, 0.56);
      glCtx.uniform3f(worldR.meshLocs.uRimColor, 1.0, 0.78, 0.42);
      glCtx.uniform3f(worldR.meshLocs.uFogColor, 0.16, 0.11, 0.28);
      glCtx.uniform1f(worldR.meshLocs.uSpecStrength, 0.56);
    } else {
      glCtx.uniform3f(worldR.meshLocs.uSkyAmbient, 1.0, 0.99, 0.96);
      glCtx.uniform3f(worldR.meshLocs.uGroundAmbient, 0.95, 0.82, 0.70);
      glCtx.uniform3f(worldR.meshLocs.uRimColor, 1.0, 0.96, 0.84);
      glCtx.uniform3f(worldR.meshLocs.uFogColor, 1.0, 0.92, 0.82);
      glCtx.uniform1f(worldR.meshLocs.uSpecStrength, 0.48);
    }

    const spreadX = aspect < 0.85 ? 0.62 : 1.0;
    for (const f of worldState.foods) {
      if (!worldState.paused && f.spinBoost > 0) f.spinBoost = Math.max(0, f.spinBoost - dt * 2.2);
      const bobY = Math.sin(worldState.time * 1.15 + f.phase) * 0.48;
      const bounceY = Math.sin(worldState.celebratePulse * Math.PI) * 0.65;
      const driftZ = isWarping ? ((worldState.time * 9 + f.phase * 4) % 24) - 18 : f.baseZ;
      const rx = f.rx + Math.sin(worldState.time * f.vx + f.phase) * 0.28;
      const ry = f.ry + worldState.time * f.vy + f.spinBoost * 4.5;
      const rz = f.rz + Math.cos(worldState.time * 0.45 + f.phase) * 0.12;
      const popScale = f.s * (1 + worldState.celebratePulse * 0.16);
      const mesh = worldMeshes[f.kind];
      if (mesh) drawMeshWithRenderer(worldR, mesh, f.x * spreadX, f.y + bobY + bounceY, driftZ, rx, ry, rz, popScale, popScale, popScale);
    }

    // Player's Custom 3D Companion Character floating right alongside them!
    if (worldState.heroMesh && worldState.sceneMode !== "opening" && worldState.sceneMode !== "character") {
      const hx = aspect < 0.85 ? -2.4 : -5.4;
      const jump = Math.sin(worldState.heroFlip * Math.PI) * 1.45;
      const hy = -0.25 + Math.sin(worldState.time * 2.0) * 0.28 + jump;
      const hz = 1.6;
      const hRotY = 0.42 + Math.sin(worldState.time * 0.9) * 0.26 + worldState.heroFlip * Math.PI * 2;
      const hScale = aspect < 0.85 ? 0.72 : 1.05;
      drawMeshWithRenderer(worldR, worldState.heroMesh, hx, hy, hz, 0.08, hRotY, 0, hScale, hScale, hScale);
    }

    // Stage 5: Real 3D Articulated Golden Bento Treasure Box
    if (worldState.sceneMode === "chest") {
      if (worldState.chestOpening && !worldState.paused) {
        worldState.chestOpenProgress = Math.min(1, worldState.chestOpenProgress + dt * 1.45);
        if (worldState.chestOpenProgress >= 1 && worldState.chestCallback) {
          const cb = worldState.chestCallback;
          worldState.chestCallback = null;
          cb();
        }
      }
      const boxY = 1.65 + Math.sin(worldState.time * 2.1) * 0.16;
      const boxZ = 2.2;
      const boxRotY = Math.sin(worldState.time * 0.85) * 0.28;
      const boxScale = aspect < 0.85 ? 0.86 : 1.08;

      drawMeshWithRenderer(worldR, worldMeshes.bentoBase, 0, boxY, boxZ, 0.24, boxRotY, 0, boxScale, boxScale, boxScale);

      const lidOpenAngle = -worldState.chestOpenProgress * 1.95;
      const cY = Math.cos(boxRotY), sY = Math.sin(boxRotY);
      const hingeLocalY = 0.16 * boxScale;
      const hingeLocalZ = -0.88 * boxScale;
      drawMeshWithRenderer(
        worldR,
        worldMeshes.bentoLid,
        hingeLocalZ * sY,
        boxY + hingeLocalY,
        boxZ + hingeLocalZ * cY,
        0.24 + lidOpenAngle,
        boxRotY,
        0,
        boxScale,
        boxScale,
        boxScale
      );
    }

    // 3D Burst Stars & Mini Foods
    for (let i = worldState.burstStars.length - 1; i >= 0; i -= 1) {
      const p = worldState.burstStars[i];
      if (!worldState.paused) {
        p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
        p.vy -= 7.8 * dt;
        p.rx += 3.8 * dt; p.ry += 4.6 * dt;
        p.life -= dt * 0.62;
      }
      if (p.life <= 0.02) { worldState.burstStars.splice(i, 1); continue; }
      const sc = p.scale * Math.min(1, p.life * 1.8);
      const mesh = worldMeshes[p.kind];
      if (mesh) drawMeshWithRenderer(worldR, mesh, p.x, p.y, p.z, p.rx, p.ry, 0, sc, sc, sc);
    }
  }

  // =========================================================================
  // 2. INTERACTIVE 3D CHARACTER STUDIO (#char-3d-canvas)
  // =========================================================================
  let studioCanvas = null;
  let studioR = null;
  const studioState = {
    theme: "light",
    paused: false,
    time: 0,
    rotY: 0.22,
    rotX: 0.06,
    dragging: false,
    lastX: 0,
    lastY: 0,
    popPulse: 0,
    jumpPulse: 0,
    charMesh: null,
    pedestalMesh: null,
    starGold: null,
    starPink: null,
    sparkles: []
  };

  function spawnStudioSparkles(count = 14) {
    for (let i = 0; i < count; i += 1) {
      const a = (i / count) * Math.PI * 2 + Math.random() * 0.3;
      const spd = 1.6 + Math.random() * 2.4;
      studioState.sparkles.push({
        gold: i % 2 === 0,
        x: 0, y: 0.2, z: 0.2,
        vx: Math.cos(a) * spd,
        vy: 1.5 + Math.random() * 2.5,
        vz: Math.sin(a) * spd,
        r: Math.random() * 6,
        life: 1.0
      });
    }
  }

  function resizeStudio() {
    if (!studioCanvas || !studioR) return;
    const rect = studioCanvas.getBoundingClientRect();
    const w = Math.max(240, Math.round(rect.width || 340));
    const h = Math.max(240, Math.round(rect.height || 340));
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const pw = Math.round(w * dpr);
    const ph = Math.round(h * dpr);
    if (studioCanvas.width !== pw || studioCanvas.height !== ph) {
      studioCanvas.width = pw;
      studioCanvas.height = ph;
    }
    studioR.gl.viewport(0, 0, studioCanvas.width, studioCanvas.height);
  }

  function renderStudioFrame(dt) {
    if (!studioR || !studioCanvas || studioCanvas.offsetParent === null) return;
    resizeStudio();
    const glCtx = studioR.gl;
    const isDark = studioState.theme === "dark";

    if (!studioState.paused) {
      studioState.time += dt;
      if (!studioState.dragging) studioState.rotY += dt * 0.52;
      if (studioState.popPulse > 0) studioState.popPulse = Math.max(0, studioState.popPulse - dt * 2.8);
      if (studioState.jumpPulse > 0) studioState.jumpPulse = Math.max(0, studioState.jumpPulse - dt * 1.45);
    }

    glCtx.clear(glCtx.COLOR_BUFFER_BIT | glCtx.DEPTH_BUFFER_BIT);

    // 1. Studio Spotlight Gradient Backdrop
    glCtx.disable(glCtx.DEPTH_TEST);
    glCtx.disable(glCtx.CULL_FACE);
    glCtx.useProgram(studioR.bgProg);
    glCtx.bindBuffer(glCtx.ARRAY_BUFFER, studioR.quadBuf);
    glCtx.vertexAttribPointer(studioR.bgLocs.aPos, 2, glCtx.FLOAT, false, 0, 0);
    glCtx.enableVertexAttribArray(studioR.bgLocs.aPos);
    if (isDark) {
      glCtx.uniform3f(studioR.bgLocs.uTopCol, 0.14, 0.16, 0.34);
      glCtx.uniform3f(studioR.bgLocs.uMidCol, 0.22, 0.18, 0.42);
      glCtx.uniform3f(studioR.bgLocs.uBotCol, 0.11, 0.12, 0.26);
      glCtx.uniform3f(studioR.bgLocs.uGlowCol, 1.0, 0.72, 0.36);
    } else {
      glCtx.uniform3f(studioR.bgLocs.uTopCol, 0.76, 0.92, 1.0);
      glCtx.uniform3f(studioR.bgLocs.uMidCol, 1.0, 0.95, 0.84);
      glCtx.uniform3f(studioR.bgLocs.uBotCol, 1.0, 0.86, 0.74);
      glCtx.uniform3f(studioR.bgLocs.uGlowCol, 1.0, 0.99, 0.90);
    }
    glCtx.uniform1f(studioR.bgLocs.uTime, studioState.time);
    glCtx.drawArrays(glCtx.TRIANGLE_STRIP, 0, 4);

    // 2. 3D Character + Cake Pedestal
    glCtx.enable(glCtx.DEPTH_TEST);
    glCtx.depthFunc(glCtx.LEQUAL);
    glCtx.enable(glCtx.CULL_FACE);
    glCtx.cullFace(glCtx.BACK);
    glCtx.useProgram(studioR.meshProg);

    const aspect = studioCanvas.width / Math.max(1, studioCanvas.height);
    mat4Perspective(studioR.projMat, 0.72, aspect, 0.3, 40.0);
    mat4LookAt(studioR.viewMat, [0, 0.58, 5.85], [0, 0.12, 0], [0, 1, 0]);

    glCtx.uniformMatrix4fv(studioR.meshLocs.uProj, false, studioR.projMat);
    glCtx.uniformMatrix4fv(studioR.meshLocs.uView, false, studioR.viewMat);
    glCtx.uniform3f(studioR.meshLocs.uCamPos, 0, 0.58, 5.85);
    glCtx.uniform1f(studioR.meshLocs.uFogStart, 18.0);
    glCtx.uniform1f(studioR.meshLocs.uFogEnd, 36.0);

    if (isDark) {
      glCtx.uniform3f(studioR.meshLocs.uSkyAmbient, 0.94, 0.88, 1.0);
      glCtx.uniform3f(studioR.meshLocs.uGroundAmbient, 0.52, 0.40, 0.64);
      glCtx.uniform3f(studioR.meshLocs.uRimColor, 1.0, 0.82, 0.45);
      glCtx.uniform3f(studioR.meshLocs.uFogColor, 0.16, 0.16, 0.34);
      glCtx.uniform1f(studioR.meshLocs.uSpecStrength, 0.58);
    } else {
      glCtx.uniform3f(studioR.meshLocs.uSkyAmbient, 1.0, 0.99, 0.97);
      glCtx.uniform3f(studioR.meshLocs.uGroundAmbient, 0.96, 0.84, 0.72);
      glCtx.uniform3f(studioR.meshLocs.uRimColor, 1.0, 0.97, 0.88);
      glCtx.uniform3f(studioR.meshLocs.uFogColor, 1.0, 0.94, 0.84);
      glCtx.uniform1f(studioR.meshLocs.uSpecStrength, 0.52);
    }

    if (studioState.pedestalMesh) {
      drawMeshWithRenderer(studioR, studioState.pedestalMesh, 0, 0, 0, 0, studioState.rotY * 0.5, 0, 1, 1, 1);
    }

    if (studioState.charMesh) {
      const bob = Math.sin(studioState.time * 2.6) * 0.08;
      const jumpY = Math.sin(studioState.jumpPulse * Math.PI) * 0.95;
      const spinExtra = studioState.jumpPulse * Math.PI * 2;
      const pop = 1 + Math.sin(studioState.popPulse * Math.PI) * 0.16;
      drawMeshWithRenderer(
        studioR,
        studioState.charMesh,
        0,
        bob + jumpY,
        0,
        studioState.rotX,
        studioState.rotY + spinExtra,
        0,
        pop,
        pop,
        pop
      );
    }

    for (let i = studioState.sparkles.length - 1; i >= 0; i -= 1) {
      const s = studioState.sparkles[i];
      if (!studioState.paused) {
        s.x += s.vx * dt; s.y += s.vy * dt; s.z += s.vz * dt;
        s.vy -= 5.8 * dt;
        s.r += 5.0 * dt;
        s.life -= dt * 1.05;
      }
      if (s.life <= 0.02) { studioState.sparkles.splice(i, 1); continue; }
      const sc = 0.28 * Math.min(1, s.life * 2);
      const m = s.gold ? studioState.starGold : studioState.starPink;
      if (m) drawMeshWithRenderer(studioR, m, s.x, s.y, s.z, s.r, s.r * 1.2, 0, sc, sc, sc);
    }
  }

  // ---- Shared Animation Loop ----
  function tick(now) {
    if (!worldState.lastFrame) worldState.lastFrame = now;
    const dt = Math.min(0.05, Math.max(0.001, (now - worldState.lastFrame) / 1000));
    worldState.lastFrame = now;
    renderWorldFrame(dt);
    renderStudioFrame(dt);
    requestAnimationFrame(tick);
  }

  // Interactive parallax + tap burst on main 3D food world
  window.addEventListener("pointermove", (event) => {
    if (worldState.paused) return;
    worldState.targetPointerX = ((event.clientX / Math.max(1, worldState.width)) - 0.5) * 2;
    worldState.targetPointerY = ((event.clientY / Math.max(1, worldState.height)) - 0.5) * 2;
  }, { passive: true });

  window.addEventListener("pointerdown", (event) => {
    if (worldState.paused) return;
    if (event.target && event.target.closest && event.target.closest("button, input, textarea, select, a, #char-3d-canvas")) return;
    const nx = ((event.clientX / Math.max(1, worldState.width)) - 0.5) * 9;
    const ny = (0.5 - (event.clientY / Math.max(1, worldState.height))) * 6;
    spawnWorldBurst(nx, ny, 0.5, 10);
  }, { passive: true });

  window.addEventListener("resize", () => {
    resizeWorld();
    resizeStudio();
  });

  // ---- Public APIs ----
  window.World3D = {
    isWebGL: Boolean(worldR),
    init() {
      resizeWorld();
    },
    setTheme(theme) {
      const t = theme === "dark" ? "dark" : "light";
      worldState.theme = t;
      studioState.theme = t;
    },
    setPaused(paused) {
      const p = Boolean(paused);
      worldState.paused = p;
      studioState.paused = p;
    },
    setMotionPaused(paused) {
      const p = Boolean(paused);
      worldState.paused = p;
      studioState.paused = p;
    },
    setCharacter(charConfig) {
      worldState.heroConfig = charConfig;
      if (!worldR) return;
      if (worldState.heroMesh) deleteMesh(worldR.gl, worldState.heroMesh);
      worldState.heroMesh = buildCustomCharacterMesh(worldR.gl, charConfig);
    },
    setSceneMode(mode) {
      worldState.sceneMode = mode || "cruise";
      if (mode === "celebrate") {
        worldState.celebratePulse = 1.0;
        worldState.heroFlip = 1.0;
        spawnWorldBurst(0, -1.5, 1.5, 22);
      }
    },
    triggerWarp(durationMs = 850) {
      if (worldState.paused) return;
      worldState.warpEndTime = performance.now() + durationMs;
      worldState.foods.forEach((f) => { f.spinBoost = 1.0; });
    },
    celebrateQuizAnswer() {
      if (worldState.paused) return;
      worldState.celebratePulse = 1.0;
      worldState.heroFlip = 1.0;
      worldState.foods.forEach((f) => { f.spinBoost = 1.3; });
      spawnWorldBurst(0, -1.2, 2.0, 20);
    },
    launchFireworks(waves = 2) {
      if (worldState.paused) return;
      worldState.celebratePulse = 1.0;
      worldState.heroFlip = 1.0;
      for (let i = 0; i < Math.max(1, waves); i += 1) {
        const ox = (i % 2 === 0 ? -2.2 : 2.2) * (i === 0 ? 0 : 1);
        spawnWorldBurst(ox, -0.8, 2.2, 18);
      }
    },
    stopStarGame() {},
    openTreasureChest(onDone) {
      worldState.chestOpening = true;
      worldState.chestCallback = typeof onDone === "function" ? onDone : null;
      worldState.heroFlip = 1.0;
      spawnWorldBurst(0, 1.9, 2.4, 28);
      if (worldState.paused) {
        worldState.chestOpenProgress = 1;
        if (worldState.chestCallback) {
          const cb = worldState.chestCallback;
          worldState.chestCallback = null;
          cb();
        }
      }
    },
    resetTreasureChest() {
      worldState.chestOpening = false;
      worldState.chestOpenProgress = 0;
      worldState.chestCallback = null;
    }
  };

  window.CharacterStudio3D = {
    init(canvasEl, initialConfig) {
      studioCanvas = canvasEl;
      studioR = createRenderer(studioCanvas);
      if (!studioR) return false;

      studioState.pedestalMesh = buildPedestalMesh(studioR.gl);
      studioState.starGold = buildStarMesh(studioR.gl, "#FFD94A");
      studioState.starPink = buildStarMesh(studioR.gl, "#FF6FA8");
      this.setConfig(initialConfig, false);

      // Interactive 360-degree drag rotation on the character canvas!
      studioCanvas.addEventListener("pointerdown", (e) => {
        studioState.dragging = true;
        studioState.lastX = e.clientX;
        studioState.lastY = e.clientY;
        if (studioCanvas.setPointerCapture) studioCanvas.setPointerCapture(e.pointerId);
      });
      studioCanvas.addEventListener("pointermove", (e) => {
        if (!studioState.dragging) return;
        const dx = e.clientX - studioState.lastX;
        const dy = e.clientY - studioState.lastY;
        studioState.lastX = e.clientX;
        studioState.lastY = e.clientY;
        studioState.rotY += dx * 0.014;
        studioState.rotX = Math.max(-0.45, Math.min(0.45, studioState.rotX + dy * 0.008));
      });
      const endDrag = () => { studioState.dragging = false; };
      studioCanvas.addEventListener("pointerup", endDrag);
      studioCanvas.addEventListener("pointercancel", endDrag);

      resizeStudio();
      return true;
    },
    setConfig(cfg, withPop = true) {
      if (!studioR) return;
      if (studioState.charMesh) deleteMesh(studioR.gl, studioState.charMesh);
      studioState.charMesh = buildCustomCharacterMesh(studioR.gl, cfg);
      if (withPop && !studioState.paused) {
        studioState.popPulse = 1.0;
        spawnStudioSparkles(12);
      }
    },
    triggerPose() {
      if (studioState.paused) return;
      studioState.jumpPulse = 1.0;
      spawnStudioSparkles(18);
    },
    resetAngle() {
      studioState.rotY = 0.22;
      studioState.rotX = 0.06;
    }
  };

  if (worldR) {
    initWorldMeshes();
    resizeWorld();
    requestAnimationFrame(tick);
  }
})();
