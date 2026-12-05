/**
 * Genera la tarjeta PNG del QR de la carta: fondo blanco, módulos del color
 * primario del negocio y logo centrado. Se dibuja en un canvas del navegador
 * para poder descargarla sin depender de servicios externos.
 */
import { encode, QrCodeDataType } from "uqr"

export const QR_CARD_WIDTH = 1080
export const QR_CARD_HEIGHT = 1140

const DEFAULT_PRIMARY = "#b3121c"
const FONT_FAMILY = "Inter, system-ui, -apple-system, sans-serif"
const QR_SIZE = 780
const QR_TOP = 160
const LOGO_RATIO = 0.26
const LOGO_PADDING = 18

export interface QrCardOptions {
  url: string
  businessName?: string
  primaryHex?: string | null
  logo?: HTMLImageElement | null
}

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number,
): void {
  const r = Math.min(radius, width / 2, height / 2)
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.arcTo(x + width, y, x + width, y + height, r)
  ctx.arcTo(x + width, y + height, x, y + height, r)
  ctx.arcTo(x, y + height, x, y, r)
  ctx.arcTo(x, y, x + width, y, r)
  ctx.closePath()
}

// El QR necesita contraste suficiente sobre blanco. Si el color del negocio es
// muy claro (amarillo, celeste), se oscurece manteniendo el tono.
function qrColor(hex?: string | null): string {
  const value = (hex || DEFAULT_PRIMARY).trim()
  const match = /^#([0-9a-f]{6})$/i.exec(value)
  if (!match) return DEFAULT_PRIMARY

  const n = parseInt(match[1], 16)
  const r = (n >> 16) & 255
  const g = (n >> 8) & 255
  const b = n & 255
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255
  if (luminance <= 0.6) return value

  const factor = 0.55
  const channel = (c: number) => Math.round(c * factor).toString(16).padStart(2, "0")
  return `#${channel(r)}${channel(g)}${channel(b)}`
}

function fitFontSize(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxSize: number,
  minSize: number,
  weight = 700,
): number {
  let size = maxSize
  while (size > minSize) {
    ctx.font = `${weight} ${size}px ${FONT_FAMILY}`
    if (ctx.measureText(text).width <= maxWidth) break
    size -= 2
  }
  return size
}

function drawFinderEye(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  cell: number,
  color: string,
): void {
  ctx.fillStyle = color
  roundRect(ctx, x, y, cell * 7, cell * 7, cell * 1.6)
  ctx.fill()

  ctx.fillStyle = "#ffffff"
  roundRect(ctx, x + cell, y + cell, cell * 5, cell * 5, cell * 1.1)
  ctx.fill()

  ctx.fillStyle = color
  roundRect(ctx, x + cell * 2, y + cell * 2, cell * 3, cell * 3, cell * 0.7)
  ctx.fill()
}

function isFinderZone(x: number, y: number, size: number): boolean {
  return (x < 7 && y < 7) || (x >= size - 7 && y < 7) || (x < 7 && y >= size - 7)
}

function drawLogo(
  ctx: CanvasRenderingContext2D,
  centerX: number,
  centerY: number,
  qrSize: number,
  primary: string,
  logo: HTMLImageElement | null | undefined,
  businessName: string,
): void {
  const logoSize = qrSize * LOGO_RATIO
  const boxSize = logoSize + LOGO_PADDING * 2
  const boxX = centerX - boxSize / 2
  const boxY = centerY - boxSize / 2

  roundRect(ctx, boxX, boxY, boxSize, boxSize, boxSize * 0.22)
  ctx.fillStyle = "#ffffff"
  ctx.fill()
  ctx.strokeStyle = primary
  ctx.lineWidth = 6
  ctx.stroke()

  if (logo && logo.width > 0 && logo.height > 0) {
    const ratio = Math.min(logoSize / logo.width, logoSize / logo.height)
    const drawWidth = logo.width * ratio
    const drawHeight = logo.height * ratio
    ctx.drawImage(logo, centerX - drawWidth / 2, centerY - drawHeight / 2, drawWidth, drawHeight)
    return
  }

  // Sin logo disponible: monograma con la inicial del negocio.
  const initial = (businessName || "O").trim().charAt(0).toUpperCase() || "O"
  ctx.fillStyle = primary
  ctx.textAlign = "center"
  ctx.textBaseline = "middle"
  ctx.font = `700 ${Math.round(logoSize * 0.55)}px ${FONT_FAMILY}`
  ctx.fillText(initial, centerX, centerY + 4)
}

/** Dibuja la tarjeta completa del QR en el canvas recibido. */
export function drawQrCard(canvas: HTMLCanvasElement, options: QrCardOptions): void {
  const ctx = canvas.getContext("2d")
  if (!ctx) return

  const { url, businessName = "", primaryHex, logo } = options
  const primary = qrColor(primaryHex)
  const width = QR_CARD_WIDTH
  const height = QR_CARD_HEIGHT

  canvas.width = width
  canvas.height = height
  ctx.clearRect(0, 0, width, height)

  // Tarjeta blanca con esquinas redondeadas y borde del color del negocio.
  roundRect(ctx, 0, 0, width, height, 56)
  ctx.fillStyle = "#ffffff"
  ctx.fill()

  roundRect(ctx, 14, 14, width - 28, height - 28, 46)
  ctx.strokeStyle = primary
  ctx.lineWidth = 5
  ctx.stroke()

  // Nombre del negocio.
  ctx.textAlign = "center"
  ctx.textBaseline = "alphabetic"
  ctx.fillStyle = primary
  const name = businessName.trim() || "Nuestra carta"
  const nameSize = fitFontSize(ctx, name, width - 160, 56, 28)
  ctx.font = `700 ${nameSize}px ${FONT_FAMILY}`
  ctx.fillText(name, width / 2, 112, width - 160)

  // Módulos del QR.
  const qr = encode(url, { ecc: "H", border: 0 })
  const cell = QR_SIZE / qr.size
  const qrX = (width - QR_SIZE) / 2
  const qrY = QR_TOP

  ctx.fillStyle = primary
  for (let y = 0; y < qr.size; y++) {
    for (let x = 0; x < qr.size; x++) {
      if (!qr.data[y][x] || isFinderZone(x, y, qr.size)) continue

      const type = qr.types[y][x]
      const solid = type === QrCodeDataType.Alignment
      const inset = solid ? 0 : cell * 0.06
      const radius = solid ? cell * 0.18 : cell * 0.34
      roundRect(
        ctx,
        qrX + x * cell + inset,
        qrY + y * cell + inset,
        cell - inset * 2,
        cell - inset * 2,
        radius,
      )
      ctx.fill()
    }
  }

  // Ojos del QR dibujados sólidos para que cualquier lector los detecte rápido.
  drawFinderEye(ctx, qrX, qrY, cell, primary)
  drawFinderEye(ctx, qrX + (qr.size - 7) * cell, qrY, cell, primary)
  drawFinderEye(ctx, qrX, qrY + (qr.size - 7) * cell, cell, primary)

  // Logo centrado sobre el QR.
  drawLogo(ctx, width / 2, qrY + QR_SIZE / 2, QR_SIZE, primary, logo, businessName)

  // Texto inferior.
  ctx.textAlign = "center"
  ctx.fillStyle = "#4b5563"
  ctx.font = `700 32px ${FONT_FAMILY}`
  ctx.fillText("ESCANEA PARA VER LA CARTA", width / 2, QR_TOP + QR_SIZE + 82)
  ctx.fillStyle = "#6b7280"
  ctx.font = `400 26px ${FONT_FAMILY}`
  ctx.fillText("y hacer tu pedido", width / 2, QR_TOP + QR_SIZE + 124)
}

/** Carga el logo para el centro del QR (data URL o endpoint local /api/logo). */
export function loadQrLogo(src?: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    if (typeof window === "undefined") {
      resolve(null)
      return
    }

    const img = new Image()
    let settled = false
    const finish = (value: HTMLImageElement | null) => {
      if (settled) return
      settled = true
      resolve(value)
    }
    const timer = window.setTimeout(() => finish(null), 5_000)

    img.crossOrigin = "anonymous"
    img.onload = () => {
      window.clearTimeout(timer)
      finish(img)
    }
    img.onerror = () => {
      window.clearTimeout(timer)
      finish(null)
    }
    img.src = src || "/api/logo?s=512"
  })
}
