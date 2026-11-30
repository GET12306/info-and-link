import { useState } from "react"
import { ClipboardCopy } from "lucide-react"

export function hasRecordId(id: unknown): id is string {
  return typeof id === "string" && Boolean(id.trim())
}

export function CopyIdButton({ id, disabled }: { id: string; disabled?: boolean }) {
  const [label, setLabel] = useState("复制 ID")

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(id)
      setLabel("已复制")
    } catch {
      setLabel("复制失败，重试")
    }
  }

  return <button type="button" className="quiet-button copy-id-button" disabled={disabled}
    aria-live="polite" onClick={() => void copy()}><ClipboardCopy aria-hidden="true" /> {label}</button>
}

export function RecordId({ id, fallback, disabled }: { id: unknown; fallback?: string; disabled?: boolean }) {
  if (!hasRecordId(id)) return fallback ? <code>{fallback}</code> : null
  return <div className="record-id-row">
    <code>{id}</code>
    <CopyIdButton key={id} id={id} disabled={disabled} />
  </div>
}
