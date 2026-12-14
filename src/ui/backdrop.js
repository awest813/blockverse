// The title menus' backdrop: a blurred, slowly drifting picture of the world
// you played last (its snapshot, see Game.captureThumb), or a bundled scene
// before there is one. Cross-fades when the picture changes; hidden while a
// world is on screen.

const DEFAULT = './og-image.jpg';
const el = document.getElementById('menu-backdrop');
let current = null;

export function setBackdrop(url) {
  if (!el) return;
  url ||= DEFAULT;
  if (url === current) return;
  current = url;
  const img = new Image();
  img.onload = () => {
    if (current !== url) return;   // a newer one asked for meanwhile
    const layer = document.createElement('div');
    layer.className = 'bd-layer';
    layer.style.backgroundImage = `url("${soften(img)}")`;
    el.appendChild(layer);
    requestAnimationFrame(() => requestAnimationFrame(() => layer.classList.add('on')));
    // the layers under it go once it has faded in (never newer ones, added
    // since: arrowing through the world list changes the picture quickly)
    setTimeout(() => {
      if (!layer.isConnected) return;
      while (layer.previousElementSibling) layer.previousElementSibling.remove();
    }, 1200);
  };
  img.src = url;
}

// Blurred once, here, rather than by a CSS filter redrawn every frame of the
// drift (gentler on a Chromebook's GPU): drawn small and soft, then scaled up.
function soften(img) {
  try {
    const c = document.createElement('canvas');
    c.width = 320; c.height = 180;
    const g = c.getContext('2d');
    g.filter = 'blur(2px) saturate(1.1)';   // (ignored where unsupported: the small size softens it anyway)
    const k = Math.max(c.width / img.naturalWidth, c.height / img.naturalHeight);
    const w = img.naturalWidth * k, h = img.naturalHeight * k;
    g.drawImage(img, (c.width - w) / 2 - 4, (c.height - h) / 2 - 4, w + 8, h + 8);   // (past the edges: a blur fades them)
    return c.toDataURL('image/jpeg', 0.85);
  } catch {
    return img.src;
  }
}

export function showBackdrop(on) {
  el?.classList.toggle('hidden', !on);
}
