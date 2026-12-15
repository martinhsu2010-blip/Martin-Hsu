import * as T from '../../libs/three/build/three.module.js';

function paint(width, height, draw) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  draw(canvas.getContext('2d'));
  const texture = new T.CanvasTexture(canvas);
  texture.colorSpace = T.SRGBColorSpace;
  return texture;
}

export function sky(renderer, night) {
  const source = paint(256, 128, ctx => {
    const gradient = ctx.createLinearGradient(0, 0, 0, 128);
    gradient.addColorStop(0, night ? '#091531' : '#2376b7');
    gradient.addColorStop(.49, night ? '#8274a0' : '#fff4da');
    gradient.addColorStop(.52, night ? '#172436' : '#758292');
    gradient.addColorStop(1, '#222833');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 256, 128);
    ctx.fillStyle = night ? '#101829' : '#596c82';
    for (let x = 0; x < 256; x += 8) ctx.fillRect(x, 51 + x % 13, 7, 20);
  });
  const generator = new T.PMREMGenerator(renderer);
  const target = generator.fromEquirectangular(source);
  source.dispose();
  generator.dispose();
  return target.texture;
}

export function tile(kind) {
  const texture = paint(128, 128, ctx => {
    const pixels = ctx.createImageData(128, 128);
    let seed = 29;
    const noise = () => (seed = seed * 16807 % 2147483647) / 2147483647;
    for (let y = 0; y < 128; y++) {
      const brush = noise() * 32;
      for (let x = 0; x < 128; x++) {
        const row = Math.floor(y / 16);
        const u = x * Math.PI / 64, v = y * Math.PI / 64;
        let value = 220 + 30 * noise();
        switch (kind) {
          case 'brick':
            value -= y % 16 < 2 || (x + row * 16) % 32 < 2 ? 70 : row % 3 * 9;
            break;
          case 'stone': value -= 42 * Math.abs(Math.sin(3*u + Math.sin(4*v))); break;
          case 'concrete': value -= noise() < .05 ? 80 : 12 * (1 + Math.cos(u)*Math.cos(v)); break;
          case 'metal': value -= brush; break;
          case 'plaster': value -= 9 * Math.sin(5*u + 2*v); break;
        }
        pixels.data.set([value, value, value, 255], (y * 128 + x) * 4);
      }
    }
    ctx.putImageData(pixels, 0, 0);
  });
  texture.wrapS = texture.wrapT = T.RepeatWrapping;
  texture.repeat.set(3, 2);
  return texture;
}

export function room() {
  return paint(128, 128, ctx => {
    ctx.fillStyle = '#3e3941';
    ctx.fillRect(0, 0, 128, 128);
    ctx.fillStyle = '#ffefd2';
    ctx.fillRect(15, 9, 98, 6);
    for (const y of [57, 88, 119]) {
      for (let x = 8; x < 118; x += 12) {
        ctx.fillStyle = ['#ac8166', '#6d898a', '#d2b898'][x % 5 % 3];
        ctx.fillRect(x, y, 9, -10 - (x*y % 13));
      }
      ctx.fillStyle = '#968074';
      ctx.fillRect(3, y, 122, 3);
    }
  });
}

export function shop(awning) {
  return paint(512, 64, ctx => {
    ctx.fillStyle = awning ? '#aa4738' : '#143d40';
    ctx.fillRect(0, 0, 512, 64);
    ctx.fillStyle = '#ffe5b7';
    if (awning) {
      for (let x = 0; x < 512; x += 32) ctx.fillRect(x, 0, 16, 64);
      ctx.fillStyle = '#aa4738';
      ctx.fillRect(138, 0, 236, 64);
      ctx.fillStyle = '#ffe5b7';
    }
    ctx.textAlign = 'center';
    ctx.font = awning ? 'bold 30px sans-serif' : 'bold 43px serif';
    ctx.fillText(awning ? 'OPEN DAILY' : 'MERCER  BOOKS', 256, 46);
  });
}
