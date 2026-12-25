import * as T from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { H, base, roof, blocks, units, shell, samples, unobstructed } from './plans.js'

const v = (...xyz) => new T.Vector3(...xyz),
  rad = Math.PI / 180
const cube = new T.BoxGeometry(),
  leaf = new T.IcosahedronGeometry(1, 0)
const solid = new T.MeshStandardMaterial({ roughness: 0.94 })
// The shadow pass substitutes a depth material. Clip the hidden masses
// before rasterization in the camera pass to avoid mobile overdraw.
const hidden = new T.ShaderMaterial({
  vertexShader: 'void main(){gl_Position=vec4(2.,2.,2.,1.);}',
  fragmentShader: 'void main(){gl_FragColor=vec4(0.);}',
  colorWrite: false,
  depthWrite: false,
})
const pane = new T.MeshStandardMaterial({ transparent: true, opacity: 0.25, depthWrite: false })
const matrix = new T.Matrix4(),
  color = new T.Color()
function batch(parent, items, mat = solid, geometry = cube, cast = true) {
  if (!items.length) return
  const mesh = new T.InstancedMesh(geometry, mat, items.length)
  items.forEach(([x, y, z, w, h, d, c, angle = 0], i) => {
    matrix
      .makeRotationY(angle)
      .scale(v(w, h, d))
      .setPosition(x, y, z)
    mesh.setMatrixAt(i, matrix)
    mesh.setColorAt(i, color.set(c))
  })
  mesh.receiveShadow = true
  mesh.castShadow = cast
  parent.add(mesh)
}
function clear(group) {
  group.children.forEach((m) => m.dispose())
  group.clear()
}
const building = [],
  windows = []
function put(x, y, z, w, h, d, c) {
  building.push([x, y, z, w, h, d, c])
}
function rebuildShells(doorLayout) {
  building.length = 0
  windows.length = 0
  for (const u of Object.values(units)) {
    const template = []
    shell(u, (...a) => template.push(a), doorLayout)
    for (let f = 1; f <= 14; f++) {
      const level = base + H * (f - 1)
      for (const [x, y, z, w, h, d, c, k] of template) {
        const box = [x, y + level, z, w, h, d, c, 0, u.id, f, k]
        if (k === 'pane') windows.push(box)
        else building.push(box)
        if (f === 14 && k === 'slab') {
          put(x, roof - 0.075, z, w + 0.11, 0.15, d + 0.11, 0xfdf9ef)
          for (let i of [-1, 1]) {
            put(x + (i * w) / 2, roof + 0.5, z, 0.13, 1, d, 0xfff8e7)
            put(x, roof + 0.5, z + (i * d) / 2, w, 1, 0.13, 0xfff8e7)
          }
        }
      }
    }
  }
  for (const [name, { x, z, end }] of Object.entries(blocks)) {
    const len = end - z,
      mid = (z + end) / 2
    for (let i = 0; i <= 14; i++) put(x, base + i * H - 0.08, mid, 2, 0.16, len, 0xf5eedc)
    for (let dz of name === 'A' ? [16, 31.7] : [15.4, 45.7]) {
      put(x - 5, roof / 2 + 1, z + dz, 7.9, roof + 2.0, 4, 0xe2d3bb)
      put(x - 5, roof + 2, z + dz, 8.4, 0.21, 4.5, 0xfff9ef)
      put(x - 5, roof + 2.65, z + dz, 4.1, 1.25, 3, 0xd2c7b5)
    }
    put(x, 1.74, mid, 21.8, 3.48, len, 0x897f71)
    for (let i of [-1, 1]) {
      put(x + i * 11, 1.8, mid, 0.4, 3.6, len, 0xa8907c)
      for (let a = z + 0.5; a < end; a += 4) put(x + i * 11.25, 1.8, a, 0.5, 3.6, 0.58, 0xf5ebd9)
      put(x + i * 11.25, 3.45, mid, 0.85, 0.3, len, 0xf5ebd9)
    }
  }
}
function landscape(group, road) {
  clear(group)
  let seed = 77
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const parts = [],
    leaves = []
  const add = (...a) => parts.push(a)
  const patch = (x, z, w, d, c, y = 0.05) => add(x, y - 0.17, z, w, 0.34, d, c)
  patch(0, 2, 70, 121, 0xaaa98a)
  patch(-13.5, 21, 31, 71, 0xd6cbb7, 0.09)
  patch(13.7, -27, 31, 55, 0xd6cbb7, 0.09)
  patch(0.4, 25, 4, 69, 0xb8ad9e, 0.11)
  patch(17, 28, 28, 52, 0xb6bf89, 0.12)
  patch(-17, -34, 28, 41, 0xb0ba83, 0.13)
  patch(-17, -23, 24, 13, 0xded6bd, 0.17)
  patch(-15, -23, 18, 10, 0x69c6cd, 0.2)
  patch(-22, -24, 7, 7, 0x80d1d2, 0.23)
  patch(-20, -42, 12, 20, 0x618a81, 0.2)
  for (let i of [-1, 1]) {
    patch(-20 + 4 * i, -42, 0.1, 16, 0xffffff, 0.23)
    patch(-20, -42 + 8 * i, 8, 0.1, 0xffffff, 0.23)
    patch(-20, -42 + 3 * i, 8, 0.1, 0xffffff, 0.23)
  }
  add(-20, 0.7, -42, 10, 1, 0.09, 0xfdfbf2)
  for (let i = 0; i < 4; i++) patch(6 + i * 7, 28, 1.45, 51, 0xdbd1b8, 0.18)
  for (let i = 0; i < 5; i++) patch(16.5, 5 + i * 11, 22, 1.5, 0xdbd1b8, 0.19)
  add(0, 2.9, 57, 15, 0.45, 4, 0xb67750)
  for (let i of [-1, 1]) add(6.4 * i, 1.5, 57, 0.6, 3, 3, 0xe6d6bc)
  const a = (90 - road) * rad
  function lane(x, z, w, d, c, y) {
    add(x * Math.cos(a) + z * Math.sin(a), y, 64 - x * Math.sin(a) + z * Math.cos(a), w, 0.15, d, c, a)
  }
  lane(0, 0, 420, 14, 0xccc4b3, 0.21)
  lane(0, 0, 420, 11, 0x898b87, 0.24)
  for (let i of [-1, 1]) lane(0, 4.9 * i, 420, 0.13, 0xfffdfa, 0.255)
  for (let i = -207; i < 210; i += 6) lane(i, 0, 3, 0.16, 0xfff9e6, 0.26)
  function tree(x, z, r) {
    const c = [0x789256, 0x587947, 0x90a862, 0x668656, 0x899451][Math.floor(random() * 5)]
    add(x, 1.25, z, 0.22, 2.5, 0.22, 0x64533d)
    for (let i = 0; i < 5; i++)
      leaves.push([
        x + Math.cos(i * 1.57) * r * 0.43,
        2 + r * (i === 4 ? 1.23 : 0.72 + random() * 0.25),
        z + Math.sin(i * 1.57) * r * 0.43,
        r * 0.78,
        r * (0.68 + random() * 0.43),
        r * 0.84,
        c,
        random() * 6,
      ])
  }
  for (let i = -55; i < 56; i += 3.35) {
    for (let s of [-1, 1]) tree(s * (32 + random() * 2), i, 1.1 + random() * 1.8)
  }
  for (let i = -31; i < 31; i += 3.5) {
    tree(i, -57, 1 + random() * 2)
    if (Math.abs(i) > 7) tree(i, 55 - i * Math.tan(a), 1.1 + random())
  }
  for (let i = 0; i < 40; i++) {
    tree(8 + Math.floor(random() * 3) * 7 + random() * 2, 4 + random() * 45, 0.9 + random() * 1.45)
    tree(-7 - random() * 4, -31 - random() * 22, 0.8 + random() * 1.3)
  }
  for (let i = -54; i < 55; i += 5) tree(i, 74 - i * Math.tan(a), 1 + random() * 1.5)
  batch(group, parts)
  batch(group, leaves, solid, leaf)
}
export function createScene(canvas, labels) {
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true })
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFSoftShadowMap
  renderer.shadowMap.autoUpdate = false
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(36, 1, 0.035, 1600)
  const controls = new OrbitControls(camera, canvas)
  controls.enableDamping = true
  controls.dampingFactor = 0.14
  const light = new T.DirectionalLight(0xffead0, 2.4),
    sky = new T.HemisphereLight(0xfffbf5, 0xd4d9df, 1.72)
  light.castShadow = true
  scene.add(sky, light, light.target)
  const ground = new T.Mesh(
    new T.PlaneGeometry(2200, 2200),
    new T.MeshStandardMaterial({ color: 0xebe8de }),
  )
  ground.rotation.x = -Math.PI / 2
  ground.position.y = -0.03
  ground.receiveShadow = true
  const site = new T.Group(),
    shells = new T.Group()
  scene.add(site, shells, ground)
  let markers = [],
    state = {},
    focus = v(),
    dirty = true,
    flight,
    eye = false,
    drag,
    theta,
    pitch
  const redraw = () => (dirty = true)
  controls.addEventListener('change', redraw)
  controls.addEventListener('start', () => (flight = null))
  function apply(s, reset = false) {
    const change = s.flat !== state.flat || s.floor !== state.floor || s.eye !== state.eye
    const u = units[s.flat],
      level = base + (s.floor - 1) * H
    if (s.road !== state.road) landscape(site, s.road)
    const doorsChanged = s.doorLayout !== state.doorLayout
    if (doorsChanged || !building.length) rebuildShells(s.doorLayout)
    if (change || doorsChanged || !shells.children.length) {
      clear(shells)
      markers.forEach((p) => p.tag.remove())
      markers = u && !s.eye ? samples(u, s.floor) : []
      markers.forEach((p) => {
        p.tag = document.createElement('span')
        p.tag.className = 'room'
        p.tag.textContent = p.name
        canvas.parentElement.append(p.tag)
      })
      site.visible = !u
      ground.visible = !u
      scene.background = new T.Color(u ? (s.eye ? 0xc9e1ee : 0xe9e8e2) : 0xebe8de)
      const visible = [],
        casters = [],
        panes = []
      const selected = (b) => !u || (b[8] === u.id && b[9] === s.floor)
      for (const b of building) {
        if (selected(b) && !(u && !s.eye && b[10] === 'lintel')) visible.push(b)
        else if (
          s.eye &&
          ((b[8] === u.id && b[9] === s.floor + 1 && b[10] === 'slab') ||
            (!b[8] && b[1] === roof - 0.075 && s.floor === 14))
        )
          visible.push(b)
        else casters.push(b)
      }
      batch(shells, visible)
      batch(shells, casters, hidden)
      for (const b of windows) if (selected(b)) panes.push(b)
      batch(shells, panes, u ? pane : solid, cube, false)
      focus = u ? v(u.x + (u.side * u.width) / 2, level + 0.75, u.z + u.depth / 2) : v(0, 17, 2)
    }
    if (s.high !== state.high || change) {
      const sz = Math.min(renderer.capabilities.maxTextureSize, s.high ? 4096 : u ? 2048 : 1024)
      light.shadow.mapSize.set(sz, sz)
      light.shadow.map?.dispose()
      light.shadow.map = null
    }
    const first = !state.date
    state = { ...s }
    if (first || change || reset) frame(first || s.eye || eye)
    if (first || change || renderer.getPixelRatio() !== Math.min(devicePixelRatio, s.high ? 2 : 1.25))
      resize(false)
    sun(s)
  }
  function frame(instant) {
    const u = units[state.flat]
    eye = state.eye
    controls.enabled = !eye
    const distance = u ? 28 : 189
    const offset = (u ? v(0.085, 1, 0.42) : v(1, 0.77, 0.87))
      .normalize()
      .multiplyScalar(distance * Math.max(1, (u ? 0.86 : 1.04) / camera.aspect))
    const dest = focus.clone().add(offset)
    controls.minDistance = u ? 4 : 30
    controls.maxDistance = Math.max(u ? 60 : 320, offset.length() * 1.6)
    controls.maxPolarAngle = Math.PI * 0.495
    if (eye) {
      camera.position.set(
        u.x + u.side * 0.85,
        base + (state.floor - 1) * H + 1.55,
        u.z + (u.beds === 2 ? 1.25 : 5.23),
      )
      theta = u.side * (u.beds === 2 ? Math.PI * 0.72 : Math.PI / 2)
      pitch = -0.08
      look()
      flight = null
    } else if (instant) {
      controls.target.copy(focus)
      camera.position.copy(dest)
      flight = null
      controls.update()
    } else
      flight = {
        from: camera.position.clone(),
        target: controls.target.clone(),
        dest,
        start: performance.now(),
      }
    redraw()
  }
  function look() {
    camera.lookAt(
      camera.position
        .clone()
        .add(v(Math.sin(theta) * Math.cos(pitch), Math.sin(pitch), -Math.cos(theta) * Math.cos(pitch))),
    )
    redraw()
  }
  canvas.addEventListener('pointerdown', (e) => {
    if (eye) {
      canvas.setPointerCapture(e.pointerId)
      drag = [e.clientX, e.clientY]
    }
  })
  canvas.addEventListener('pointermove', (e) => {
    if (!eye || !drag) return
    theta -= (e.clientX - drag[0]) * 0.006
    pitch = T.MathUtils.clamp(pitch + (e.clientY - drag[1]) * 0.006, -1.5, 1.5)
    drag = [e.clientX, e.clientY]
    look()
  })
  canvas.addEventListener('lostpointercapture', () => (drag = null))
  function resize(reframe = true) {
    const w = canvas.parentElement.clientWidth,
      h = canvas.clientHeight
    const left = canvas.clientWidth - w
    camera.near = eye ? 0.035 : state.flat ? 0.15 : 2
    camera.aspect = w / h
    camera.fov = eye ? 75 : 36
    camera.setViewOffset(w, h, -left, eye ? 0 : Math.min(44, h * 0.05), w + left, h)
    renderer.setPixelRatio(Math.min(devicePixelRatio, state.high ? 2 : 1.25))
    renderer.setSize(w + left, h, false)
    if (reframe) frame(true)
    redraw()
  }
  new ResizeObserver(() => resize()).observe(canvas.parentElement)
  function sun({ az, alt, north, flat }) {
    const a = (az - north) * rad,
      b = alt * rad
    light.target.position.copy(focus)
    const toSun = v(Math.sin(a) * Math.cos(b), Math.sin(b), -Math.cos(a) * Math.cos(b))
    light.position.copy(focus).addScaledVector(toSun, 185)
    for (const p of markers) {
      const lit = unobstructed(p, toSun, building)
      p.tag.classList.toggle('lit', lit)
      p.tag.setAttribute('aria-label', p.name + (lit ? ' in direct sun' : ' in shade'))
    }
    const range = flat ? 9.6 : 89
    Object.assign(light.shadow.camera, {
      left: -range,
      right: range,
      bottom: -range,
      top: range,
      near: 1,
      far: 360,
    })
    light.shadow.camera.updateProjectionMatrix()
    light.shadow.normalBias = flat ? 0.012 : 0.06
    light.shadow.bias = flat ? -0.000012 : -0.00007
    const day = T.MathUtils.smoothstep(alt, -7, 8)
    sky.intensity = (flat ? 1.15 : 1.51) * (0.25 + 0.75 * day)
    light.intensity = alt > 0 ? 2.55 * Math.min(1, alt / 5) : 0
    light.color.set(0xffb66a).lerp(color.set(0xfff5e6), T.MathUtils.smoothstep(alt, 1, 38))
    renderer.shadowMap.needsUpdate = true
    redraw()
  }
  function render(now) {
    if (flight) {
      const p = T.MathUtils.smoothstep(now - flight.start, 0, 580)
      controls.target.lerpVectors(flight.target, focus, p)
      camera.position.lerpVectors(flight.from, flight.dest, p)
      if (p === 1) flight = null
      redraw()
    }
    if (!eye) controls.update()
    if (!dirty) return
    dirty = false
    renderer.render(scene, camera)
    for (const [k, b] of Object.entries(blocks)) {
      const p = v(b.x, roof + 2, (b.z + b.end) / 2).project(camera)
      labels[k].hidden = !!state.flat || p.z > 1 || p.z < -1
      labels[k].style.left =
        ((p.x + 1) * canvas.clientWidth) / 2 -
        canvas.clientWidth +
        canvas.parentElement.clientWidth +
        'px'
      labels[k].style.top = (1 - p.y) * 50 + '%'
    }
    const dir = camera.getWorldDirection(v())
    for (const point of markers) {
      const p = v(point.x, point.y + 0.35, point.z).project(camera)
      point.tag.hidden = !!flight || dir.y > -0.5 || Math.abs(p.z) > 1
      point.tag.style.left =
        ((p.x + 1) * canvas.clientWidth) / 2 -
        canvas.clientWidth +
        canvas.parentElement.clientWidth +
        'px'
      point.tag.style.top = (1 - p.y) * 50 + '%'
    }
    labels.compass.style.transform =
      'rotate(' + (-Math.atan2(dir.x, -dir.z) / rad - state.north) + 'deg)'
  }
  resize(false)
  return {
    apply,
    sun,
    render,
    reset: () => frame(eye),
    zoom(scale) {
      flight = null
      camera.position.sub(controls.target).multiplyScalar(scale).add(controls.target)
      controls.update()
    },
  }
}
