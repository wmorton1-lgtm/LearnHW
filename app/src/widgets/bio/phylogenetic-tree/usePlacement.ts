import { useEffect, useRef, useState, type KeyboardEvent, type MouseEvent, type PointerEvent } from 'react'
import type { Piece } from './model'

type Point = { x: number; y: number }

function targetAt({ x, y }: Point) {
  return document.elementFromPoint(x, y)?.closest<HTMLElement>('[data-phy-target]')?.dataset.phyTarget
}

function targets() {
  return Array.from(document.querySelectorAll<HTMLButtonElement>('button[data-phy-target]:enabled'))
    .sort((a, b) => Number(a.dataset.order) - Number(b.dataset.order))
}

export function usePlacement(place: (piece: Piece, target: string, keyboard: boolean) => void) {
  const [selected, setSelected] = useState<Piece | null>(null)
  const [hovered, setHovered] = useState<string>()
  const [drag, setDrag] = useState<Point | null>(null)
  const press = useRef<(Point & { id: number }) | null>(null)
  const dragged = useRef(false)

  function cancel() {
    press.current = null
    setSelected(null)
    setHovered(undefined)
    setDrag(null)
  }

  useEffect(() => {
    window.addEventListener('blur', cancel)
    return () => window.removeEventListener('blur', cancel)
  }, [])

  // Keep drops reachable when the tray and tree are stacked on a short screen.
  useEffect(() => {
    if (!drag) return
    const dy = drag.y < 48 ? -9 : drag.y > window.innerHeight - 48 ? 9 : 0
    if (!dy) return
    let frame: number
    const scroll = () => {
      const before = window.scrollY
      window.scrollBy({ top: dy, behavior: 'instant' })
      if (window.scrollY === before) return
      setHovered(targetAt(drag))
      frame = requestAnimationFrame(scroll)
    }
    frame = requestAnimationFrame(scroll)
    return () => cancelAnimationFrame(frame)
  }, [drag])

  function onKeyDown(event: KeyboardEvent) {
    if (!selected) return
    if (event.key === 'Escape') {
      event.preventDefault()
      document.querySelector<HTMLButtonElement>(`[data-tray="${selected}"]`)?.focus()
      cancel()
      return
    }
    const buttons = targets()
    const index = buttons.indexOf(event.target as HTMLButtonElement)
    if (index === -1) return
    const direction = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[event.key]
    if (!direction) return
    event.preventDefault()
    buttons[(index + direction + buttons.length) % buttons.length].focus()
  }

  function pieceProps(piece: Piece) {
    return {
      'aria-pressed': selected === piece,
      onClick(event: MouseEvent<HTMLButtonElement>) {
        // Pointer capture can generate a click on the source after release.
        if (dragged.current && event.detail) return
        setHovered(undefined)
        setSelected(selected === piece ? null : piece)
        if (selected === piece) return
        const keyboard = event.detail === 0
        requestAnimationFrame(() => {
          if (keyboard) targets()[0]?.focus()
          else document.querySelector('.phy-workspace')?.scrollIntoView({ block: 'nearest' })
        })
      },
      onPointerDown(event: PointerEvent<HTMLButtonElement>) {
        if (!event.isPrimary || event.button !== 0) return
        dragged.current = false
        press.current = { id: event.pointerId, x: event.clientX, y: event.clientY }
        event.currentTarget.setPointerCapture(event.pointerId)
      },
      onPointerMove(event: PointerEvent<HTMLButtonElement>) {
        const start = press.current
        if (!start || start.id !== event.pointerId) return
        const point = { x: event.clientX, y: event.clientY }
        if (!dragged.current && Math.hypot(point.x - start.x, point.y - start.y) < 5) return
        dragged.current = true
        setSelected(piece)
        setDrag(point)
        setHovered(targetAt(point))
      },
      onPointerUp(event: PointerEvent<HTMLButtonElement>) {
        if (press.current?.id !== event.pointerId) return
        press.current = null
        if (!dragged.current) return
        const target = targetAt({ x: event.clientX, y: event.clientY })
        if (target) place(piece, target, false)
        cancel()
      },
      onLostPointerCapture(event: PointerEvent<HTMLButtonElement>) {
        if (press.current?.id === event.pointerId) cancel()
      },
    }
  }

  function targetProps(id: string) {
    return {
      'data-phy-target': id,
      onPointerEnter: () => setHovered(id),
      onPointerLeave: () => setHovered(undefined),
      onFocus: () => setHovered(id),
      onBlur: () => setHovered(undefined),
      onClick(event: MouseEvent<HTMLElement>) {
        if (!selected) return
        place(selected, id, event.detail === 0)
        cancel()
      },
    }
  }

  return { selected, hovered, drag, cancel, onKeyDown, pieceProps, targetProps }
}

export type Placement = ReturnType<typeof usePlacement>
