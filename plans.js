// Plan coordinates in metres. Local u increases from corridor toward facade,
// v increases toward the road. Origins measured from DD.101 (2x PDF render).
export const H = 3.05,
  base = 3.6,
  roof = base + 14 * H
export const blocks = { A: { x: 13.7, z: -50.8, end: -3.7 }, B: { x: -13.7, z: -9.6, end: 52.5 } }
export const units = {}
function stack(id, side, row, type, area, facing) {
  const b = blocks[id[0]],
    big = type === 'large',
    small = type === 'two' || type === 'six'
  units[id] = {
    id,
    side,
    x: b.x + side,
    z: b.z + row / 38.6,
    type,
    area,
    facing,
    width: big ? 10.15 : type === 'two' ? 8.35 : type === 'six' ? 8.4 : 8.5,
    depth: small ? 9.15 : 11,
    beds: small ? 2 : 3,
  }
}
stack('A1', 1, 45, 'smart', 1405, 'West')
stack('A2', 1, 538, 'two', 1175, 'North')
stack('A3', 1, 968, 'two', 1175, 'North')
stack('A4', 1, 1384, 'large', 1690, 'West')
stack('A5', -1, 1384, 'large', 1690, 'East')
stack('A6', -1, 705, 'six', 1190, 'East')
stack('A7', -1, 45, 'smart', 1410, 'East')
stack('B1', 1, 46, 'large', 1675, 'West')
stack('B2', 1, 535, 'smart', 1410, 'West')
stack('B3', 1, 1020, 'two', 1175, 'North')
stack('B4', 1, 1437, 'smart', 1410, 'West')
stack('B5', 1, 1918, 'large', 1690, 'West')
stack('B6', -1, 1918, 'large', 1690, 'East')
stack('B7', -1, 1185, 'smart', 1410, 'East')
stack('B8', -1, 710, 'smart', 1410, 'East')
stack('B9', -1, 46, 'large', 1675, 'East')

const plaster = 0xfff9eb,
  trim = 0xfaf5e7,
  clay = 0xc47852,
  iron = 0x414747,
  glass = 0x536875
export function shell(unit, put, doorLayout = 'east-west') {
  const { side: s, width: w, depth: d, type, id } = unit
  const big = type === 'large',
    two = type === 'two',
    six = type === 'six',
    small = two || six
  const sideDoors = doorLayout === 'drawing'
  const endNorth = unit.area === 1675
  const middle = two ? 3.2 : six ? 3.15 : 3.65
  const bottom = two ? 5.7 : six ? 5.8 : 7.15
  const recess = w - (big ? 1.8 : two ? 1.2 : 1.5)
  const bedDeck = !big && (s === 1 || !two)
  const outer = bedDeck && s === 1 ? w + 1.2 : w
  const back = bedDeck && s === -1 ? w + 1.2 : w
  // Rectangular spans with actual gaps. "pane" is a visual proxy only.
  function rect(a, b, c, e, low, high, color, kind) {
    if (b - a > 0.001 && e - c > 0.001 && high > low)
      put(
        unit.x + (s * (a + b)) / 2,
        (high + low) / 2,
        unit.z + (c + e) / 2,
        b - a,
        high - low,
        e - c,
        color,
        kind,
      )
  }
  function line(vertical, u, start, end, thickness, low, high, color, kind) {
    const a = u - thickness / 2,
      b = u + thickness / 2
    if (vertical) rect(a, b, start, end, low, high, color, kind)
    else rect(start, end, a, b, low, high, color, kind)
  }
  function wall(vertical, u, start, end, holes = [], external = true, color = plaster) {
    const t = external ? 0.15 : 0.1
    const span = (a, b, l = 0, h = H - 0.15) => line(vertical, u, a, b, t, l, h, color)
    let p = start
    for (const [a, b, k, swing, hingeAtEnd] of holes) {
      const sill = { win: 0.9, vent: 1.55, utility: 1 }[k] || 0
      const head = k === 'slide' ? 2.4 : k === 'entry' ? 2.44 : 2.1
      span(p, a)
      span(a, b, 0, sill)
      line(
        vertical,
        u,
        a,
        b,
        t,
        head,
        H - 0.15,
        color,
        k === 'door' || k === 'entry' ? 'lintel' : undefined,
      )
      p = b
      if (k === 'door') {
        // A fully open 35 mm bedroom leaf is perpendicular to its host wall.
        if (swing) {
          const hinge = hingeAtEnd ? b - 0.02 : a + 0.02
          const tip = u + swing * (b - a)
          line(
            !vertical,
            hinge,
            Math.min(u, tip),
            Math.max(u, tip),
            0.035,
            0.01,
            head,
            0xb5835a,
            'bedroomLeaf',
          )
        }
        continue
      }
      if (k === 'entry') {
        line(vertical, u, a, b, 0.055, 0, head, 0x886346)
        continue
      }
      line(vertical, u, a, b, 0.025, sill, head, glass, 'pane')
      for (const x of [a, (a + b) / 2, b])
        line(vertical, u, x - 0.024, x + 0.024, 0.07, sill, head, iron)
      for (const y of [sill, head]) line(vertical, u, a, b, 0.08, y, y + 0.05, iron)
    }
    span(p, end)
  }
  const V = (...args) => wall(true, ...args),
    Z = (...args) => wall(false, ...args)
  function rail(v, u, a, b) {
    line(v, u, a, b, 0.09, 1.04, 1.1, iron)
    line(v, u, a, b, 0.13, 0, 0.18, trim)
    for (let i = a; i <= b; i += 0.28) line(v, u, i, i + 0.03, 0.034, 0.18, 1.05, iron)
    line(v, u, a, b, 0.18, -0.17, 0.09, clay)
  }
  rect(-0.075, w + 0.075, -0.075, d + 0.075, -0.15, 0, 0xe2d7c3, 'slab')
  if (outer > w) {
    rect(w, outer, 0, middle, -0.15, 0, trim, 'slab')
    rail(true, outer, 0, middle)
    rail(false, 0, w, outer)
  }
  if (back > w) {
    rect(w, back, bottom, d, -0.15, 0, trim, 'slab')
    rail(true, back, bottom, d)
    rail(false, d, w, back)
  }
  rail(true, w, middle, bottom)
  // DD.101 keeps the main suite west of the bathroom on BOTH corridor sides.
  // Map distances measured from the west wall back to corridor coordinates.
  const west = (distance) => (s > 0 ? distance : w - distance)
  const westSpan = (a, b) => (s > 0 ? [a, b] : [w - b, w - a])
  if (big) {
    const v = endNorth ? 0 : d,
      edge = v + (endNorth ? -1.2 : 1.2)
    const [a, b] = endNorth ? westSpan(w - 3.6, w) : westSpan(0, 4.5)
    rect(a, b, Math.min(v, edge), Math.max(v, edge), -0.15, 0, trim, 'slab')
    rail(false, edge, a, b)
    for (const u of [a, b]) rail(true, u, Math.min(v, edge), Math.max(v, edge))
  }
  const second = big ? 6.65 : 5
  const northHoles = []
  if (two) {
    // A2, A3 and B3 turn the corner off the common passage.
    const previous = units[id[0] + (Number(id[1]) - 1)]
    const gap = unit.z - previous.z - previous.depth
    rect(0, 1.45, -gap, 0, -0.15, 0, trim, 'slab')
    rail(true, 1.45, -gap, 0)
    northHoles.push([0.25, 1.25, 'entry'], [1.55, 3.05, 'win'])
  } else {
    if (!endNorth || s > 0) northHoles.push([0.25, 1.75, 'win'])
    if (endNorth) northHoles.push([...westSpan(w - 2.8, w - 0.8), 'slide'])
    if (id === 'A7') northHoles.push([w - 2.45, w - 0.85, 'win'])
  }
  northHoles.push([3.82, 4.57, 'vent'])
  if (big) northHoles.push([5.3, 6.15, 'vent'])
  Z(
    0,
    0,
    w,
    northHoles.sort((a, b) => a[0] - b[0]),
  )
  const entry = six ? 0.24 : ['B2', 'A5', 'A7', 'B6', 'B9'].includes(id) ? 5.91 : 3.9
  V(0, 0, d, two ? [] : [[entry, entry + 1, 'entry']])
  V(w, 0, middle, endNorth && s > 0 ? [] : [[0.6, middle - 0.6, outer > w ? 'slide' : 'win']])
  Z(middle, recess, outer)
  V(recess, middle, bottom, [[middle + 0.35, bottom - 0.35, 'slide']])
  Z(bottom, recess, back)
  const westWindow = id === 'B9' ? [[8.25, 9.75, 'win']] : []
  V(
    w,
    bottom,
    d,
    back > w ? [[bottom + 0.6, d - 0.6, 'slide']] : westWindow,
    true,
    s < 0 ? 0xf4ecdd : clay,
  )
  const master = big ? 4.4 : two ? 3.5 : six ? 4.05 : 4.12
  const bath = master + 1.6,
    bathTop = d - (six ? 2.4 : 2.55)
  const southHoles = [
    [...westSpan(master + 0.37, master + 1.23), 'vent'],
    [...westSpan(bath + 0.33, w - 0.36), 'utility'],
  ]
  if (big && !endNorth) southHoles.push([...westSpan(1.2, 3.3), 'slide'])
  else if (s > 0) {
    // Flush with the finished face of the 100 mm bathroom partition.
    const jamb = master - 0.05
    southHoles.push([jamb - 1.5, jamb, 'win'])
  }
  Z(
    d,
    0,
    w,
    southHoles.sort((a, b) => a[0] - b[0]),
  )
  // North bedrooms and toilets
  if (!small) {
    // Both bedrooms open into the central recess below the toilet(s).
    const passageDoor = (swing) => (sideDoors ? [[2.63, 3.48, 'door', swing, true]] : [])
    Z(middle, 0, 3.5, sideDoors ? [] : [[2.55, 3.45, 'door', -1, true]], false)
    V(3.5, 0, middle, passageDoor(-1), false)
    if (big) {
      V(5.08, 0, 2.55, [], false)
      Z(2.55, 3.5, 5.08, [[3.7, 4.48, 'door']], false)
      Z(2.55, 5.08, 6.65, [[5.49, 6.27, 'door']], false)
    } else Z(2.55, 3.5, 5, [[3.86, 4.64, 'door']], false)
    V(second, 0, middle, passageDoor(1), false)
    Z(
      middle,
      second,
      recess,
      sideDoors ? [] : [[second + 0.05, second + 0.95, 'door', -1, false]],
      false,
    )
  } else {
    V(3.5, 0, 2.6, [], false)
    V(5.1, 0, middle, [], false)
    Z(2.6, 3.5, 5.1, [[3.76, 4.54, 'door']], false)
    Z(middle, 5.1, recess, [[5.15, 6.05, 'door', -1, false]], false)
    if (six) Z(5.1, 0, 1.95, [], false)
  }
  const mTop = two ? 5.1 : bottom
  Z(
    mTop,
    ...westSpan(0, master),
    sideDoors ? [] : [[...westSpan(master - 0.95, master - 0.05), 'door', 1, s > 0]],
    false,
  )
  const doorStart = mTop + (two ? 0.18 : 0.07)
  V(
    west(master),
    mTop,
    d,
    [
      ...(sideDoors ? [[doorStart, doorStart + (six ? 0.8 : 0.85), 'door', -s, true]] : []),
      [bathTop + 0.44, bathTop + 1.25, 'door'],
    ],
    false,
  )
  Z(bathTop, ...westSpan(master, bath), [], false)
  V(west(bath), bathTop, d, [], false)
  Z(d - 1.2, ...westSpan(bath, w), [[...westSpan(bath + 0.6, bath + 1.5), 'door']], false)
  // balcony piers and slab edge
  for (const v of [middle, bottom]) rect(w - 0.13, w + 0.12, v - 0.095, v + 0.095, 0, H, trim)
  rect(w, w + 0.09, bottom, d, -0.16, 0.02, trim)
}

// Sample centres on the finished floor, inset from walls and doors.
export function samples(u, floor) {
  const two = u.beds === 2
  const points = [
    ['Living', two ? 1.7 : 3, two ? 3 : 5.2],
    ['Dining', u.width - 2.15, two ? 4.53 : 5.2],
    ['Main bed', u.side > 0 ? 1.9 : u.width - 1.9, u.depth - 1.85],
    ['Kitchen', u.side > 0 ? u.width - 1.3 : 1.3, u.depth - 2.25],
    ['Bed 2', u.width - 1.15, 1.7],
  ]
  if (!two) points.push(['Bed 3', 1.75, 1.7])
  return points.map(([name, a, b]) => ({
    name,
    x: u.x + u.side * a,
    y: base + (floor - 1) * H + 0.05,
    z: u.z + b,
  }))
}

// Slab ray / box test. Glass is omitted from the solid list.
export function unobstructed(p, dir, boxes) {
  if (dir.y <= 0) return false
  const ix = 1 / (dir.x || 1e-12),
    iy = 1 / dir.y,
    iz = 1 / (dir.z || 1e-12)
  for (const box of boxes) {
    const y = box[1] - p.y,
      h = box[4] / 2
    if (y + h <= 0) continue
    const x = box[0] - p.x,
      w = box[3] / 2
    const near = Math.max(0, (y - h) * iy, (x - Math.sign(ix) * w) * ix)
    const far = Math.min((y + h) * iy, (x + Math.sign(ix) * w) * ix)
    if (near > far) continue
    const z = box[2] - p.z,
      d = box[5] / 2
    if (Math.max(near, (z - Math.sign(iz) * d) * iz) <= Math.min(far, (z + Math.sign(iz) * d) * iz))
      return false
  }
  return true
}
