'use client'
import { Flag, X } from 'lucide-react'
import { useState } from 'react'

export default function ReportButton({ lessonId }: { lessonId: number }) {
    const [open, toggle] = useState(false)
    const [status, set] = useState('')
    async function report(kind: string) {
        set('Đang gửi…')
        const res = await fetch('/api/material-report', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ lessonId, kind }),
        }).catch(() => null)
        set(res?.ok ? 'Đã ghi nhận báo lỗi' : 'Chưa gửi được. Vui lòng thử lại.')
    }
    return (
        <div className="relative">
            <button
                onClick={() => toggle(!open)}
                aria-label="Báo lỗi tài liệu"
                title="Báo lỗi tài liệu"
                aria-expanded={open}
                className="study-icon-button"
            >
                <Flag size={17} />
            </button>
            {open && (
                <div className="study-panel absolute right-0 top-12 z-20 w-56 space-y-1 p-3 text-sm shadow-xl">
                    <div className="flex items-center justify-between gap-2 border-b border-border pb-1">
                        <h2 className="text-sm font-bold leading-tight text-heading">Báo lỗi tài liệu</h2>
                        <button
                            type="button"
                            className="study-icon-button size-8 min-h-8"
                            aria-label="Đóng báo lỗi"
                            onClick={() => toggle(false)}
                        >
                            <X className="size-4" aria-hidden="true" />
                        </button>
                    </div>
                    {Object.entries({
                        link: 'Không mở được',
                        slow: 'Tải quá chậm',
                        format: 'Sai nội dung hoặc loại tệp',
                    }).map(([key, label]) => (
                        <button
                            key={key}
                            className="block min-h-10 w-full rounded-lg p-2 text-left hover:bg-primary/5 hover:text-primary focus-visible:outline-2 focus-visible:outline-primary"
                            disabled={status === 'Đang gửi…'}
                            onClick={() => report(key)}
                        >
                            {label}
                        </button>
                    ))}
                    <p role="status" className="text-xs text-text-muted">
                        {status}
                    </p>
                </div>
            )}
        </div>
    )
}
