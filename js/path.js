/** Clockwise rounded-rect loop. t=0 is the bottom-left of the bottom straight, going right. */

export function makeLoopPath({ x, y, w, h, r }) {
  const radius = Math.max(1, Math.min(r, w / 2, h / 2));
  const sw = Math.max(0, w - 2 * radius);
  const sh = Math.max(0, h - 2 * radius);
  const arc = (Math.PI / 2) * radius;
  const lengths = [sw, arc, sh, arc, sw, arc, sh, arc];
  const total = lengths.reduce((a, b) => a + b, 0);

  function at(dist) {
    let d = ((dist % total) + total) % total;
    // 0 bottom straight L->R
    if (d <= lengths[0]) {
      const t = sw ? d / sw : 0;
      return { x: x + radius + t * sw, y: y + h, angle: 0, side: "bottom", straight: true };
    }
    d -= lengths[0];
    // 1 BR corner
    if (d <= lengths[1]) {
      const a = 0.5 * Math.PI + (d / arc) * 0.5 * Math.PI; // π/2 -> π ? wait
      // going right then up: from heading east to heading north
      // corner center: (x+w-r, y+h-r)
      // start angle: 90° (down) ... clockwise from bottom end: we arrive going right, so we start at angle 90° (south of center? )
      // Center of BR: (x+w-r, y+h-r). Bottom straight ends at (x+w-r, y+h) which is south of center.
      // Clockwise from south: south -> west? No, clockwise around the RECT means at BR we go from going right (along bottom) to going up (along right).
      // That's COUNTERCLOCKWISE around the corner center? 
      // Point south of center: (cx, cy+r). Moving toward east? We're at (cx, cy+r) going +x, next we want to be at (cx+r, cy) going -y (up).
      // From angle = π/2 (south) to angle = 0 (east), decreasing angle = counterclockwise around the corner.
      // Yes: the path around the outer rect clockwise is counterclockwise around each corner center... 
      // Wait: clockwise around the rectangle: bottom L->R, right B->T (up), top R->L, left T->B.
      // BR corner: from (cx, cy+r) [bottom] to (cx+r, cy) [right]. Angle from +90° (down) to 0° (right). That's decreasing, CCW around corner.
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
    // 2 right straight bottom->top (up, -y)
    if (d <= lengths[2]) {
      const t = sh ? d / sh : 0;
      return { x: x + w, y: y + h - radius - t * sh, angle: -Math.PI / 2, side: "right", straight: true };
    }
    d -= lengths[2];
    // 3 TR corner: from (cx+r, cy) east to (cx, cy-r) north. Center (x+w-r, y+r). Angle 0 -> -π/2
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
    // 4 top straight R->L
    if (d <= lengths[4]) {
      const t = sw ? d / sw : 0;
      return { x: x + w - radius - t * sw, y: y, angle: Math.PI, side: "top", straight: true };
    }
    d -= lengths[4];
    // 5 TL corner: from (cx, cy-r) north to (cx-r, cy) west. Center (x+r, y+r). Angle -π/2 -> -π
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
    // 6 left straight top->bottom (+y)
    if (d <= lengths[6]) {
      const t = sh ? d / sh : 0;
      return { x: x, y: y + radius + t * sh, angle: Math.PI / 2, side: "left", straight: true };
    }
    d -= lengths[6];
    // 7 BL corner: from (cx-r, cy) west to (cx, cy+r) south. Center (x+r, y+h-r). Angle π -> π/2
    const ang = Math.PI - (d / arc) * (Math.PI / 2);
    return {
      x: x + radius + Math.cos(ang) * radius,
      y: y + h - radius + Math.sin(ang) * radius,
      angle: ang - Math.PI / 2,
      side: "corner",
      straight: false,
    };
  }

  const entryDist = 0; // start of bottom straight, just after BL corner

  return { x, y, w, h, r: radius, total, at, entryDist, lengths };
}
