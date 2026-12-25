import test from 'node:test'
import assert from 'node:assert/strict'
import { solar } from './solar.js'
import { H, units, shell, samples, unobstructed } from './plans.js'

test('Bengaluru solar noon is north in June and south in December', () => {
  const summer = solar('2026-06-21', 740, 12.97, 77.59)
  const winter = solar('2026-12-21', 740, 12.97, 77.59)
  assert.ok(summer.alt > 79 && summer.alt < 80 && summer.az < 3)
  assert.ok(winter.alt > 53 && winter.alt < 54 && Math.abs(winter.az - 180) < 2)
})
test('IST equinox sunrise, morning and evening', () => {
  const position = (t) => solar('2026-03-21', t, 12.97, 77.59)
  assert.ok(position(330).alt < 0 && position(1140).alt < 0)
  assert.ok(Math.abs(position(387).alt) < 1)
  assert.ok(position(540).az < 110 && position(960).az > 240)
})
test('each typical flat has real openings and samples below the upper slab', () => {
  assert.equal(Object.keys(units).length, 16)
  for (const unit of Object.values(units)) {
    const boxes = [],
      panes = []
    shell(unit, (x, y, z, w, h, d, c, k) => {
      for (const dim of [w, h, d]) assert.ok(dim > 0 && Number.isFinite(dim))
      if (k === 'pane') panes.push([x, y, z])
      else boxes.push([x, y + 3.6, z, w, h, d])
    })
    assert.ok(panes.length >= 5, unit.id)
    const upper = boxes.map(([x, y, z, ...rest]) => [x, y + H, z, ...rest])
    for (const p of samples(unit, 1)) {
      const up = { x: 0, y: 1, z: 0 }
      assert.equal(unobstructed(p, up, boxes), true, unit.id + p.name)
      assert.equal(unobstructed(p, up, upper), false, unit.id + p.name)
    }
  }
})
test('morning ray enters east balcony while opposite and overhead rays are blocked', () => {
  const boxes = []
  shell(units.A1, (x, y, z, w, h, d, c, k) => {
    if (k !== 'pane') for (const dy of [3.6, 3.6 + H]) boxes.push([x, y + dy, z, w, h, d])
  })
  const point = { x: units.A1.x + 6, y: 3.65, z: units.A1.z + 5.25 }
  assert.equal(unobstructed(point, { x: 1, y: 0.5, z: 0 }, boxes), true)
  assert.equal(unobstructed(point, { x: -1, y: 0.5, z: 0 }, boxes), false)
  assert.equal(unobstructed(point, { x: 1, y: 3, z: 0 }, boxes), false)
})

// Inspect the actual boxes sent to Three.js in west-to-east plan coordinates.
function geometry(id, layout) {
  const u = units[id],
    west = Math.min(u.x, u.x + u.side * u.width)
  const boxes = []
  shell(
    u,
    (x, y, z, w, h, d, c, kind) =>
      boxes.push({
        left: x - west - w / 2,
        right: x - west + w / 2,
        north: z - u.z - d / 2,
        south: z - u.z + d / 2,
        bottom: y - h / 2,
        top: y + h / 2,
        c,
        kind,
      }),
    layout,
  )
  return boxes
}
function at(boxes, x, y, z) {
  return boxes.filter(
    (b) => b.left < x && x < b.right && b.north < z && z < b.south && b.bottom < y && y < b.top,
  )
}
test('north-facing entries share the north wall with a separate living window', () => {
  for (const id of ['A2', 'A3', 'B3']) {
    const boxes = geometry(id)
    assert.equal(at(boxes, 0.75, 1, 0)[0].c, 0x886346, id)
    assert.equal(at(boxes, 2.05, 1.35, 0)[0].kind, 'pane', id)
    assert.equal(at(boxes, 0.75, -0.05, -0.5)[0].kind, 'slab', id)
    assert.equal(at(boxes, 0, 1, 0.75)[0].c, 0xfff9eb, id)
  }
})
test('south main bedroom windows meet the bathroom partition', () => {
  for (const id of ['A1', 'A2', 'A3', 'B1', 'B2', 'B3', 'B4']) {
    const boxes = geometry(id),
      depth = units[id].depth
    const window = boxes.find((b) => b.kind === 'pane' && b.south > depth && b.left < 3)
    const partition = boxes.find(
      (b) =>
        b.left > 3 &&
        b.left < 4.4 &&
        b.south >= depth - 0.001 &&
        b.south - b.north > 0.3 &&
        b.right - b.left < 0.11,
    )
    assert.ok(Math.abs(window.right - partition.left) < 1e-6, id)
  }
})
test('east–west bedroom doors have clear openings, retained headers and no duplicate side door', () => {
  for (const id of Object.keys(units)) {
    const u = units[id],
      boxes = geometry(id)
    const master = { two: 3.5, smart: 4.12, large: 4.4, six: 4.05 }[u.type]
    const top = u.type === 'two' ? 5.1 : u.type === 'six' ? 5.8 : 7.15
    const entrances = [[master - 0.5, top]]
    if (u.beds === 3) entrances.push([3, 3.65], [u.type === 'large' ? 7.15 : 5.5, 3.65])
    for (const [x, z] of entrances) {
      assert.equal(at(boxes, x, 1, z).length, 0, id)
      assert.equal(at(boxes, x, 2.5, z)[0].kind, 'lintel', id)
    }
    assert.equal(at(boxes, master, 1, top + 0.5).length, 1, id)
    const drawing = geometry(id, 'drawing')
    assert.equal(at(drawing, master, 1, top + 0.5).length, 0, id)
    assert.equal(at(drawing, master - 0.5, 1, top).length, 1, id)
  }
})

test('bedroom panels swing into the rooms without moving the B4 entry or attached bath', () => {
  for (const unit of Object.values(units)) {
    const leaves = geometry(unit.id).filter((b) => b.kind === 'bedroomLeaf')
    assert.equal(leaves.length, unit.beds, unit.id)
    for (const leaf of leaves) {
      assert.ok(leaf.right - leaf.left < 0.04 && leaf.south - leaf.north > 0.85, unit.id)
    }
    assert.equal(leaves.filter((leaf) => leaf.north > 5).length, 1, unit.id)
  }
  for (const layout of ['east-west', 'drawing']) {
    const boxes = geometry('B4', layout)
    assert.equal(at(boxes, 0, 1, 4.4)[0].c, 0x886346)
    assert.equal(at(boxes, 4.12, 1, 9.3).length, 0)
    assert.equal(at(boxes, 4.12, 2.55, 9.3)[0].kind, 'lintel')
  }
})
