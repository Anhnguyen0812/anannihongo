'use client'

import { useEffect, useRef, useState } from 'react'
import HanziWriter from 'hanzi-writer'

type Props = {
    text: string
    showOutline?: boolean
    mode: 'QUIZ' | 'TRACE'
    onComplete?: (correct: boolean) => void
}

export default function WritingWidget(props: Props) {
    return <Practice key={props.text + props.mode} {...props} />
}

function Practice({ text, showOutline = true, mode, onComplete }: Props) {
    const chars = Array.from(text).filter((c) => /[\u4e00-\u9fff\u3040-\u309f\u30a0-\u30ff]/.test(c))
    const [index, setIndex] = useState(0)
    const [failed, setFailed] = useState(false)
    const [retry, setRetry] = useState(0)
    const correct = useRef(true)
    const host = useRef<HTMLDivElement>(null)
    const complete = useRef(onComplete)
    useEffect(() => {
        complete.current = onComplete
    }, [onComplete])
    const char = chars[index]
    const count = chars.length
    useEffect(() => {
        const el = host.current
        if (!el || !char) return
        const abort = new AbortController()
        let timer: ReturnType<typeof setTimeout>
        let writer: HanziWriter | undefined
        const error = () => {
            if (!abort.signal.aborted) setFailed(true)
        }
        try {
            writer = HanziWriter.create(el, char, {
                width: 165,
                height: 165,
                padding: 12,
                showOutline,
                showCharacter: false,
                strokeColor: '#312e81',
                outlineColor: '#d4d4d8',
                charDataLoader: (c, done) => {
                    void (async () => {
                        try {
                            const res = await fetch(
                                `https://cdn.jsdelivr.net/gh/MadLadSquad/hanzi-writer-data-youyin@latest/data/${c}.json`,
                                { signal: AbortSignal.any([abort.signal, AbortSignal.timeout(12000)]) },
                            )
                            if (!res.ok) throw Error()
                            const strokes = await res.json()
                            if (!abort.signal.aborted) done(strokes)
                        } catch {
                            error()
                        }
                    })()
                },
            })
            writer.quiz({
                leniency: 2,
                showHintAfterMisses: 1,
                markStrokeCorrectAfterMisses: 3,
                onMistake: () => {
                    correct.current = false
                },
                onComplete: () => {
                    if (abort.signal.aborted) return
                    timer = setTimeout(() => {
                        if (index + 1 < count) setIndex(index + 1)
                        else complete.current?.(correct.current)
                    }, 300)
                },
            })
        } catch {
            error()
        }
        return () => {
            abort.abort()
            clearTimeout(timer)
            writer?.cancelQuiz()
            el.replaceChildren()
        }
    }, [index, char, count, showOutline, retry])
    return (
        <div className="flex flex-col items-center gap-3">
            <div className="flex flex-wrap gap-1" lang="ja">
                {chars.map((c, i) => (
                    <span key={i} className={i < index ? 'text-emerald-600' : 'text-indigo-500'}>
                        {i < index || mode === 'TRACE' ? c : '□'}
                    </span>
                ))}
            </div>
            <div ref={host} className="rounded-xl border-2 border-indigo-300 bg-white" />
            {!count || failed ? (
                <p role="alert">
                    Không tải được nét chữ.{' '}
                    <button
                        className="text-indigo-700"
                        onClick={() => {
                            setFailed(false)
                            setRetry((n) => n + 1)
                        }}
                    >
                        Thử lại
                    </button>
                </p>
            ) : (
                <p className="text-sm text-slate-500">
                    {mode === 'QUIZ' ? 'Viết chữ' : 'Tô theo nét'} · {index + 1}/{count}
                </p>
            )}
        </div>
    )
}
