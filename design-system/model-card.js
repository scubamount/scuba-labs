// SPDX-License-Identifier: Apache-2.0
// Keep this self-contained: the batch printer passes the same function to Chrome.
export function drawModelCard({ canvas = document.querySelector('canvas'), code, family, edition, bits }) {
  const ctx = canvas.getContext('2d');
  ctx.reset();
  const { k: ink, w: white, f: flame } = code.tones;
  ctx.fillStyle = ink;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  function type(text, x, y, size, font, color, weight, tracking = 0, maxWidth = Infinity) {
    ctx.fillStyle = color;
    ctx.font = `${weight} ${size}px "${font}"`;
    ctx.letterSpacing = `${tracking}px`;
    if (Number.isFinite(maxWidth)) {
      const metrics = ctx.measureText(text);
      const width = Math.max(metrics.width, metrics.actualBoundingBoxRight);
      if (width > maxWidth) {
        const scale = maxWidth / width;
        ctx.save();
        ctx.translate(x, y);
        ctx.scale(scale, scale);
        ctx.fillText(text, 0, 0);
        ctx.restore();
        return;
      }
    }
    ctx.fillText(text, x, y);
  }

  const name = family.toUpperCase();
  for (let i = 0; i < name.length; i++) {
    ctx.save();
    ctx.translate(56 + i * 32, 46);
    ctx.scale(4, 4);
    for (const [tone, shape] of code.flags[name[i]]) {
      ctx.fillStyle = code.tones[tone];
      ctx.fill(new Path2D(shape));
    }
    ctx.restore();
  }
  type('SCUBA LABS / MLX', 84 + name.length * 32, 75, 31, 'Martian Mono', white, 500);
  type(name, 48, 222, 138, 'Host Grotesk', white, 750, -5, 960);
  type(edition, 56, 332, 82, 'Martian Mono', flame, 550, -3, 960);

  // Print the configured bit width, which can differ from the edition's name.
  const mask = document.createElement('canvas');
  mask.width = 64;
  mask.height = 62;
  const m = mask.getContext('2d');
  m.fillStyle = white;
  m.font = '800 70px "Host Grotesk"';
  m.textAlign = 'center';
  m.fillText(String(bits), 32, 53);
  const pixels = m.getImageData(0, 0, 64, 62).data;
  ctx.fillStyle = flame;
  for (let x = 0; x < 64; x++) {
    let foot = 0;
    for (let y = 0; y < 62; y++) {
      if (pixels[(y * 64 + x) * 4 + 3] <= 125) continue;
      if ((x * 13 + y * 7) % 29 !== 0) ctx.fillRect(1040 + x * 5, 4 + y * 5, 5, 5);
      foot = y;
    }
    if (foot > 39 && x % 7 < 2) ctx.fillRect(1040 + x * 5, 4 + (foot + 1) * 5, 5, 5 * (1 + Math.floor(x / 7) * 3 % 8));
  }
  ctx.textAlign = 'center';
  type('BIT DEFAULT', 1200, 364, 39, 'Martian Mono', white, 500);
}
