import '@fontsource-variable/dm-sans/index.css'
import {
  createIcons,
  MapPin,
  Info,
  Plus,
  Minus,
  Scan,
  Play,
  Pause,
  SlidersHorizontal,
  PanelLeftClose,
  Building2,
  Box,
  Eye,
  Compass,
  SunMedium,
  X,
} from 'lucide'
import { solar } from './solar.js'
import { units } from './plans.js'
import { createScene } from './scene.js'
import notes from './ASSUMPTIONS.md?raw'
const $ = (id) => document.getElementById(id),
  main = document.querySelector('main')
const icons = () =>
  createIcons({
    icons: {
      MapPin,
      Info,
      Plus,
      Minus,
      Scan,
      Play,
      Pause,
      SlidersHorizontal,
      PanelLeftClose,
      Building2,
      Box,
      Eye,
      Compass,
      SunMedium,
      X,
    },
  })
$('rays').innerHTML = Array.from(
  { length: 12 },
  (_, i) => '<path d="M20 2v4" transform="rotate(' + i * 30 + ' 20 20)"/>',
).join('')
icons()
const mobile = matchMedia('(max-width:800px)')
main.classList.toggle('closed', mobile.matches)
const model = createScene(document.querySelector('canvas'), {
  A: $('A'),
  B: $('B'),
  compass: $('compass'),
})
const s = {
  date: new Date().getFullYear() + '-03-21',
  minutes: 570,
  high:
    !mobile.matches && (navigator.deviceMemory || 8) >= 6 && (navigator.hardwareConcurrency || 8) >= 4,
  flat: '',
  doorLayout: $('doorLayout').value,
  eye: false,
  floor: 7,
  north: 0,
  bearing: 86,
  road: 86,
  lat: 12.97,
  lon: 77.59,
}
for (let f = 1; f <= 14; f++) $('floor').add(new Option(f, f))
$('floor').value = s.floor
function stacks() {
  $('stack').replaceChildren()
  for (const id in units) if (id.startsWith($('block').value)) $('stack').add(new Option(id, id))
}
stacks()
function timeString(m) {
  return (
    String(Math.floor(m / 60) % 12 || 12).padStart(2, '0') +
    ':' +
    String(m % 60).padStart(2, '0') +
    (m >= 720 ? ' PM' : ' AM')
  )
}
let points = []
function arc() {
  points = []
  for (let t = 330; t <= 1140; t += 5) {
    const { alt } = solar(s.date, t, s.lat, s.lon)
    points.push([10 + ((t - 330) * 240) / 810, 73 - Math.max(0, alt) * 0.67])
  }
  const path = 'M' + points.join('L')
  $('curve').setAttribute('d', path)
  $('fill').setAttribute('d', path + 'L250 73H10Z')
}
function update(full = false) {
  Object.assign(s, solar(s.date, s.minutes, s.lat, s.lon))
  if (full) {
    $('date').value = s.date
    document
      .querySelectorAll('[data-day]')
      .forEach((b) => b.classList.toggle('on', s.date.endsWith(b.dataset.day)))
    for (const [id, on] of Object.entries({
      high: s.high,
      lite: !s.high,
      campus: !s.flat,
      flat: !!s.flat,
      eye: s.eye,
    })) {
      $(id).classList.toggle('on', on)
      $(id).setAttribute('aria-pressed', on)
    }
    $('unit').hidden = !s.flat
    if (s.flat) {
      const u = units[s.flat]
      $('meta').textContent = u.beds + ' BHK · ' + u.area + ' sq ft · ' + u.facing + ' entry'
    }
    $('eye').querySelector('span').textContent = s.eye ? 'Return to cutaway' : 'Eye-level view'
    $('plus').hidden = $('minus').hidden = s.eye
    $('hint').textContent = s.eye
      ? 'Drag to look around the living room'
      : 'Drag to orbit  ·  Scroll to zoom  ·  Right-drag to pan'
    arc()
    model.apply(s)
  } else model.sun(s)
  $('clock').textContent = timeString(s.minutes)
  $('time').value = s.minutes
  $('time').setAttribute('aria-valuetext', timeString(s.minutes) + ' IST')
  $('time').style.setProperty('--progress', (s.minutes - 330) / 8.1 + '%')
  $('az').textContent = s.az.toFixed(1) + '°'
  $('alt').textContent = s.alt.toFixed(1) + '°'
  $('mini').textContent = 'Az ' + s.az.toFixed(1) + '°   ·   Alt ' + s.alt.toFixed(1) + '°'
  $('daylight').textContent = s.alt > 0 ? 'Daylight' : 'Below horizon'
  const x = 10 + ((s.minutes - 330) * 240) / 810,
    y = 73 - Math.max(0, s.alt) * 0.67
  $('orb').setAttribute('transform', 'translate(' + x + ' ' + y + ')')
  $('vertical').setAttribute('d', 'M' + x + ' ' + y + 'V73')
  $('passed').setAttribute(
    'd',
    'M' + points.slice(0, 1 + Math.floor((s.minutes - 330) / 5)).join('L') + 'L' + x + ' ' + y,
  )
  $('status').textContent =
    (s.flat ? s.flat + ' · Floor ' + s.floor : 'Campus') +
    '  ·  ' +
    new Date(s.date + 'T12:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
}
function inspect() {
  s.flat = $('stack').value
  s.floor = +$('floor').value
  update(true)
}
$('block').onchange = () => {
  stacks()
  inspect()
}
$('stack').onchange = $('floor').onchange = $('flat').onclick = inspect
$('campus').onclick = () => {
  s.eye = false
  s.flat = ''
  update(true)
}
$('eye').onclick = () => {
  s.eye = !s.eye
  update(true)
  if (mobile.matches) collapse()
}
for (const k of ['A', 'B'])
  $(k).onclick = () => {
    $('block').value = k
    stacks()
    inspect()
    if (!mobile.matches) main.classList.remove('closed')
  }
$('high').onclick = $('lite').onclick = (e) => {
  s.high = e.currentTarget.id === 'high'
  update(true)
}
$('date').onchange = (e) => {
  if (e.target.value && e.target.validity.valid) s.date = e.target.value
  update(true)
}
document.querySelectorAll('[data-day]').forEach(
  (b) =>
    (b.onclick = () => {
      s.date = s.date.slice(0, 5) + b.dataset.day
      update(true)
    }),
)
$('doorLayout').onchange = (e) => {
  s.doorLayout = e.target.value
  update(true)
}
$('labels').onchange = (e) => main.classList.toggle('no-labels', !e.target.checked)
function collapse() {
  main.classList.add('closed')
}
$('close').onclick = $('done').onclick = $('shade').onclick = collapse
$('expand').onclick = () => main.classList.remove('closed')
$('reset').onclick = model.reset
$('plus').onclick = () => model.zoom(0.8)
$('minus').onclick = () => model.zoom(1.25)
$('details').innerHTML = notes
  .trim()
  .split('\n\n')
  .map((t) => {
    const [h, ...p] = t.split('\n')
    return '<h2>' + h.slice(3) + '</h2><p>' + p.join(' ') + '</p>'
  })
  .join('')
const calibration = ['lat', 'lon', 'north', 'bearing']
$('location').onclick = $('notes').onclick = () => {
  for (const id of calibration) $(id).value = s[id]
  $('dialog').showModal()
}
$('calibration').onsubmit = (e) => {
  e.preventDefault()
  for (const id of calibration) s[id] = +$(id).value
  s.road = s.bearing - s.north
  $('dialog').close()
  update(true)
}
let playing = false,
  last = 0
function play(on) {
  playing = on
  last = performance.now()
  $('play').innerHTML = '<i data-lucide="' + (on ? 'pause' : 'play') + '"></i>'
  $('play').setAttribute('aria-label', on ? 'Pause' : 'Play day')
  icons()
  if (on && s.minutes === 1140) {
    s.minutes = 330
    update()
  }
}
$('play').onclick = () => play(!playing)
$('time').oninput = (e) => {
  if (playing) play(false)
  s.minutes = +e.target.value
  update()
}
window.addEventListener('keydown', (e) => {
  if ($('dialog').open || ['INPUT', 'SELECT'].includes(e.target.tagName)) return
  if (e.code === 'Space') {
    e.preventDefault()
    play(!playing)
  }
  if (['ArrowLeft', 'ArrowRight'].includes(e.code)) {
    s.minutes = Math.max(330, Math.min(1140, s.minutes + (e.code === 'ArrowRight' ? 5 : -5)))
    update()
  }
})
function loop(now) {
  if (playing && now - last >= 40) {
    s.minutes = Math.min(1140, s.minutes + Math.min(10, Math.floor((now - last) / 40)))
    last = now
    update()
    if (s.minutes === 1140) play(false)
  }
  model.render(now)
  requestAnimationFrame(loop)
}
update(true)
requestAnimationFrame(loop)
