// Can this browser run WebGL (3D graphics)? Checked BEFORE the big 3D engine is downloaded,
// so a computer that cannot run 3D gets a helpful message quickly instead of an error.

export type WebGLSupport = { ok: true; version: 1 | 2 } | { ok: false; reason: string };

const NO_WEBGL_REASON =
  'This browser could not create a WebGL graphics context. Graphics acceleration may be turned off, or the graphics driver may be blocked.';

export function checkWebGLSupport(doc: Document = document): WebGLSupport {
  try {
    const canvas = doc.createElement('canvas');
    const gl2 = canvas.getContext('webgl2');
    if (gl2) {
      gl2.getExtension('WEBGL_lose_context')?.loseContext(); // free the test context straight away
      return { ok: true, version: 2 };
    }
    const gl1 = canvas.getContext('webgl');
    if (gl1) {
      gl1.getExtension('WEBGL_lose_context')?.loseContext();
      return { ok: true, version: 1 };
    }
    return { ok: false, reason: NO_WEBGL_REASON };
  } catch (error) {
    const detail = error instanceof Error ? ` (${error.message})` : '';
    return { ok: false, reason: `${NO_WEBGL_REASON}${detail}` };
  }
}
