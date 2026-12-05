"use client"

import { useEffect, useRef, useState } from "react"
import { Download, Loader2 } from "lucide-react"
import { drawQrCard, loadQrLogo, QR_CARD_HEIGHT, QR_CARD_WIDTH } from "@/lib/qr-card"
import { loadColorFromStorage } from "@/lib/color-extractor"

interface CartaQrProps {
  /** Ruta relativa de la carta, ej. /carta/abc123. El dominio se toma del navegador. */
  path: string
  businessName?: string
  logo?: string
  fileName?: string
}

/**
 * Vista previa y descarga en PNG del QR de la carta.
 * Se dibuja en un canvas para incluir el logo del negocio al centro y usar el
 * color primario configurado, sin llamadas a generadores externos.
 */
export function CartaQr({ path, businessName = "", logo, fileName = "qr-carta.png" }: CartaQrProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [url, setUrl] = useState("")
  const [ready, setReady] = useState(false)

  useEffect(() => {
    if (typeof window === "undefined" || !path) return
    setUrl(`${window.location.origin}${path}`)
  }, [path])

  useEffect(() => {
    if (!url) return
    let cancelled = false
    setReady(false)

    loadQrLogo(logo).then((image) => {
      if (cancelled || !canvasRef.current) return
      drawQrCard(canvasRef.current, {
        url,
        businessName,
        primaryHex: loadColorFromStorage()?.hex,
        logo: image,
      })
      setReady(true)
    })

    return () => {
      cancelled = true
    }
  }, [url, businessName, logo])

  const handleDownload = () => {
    const canvas = canvasRef.current
    if (!canvas) return
    canvas.toBlob((blob) => {
      if (!blob) return
      const objectUrl = URL.createObjectURL(blob)
      const link = document.createElement("a")
      link.href = objectUrl
      link.download = fileName
      link.click()
      window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1_000)
    }, "image/png")
  }

  return (
    <div className="space-y-3">
      <div className="relative mx-auto w-full max-w-[260px] overflow-hidden rounded-2xl border border-border bg-white shadow-sm">
        <canvas
          ref={canvasRef}
          width={QR_CARD_WIDTH}
          height={QR_CARD_HEIGHT}
          role="img"
          aria-label="Código QR de la carta digital"
          className="block h-auto w-full"
        />
        {!ready && (
          <div className="absolute inset-0 flex items-center justify-center bg-white/80">
            <Loader2 className="h-5 w-5 animate-spin text-primary" />
          </div>
        )}
      </div>
      <button
        type="button"
        onClick={handleDownload}
        disabled={!ready}
        className="mx-auto flex items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-xs font-semibold text-primary-foreground transition-colors hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-50"
      >
        <Download className="h-3.5 w-3.5" />
        Descargar QR en PNG
      </button>
    </div>
  )
}
