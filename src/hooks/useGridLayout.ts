import { useEffect, useState, type RefObject } from 'react'
import type { DensityOption } from '../types/drive'

export interface GridMetrics {
  columns: number
  rowsPerViewport: number
  rowHeight: number
  gap: number
  padding: number
  isPortraitTransposed: boolean
  isTouchCompact: boolean
}

const MIN_CELL_HEIGHT = 220

export function useGridLayout(
  containerRef: RefObject<HTMLElement | null>,
  density: DensityOption,
): GridMetrics {
  const [size, setSize] = useState({ width: 1280, height: 720 })

  useEffect(() => {
    const el = containerRef.current
    if (!el) return

    const update = () => {
      const rect = el.getBoundingClientRect()
      if (rect.width > 0 && rect.height > 0) {
        setSize((prev) =>
          Math.abs(prev.width - rect.width) > 1 || Math.abs(prev.height - rect.height) > 1
            ? { width: rect.width, height: rect.height }
            : prev,
        )
      }
    }

    update()
    const observer = new ResizeObserver(update)
    observer.observe(el)
    return () => observer.disconnect()
  }, [containerRef])

  const { width, height } = size
  const isTouchCompact = width < 640
  const gap = isTouchCompact ? 8 : 12
  const padding = isTouchCompact ? 10 : 16

  let columns: number
  let rowsPerViewport: number
  let isPortraitTransposed = false

  if (width < 480) {
    // Narrow phone: 1 col for 4-up, 2 cols for 6/8-up so cards stay legible
    columns = density === 4 ? 1 : 2
    rowsPerViewport = density === 4 ? 2 : 3
  } else if (width < 768) {
    // Large phone / compact tablet: 2 columns
    columns = 2
    rowsPerViewport = density === 4 ? 2 : density === 6 ? 3 : 4
    isPortraitTransposed = density !== 4
  } else if (height > width * 1.05) {
    // Portrait monitor or portrait tablet: transpose 3x2 -> 2x3, 4x2 -> 2x4 to preserve N items per viewport
    columns = 2
    rowsPerViewport = density === 4 ? 2 : density === 6 ? 3 : 4
    isPortraitTransposed = density !== 4
  } else {
    // Landscape desktop & ultrawide: 2x2 (4), 3x2 (6), 4x2 (8)
    columns = density === 4 ? 2 : density === 6 ? 3 : 4
    rowsPerViewport = 2
  }

  const availableHeight = Math.max(0, height - padding * 2 - gap * (rowsPerViewport - 1))
  const computedRowHeight = Math.floor(availableHeight / rowsPerViewport)
  const rowHeight = Math.max(MIN_CELL_HEIGHT, computedRowHeight)

  return {
    columns,
    rowsPerViewport,
    rowHeight,
    gap,
    padding,
    isPortraitTransposed,
    isTouchCompact,
  }
}
