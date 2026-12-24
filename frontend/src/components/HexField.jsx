import { useEffect, useRef } from 'react'

/** A honeycomb, from the logo's shape, that lights up around the pointer.
    Without a pointer, the light drifts on its own. */
export default function HexField() {
  const ref = useRef(null)
  useEffect(() => {
    const canvas = ref.current
    const area = canvas.parentElement
    const g = canvas.getContext('2d')
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches
    const R = 34
    let w, h, cells, frame = 0, visible = true
    const light = { x: 0, y: 0 }
    let target = null

    const hex = (x, y, r) => {
      g.beginPath()
      for (let i = 0; i < 6; i++) {
        const a = (Math.PI / 3) * i + Math.PI / 6
        g.lineTo(x + r * Math.cos(a), y + r * Math.sin(a))
      }
      g.closePath()
    }
    const draw = (t) => {
      const goal = target || { x: w * (0.5 + 0.38 * Math.sin(t / 3100)), y: h * (0.45 + 0.32 * Math.cos(t / 2300)) }
      light.x += (goal.x - light.x) * 0.09
      light.y += (goal.y - light.y) * 0.09
      g.clearRect(0, 0, w, h)
      for (const [x, y] of cells) {
        const near = Math.max(0, 1 - Math.hypot(x - light.x, y - light.y) / 340)
        hex(x, y, R - 3)
        g.strokeStyle = `rgba(74,180,255,${0.1 + near * 0.8})`
        g.stroke()
        if (near > 0.3) {
          g.fillStyle = `rgba(27,98,240,${(near - 0.3) * 1.1})`
          g.fill()
        }
      }
    }
    const loop = (t) => { draw(t); frame = visible && !still ? requestAnimationFrame(loop) : 0 }
    const size = () => {
      const dpr = Math.min(devicePixelRatio || 1, 2)
      w = area.clientWidth; h = area.clientHeight
      canvas.width = w * dpr; canvas.height = h * dpr
      g.setTransform(dpr, 0, 0, dpr, 0, 0)
      cells = []
      const dx = R * Math.sqrt(3)
      for (let row = 0, y = 0; y < h + R; row++, y += R * 1.5) {
        for (let x = row % 2 ? dx / 2 : 0; x < w + dx; x += dx) cells.push([x, y])
      }
      light.x = w * 0.7; light.y = h * 0.4
      if (!frame) draw(0)
    }
    const move = (e) => {
      if (e.pointerType !== 'mouse') return
      const r = area.getBoundingClientRect()
      target = { x: e.clientX - r.left, y: e.clientY - r.top }
      area.style.setProperty('--px', (target.x / w - 0.5).toFixed(3))
      area.style.setProperty('--py', (target.y / h - 0.5).toFixed(3))
    }
    const leave = () => { target = null }
    size()
    if (!still) frame = requestAnimationFrame(loop)
    const seen = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting
      if (visible && !frame && !still) frame = requestAnimationFrame(loop)
    })
    const resized = new ResizeObserver(size)
    seen.observe(area); resized.observe(area)
    if (!still) { area.addEventListener('pointermove', move); area.addEventListener('pointerleave', leave) }
    return () => {
      cancelAnimationFrame(frame); seen.disconnect(); resized.disconnect()
      area.removeEventListener('pointermove', move); area.removeEventListener('pointerleave', leave)
    }
  }, [])
  return <canvas ref={ref} aria-hidden="true" className="absolute inset-0 size-full" />
}
