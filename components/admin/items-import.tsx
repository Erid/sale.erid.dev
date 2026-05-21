"use client"

import { useRef, useState } from "react"
import { useTranslations } from "next-intl"
import { toast } from "sonner"
import {
  Upload,
  FileText,
  AlertCircle,
  CheckCircle2,
  Download,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import type { ImportResult } from "@/app/api/admin/items/import/route"

export function ItemsImport() {
  const t = useTranslations("admin.itemsImport")
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [file, setFile] = useState<File | null>(null)
  const [uploading, setUploading] = useState(false)
  const [result, setResult] = useState<ImportResult | null>(null)
  const [isDragging, setIsDragging] = useState(false)

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0] ?? null
    setFile(f)
    setResult(null)
  }

  function handleDrop(e: React.DragEvent) {
    e.preventDefault()
    setIsDragging(false)
    const f = e.dataTransfer.files?.[0]
    if (f && (f.type === "text/csv" || f.name.endsWith(".csv"))) {
      setFile(f)
      setResult(null)
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!file) {
      toast.error(t("invalidFile"))
      return
    }

    const formData = new FormData()
    formData.append("file", file)

    setUploading(true)
    setResult(null)

    try {
      const res = await fetch("/api/admin/items/import", {
        method: "POST",
        body: formData,
      })

      if (!res.ok) {
        const body = await res.json().catch(() => ({}))
        toast.error((body as { error?: string }).error ?? t("failed"))
        return
      }

      const data: ImportResult = await res.json()
      setResult(data)

      if (data.errors.length === 0) {
        toast.success(t("success"))
      } else if (data.inserted > 0) {
        toast.success(t("success"))
      } else {
        toast.error(t("failed"))
      }
    } catch {
      toast.error(t("failed"))
    } finally {
      setUploading(false)
    }
  }

  return (
    <div className="space-y-6 max-w-2xl">
      <p className="text-sm text-muted-foreground">{t("description")}</p>

      <a
        href="/admin/items-template.csv"
        download="items-template.csv"
        className="inline-flex items-center gap-2 text-sm font-medium text-primary hover:underline"
      >
        <Download className="h-4 w-4" />
        {t("downloadTemplate")}
      </a>

      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Drop zone */}
        <div
          className={cn(
            "border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-colors",
            isDragging
              ? "border-primary bg-primary/5"
              : "border-border hover:border-primary/50"
          )}
          onClick={() => fileInputRef.current?.click()}
          onDragEnter={() => setIsDragging(true)}
          onDragLeave={() => setIsDragging(false)}
          onDragOver={(e) => e.preventDefault()}
          onDrop={handleDrop}
        >
          {file ? (
            <div className="flex items-center justify-center gap-2 text-sm">
              <FileText className="h-5 w-5 text-primary" />
              <span className="font-medium">{file.name}</span>
              <span className="text-muted-foreground">
                ({(file.size / 1024).toFixed(1)} KB)
              </span>
            </div>
          ) : (
            <>
              <Upload className="h-8 w-8 mx-auto mb-2 text-muted-foreground" />
              <p className="text-sm font-medium">{t("selectFile")}</p>
              <p className="text-xs text-muted-foreground mt-1">
                {t("noFile")}
              </p>
            </>
          )}
          <input
            ref={fileInputRef}
            type="file"
            accept=".csv,text/csv"
            className="hidden"
            onChange={handleFileChange}
          />
        </div>

        <Button type="submit" disabled={!file || uploading}>
          {uploading ? t("uploading") : t("upload")}
        </Button>
      </form>

      {/* Results panel */}
      {result && (
        <div className="rounded-lg border p-4 space-y-3">
          <h3 className="text-sm font-semibold">{t("results")}</h3>

          <div className="flex items-center gap-2 text-sm">
            <CheckCircle2 className="h-4 w-4 text-green-600 shrink-0" />
            <span>{t("inserted", { count: result.inserted })}</span>
          </div>

          {result.errors.length > 0 ? (
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-sm text-destructive">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{t("errorsFound", { count: result.errors.length })}</span>
              </div>
              <ul className="space-y-1 pl-6 text-sm">
                {result.errors.map((err) => (
                  <li key={err.row} className="text-muted-foreground">
                    <span className="font-medium text-foreground">
                      {t("rowLabel", { row: err.row })}:
                    </span>{" "}
                    {err.reason}
                  </li>
                ))}
              </ul>
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">{t("noErrors")}</p>
          )}
        </div>
      )}
    </div>
  )
}
