'use client'

import { useEffect, useRef, useState, type RefObject } from 'react'
import { Bookmark, Highlighter, NotebookPen, Sparkles, X } from 'lucide-react'
import type { PDFViewer } from 'pdfjs-dist/web/pdf_viewer.mjs'
import { useStudy } from '@/hooks/useStudy'
import { blankReading } from '@/lib/study'

type Props = {
    owner: string
    lessonId: number
    page: number
    total: number
    ready: boolean
    pages: RefObject<HTMLDivElement | null>
    viewer: RefObject<PDFViewer | null>
}

export default function PdfNotes({ owner, lessonId, page, total, ready, pages, viewer }: Props) {
    const { data, update, ready: loaded, status } = useStudy(owner, String(lessonId), blankReading)
    const [open, setOpen] = useState(false)
    const [selected, setSelected] = useState({ page: 0, text: '' })
    const selection = selected.page === page ? selected.text : ''
    const restored = useRef(false)
    const mark = data.marks[page] ?? { bookmark: false, note: '', quotes: [] }

    function change(patch: Partial<typeof mark>) {
        update((prev) => {
            const marks: typeof prev.marks = { ...prev.marks, [page]: { ...mark, ...patch } }
            const saved = marks[page]
            if (!saved.note && !saved.bookmark && !saved.quotes.length) delete marks[page]
            return { ...prev, marks }
        })
    }

    useEffect(() => {
        if (!ready || !loaded || !viewer.current) return
        if (!restored.current) {
            restored.current = true
            if (page === 1 && data.page > 1 && data.page <= total) {
                viewer.current.scrollPageIntoView({ pageNumber: data.page })
                return
            }
        }
        if (page !== data.page) update((old) => ({ ...old, page }))
    }, [ready, loaded, page, data.page, total, update, viewer])

    useEffect(() => {
        const read = () => {
            const range = window.getSelection()
            if (!range || range.isCollapsed || !pages.current?.contains(range.anchorNode)) return
            const el = range.anchorNode?.parentElement?.closest<HTMLElement>('[data-page-number]')
            if (el?.contains(range.focusNode))
                setSelected({ page: Number(el.dataset.pageNumber), text: range.toString().trim().slice(0, 500) })
        }
        document.addEventListener('selectionchange', read)
        return () => document.removeEventListener('selectionchange', read)
    }, [pages])

    useEffect(() => {
        const root = pages.current
        if (!root || !CSS.highlights) return
        function paint() {
            const ranges: Range[] = []
            for (const [n, entry] of Object.entries(data.marks)) {
                if (!entry.quotes.length) continue
                const layer = root?.querySelector(`[data-page-number="${n}"] .textLayer`)
                if (!layer) continue
                const walker = document.createTreeWalker(layer, NodeFilter.SHOW_TEXT)
                const nodes: { start: number; node: Node }[] = []
                let text = ''
                for (let node = walker.nextNode(); node; node = walker.nextNode()) {
                    nodes.push({ start: text.length, node })
                    text += node.textContent
                }
                for (const quote of entry.quotes) {
                    const target = quote.replace(/[\r\n]/g, '')
                    const index = text.indexOf(target)
                    if (index < 0 || !target) continue
                    const first = nodes.findLast((x) => x.start <= index)
                    const last = nodes.findLast((x) => x.start < index + target.length)
                    if (!first || !last) continue
                    const range = new Range()
                    range.setStart(first.node, index - first.start)
                    range.setEnd(last.node, index + target.length - last.start)
                    ranges.push(range)
                }
            }
            CSS.highlights.set('anan', new Highlight(...ranges))
        }
        paint()
        const observer = new MutationObserver(paint)
        observer.observe(root, { subtree: true, childList: true })
        return () => {
            observer.disconnect()
            CSS.highlights.delete('anan')
        }
    }, [data.marks, pages])

    return (
        <>
            <button
                className="study-icon-button relative size-8 min-h-8 @min-[380px]:size-9 @min-[380px]:min-h-9"
                title="Sổ tay PDF"
                disabled={!ready || !loaded}
                aria-expanded={open}
                aria-label="Sổ tay PDF"
                onClick={() => setOpen(!open)}
            >
                <NotebookPen className="size-4" aria-hidden="true" />
                {mark.bookmark && (
                    <span
                        className="absolute top-1.5 right-1.5 size-1.5 rounded-full bg-rose-500"
                        aria-hidden="true"
                    />
                )}
            </button>
            {open && (
                <aside
                    aria-label="Sổ tay PDF"
                    className="study-panel absolute right-2 top-[calc(100%+.5rem)] max-h-[65dvh] w-[min(360px,calc(100%-1rem))] overflow-auto text-sm shadow-xl"
                >
                    <div className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b border-border bg-card px-4 py-2">
                        <div>
                            <h2 className="text-base font-bold leading-snug text-heading">Sổ tay PDF</h2>
                            <p className="text-xs text-text-muted">Trang {page}</p>
                        </div>
                        <button
                            type="button"
                            className="study-icon-button size-9 min-h-9"
                            aria-label="Đóng sổ tay PDF"
                            onClick={() => setOpen(false)}
                        >
                            <X className="size-4" aria-hidden="true" />
                        </button>
                    </div>
                    <div className="space-y-3 p-4">
                        <label className="flex w-fit cursor-pointer items-center gap-2 rounded-lg border border-border px-3 py-2 text-sm font-semibold text-heading has-checked:border-primary/30 has-checked:bg-primary/5">
                            <Bookmark className="size-4 text-primary" aria-hidden="true" />
                            <input
                                type="checkbox"
                                className="accent-primary"
                                checked={mark.bookmark}
                                onChange={(e) => change({ bookmark: e.target.checked })}
                            />
                            Đánh dấu trang
                        </label>
                        <textarea
                            aria-label="Ghi chú trang"
                            value={mark.note}
                            maxLength={2000}
                            onChange={(e) => change({ note: e.target.value })}
                            className="study-field block w-full resize-y"
                            rows={4}
                            placeholder="Ghi chú của bạn…"
                        />
                        <p role="status" className="text-xs text-text-muted">
                            {status}
                        </p>
                        {selection ? (
                            <div className="space-y-2">
                                <p
                                    className="line-clamp-3 border-l-2 border-amber-400 bg-amber-50 px-3 py-2 text-zinc-800"
                                    lang="ja"
                                >
                                    {selection}
                                </p>
                                <button
                                    className="study-action-secondary mr-2 px-3"
                                    disabled={mark.quotes.length >= 20 || mark.quotes.includes(selection)}
                                    onClick={() => change({ quotes: [...mark.quotes, selection] })}
                                >
                                    <Highlighter className="size-4" aria-hidden="true" /> Tô sáng
                                </button>
                                <button
                                    className="study-action-secondary px-3"
                                    onClick={() => {
                                        window.dispatchEvent(
                                            new CustomEvent('anan-explain', { detail: selection }),
                                        )
                                        setOpen(false)
                                    }}
                                >
                                    <Sparkles className="size-4" aria-hidden="true" /> Hỏi AnAn
                                </button>
                            </div>
                        ) : (
                            <p className="text-xs leading-relaxed text-text-muted">
                                Chọn chữ trong PDF, sau đó mở sổ để tô sáng hoặc hỏi AnAn.
                            </p>
                        )}
                        {mark.quotes.map((q) => (
                            <div
                                key={q}
                                className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-zinc-800"
                            >
                                <span lang="ja">{q}</span>{' '}
                                <button
                                    className="text-xs text-rose-800"
                                    onClick={() => change({ quotes: mark.quotes.filter((t) => t !== q) })}
                                >
                                    Bỏ tô
                                </button>
                            </div>
                        ))}
                        {Object.keys(data.marks).length > 0 && (
                            <div className="border-t border-border pt-3">
                                <p className="mb-2 text-xs font-semibold text-text-muted">Trang đã lưu</p>
                                <div className="flex flex-wrap gap-1.5">
                                    {Object.keys(data.marks)
                                        .filter((key) => Number(key) <= total)
                                        .map((key) => (
                                            <button
                                                key={key}
                                                className="study-action-secondary min-h-8 px-2.5 py-1 text-xs"
                                                aria-current={Number(key) === page ? 'page' : undefined}
                                                onClick={() => {
                                                    if (viewer.current)
                                                        viewer.current.scrollPageIntoView({
                                                            pageNumber: Number(key),
                                                        })
                                                }}
                                            >
                                                Trang {key}
                                            </button>
                                        ))}
                                </div>
                            </div>
                        )}
                    </div>
                </aside>
            )}
        </>
    )
}
