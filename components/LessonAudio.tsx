'use client'
import { useEffect, useRef, useState, type RefObject } from 'react'
import { Headphones, Repeat2 } from 'lucide-react'
import { blankReading } from '@/lib/study'
import { useStudy } from '@/hooks/useStudy'

type Props = { owner: string; lessonId: number }

export function YoutubeResume({ owner, lessonId, frame }: { frame: RefObject<HTMLIFrameElement | null> } & Props) {
    const { data, ready, update } = useStudy(owner, String(lessonId), blankReading)
    const restored = useRef(false)
    useEffect(() => {
        const target = frame.current?.contentWindow
        if (!ready || !target) return
        const origin = 'https://www.youtube.com'
        function send(message: object) {
            target?.postMessage(JSON.stringify(message), origin)
        }
        const listen = () => send({ event: 'listening', id: lessonId })
        listen()
        const timer = setInterval(listen, 1500)
        function receive(event: MessageEvent) {
            if (event.origin !== origin || event.source !== target) return
            let message
            try {
                message = JSON.parse(event.data)
            } catch {
                return
            }
            const time = message.info?.currentTime
            if (typeof time !== 'number' || !Number.isFinite(time) || time < 0) return
            clearInterval(timer)
            if (!restored.current) {
                restored.current = true
                if (data.seconds > 3 && time < 3) {
                    send({ event: 'command', func: 'seekTo', args: [data.seconds, true] })
                    return
                }
            }
            if (time > 0 && Math.abs(time - data.seconds) >= 10)
                update((prev) => ({ ...prev, seconds: Math.floor(time) }))
        }
        window.addEventListener('message', receive)
        return () => {
            clearInterval(timer)
            window.removeEventListener('message', receive)
        }
    }, [data.seconds, ready, lessonId, frame, update])
    return null
}

export default function LessonAudio({
    owner,
    lessonId,
    title,
    driveId,
}: Props & { title: string; driveId: string }) {
    const { data, ready, update, status } = useStudy(owner, String(lessonId), blankReading)
    const audio = useRef<HTMLAudioElement>(null)
    const [a, setA] = useState(0)
    const [b, setB] = useState<number | null>(null)
    const [failed, setFailed] = useState(false)
    const [metadata, setMetadata] = useState(false)
    const restored = useRef(false)
    const [transcript, setTranscript] = useState('')
    useEffect(() => {
        if (ready && metadata && audio.current && !restored.current) {
            restored.current = true
            if (data.seconds < audio.current.duration && audio.current.currentTime < 1)
                audio.current.currentTime = data.seconds
        }
    }, [ready, metadata, data.seconds])
    useEffect(() => {
        const abort = new AbortController()
        fetch('/api/transcript/' + lessonId, { signal: abort.signal })
            .then((res) => (res.ok ? res.text() : ''))
            .then(setTranscript)
            .catch(() => {})
        return () => abort.abort()
    }, [lessonId])
    if (failed)
        return (
            <iframe
                title={title}
                src={`https://drive.google.com/file/d/${driveId}/preview`}
                className="h-full w-full"
            />
        )
    return (
        <section className="study-panel mx-auto max-h-full w-full max-w-xl space-y-4 overflow-auto p-4 sm:p-6">
            <header className="flex items-start gap-3">
                <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary/8 text-primary">
                    <Headphones className="size-5" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                    <p className="text-xs font-semibold text-text-muted">Luyện nghe MP3</p>
                    <h2 className="mt-1 wrap-break-word text-base font-bold leading-snug text-heading sm:text-lg">
                        {title}
                    </h2>
                </div>
            </header>
            <audio
                className="w-full"
                ref={audio}
                controls
                preload="metadata"
                src={`/api/lesson-pdf/${lessonId}?format=mp3`}
                onError={() => setFailed(true)}
                onLoadedMetadata={() => setMetadata(true)}
                onTimeUpdate={(e) => {
                    const el = e.currentTarget
                    if (b !== null && el.currentTime >= b) el.currentTime = a
                    if (restored.current && Math.abs(data.seconds - el.currentTime) >= 10) {
                        const seconds = Math.floor(el.currentTime)
                        update((prev) => ({ ...prev, seconds }))
                    }
                }}
                onPause={(e) => {
                    const seconds = Math.floor(e.currentTarget.currentTime)
                    if (restored.current) update((prev) => ({ ...prev, seconds }))
                }}
            />
            <div className="space-y-2.5 rounded-xl border border-border bg-muted/40 p-3">
                <h3 className="flex items-center gap-2 text-sm font-bold text-heading">
                    <Repeat2 className="size-4 text-primary" aria-hidden="true" /> Lặp đoạn A–B
                </h3>
                <div className="flex flex-wrap gap-2">
                    <button
                        type="button"
                        className="study-action-secondary min-h-9 px-2.5 text-xs"
                        onClick={() => {
                            setA(audio.current?.currentTime ?? 0)
                            setB(null)
                        }}
                    >
                        A · {a.toFixed(1)}s
                    </button>
                    <button
                        type="button"
                        className="study-action-secondary min-h-9 px-2.5 text-xs"
                        onClick={() => {
                            const t = audio.current?.currentTime ?? 0
                            if (t > a + 0.2) setB(t)
                        }}
                    >
                        B · {b?.toFixed(1) ?? 'Chọn điểm cuối'}
                    </button>
                    {b !== null && (
                        <button
                            type="button"
                            className="study-action-secondary min-h-9 px-2.5 text-xs"
                            onClick={() => {
                                setA(0)
                                setB(null)
                            }}
                        >
                            Tắt lặp
                        </button>
                    )}
                </div>
            </div>
            <label className="flex items-center justify-between gap-2 text-sm font-semibold text-heading">
                Tốc độ phát
                <select
                    className="study-field min-h-9 py-1"
                    aria-label="Tốc độ phát"
                    defaultValue={1}
                    onChange={(e) => {
                        if (audio.current) audio.current.playbackRate = Number(e.target.value)
                    }}
                >
                    {[0.5, 0.75, 1, 1.25, 1.5, 2].map((rate) => (
                        <option key={rate} value={rate}>
                            {rate}×
                        </option>
                    ))}
                </select>
            </label>
            {transcript && (
                <details className="rounded-lg border border-border p-3">
                    <summary className="cursor-pointer text-sm font-semibold text-primary">Lời thoại</summary>
                    <p className="mt-2 whitespace-pre-wrap leading-loose text-body-text" lang="ja">
                        {transcript}
                    </p>
                </details>
            )}
            <p className="text-xs text-text-muted">{status}</p>
        </section>
    )
}
