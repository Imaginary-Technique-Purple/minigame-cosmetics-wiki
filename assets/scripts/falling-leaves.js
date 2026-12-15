const canvas = document.querySelector('#leaves');
const context = canvas?.getContext('2d', { alpha: true });
if (canvas && context) {
  const atlas = new Image();
  atlas.src = new URL('../images/leaves-sprites.png', document.currentScript?.src || location.href).href;
  let leaves = [], frame = 0, visible = true;
  const columns = 4, rows = 2;

  function resize() {
    const ratio = Math.min(devicePixelRatio || 1, 2);
    canvas.width = Math.round(innerWidth * ratio);
    canvas.height = Math.round(innerHeight * ratio);
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    const count = Math.round(Math.max(48, Math.min(90, Math.sqrt(innerWidth * innerHeight) / 23)));
    leaves = Array.from({ length: count }, (_, i) => ({
      x: Math.random() * innerWidth, y: Math.random() * innerHeight,
      size: i % 3 === 0 ? 12 + Math.random() * 13 : i % 3 === 1 ? 18 + Math.random() * 18 : 27 + Math.random() * 22,
      face: i % columns,
      depth: i % 3 === 0 ? .38 + Math.random() * .22 : i % 3 === 1 ? .68 + Math.random() * .22 : 1 + Math.random() * .28,
      roll: Math.random() * Math.PI * 2, spin: Math.random() * Math.PI * 2, phase: Math.random() * 8,
      alpha: i % 3 === 0 ? .28 + Math.random() * .18 : i % 3 === 1 ? .5 + Math.random() * .22 : .7 + Math.random() * .2
    }));
    draw();
  }

  function draw() {
    context.clearRect(0, 0, innerWidth, innerHeight);
    if (!document.body.classList.contains('leaves-on') || !atlas.complete || !atlas.naturalWidth) return;
    const cellW = atlas.naturalWidth / columns, cellH = atlas.naturalHeight / rows;
    for (const leaf of leaves) {
      context.save();
      context.translate(leaf.x, leaf.y);
      context.rotate(leaf.roll);
      context.scale(Math.cos(leaf.spin), leaf.depth);
      context.globalAlpha = leaf.alpha;
      const back = Math.cos(leaf.spin) < 0 ? 1 : 0;
      const w = leaf.size * leaf.depth, h = leaf.size * leaf.depth;
      context.drawImage(atlas, leaf.face * cellW, back * cellH, cellW, cellH, -w / 2, -h / 2, w, h);
      context.restore();
    }
  }

  function animate() {
    if (!visible || document.hidden || !document.body.classList.contains('leaves-on')) return;
    const motion = document.documentElement.dataset.motion === 'full';
    if (motion) {
      for (const leaf of leaves) {
        leaf.spin += .035 * leaf.depth;
        leaf.roll += .006 * leaf.depth;
        leaf.phase += .018 * leaf.depth;
        leaf.x += Math.sin(leaf.phase) * .48 * leaf.depth;
        leaf.y += .42 + leaf.depth * .52;
        if (leaf.y > innerHeight + 30) { leaf.y = -28; leaf.x = Math.random() * innerWidth; }
      }
      draw();
      frame = requestAnimationFrame(animate);
    } else draw();
  }

  function sync() {
    visible = document.body.classList.contains('leaves-on');
    if (frame) cancelAnimationFrame(frame);
    draw();
    if (visible && !document.hidden && document.documentElement.dataset.motion === 'full') frame = requestAnimationFrame(animate);
  }

  atlas.addEventListener('load', draw);
  document.addEventListener('visibilitychange', sync);
  document.addEventListener('wiki-settings-change', sync);
  new ResizeObserver(resize).observe(document.documentElement);
  resize();
  sync();
}
