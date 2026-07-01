// Preview-only effects (curvature, aberration, flicker). Done in CSS so they
// stay out of snapshots and recordings; the rest are drawn by the renderer.

/**
 * @param {{root:HTMLElement, canvas:HTMLElement}} dom
 * @param {object} crt  0..1 effect parameters
 * @returns {{flicker:number}}
 */
export function applyCRT(dom, crt) {
  const { root, canvas } = dom;

  root.style.setProperty('--radius', (crt.curvature * 4.5).toFixed(2) + '%');
  root.style.setProperty('--glass', (crt.curvature * 0.6).toFixed(3));
  root.classList.toggle('curved', crt.curvature > 0.02);

  let filter = '';
  if (crt.aberration > 0.001) {
    const a = (crt.aberration * 2.4).toFixed(2);
    filter = `drop-shadow(-${a}px 0 rgba(255,0,64,0.5)) drop-shadow(${a}px 0 rgba(0,192,255,0.5))`;
  }
  canvas.style.filter = filter;

  return { flicker: crt.flicker };
}

/** Per-frame flicker jitter; call from the render loop. */
export function tickFlicker(root, flicker) {
  root.style.opacity = flicker > 0.001
    ? (1 - Math.random() * flicker * 0.14).toFixed(3)
    : '1';
}
