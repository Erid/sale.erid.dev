"use client"

import { useState } from "react"
import { useTranslations } from "next-intl"
import Papa from "papaparse"
import { toast } from "sonner"
import { Upload, FileText, AlertCircle, CheckCircle2, Download } from "lucide-react"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { importItems } from "./actions"
import type { CsvRow } from "./schema"

/** Small enough that the server answers in time even when every row has photos. */
const BATCH_SIZE = 10

interface ImportResult {
  inserted: number
  /** `row` is the line number a spreadsheet shows. */
  errors: { row: number; reason: string }[]
  /** The connection or the server failed, so later rows were not tried. */
  unfinished: boolean
}

/** Reads a CSV file in the browser and imports it in batches, so a long file can't time out. */
export function ItemsImport() {
  const t = useTranslations("admin.itemsImport")
  const [file, setFile] = useState<File | null>(null)
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null)
  const [result, setResult] = useState<ImportResult | null>(null)
  const [isDragging, setIsDragging] = useState(false)

  function chooseFile(chosen: File | undefined) {
    if (!chosen) return
    if (!chosen.name.toLowerCase().endsWith(".csv")) {
      toast.error(t("invalidFile"))
      return
    }
    setFile(chosen)
    setResult(null)
  }

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault()
    if (!file) return
    setResult(null)
    // Shows from the start that the import is running, while the file is still being read.
    setProgress({ done: 0, total: 0 })

    const { data: rows } = Papa.parse<CsvRow>(await file.text(), {
      header: true,
      skipEmptyLines: "greedy",
      transformHeader: (header) => header.trim().toLowerCase(),
      transform: (value) => value.trim(),
    })
    const outcome: ImportResult = { inserted: 0, errors: [], unfinished: false }
    for (let start = 0; start < rows.length; start += BATCH_SIZE) {
      setProgress({ done: start, total: rows.length })
      // Row 1 of the file is the header.
      const firstRow = start + 2
      try {
        const answers = await importItems(rows.slice(start, start + BATCH_SIZE))
        answers.forEach(({ imported, problems }, index) => {
          if (imported) outcome.inserted++
          for (const reason of problems) outcome.errors.push({ row: firstRow + index, reason })
        })
      } catch {
        // Some rows of this batch may have been saved, so trying again could duplicate them.
        outcome.unfinished = true
        outcome.errors.push({ row: firstRow, reason: t("stopped") })
        break
      }
    }

    setProgress(null)
    setResult(outcome)
    // Choosing the file again is deliberate: importing it twice would duplicate its items.
    setFile(null)
    if (outcome.inserted > 0 && !outcome.unfinished) toast.success(t("success"))
    else toast.error(rows.length === 0 ? t("emptyFile") : t("failed"))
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
        <label
          className={cn(
            "block border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-colors focus-within:border-primary",
            isDragging ? "border-primary bg-primary/5" : "border-border hover:border-primary/50",
          )}
          onDragEnter={() => setIsDragging(true)}
          onDragLeave={() => setIsDragging(false)}
          onDragOver={(e) => e.preventDefault()}
          onDrop={(event) => {
            event.preventDefault()
            setIsDragging(false)
            if (!progress) chooseFile(event.dataTransfer.files[0])
          }}
        >
          {file ? (
            <div className="flex items-center justify-center gap-2 text-sm">
              <FileText className="h-5 w-5 text-primary" />
              <span className="font-medium">{file.name}</span>
              <span className="text-muted-foreground">({(file.size / 1024).toFixed(1)} KB)</span>
            </div>
          ) : (
            <>
              <Upload className="h-8 w-8 mx-auto mb-2 text-muted-foreground" />
              <p className="text-sm font-medium">{t("selectFile")}</p>
              <p className="text-xs text-muted-foreground mt-1">{t("noFile")}</p>
            </>
          )}
          <input
            type="file"
            accept=".csv,text/csv"
            className="sr-only"
            disabled={progress !== null}
            onChange={(event) => {
              chooseFile(event.target.files?.[0])
              // Lets the same file be chosen again after correcting it.
              event.target.value = ""
            }}
          />
        </label>

        <Button type="submit" disabled={!file || progress !== null}>
          {progress ? t("uploading", progress) : t("upload")}
        </Button>
      </form>

      {result && (
        <div className="rounded-lg border p-4 space-y-3">
          <h3 className="text-sm font-semibold">{t("results")}</h3>

          <div className="flex items-center gap-2 text-sm">
            <CheckCircle2 className="h-4 w-4 text-sage-fg shrink-0" />
            <span>{t("inserted", { count: result.inserted })}</span>
          </div>

          {result.errors.length > 0 ? (
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-sm text-destructive">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{t("errorsFound", { count: result.errors.length })}</span>
              </div>
              <ul className="space-y-1 pl-6 text-sm">
                {result.errors.map((err, index) => (
                  <li key={index} className="text-muted-foreground">
                    <span className="font-medium text-foreground">
                      {t("rowLabel", { row: err.row })}:
                    </span>{" "}
                    {err.reason}
                  </li>
                ))}
              </ul>
            </div>
          ) : (
            result.inserted > 0 && <p className="text-sm text-muted-foreground">{t("noErrors")}</p>
          )}
        </div>
      )}
    </div>
  )
}
