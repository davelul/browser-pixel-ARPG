/** What draws the picture: the processor alone, a chip built into the processor, or something the player can do nothing about. */
export type Chip = { name: string; kind: 'none' | 'inner' | 'other' };

/** Names look like "ANGLE (AMD, AMD Radeon(TM) Graphics (0x1638) Direct3D11 vs_5_0 ps_5_0, D3D11)". */
export function readChip(raw: string): Chip {
  const name = (/^ANGLE \([^,]*, (?:ANGLE Metal Renderer: )?(.+?)(?: \(0x\w+\)| Direct3D| OpenGL|, |\)$)/.exec(raw)?.[1] ?? raw)
    .replace(/\((?:TM|R)\)/g, '')
    .replace(/^(\w+) \1\b/, '$1')
    .replace(/, or similar$/, '')
    .trim();
  if (/swiftshader|llvmpipe|softpipe|software|basic render/i.test(raw)) return { name, kind: 'none' };
  const inner =
    /intel/i.test(name) && !/\barc [ab]\d{3}/i.test(name)
      ? true
      : /radeon|\bamd\b/i.test(name) &&
        !/\b(rx|pro|hd|vii|r[579] (2|3|fury|nano)\w*|w[5-9]\d{3})\b/i.test(name) &&
        /graphics|vega|\d{3}m\b/i.test(name);
  return { name, kind: inner ? 'inner' : 'other' };
}
export function chipOf(gl: WebGLRenderingContext | WebGL2RenderingContext): Chip {
  const x = gl.getExtension('WEBGL_debug_renderer_info'),
    raw = (x && gl.getParameter(x.UNMASKED_RENDERER_WEBGL)) || gl.getParameter(gl.RENDERER);
  return readChip(String(raw ?? ''));
}
