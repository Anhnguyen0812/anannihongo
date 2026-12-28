'use client'

import { useEffect, useRef, useState, type RefObject } from 'react'
import { NotebookPen } from 'lucide-react'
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
                className="grid size-8 place-items-center rounded-lg text-indigo-700 hover:bg-indigo-50 disabled:opacity-40"
                disabled={!ready || !loaded}
                aria-expanded={open}
                aria-label="Sổ tay PDF"
                onClick={() => setOpen(!open)}
            >
                <NotebookPen className="size-4" />
            </button>
            {open && (
                <aside
                    aria-label="Sổ tay PDF"
                    className="absolute left-0 top-12 max-h-[55dvh] w-[min(320px,86vw)] space-y-3 overflow-auto rounded-xl border border-slate-200 bg-white p-4 text-sm text-slate-800 shadow-xl"
                >
                    <div className="flex justify-between">
                        <strong>Trang {page}</strong>
                        <button onClick={() => setOpen(false)}>Đóng</button>
                    </div>
                    <label className="flex gap-2">
                        <input
                            type="checkbox"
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
                        className="w-full rounded-lg border p-2"
                        rows={4}
                        placeholder="Ghi chú của bạn…"
                    />
                    <p className="text-xs text-slate-500">{status}</p>
                    {selection ? (
                        <div className="space-y-2">
                            <p className="line-clamp-3 bg-amber-50 p-2" lang="ja">
                                {selection}
                            </p>
                            <button
                                className="mr-3 text-indigo-700"
                                disabled={mark.quotes.length >= 20 || mark.quotes.includes(selection)}
                                onClick={() => change({ quotes: [...mark.quotes, selection] })}
                            >
                                Tô sáng
                            </button>
                            <button
                                className="text-indigo-700"
                                onClick={() => {
                                    window.dispatchEvent(new CustomEvent('anan-explain', { detail: selection }))
                                    setOpen(false)
                                }}
                            >
                                Hỏi AnAn
                            </button>
                        </div>
                    ) : (
                        <p className="text-xs text-slate-500">
                            Chọn chữ trong PDF, sau đó mở sổ để tô sáng hoặc hỏi AnAn.
                        </p>
                    )}
                    {mark.quotes.map((q) => (
                        <div key={q} className="rounded bg-amber-100 p-2">
                            <span lang="ja">{q}</span>{' '}
                            <button
                                className="text-xs text-rose-800"
                                onClick={() => change({ quotes: mark.quotes.filter((t) => t !== q) })}
                            >
                                Bỏ tô
                            </button>
                        </div>
                    ))}
                    {Object.keys(data.marks).map((key) => (
                        <button
                            key={key}
                            className="mr-2 mb-2 rounded bg-indigo-50 p-2 text-indigo-700"
                            onClick={() => {
                                if (viewer.current) viewer.current.scrollPageIntoView({ pageNumber: Number(key) })
                            }}
                        >
                            Trang {key}
                        </button>
                    ))}
                </aside>
            )}
        </>
    )
}
