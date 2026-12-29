'use client'

import { useEffect, useRef, useState } from 'react'
import { startPdf, chunkSize, pdfSource } from '@/lib/pdfSource'
import PdfNotes from './PdfNotes'
import { ChevronLeft, ChevronRight, ExternalLink, Loader2, Minus, Plus } from 'lucide-react'
import type { PDFDocumentLoadingTask, PDFDocumentProxy } from 'pdfjs-dist'
import type { PDFViewer } from 'pdfjs-dist/web/pdf_viewer.mjs'
import pdfPackage from 'pdfjs-dist/package.json'
import './lesson-pdf.css'

type Props = { owner: string; lessonId: number; title: string; driveId: string }
const toolButton = 'study-icon-button size-8 min-h-8 @min-[380px]:size-9 @min-[380px]:min-h-9'
const maxDefaultPageWidth = 856
const comfortablePageWidth = 560
const pageGutters = 24

export default function LessonPdfViewer({ owner, lessonId, title, driveId }: Props) {
    const containerRef = useRef<HTMLDivElement>(null)
    const pagesRef = useRef<HTMLDivElement>(null)
    const viewerRef = useRef<PDFViewer | null>(null)
    const [page, setPage] = useState(1)
    const [total, setTotal] = useState(0)
    const [ready, setReady] = useState(false)
    const [failed, setFailed] = useState(false)
    const [showDrive, setShowDrive] = useState(false)
    const driveUrl = `https://drive.google.com/file/d/${driveId}`

    useEffect(() => {
        const container = containerRef.current
        const pages = pagesRef.current
        if (!container || !pages) return

        const lifetime = new AbortController()
        let loadingTask: PDFDocumentLoadingTask | undefined

        async function openPdf(container: HTMLDivElement, pages: HTMLDivElement) {
            const assetRoot = `/api/pdf-assets/${pdfPackage.version}`
            // Load the published browser bundles directly. Both are already bundled by PDF.js.
            const url = `/api/lesson-pdf/${lessonId}`
            const [pdf, initial] = await Promise.all([
                import(
                    /* webpackIgnore: true */ /* turbopackIgnore: true */ `${assetRoot}/build/pdf.min.mjs`
                ) as Promise<typeof import('pdfjs-dist')>,
                startPdf(url, lifetime.signal),
            ])
            if (lifetime.signal.aborted) return

            pdf.GlobalWorkerOptions.workerSrc = `${assetRoot}/build/pdf.worker.min.mjs`
            loadingTask = pdf.getDocument({
                ...pdfSource(pdf, url, initial, lifetime.signal, () => {
                    setFailed(true)
                    lifetime.abort()
                    void loadingTask?.destroy().catch(() => undefined)
                }),
                rangeChunkSize: chunkSize,
                disableAutoFetch: true,
                cMapUrl: `${assetRoot}/cmaps/`,
                cMapPacked: true,
                standardFontDataUrl: `${assetRoot}/standard_fonts/`,
                wasmUrl: `${assetRoot}/wasm/`,
                isEvalSupported: false,
            })

            // The viewer requires the core global but can load while the worker starts.
            const [{ EventBus, PDFViewer }, document] = await Promise.all([
                import(
                    /* webpackIgnore: true */ /* turbopackIgnore: true */ `${assetRoot}/web/pdf_viewer.mjs`
                ) as Promise<typeof import('pdfjs-dist/web/pdf_viewer.mjs')>,
                loadingTask.promise,
            ])
            if (lifetime.signal.aborted) return
            const firstPage = await document.getPage(1)
            if (lifetime.signal.aborted) return

            const eventBus = new EventBus()
            const options = {
                container,
                viewer: pages,
                eventBus,
                abortSignal: lifetime.signal,
                annotationMode: pdf.AnnotationMode.DISABLE,
                annotationEditorMode: pdf.AnnotationEditorType.DISABLE,
                enablePermissions: true,
            }
            const viewer = new PDFViewer(options)
            viewerRef.current = viewer

            eventBus.on('pagechanging', ({ pageNumber }: { pageNumber: number }) => setPage(pageNumber), {
                signal: lifetime.signal,
            })
            eventBus.on(
                'pagerendered',
                ({ error }: { error?: unknown }) => {
                    if (error) setFailed(true)
                    else setReady(true)
                },
                { signal: lifetime.signal },
            )

            const pageWidth = firstPage.getViewport({ scale: pdf.PixelsPerInch.PDF_TO_CSS_UNITS }).width
            eventBus.on(
                'pagesinit',
                () => {
                    const availableWidth = Math.max(1, container.clientWidth - pageGutters)
                    const preferredWidth = Math.max(comfortablePageWidth, container.clientWidth * 0.72)
                    viewer.currentScale = Math.min(preferredWidth, maxDefaultPageWidth, availableWidth) / pageWidth
                },
                { signal: lifetime.signal },
            )
            setTotal(document.numPages)
            viewer.setDocument(document)
        }

        void openPdf(container, pages).catch((error) => {
            if (lifetime.signal.aborted) return
            console.warn('Could not open the lesson PDF:', error)
            setFailed(true)
        })

        return () => {
            lifetime.abort()
            // The viewer accepts null to release the current document, although its declaration omits it.
            const viewer = viewerRef.current
            if (viewer) (viewer.setDocument as (document: PDFDocumentProxy | null) => void)(null)
            viewerRef.current = null
            if (loadingTask) void loadingTask.destroy().catch(() => undefined)
        }
    }, [lessonId])

    return (
        <section
            className="@container relative isolate h-full min-h-0 bg-muted"
            aria-label={`Tài liệu PDF: ${title}`}
        >
            <div className="absolute inset-x-0 top-0 z-20 flex h-13 items-center justify-between gap-1 border-b border-border bg-card px-2 @min-[480px]:px-3">
                {!showDrive ? (
                    <div
                        className="flex min-w-0 items-center gap-0.5 text-body-text"
                        role="group"
                        aria-label="Điều khiển PDF"
                    >
                        <button
                            type="button"
                            className={toolButton}
                            disabled={!ready || failed || page <= 1}
                            aria-label="Trang trước"
                            onClick={() => viewerRef.current?.previousPage()}
                        >
                            <ChevronLeft className="size-4" aria-hidden="true" />
                        </button>
                        <input
                            key={page}
                            aria-label="Số trang"
                            inputMode="numeric"
                            disabled={!ready}
                            defaultValue={page}
                            onFocus={(e) => e.target.select()}
                            onKeyDown={(e) => {
                                if (e.key === 'Enter') e.currentTarget.blur()
                            }}
                            onBlur={(e) => {
                                const n = Number(e.target.value)
                                if (viewerRef.current && Number.isInteger(n) && n >= 1 && n <= total)
                                    viewerRef.current.currentPageNumber = n
                                e.target.value = String(viewerRef.current?.currentPageNumber || page)
                            }}
                            className="study-field min-h-8 w-8 px-0.5 py-1 text-center tabular-nums @min-[380px]:w-9"
                        />
                        <span aria-live="polite" className="shrink-0 text-xs tabular-nums">
                            {' '}
                            / {total || '—'}
                        </span>
                        <button
                            type="button"
                            className={toolButton}
                            disabled={!ready || failed || page >= total}
                            aria-label="Trang sau"
                            onClick={() => viewerRef.current?.nextPage()}
                        >
                            <ChevronRight className="size-4" aria-hidden="true" />
                        </button>
                        <span className="mx-1 hidden h-5 border-l border-border @min-[335px]:block" aria-hidden="true" />
                        <button
                            type="button"
                            className={toolButton}
                            disabled={!ready || failed}
                            aria-label="Thu nhỏ"
                            onClick={() => viewerRef.current?.decreaseScale()}
                        >
                            <Minus className="size-4" aria-hidden="true" />
                        </button>
                        <button
                            type="button"
                            className={toolButton}
                            disabled={!ready || failed}
                            aria-label="Phóng to"
                            onClick={() => viewerRef.current?.increaseScale()}
                        >
                            <Plus className="size-4" aria-hidden="true" />
                        </button>
                        <PdfNotes
                            owner={owner}
                            lessonId={lessonId}
                            page={page}
                            total={total}
                            ready={ready && !failed}
                            pages={pagesRef}
                            viewer={viewerRef}
                        />
                    </div>
                ) : (
                    <button
                        type="button"
                        className="study-action-secondary min-h-9 px-2.5"
                        onClick={() => setShowDrive(false)}
                    >
                        Quay lại trình đọc
                    </button>
                )}
                <a
                    href={`${driveUrl}/view`}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="Mở trong Drive"
                    className="study-action-secondary min-h-8 px-1.5 text-primary @min-[380px]:min-h-9 @min-[460px]:px-3"
                >
                    <ExternalLink className="size-4" aria-hidden="true" />
                    <span className="hidden @min-[460px]:inline">Mở trong Drive</span>
                </a>
            </div>

            <div
                ref={containerRef}
                className="absolute inset-x-0 bottom-0 top-13 overflow-auto"
                hidden={showDrive || failed}
                tabIndex={0}
                aria-label="Nội dung PDF"
            >
                <div ref={pagesRef} className="pdfViewer select-text pt-3" />
            </div>
            {!ready && !failed && !showDrive && (
                <div
                    role="status"
                    className="pointer-events-none absolute inset-0 grid place-items-center text-slate-700"
                >
                    <div className="flex items-center gap-2 study-panel rounded-full px-4 py-2 text-sm">
                        <Loader2 className="size-4 animate-spin text-indigo-600" aria-hidden="true" /> Đang tải
                        PDF…
                    </div>
                </div>
            )}
            {failed && !showDrive && (
                <div className="absolute inset-0 grid place-items-center p-4 text-center text-sm text-slate-700">
                    <div role="status" className="space-y-3">
                        <p>Không tải được tệp PDF gốc.</p>
                        <button
                            type="button"
                            className="rounded-lg bg-indigo-600 px-4 py-2 font-semibold text-white hover:bg-indigo-700"
                            onClick={() => setShowDrive(true)}
                        >
                            Xem trước trong Drive
                        </button>
                    </div>
                </div>
            )}
            {showDrive && (
                <iframe
                    title={`Bản xem trước của ${title}`}
                    src={`${driveUrl}/preview`}
                    className="absolute inset-x-0 top-13 h-[calc(100%-3.25rem)] w-full"
                    allowFullScreen
                />
            )}
        </section>
    )
}
