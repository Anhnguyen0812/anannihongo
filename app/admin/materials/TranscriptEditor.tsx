'use client'
import { useState } from 'react'

export default function TranscriptEditor() {
    const [id, setId] = useState('')
    const [text, setText] = useState('')
    const [loaded, setLoaded] = useState(false)
    const [status, setStatus] = useState('')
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
        <section className="space-y-3 rounded-xl border bg-white p-4">
            <h2 className="text-lg font-bold">Lời thoại MP3</h2>
            <input
                className="rounded border p-2"
                type="number"
                min="1"
                disabled={status === 'Đang xử lý…'}
                placeholder="Mã bài từ URL"
                value={id}
                onChange={(e) => {
                    setId(e.target.value)
                    setLoaded(false)
                    setText('')
                }}
            />
            <button className="ml-3 text-indigo-700" disabled={!id} onClick={() => submit(false)}>
                Mở bài
            </button>
            {loaded && (
                <>
                    <textarea
                        className="block w-full rounded border p-3"
                        rows={7}
                        maxLength={30000}
                        value={text}
                        onChange={(e) => setText(e.target.value)}
                        placeholder="Nhập lời thoại đã được phép sử dụng"
                    />
                    <button
                        className="rounded bg-indigo-600 p-2 text-white"
                        disabled={!text.trim()}
                        onClick={() => submit(true)}
                    >
                        Lưu lời thoại
                    </button>
                </>
            )}
            <p role="status">{status}</p>
        </section>
    )
}
