'use client'
import { Flag } from 'lucide-react'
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
                className="p-2 text-slate-600"
            >
                <Flag size={17} />
            </button>
            {open && (
                <div className="absolute right-0 top-10 w-52 space-y-1 rounded-xl border border-slate-200 bg-white p-3 text-sm shadow-lg">
                    <strong>Báo lỗi tài liệu</strong>
                    {Object.entries({
                        link: 'Không mở được',
                        slow: 'Tải quá chậm',
                        format: 'Sai nội dung hoặc loại tệp',
                    }).map(([key, label]) => (
                        <button
                            key={key}
                            className="block w-full rounded p-2 text-left hover:bg-indigo-50"
                            onClick={() => report(key)}
                        >
                            {label}
                        </button>
                    ))}
                    <p role="status" className="text-xs text-indigo-700">
                        {status}
                    </p>
                </div>
            )}
        </div>
    )
}
