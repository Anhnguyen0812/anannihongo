'use client'
import { Headphones } from 'lucide-react'
import { useState } from 'react'

export default function TranscriptEditor() {
    const [id, setId] = useState('')
    const [text, setText] = useState('')
    const [loaded, setLoaded] = useState(false)
    const [status, setStatus] = useState('')
    const busy = status === 'Đang xử lý…'
    async function submit(save: boolean) {
        setStatus('Đang xử lý…')
        const res = await fetch(
            '/api/transcript/' + id,
            save ? { method: 'POST', headers: { 'x-transcript': 'save' }, body: text } : {},
        ).catch(() => null)
        if (!res?.ok) {
            setStatus('Kiểm tra mã bài MP3 và kết nối.')
            return
        }
        if (!save) {
            setText(await res.text())
            setLoaded(true)
        }
        setStatus(save ? 'Đã lưu lời thoại' : 'Đã mở bài MP3')
    }
    return (
        <section className="study-panel space-y-4 p-4 sm:p-5">
            <h2 className="flex items-center gap-2 text-lg font-bold text-heading">
                <Headphones className="size-5 text-primary" aria-hidden="true" /> Lời thoại MP3
            </h2>
            <form
                className="flex flex-wrap items-end gap-2"
                onSubmit={(event) => {
                    event.preventDefault()
                    void submit(false)
                }}
            >
                <label className="grid gap-1 text-sm font-semibold text-heading">
                    Mã bài MP3
                    <input
                        className="study-field max-w-full"
                        type="number"
                        min="1"
                        disabled={busy}
                        placeholder="Mã bài từ URL"
                        value={id}
                        onChange={(e) => {
                            setId(e.target.value)
                            setLoaded(false)
                            setText('')
                        }}
                    />
                </label>
                <button className="study-action-secondary" type="submit" disabled={!id || busy}>
                    Mở bài
                </button>
            </form>
            {loaded && (
                <>
                    <textarea
                        aria-label="Nội dung lời thoại"
                        className="study-field block w-full"
                        rows={7}
                        maxLength={30000}
                        value={text}
                        onChange={(e) => setText(e.target.value)}
                        placeholder="Nhập lời thoại đã được phép sử dụng"
                    />
                    <button className="study-action" disabled={!text.trim() || busy} onClick={() => submit(true)}>
                        Lưu lời thoại
                    </button>
                </>
            )}
            <p role="status" className="text-sm text-text-muted">
                {status}
            </p>
        </section>
    )
}
