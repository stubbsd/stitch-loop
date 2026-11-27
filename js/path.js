/** Clockwise rounded-rect loop.
 *  t=0 is the bottom of the left straight (bottom-left gate), going UP.
 *  Then right along the top, down the right, left along the bottom, back to the gate.
 */

export function makeLoopPath({ x, y, w, h, r }) {
  const radius = Math.max(1, Math.min(r, w / 2, h / 2));
  const sw = Math.max(0, w - 2 * radius);
  const sh = Math.max(0, h - 2 * radius);
  const arc = (Math.PI / 2) * radius;
  const lengths = [sh, arc, sw, arc, sh, arc, sw, arc];
  const total = lengths.reduce((a, b) => a + b, 0);

  function at(dist) {
    let d = ((dist % total) + total) % total;

    // 0 left straight, bottom → top (up)
    if (d <= lengths[0]) {
      const t = sh ? d / sh : 0;
      return { x: x, y: y + h - radius - t * sh, angle: -Math.PI / 2, side: "left", straight: true };
    }
    d -= lengths[0];

    // 1 TL corner: west → north (angle π → 3π/2)
    if (d <= lengths[1]) {
      const ang = Math.PI + (d / arc) * (Math.PI / 2);
      return {
        x: x + radius + Math.cos(ang) * radius,
        y: y + radius + Math.sin(ang) * radius,
        angle: ang + Math.PI / 2,
        side: "corner",
        straight: false,
      };
    }
    d -= lengths[1];

    // 2 top straight, left → right
    if (d <= lengths[2]) {
      const t = sw ? d / sw : 0;
      return { x: x + radius + t * sw, y: y, angle: 0, side: "top", straight: true };
    }
    d -= lengths[2];

    // 3 TR corner: north → east (3π/2 → 2π)
    if (d <= lengths[3]) {
      const ang = (3 * Math.PI) / 2 + (d / arc) * (Math.PI / 2);
      return {
        x: x + w - radius + Math.cos(ang) * radius,
        y: y + radius + Math.sin(ang) * radius,
        angle: ang + Math.PI / 2,
        side: "corner",
        straight: false,
      };
    }
    d -= lengths[3];

    // 4 right straight, top → bottom (down)
    if (d <= lengths[4]) {
      const t = sh ? d / sh : 0;
      return { x: x + w, y: y + radius + t * sh, angle: Math.PI / 2, side: "right", straight: true };
    }
    d -= lengths[4];

    // 5 BR corner: east → south (0 → π/2)
    if (d <= lengths[5]) {
      const ang = (d / arc) * (Math.PI / 2);
      return {
        x: x + w - radius + Math.cos(ang) * radius,
        y: y + h - radius + Math.sin(ang) * radius,
        angle: ang + Math.PI / 2,
        side: "corner",
        straight: false,
      };
    }
    d -= lengths[5];

    // 6 bottom straight, right → left
    if (d <= lengths[6]) {
      const t = sw ? d / sw : 0;
      return { x: x + w - radius - t * sw, y: y + h, angle: Math.PI, side: "bottom", straight: true };
    }
    d -= lengths[6];

    // 7 BL corner: south → west (π/2 → π)
    const ang = Math.PI / 2 + (d / arc) * (Math.PI / 2);
    return {
      x: x + radius + Math.cos(ang) * radius,
      y: y + h - radius + Math.sin(ang) * radius,
      angle: ang + Math.PI / 2,
      side: "corner",
      straight: false,
    };
  }

  const entryDist = 0;
  return { x, y, w, h, r: radius, total, at, entryDist, lengths };
}
