// NOAA solar coordinates, geometric altitude, civil clock in IST.
export function solar(date, minutes, lat, lon) {
  const rad = Math.PI / 180,
    sin = (x) => Math.sin(x * rad),
    cos = (x) => Math.cos(x * rad)
  const jd = Date.parse(date + 'T00:00:00Z') / 86400000 + 2440587.5 + (minutes - 330) / 1440
  const t = (jd - 2451545) / 36525
  const l = (280.46646 + t * (36000.76983 + 0.0003032 * t)) % 360
  const m = 357.52911 + t * (35999.05029 - 0.0001537 * t)
  const e = 0.016708634 - t * (0.000042037 + 0.0000001267 * t)
  const c =
    sin(m) * (1.914602 - t * (0.004817 + 0.000014 * t)) +
    sin(2 * m) * (0.019993 - 0.000101 * t) +
    sin(3 * m) * 0.000289
  const omega = 125.04 - 1934.136 * t
  const lambda = l + c - 0.00569 - 0.00478 * sin(omega)
  const ob =
    23 + (26 + (21.448 - t * (46.815 + t * (0.00059 - 0.001813 * t))) / 60) / 60 + 0.00256 * cos(omega)
  const dec = Math.asin(sin(ob) * sin(lambda)) / rad
  const y = Math.tan((ob * rad) / 2) ** 2
  const eq =
    (4 / rad) *
    (y * sin(2 * l) -
      2 * e * sin(m) +
      4 * e * y * sin(m) * cos(2 * l) -
      0.5 * y * y * sin(4 * l) -
      1.25 * e * e * sin(2 * m))
  const h = (minutes + eq + 4 * lon - 330) / 4 - 180
  const alt = Math.asin(sin(lat) * sin(dec) + cos(lat) * cos(dec) * cos(h)) / rad
  const az = (Math.atan2(sin(h), cos(h) * sin(lat) - Math.tan(dec * rad) * cos(lat)) / rad + 540) % 360
  return { alt, az }
}
