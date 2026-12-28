import * as THREE from 'three';

function makeCanvas(w = 512, h = 512) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

function seededRand(seed = 1) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function configureTexture(canvas, { repeatX = 1, repeatY = 1, srgb = true, maxAnisotropy = 8 } = {}) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = maxAnisotropy;
  if (srgb) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  tex.needsUpdate = true;
  return tex;
}

function heightToNormal(heightCanvas, strength = 2.2) {
  const w = heightCanvas.width;
  const h = heightCanvas.height;
  const src = heightCanvas.getContext('2d').getImageData(0, 0, w, h).data;
  const outCanvas = makeCanvas(w, h);
  const outCtx = outCanvas.getContext('2d');
  const outImg = outCtx.createImageData(w, h);
  const dst = outImg.data;

  const sample = (x, y) => {
    const wx = ((x % w) + w) % w;
    const wy = ((y % h) + h) % h;
    return src[(wy * w + wx) * 4] / 255;
  };

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const dx = (sample(x + 1, y) - sample(x - 1, y)) * strength;
      const dy = (sample(x, y + 1) - sample(x, y - 1)) * strength;
      let nx = -dx;
      let ny = -dy;
      let nz = 1.0;
      const len = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1;
      nx /= len;
      ny /= len;
      nz /= len;
      const i = (y * w + x) * 4;
      dst[i] = Math.round((nx * 0.5 + 0.5) * 255);
      dst[i + 1] = Math.round((ny * 0.5 + 0.5) * 255);
      dst[i + 2] = Math.round((nz * 0.5 + 0.5) * 255);
      dst[i + 3] = 255;
    }
  }
  outCtx.putImageData(outImg, 0, 0);
  return outCanvas;
}

export function createPBRTextures() {
  const rand = seededRand(42);

  // 1. Warm Vein-Cut Travertine Stone
  const travColor = makeCanvas(512, 512);
  const travHeight = makeCanvas(512, 512);
  const travRough = makeCanvas(512, 512);
  {
    const c = travColor.getContext('2d');
    const h = travHeight.getContext('2d');
    const r = travRough.getContext('2d');

    c.fillStyle = '#d3c2ab';
    c.fillRect(0, 0, 512, 512);
    h.fillStyle = '#808080';
    h.fillRect(0, 0, 512, 512);
    r.fillStyle = '#b4b4b4';
    r.fillRect(0, 0, 512, 512);

    // Horizontal sedimentary veins
    for (let y = 0; y < 512; y++) {
      const band = Math.sin(y * 0.08) * 8 + Math.sin(y * 0.27) * 5 + (rand() - 0.5) * 14;
      const lum = Math.max(150, Math.min(232, 206 + band));
      c.fillStyle = `rgba(${Math.round(lum)}, ${Math.round(lum - 16)}, ${Math.round(lum - 36)}, 0.48)`;
      c.fillRect(0, y, 512, 1);

      const hv = Math.max(40, Math.min(220, 130 + band * 2.1));
      h.fillStyle = `rgb(${hv},${hv},${hv})`;
      h.fillRect(0, y, 512, 1);

      const rv = Math.max(120, Math.min(235, 178 - band * 1.4));
      r.fillStyle = `rgb(${rv},${rv},${rv})`;
      r.fillRect(0, y, 512, 1);
    }

    // Subtle pits & pores
    for (let i = 0; i < 900; i++) {
      const x = rand() * 512;
      const y = rand() * 512;
      const pw = 2 + rand() * 14;
      const ph = 1 + rand() * 2.2;
      c.fillStyle = `rgba(115, 96, 76, ${0.12 + rand() * 0.22})`;
      c.fillRect(x, y, pw, ph);
      h.fillStyle = `rgba(40, 40, 40, ${0.35 + rand() * 0.3})`;
      h.fillRect(x, y, pw, ph);
      r.fillStyle = `rgba(235, 235, 235, 0.4)`;
      r.fillRect(x, y, pw, ph);
    }

    // Crisp horizontal ashlar joints
    const rows = [0, 128, 256, 384];
    rows.forEach((ry) => {
      c.fillStyle = 'rgba(92, 78, 63, 0.38)';
      c.fillRect(0, ry, 512, 2);
      h.fillStyle = 'rgb(28,28,28)';
      h.fillRect(0, ry, 512, 2);
      r.fillStyle = 'rgb(230,230,230)';
      r.fillRect(0, ry, 512, 2);
    });
  }
  const travNormal = heightToNormal(travHeight, 2.0);

  // 2. Board-Formed Concrete (Horizontal planks + wood grain imprint + tie holes)
  const bfColor = makeCanvas(512, 512);
  const bfHeight = makeCanvas(512, 512);
  const bfRough = makeCanvas(512, 512);
  {
    const c = bfColor.getContext('2d');
    const h = bfHeight.getContext('2d');
    const r = bfRough.getContext('2d');

    const planks = 12;
    const ph = 512 / planks;
    for (let p = 0; p < planks; p++) {
      const y0 = Math.floor(p * ph);
      const base = 136 + (rand() - 0.5) * 26;
      c.fillStyle = `rgb(${base + 2}, ${base + 1}, ${base - 3})`;
      c.fillRect(0, y0, 512, ph);

      const hb = 120 + (rand() - 0.5) * 45;
      h.fillStyle = `rgb(${hb}, ${hb}, ${hb})`;
      h.fillRect(0, y0, 512, ph);

      const rb = 195 + (rand() - 0.5) * 35;
      r.fillStyle = `rgb(${rb}, ${rb}, ${rb})`;
      r.fillRect(0, y0, 512, ph);

      // Subtle wood grain impression
      for (let g = 0; g < 16; g++) {
        const gy = y0 + rand() * ph;
        const alpha = 0.05 + rand() * 0.1;
        c.fillStyle = rand() > 0.5 ? `rgba(70,70,68,${alpha})` : `rgba(210,208,202,${alpha})`;
        c.fillRect(0, gy, 512, 1 + rand() * 1.6);
        h.fillStyle = rand() > 0.5 ? `rgba(75,75,75,0.22)` : `rgba(175,175,175,0.2)`;
        h.fillRect(0, gy, 512, 1.4);
      }

      // Plank seam
      c.fillStyle = 'rgba(55,55,54,0.55)';
      c.fillRect(0, y0, 512, 2);
      h.fillStyle = 'rgb(20,20,20)';
      h.fillRect(0, y0, 512, 2);
      r.fillStyle = 'rgb(235,235,235)';
      r.fillRect(0, y0, 512, 2);
    }

    // Mottled aggregate specks
    for (let i = 0; i < 2400; i++) {
      const x = rand() * 512;
      const y = rand() * 512;
      const v = 90 + rand() * 90;
      c.fillStyle = `rgba(${v},${v},${v - 2},0.16)`;
      c.fillRect(x, y, 2, 2);
    }

    // Form-tie holes
    [128, 384].forEach((tx) => {
      [85, 256, 426].forEach((ty) => {
        c.fillStyle = 'rgba(52,52,52,0.75)';
        c.beginPath();
        c.arc(tx, ty, 3.4, 0, Math.PI * 2);
        c.fill();
        h.fillStyle = 'rgb(10,10,10)';
        h.beginPath();
        h.arc(tx, ty, 3.8, 0, Math.PI * 2);
        h.fill();
      });
    });
  }
  const bfNormal = heightToNormal(bfHeight, 3.0);

  // 3. Smooth Architectural Concrete Panel (Grid seams + tie holes)
  const acColor = makeCanvas(512, 512);
  const acHeight = makeCanvas(512, 512);
  const acRough = makeCanvas(512, 512);
  {
    const c = acColor.getContext('2d');
    const h = acHeight.getContext('2d');
    const r = acRough.getContext('2d');

    c.fillStyle = '#a8a7a3';
    c.fillRect(0, 0, 512, 512);
    h.fillStyle = '#909090';
    h.fillRect(0, 0, 512, 512);
    r.fillStyle = '#c8c8c8';
    r.fillRect(0, 0, 512, 512);

    // Subtle cloudy tonal variation
    for (let i = 0; i < 180; i++) {
      const x = rand() * 512;
      const y = rand() * 512;
      const rad = 20 + rand() * 70;
      const grad = c.createRadialGradient(x, y, 0, x, y, rad);
      const tone = rand() > 0.5 ? 'rgba(220,218,212,0.08)' : 'rgba(95,94,90,0.09)';
      grad.addColorStop(0, tone);
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      c.fillStyle = grad;
      c.fillRect(x - rad, y - rad, rad * 2, rad * 2);

      const rg = r.createRadialGradient(x, y, 0, x, y, rad);
      rg.addColorStop(0, rand() > 0.5 ? 'rgba(155,155,155,0.14)' : 'rgba(225,225,225,0.14)');
      rg.addColorStop(1, 'rgba(0,0,0,0)');
      r.fillStyle = rg;
      r.fillRect(x - rad, y - rad, rad * 2, rad * 2);
    }

    // Panel grid seams (2x2)
    [0, 256].forEach((pos) => {
      c.fillStyle = 'rgba(65,64,62,0.5)';
      c.fillRect(pos, 0, 2.5, 512);
      c.fillRect(0, pos, 512, 2.5);
      h.fillStyle = 'rgb(20,20,20)';
      h.fillRect(pos, 0, 3, 512);
      h.fillRect(0, pos, 512, 3);
    });

    // Form-tie dimples in corners of each panel
    const ties = [
      [40, 40], [216, 40], [40, 216], [216, 216],
      [296, 40], [472, 40], [296, 216], [472, 216],
      [40, 296], [216, 296], [40, 472], [216, 472],
      [296, 296], [472, 296], [296, 472], [472, 472],
    ];
    ties.forEach(([tx, ty]) => {
      c.fillStyle = 'rgba(65,65,63,0.65)';
      c.beginPath();
      c.arc(tx, ty, 3, 0, Math.PI * 2);
      c.fill();
      h.fillStyle = 'rgb(15,15,15)';
      h.beginPath();
      h.arc(tx, ty, 3.5, 0, Math.PI * 2);
      h.fill();
    });
  }
  const acNormal = heightToNormal(acHeight, 2.2);

  // 4. Fluted Walnut / Cedar Wood Slats
  const wdColor = makeCanvas(512, 512);
  const wdHeight = makeCanvas(512, 512);
  const wdRough = makeCanvas(512, 512);
  {
    const c = wdColor.getContext('2d');
    const h = wdHeight.getContext('2d');
    const r = wdRough.getContext('2d');

    const slats = 24;
    const sw = 512 / slats;
    for (let i = 0; i < slats; i++) {
      const x0 = i * sw;
      const groove = sw * 0.28;
      const slatW = sw - groove;

      // Dark shadow groove
      c.fillStyle = '#25170e';
      c.fillRect(x0, 0, groove, 512);
      h.fillStyle = '#141414';
      h.fillRect(x0, 0, groove, 512);
      r.fillStyle = '#e0e0e0';
      r.fillRect(x0, 0, groove, 512);

      // Raised walnut slat
      const tone = (rand() - 0.5) * 18;
      const grad = c.createLinearGradient(x0 + groove, 0, x0 + sw, 0);
      grad.addColorStop(0, `rgb(${102 + tone}, ${63 + tone * 0.7}, ${36 + tone * 0.4})`);
      grad.addColorStop(0.5, `rgb(${128 + tone}, ${80 + tone * 0.7}, ${47 + tone * 0.4})`);
      grad.addColorStop(1, `rgb(${94 + tone}, ${56 + tone * 0.7}, ${32 + tone * 0.4})`);
      c.fillStyle = grad;
      c.fillRect(x0 + groove, 0, slatW, 512);

      // Vertical wood grain streaks
      for (let g = 0; g < 6; g++) {
        c.fillStyle = rand() > 0.5 ? 'rgba(42,24,12,0.18)' : 'rgba(170,115,72,0.12)';
        c.fillRect(x0 + groove + rand() * slatW, 0, 1.2, 512);
      }

      const hGrad = h.createLinearGradient(x0 + groove, 0, x0 + sw, 0);
      hGrad.addColorStop(0, '#9a9a9a');
      hGrad.addColorStop(0.5, '#f0f0f0');
      hGrad.addColorStop(1, '#9a9a9a');
      h.fillStyle = hGrad;
      h.fillRect(x0 + groove, 0, slatW, 512);

      r.fillStyle = `rgb(${135 + Math.round(rand() * 25)},${135 + Math.round(rand() * 25)},${135 + Math.round(rand() * 25)})`;
      r.fillRect(x0 + groove, 0, slatW, 512);
    }
  }
  const wdNormal = heightToNormal(wdHeight, 4.0);

  // 5. Terrazzo Interior Floor
  const tzColor = makeCanvas(512, 512);
  const tzRough = makeCanvas(512, 512);
  {
    const c = tzColor.getContext('2d');
    const r = tzRough.getContext('2d');
    c.fillStyle = '#ddd6ca';
    c.fillRect(0, 0, 512, 512);
    r.fillStyle = '#686868';
    r.fillRect(0, 0, 512, 512);

    const chipColors = ['#b4a490', '#8d8378', '#c7baa8', '#efeae1', '#706a64', '#9e8268'];
    for (let i = 0; i < 1600; i++) {
      const x = rand() * 512;
      const y = rand() * 512;
      const sz = 1.5 + rand() * 4.5;
      c.fillStyle = chipColors[Math.floor(rand() * chipColors.length)];
      c.beginPath();
      c.arc(x, y, sz * 0.5, 0, Math.PI * 2);
      c.fill();
      r.fillStyle = rand() > 0.5 ? '#505050' : '#858585';
      r.fillRect(x, y, sz, sz);
    }
    // Subtle tile lines
    c.strokeStyle = 'rgba(130, 122, 112, 0.16)';
    c.lineWidth = 1.5;
    for (let k = 0; k <= 512; k += 128) {
      c.beginPath();
      c.moveTo(k, 0);
      c.lineTo(k, 512);
      c.moveTo(0, k);
      c.lineTo(512, k);
      c.stroke();
    }
  }

  // 6. Exterior Concrete Plaza Pavers
  const pvColor = makeCanvas(512, 512);
  const pvHeight = makeCanvas(512, 512);
  const pvRough = makeCanvas(512, 512);
  {
    const c = pvColor.getContext('2d');
    const h = pvHeight.getContext('2d');
    const r = pvRough.getContext('2d');
    c.fillStyle = '#9c9e9f';
    c.fillRect(0, 0, 512, 512);
    h.fillStyle = '#c8c8c8';
    h.fillRect(0, 0, 512, 512);
    r.fillStyle = '#b0b0b0';
    r.fillRect(0, 0, 512, 512);

    const cols = 4;
    const rows = 4;
    const pw = 512 / cols;
    const ph = 512 / rows;
    for (let ry = 0; ry < rows; ry++) {
      const offset = (ry % 2) * (pw * 0.5);
      for (let rx = -1; rx <= cols; rx++) {
        const x = rx * pw + offset;
        const y = ry * ph;
        const v = 148 + (rand() - 0.5) * 20;
        c.fillStyle = `rgb(${v + 2},${v + 2},${v})`;
        c.fillRect(x + 2, y + 2, pw - 4, ph - 4);
        const rv = 135 + (rand() - 0.5) * 60;
        r.fillStyle = `rgb(${rv},${rv},${rv})`;
        r.fillRect(x + 2, y + 2, pw - 4, ph - 4);
      }
    }
    for (let i = 0; i < 1600; i++) {
      const x = rand() * 512;
      const y = rand() * 512;
      c.fillStyle = rand() > 0.5 ? 'rgba(255,255,255,0.06)' : 'rgba(50,50,52,0.07)';
      c.fillRect(x, y, 2, 2);
    }
    // Joints
    c.strokeStyle = 'rgba(60, 62, 65, 0.55)';
    c.lineWidth = 3;
    h.strokeStyle = 'rgb(28,28,28)';
    h.lineWidth = 4;
    for (let ry = 0; ry <= rows; ry++) {
      const y = ry * ph;
      c.beginPath();
      c.moveTo(0, y);
      c.lineTo(512, y);
      c.stroke();
      h.beginPath();
      h.moveTo(0, y);
      h.lineTo(512, y);
      h.stroke();
      const offset = (ry % 2) * (pw * 0.5);
      for (let rx = 0; rx <= cols; rx++) {
        const x = (rx * pw + offset) % 512;
        c.beginPath();
        c.moveTo(x, y);
        c.lineTo(x, y + ph);
        c.stroke();
        h.beginPath();
        h.moveTo(x, y);
        h.lineTo(x, y + ph);
        h.stroke();
      }
    }
  }
  const pvNormal = heightToNormal(pvHeight, 2.5);

  // 7. Rear Parking Interlock Pavers
  const brColor = makeCanvas(512, 512);
  const brHeight = makeCanvas(512, 512);
  {
    const c = brColor.getContext('2d');
    const h = brHeight.getContext('2d');
    c.fillStyle = '#606368';
    c.fillRect(0, 0, 512, 512);
    h.fillStyle = '#303030';
    h.fillRect(0, 0, 512, 512);
    const bw = 64;
    const bh = 32;
    for (let y = 0; y < 512; y += bh) {
      const off = ((y / bh) % 2) * (bw / 2);
      for (let x = -bw; x < 512 + bw; x += bw) {
        const v = 98 + (rand() - 0.5) * 24;
        c.fillStyle = `rgb(${v},${v + 2},${v + 4})`;
        c.fillRect(x + off + 2, y + 2, bw - 4, bh - 4);
        h.fillStyle = `rgb(${195 + Math.round((rand() - 0.5) * 25)},${195},${195})`;
        h.fillRect(x + off + 2, y + 2, bw - 4, bh - 4);
      }
    }
  }
  const brNormal = heightToNormal(brHeight, 2.4);

  // 8. Damp Asphalt Road with subtle specular roughness puddles
  const asColor = makeCanvas(512, 512);
  const asRough = makeCanvas(512, 512);
  {
    const c = asColor.getContext('2d');
    const r = asRough.getContext('2d');
    c.fillStyle = '#2d3138';
    c.fillRect(0, 0, 512, 512);
    r.fillStyle = '#929292';
    r.fillRect(0, 0, 512, 512);

    // Aggregate speckle
    for (let i = 0; i < 6500; i++) {
      const x = rand() * 512;
      const y = rand() * 512;
      const v = 30 + rand() * 44;
      c.fillStyle = `rgba(${v},${v + 2},${v + 5},0.55)`;
      c.fillRect(x, y, 2, 2);
    }

    // Damp twilight puddles (darker albedo, mirror-low roughness)
    for (let p = 0; p < 10; p++) {
      const px = rand() * 512;
      const py = rand() * 512;
      const rx = 45 + rand() * 110;
      const ry = 35 + rand() * 85;
      const cg = c.createRadialGradient(px, py, 0, px, py, Math.max(rx, ry));
      cg.addColorStop(0, 'rgba(18, 22, 28, 0.55)');
      cg.addColorStop(1, 'rgba(18, 22, 28, 0)');
      c.fillStyle = cg;
      c.fillRect(px - rx, py - ry, rx * 2, ry * 2);

      const rg = r.createRadialGradient(px, py, 0, px, py, Math.max(rx, ry));
      rg.addColorStop(0, 'rgba(128, 128, 128, 0.65)');
      rg.addColorStop(0.65, 'rgba(138, 138, 138, 0.5)');
      rg.addColorStop(1, 'rgba(146, 146, 146, 0)');
      r.fillStyle = rg;
      r.fillRect(px - rx, py - ry, rx * 2, ry * 2);
    }
  }

  // 9. Monocrystalline Solar PV Panel
  const solColor = makeCanvas(512, 256);
  const solRough = makeCanvas(512, 256);
  {
    const c = solColor.getContext('2d');
    const r = solRough.getContext('2d');
    c.fillStyle = '#0e1726';
    c.fillRect(0, 0, 512, 256);
    r.fillStyle = '#242424';
    r.fillRect(0, 0, 512, 256);

    const cols = 10;
    const rows = 5;
    const cw = 512 / cols;
    const ch = 256 / rows;
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        c.fillStyle = (x + y) % 2 === 0 ? '#182842' : '#15233b';
        c.fillRect(x * cw + 2, y * ch + 2, cw - 4, ch - 4);
        // Fine silver busbars
        c.fillStyle = 'rgba(190, 210, 230, 0.25)';
        c.fillRect(x * cw + cw * 0.33, y * ch + 2, 1, ch - 4);
        c.fillRect(x * cw + cw * 0.66, y * ch + 2, 1, ch - 4);
      }
    }
    // Outer frame grid
    c.strokeStyle = '#a8b2be';
    c.lineWidth = 4;
    c.strokeRect(2, 2, 508, 252);
  }

  // 10. Cafe Menu Board & Abstract Artwork
  const menuCanvas = makeCanvas(512, 256);
  {
    const c = menuCanvas.getContext('2d');
    c.fillStyle = '#18181b';
    c.fillRect(0, 0, 512, 256);
    c.fillStyle = '#e7d6ba';
    c.font = 'bold 24px sans-serif';
    c.fillText('COFFEE & BAKERY', 28, 46);
    c.fillStyle = 'rgba(255,255,255,0.72)';
    c.font = '15px monospace';
    const items = [
      'ESPRESSO .............. 3.5',
      'FLAT WHITE ............ 4.8',
      'POUR OVER ............. 5.2',
      'MATCHA LATTE .......... 5.5',
      'ALMOND CROISSANT ...... 4.2',
      'CARDAMOM BUN .......... 4.5',
    ];
    items.forEach((line, idx) => c.fillText(line, 28, 86 + idx * 27));
  }

  const artCanvas = makeCanvas(512, 320);
  {
    const c = artCanvas.getContext('2d');
    c.fillStyle = '#e9e1d4';
    c.fillRect(0, 0, 512, 320);
    c.fillStyle = '#c5a988';
    c.beginPath();
    c.arc(170, 165, 110, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = '#7f5e42';
    c.fillRect(220, 75, 190, 180);
    c.strokeStyle = '#2d2620';
    c.lineWidth = 6;
    c.beginPath();
    c.moveTo(90, 250);
    c.bezierCurveTo(180, 90, 320, 260, 440, 85);
    c.stroke();
  }

  // 11. Warm Exposed Red Brick Wall (Pizza Hut dining hall feature wall)
  const rbkColor = makeCanvas(512, 512);
  const rbkHeight = makeCanvas(512, 512);
  {
    const c = rbkColor.getContext('2d');
    const h = rbkHeight.getContext('2d');
    c.fillStyle = '#c5b9aa'; // warm mortar
    c.fillRect(0, 0, 512, 512);
    h.fillStyle = '#404040';
    h.fillRect(0, 0, 512, 512);

    const rows = 16;
    const cols = 6;
    const bh = 512 / rows;
    const bw = 512 / cols;
    for (let r = 0; r < rows; r++) {
      const off = (r % 2) * (bw * 0.5);
      for (let col = -1; col <= cols; col++) {
        const bx = col * bw + off + 3;
        const by = r * bh + 3;
        const rr = 148 + (rand() - 0.5) * 44;
        const gg = 72 + (rand() - 0.5) * 26;
        const bb = 50 + (rand() - 0.5) * 18;
        c.fillStyle = `rgb(${Math.round(rr)},${Math.round(gg)},${Math.round(bb)})`;
        c.fillRect(bx, by, bw - 6, bh - 6);
        const hv = 185 + Math.round((rand() - 0.5) * 35);
        h.fillStyle = `rgb(${hv},${hv},${hv})`;
        h.fillRect(bx, by, bw - 6, bh - 6);
      }
    }
    for (let i = 0; i < 1600; i++) {
      c.fillStyle = rand() > 0.5 ? 'rgba(255,220,190,0.08)' : 'rgba(35,16,10,0.12)';
      c.fillRect(rand() * 512, rand() * 512, 3, 2);
    }
  }
  const rbkNormal = heightToNormal(rbkHeight, 3.0);

  // 12. Warm Honey Oak Plank Flooring (Pizza Hut dining hall)
  const oakColor = makeCanvas(512, 512);
  const oakRough = makeCanvas(512, 512);
  {
    const c = oakColor.getContext('2d');
    const r = oakRough.getContext('2d');
    const planks = 8;
    const pw = 512 / planks;
    for (let p = 0; p < planks; p++) {
      const x = p * pw;
      const tone = (rand() - 0.5) * 22;
      c.fillStyle = `rgb(${182 + tone},${140 + tone * 0.75},${98 + tone * 0.5})`;
      c.fillRect(x, 0, pw, 512);
      r.fillStyle = `rgb(${120 + Math.round((rand() - 0.5) * 24)},${120},${120})`;
      r.fillRect(x, 0, pw, 512);
      for (let g = 0; g < 18; g++) {
        c.fillStyle = rand() > 0.5 ? 'rgba(110,72,40,0.12)' : 'rgba(232,196,154,0.1)';
        c.fillRect(x + rand() * pw, 0, 1.5, 512);
      }
      c.fillStyle = 'rgba(72,48,26,0.45)';
      c.fillRect(x, 0, 2, 512);
      const jointY = Math.round(((p * 173) % 420) + 40);
      c.fillRect(x, jointY, pw, 2);
    }
  }

  // 13. Digital Pizza Hut Menu Board (4 panels)
  const pMenuCanvas = makeCanvas(1024, 224);
  {
    const c = pMenuCanvas.getContext('2d');
    c.fillStyle = '#181414';
    c.fillRect(0, 0, 1024, 224);
    for (let i = 0; i < 4; i++) {
      const px = i * 256 + 10;
      c.fillStyle = i % 2 === 0 ? '#231816' : '#1d1614';
      c.fillRect(px, 12, 236, 200);
      // Red top accent strip
      c.fillStyle = '#d92626';
      c.fillRect(px, 12, 236, 10);
      // Stylized glowing pizza circle graphic
      const cx = px + 68;
      const cy = 112;
      c.fillStyle = '#d98f3f';
      c.beginPath();
      c.arc(cx, cy, 46, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = '#f2c155';
      c.beginPath();
      c.arc(cx, cy, 38, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = '#c42e24';
      [[-16, -12], [14, -14], [0, 2], [-12, 18], [16, 14]].forEach(([dx, dy]) => {
        c.beginPath();
        c.arc(cx + dx, cy + dy, 7, 0, Math.PI * 2);
        c.fill();
      });
      // Menu lines
      c.fillStyle = '#fff1d9';
      c.font = 'bold 16px sans-serif';
      c.fillText(['SUPREME', 'PEPPERONI', 'MARGHERITA', 'MEAT LOVERS'][i], px + 124, 72);
      c.fillStyle = 'rgba(255,235,210,0.75)';
      c.font = '13px monospace';
      c.fillText('$14.99', px + 124, 102);
      c.fillText('$17.99', px + 124, 128);
      c.fillText('COMBO +$5', px + 124, 162);
    }
  }

  return {
    travertine: {
      map: configureTexture(travColor, { repeatX: 1.5, repeatY: 1.5 }),
      normalMap: configureTexture(travNormal, { repeatX: 1.5, repeatY: 1.5, srgb: false }),
      roughnessMap: configureTexture(travRough, { repeatX: 1.5, repeatY: 1.5, srgb: false }),
    },
    boardConcrete: {
      map: configureTexture(bfColor, { repeatX: 2.0, repeatY: 1.5 }),
      normalMap: configureTexture(bfNormal, { repeatX: 2.0, repeatY: 1.5, srgb: false }),
      roughnessMap: configureTexture(bfRough, { repeatX: 2.0, repeatY: 1.5, srgb: false }),
    },
    archConcrete: {
      map: configureTexture(acColor, { repeatX: 2.0, repeatY: 2.0 }),
      normalMap: configureTexture(acNormal, { repeatX: 2.0, repeatY: 2.0, srgb: false }),
      roughnessMap: configureTexture(acRough, { repeatX: 2.0, repeatY: 2.0, srgb: false }),
    },
    flutedWood: {
      map: configureTexture(wdColor, { repeatX: 1.8, repeatY: 1.0 }),
      normalMap: configureTexture(wdNormal, { repeatX: 1.8, repeatY: 1.0, srgb: false }),
      roughnessMap: configureTexture(wdRough, { repeatX: 1.8, repeatY: 1.0, srgb: false }),
    },
    terrazzo: {
      map: configureTexture(tzColor, { repeatX: 7.2, repeatY: 2.9 }),
      roughnessMap: configureTexture(tzRough, { repeatX: 7.2, repeatY: 2.9, srgb: false }),
    },
    plazaPaver: {
      map: configureTexture(pvColor, { repeatX: 8, repeatY: 5 }),
      normalMap: configureTexture(pvNormal, { repeatX: 8, repeatY: 5, srgb: false }),
      roughnessMap: configureTexture(pvRough, { repeatX: 8, repeatY: 5, srgb: false }),
    },
    rearBrick: {
      map: configureTexture(brColor, { repeatX: 7, repeatY: 4 }),
      normalMap: configureTexture(brNormal, { repeatX: 7, repeatY: 4, srgb: false }),
    },
    brickWall: {
      map: configureTexture(rbkColor, { repeatX: 3.2, repeatY: 1.8 }),
      normalMap: configureTexture(rbkNormal, { repeatX: 3.2, repeatY: 1.8, srgb: false }),
    },
    oakPlank: {
      map: configureTexture(oakColor, { repeatX: 4.5, repeatY: 2.2 }),
      roughnessMap: configureTexture(oakRough, { repeatX: 4.5, repeatY: 2.2, srgb: false }),
    },
    asphalt: {
      map: configureTexture(asColor, { repeatX: 10, repeatY: 3 }),
      roughnessMap: configureTexture(asRough, { repeatX: 10, repeatY: 3, srgb: false }),
    },
    solar: {
      map: configureTexture(solColor, { repeatX: 1, repeatY: 1 }),
      roughnessMap: configureTexture(solRough, { repeatX: 1, repeatY: 1, srgb: false }),
    },
    menuBoard: configureTexture(menuCanvas, { repeatX: 1, repeatY: 1 }),
    pizzaMenu: configureTexture(pMenuCanvas, { repeatX: 1, repeatY: 1 }),
    artwork: configureTexture(artCanvas, { repeatX: 1, repeatY: 1 }),
  };
}
