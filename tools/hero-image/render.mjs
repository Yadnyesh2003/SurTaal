// Renders the landing page picture: node tools/hero-image/render.mjs out.png [width] [height] [samples]
import { readFileSync, writeFileSync } from 'node:fs';
import { chromium } from '@playwright/test';

const [out = 'hero.png', width = '600', height = '400', samples = '32'] = process.argv.slice(2);
const scene = readFileSync(new URL('./scene.glsl', import.meta.url), 'utf8');
const browser = await chromium.launch({ channel: 'chromium', args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const page = await browser.newPage();
page.on('console', (m) => console.log(m.text()));
const png = await page.evaluate(async ({ scene, w, h, n }) => {
  const canvas = Object.assign(document.createElement('canvas'), { width: w, height: h });
  const gl = canvas.getContext('webgl2', { preserveDrawingBuffer: true, powerPreference: 'high-performance' });
  gl.getExtension('EXT_color_buffer_float');
  const info = gl.getExtension('WEBGL_debug_renderer_info');
  console.log(gl.getParameter(info.UNMASKED_RENDERER_WEBGL));
  const program = (fragment) => {
    const p = gl.createProgram();
    const vertex = '#version 300 es\nvoid main(){vec2 v=vec2(gl_VertexID%2,gl_VertexID/2)*4.-1.;gl_Position=vec4(v,0,1);}';
    for (const [type, text] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]]) {
      const s = gl.createShader(type);
      gl.shaderSource(s, text);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
      gl.attachShader(p, s);
    }
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    return p;
  };
  const target = () => {
    const t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA32F, w, h);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    const f = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, f);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
    return { t, f };
  };
  const path = program(scene);
  const show = program(`#version 300 es
    precision highp float; uniform sampler2D uSum; out vec4 o;
    void main(){ vec4 s=texelFetch(uSum,ivec2(gl_FragCoord.xy),0); vec3 c=s.rgb/s.a*1.05;
      c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14); o=vec4(pow(clamp(c,0.,1.),vec3(1./2.2)),1); }`);
  let [a, b] = [target(), target()];
  gl.viewport(0, 0, w, h);
  gl.enable(gl.SCISSOR_TEST);
  const tile = 160; // small tiles, so that the graphics driver never times out
  const started = performance.now();
  const pixel = new Float32Array(4);
  for (let i = 0; i < n; i++) {
    gl.useProgram(path);
    gl.uniform2f(gl.getUniformLocation(path, 'uRes'), w, h);
    gl.uniform1i(gl.getUniformLocation(path, 'uFrame'), i);
    gl.bindTexture(gl.TEXTURE_2D, a.t);
    gl.bindFramebuffer(gl.FRAMEBUFFER, b.f);
    for (let y = 0; y < h; y += tile)
      for (let x = 0; x < w; x += tile) {
        gl.scissor(x, y, tile, tile);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
        gl.flush();
      }
    gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.FLOAT, pixel); // wait for the card
    [a, b] = [b, a];
  }
  console.log(`${n} samples in ${Math.round(performance.now() - started)} ms`);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  gl.scissor(0, 0, w, h);
  gl.useProgram(show);
  gl.bindTexture(gl.TEXTURE_2D, a.t);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
  return canvas.toDataURL('image/png').split(',')[1];
}, { scene, w: +width, h: +height, n: +samples });
writeFileSync(out, Buffer.from(png, 'base64'));
await browser.close();
