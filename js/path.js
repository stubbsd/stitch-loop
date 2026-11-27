/** Counter-clockwise rounded-rect loop.
 *  t=0 is the left end of the bottom straight (bottom-left gate), going RIGHT.
 *  Then up the right, left along the top, down the left, and back to the gate.
 *
 *  This matches the reference clip: a bobbin that enters at the BL gate
 *  travels along the bottom toward the bottom-right corner, then up the
 *  right rail, not up the left.
 */

export function makeLoopPath({ x, y, w, h, r }) {
  const radius = Math.max(1, Math.min(r, w / 2, h / 2));
  const sw = Math.max(0, w - 2 * radius);
  const sh = Math.max(0, h - 2 * radius);
  const arc = (Math.PI / 2) * radius;
  // 0 bottom L→R, 1 BR, 2 right B→T (up), 3 TR, 4 top R→L, 5 TL, 6 left T→B (down), 7 BL
  const lengths = [sw, arc, sh, arc, sw, arc, sh, arc];
  const total = lengths.reduce((a, b) => a + b, 0);

  function at(dist) {
    let d = ((dist % total) + total) % total;

    // 0 bottom straight, left → right
    if (d <= lengths[0]) {
      const t = sw ? d / sw : 0;
      return { x: x + radius + t * sw, y: y + h, angle: 0, side: "bottom", straight: true };
    }
    d -= lengths[0];

    // 1 BR corner: south → east (π/2 → 0) so we leave heading up the right rail
    if (d <= lengths[1]) {
      const ang = Math.PI / 2 - (d / arc) * (Math.PI / 2);
      return {
        x: x + w - radius + Math.cos(ang) * radius,
        y: y + h - radius + Math.sin(ang) * radius,
        angle: ang - Math.PI / 2,
        side: "corner",
        straight: false,
      };
    }
    d -= lengths[1];

    // 2 right straight, bottom → top (up)
    if (d <= lengths[2]) {
      const t = sh ? d / sh : 0;
      return { x: x + w, y: y + h - radius - t * sh, angle: -Math.PI / 2, side: "right", straight: true };
    }
    d -= lengths[2];

    // 3 TR corner: east → north (0 → -π/2)
    if (d <= lengths[3]) {
      const ang = 0 - (d / arc) * (Math.PI / 2);
      return {
        x: x + w - radius + Math.cos(ang) * radius,
        y: y + radius + Math.sin(ang) * radius,
        angle: ang - Math.PI / 2,
        side: "corner",
        straight: false,
      };
    }
    d -= lengths[3];

    // 4 top straight, right → left
    if (d <= lengths[4]) {
      const t = sw ? d / sw : 0;
      return { x: x + w - radius - t * sw, y: y, angle: Math.PI, side: "top", straight: true };
    }
    d -= lengths[4];

    // 5 TL corner: north → west (-π/2 → -π)
    if (d <= lengths[5]) {
      const ang = -Math.PI / 2 - (d / arc) * (Math.PI / 2);
      return {
        x: x + radius + Math.cos(ang) * radius,
        y: y + radius + Math.sin(ang) * radius,
        angle: ang - Math.PI / 2,
        side: "corner",
        straight: false,
      };
    }
    d -= lengths[5];

    // 6 left straight, top → bottom (down)
    if (d <= lengths[6]) {
      const t = sh ? d / sh : 0;
      return { x: x, y: y + radius + t * sh, angle: Math.PI / 2, side: "left", straight: true };
    }
    d -= lengths[6];

    // 7 BL corner: west → south (-π / π → π/2)
    const ang = Math.PI - (d / arc) * (Math.PI / 2);
    return {
      x: x + radius + Math.cos(ang) * radius,
      y: y + h - radius + Math.sin(ang) * radius,
      angle: ang - Math.PI / 2,
      side: "corner",
      straight: false,
    };
  }

  const entryDist = 0;
  return { x, y, w, h, r: radius, total, at, entryDist, lengths };
}
