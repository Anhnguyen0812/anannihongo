'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { readingSchema, quizSchema, type Reading, type Practice } from '@/lib/study'

// Each hook belongs to a keyed lesson or learner. Keep a local copy for slow networks.
export function useStudy<T extends Reading | Practice>(owner: string, key: string, empty: T) {
    const localKey = `anan:${owner}:${key}`
    const url = '/api/study/' + key
    const [data, setData] = useState(empty)
    const [ready, setReady] = useState(false)
    const [status, setStatus] = useState('Đang mở sổ học…')
    const state = useRef(empty)
    const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
    const version = useRef<string | null>(null)
    const dirty = useRef(false)
    const remote = useRef(false)
    const queue = useRef(Promise.resolve())

    const flush = useCallback(() => {
        clearTimeout(timer.current)
        if (!dirty.current || !remote.current) return
        dirty.current = false
        const snapshot = state.current
        queue.current = queue.current.then(async () => {
            try {
                const response = await fetch(url, {
                    method: 'POST',
                    keepalive: true,
                    body: JSON.stringify(snapshot),
                    headers: {
                        'Content-Type': 'application/json',
                        'x-study-user': owner,
                        ...(version.current ? { 'if-match': version.current } : {}),
                    },
                })
                if (!response.ok) throw Error()
                version.current = (await response.json()).version
                if (state.current !== snapshot) {
                    localStorage.setItem(localKey, JSON.stringify({value:state.current, version:version.current, pending:true}))
                } else {
                    localStorage.setItem(localKey, JSON.stringify({ value: snapshot, version: version.current }))
                    setStatus('Đã đồng bộ')
                }
            } catch {
                setStatus('Chưa đồng bộ · giữ bản trên máy này')
            }
        })
    }, [localKey, owner, url])

    useEffect(() => {
        let active = true
        async function load() {
            const schema = key === 'quiz' ? quizSchema : readingSchema
            let cached
            try {
                cached = JSON.parse(localStorage.getItem(localKey) || 'null')
            } catch {}
            const parsed = schema.safeParse(cached?.value)
            let value = parsed.success ? (parsed.data as T) : empty
            let label = 'Lưu trên máy này'
            if (owner !== 'guest') {
                try {
                    const res = await fetch(url, {
                        headers: { 'x-study-user': owner },
                        signal: AbortSignal.timeout(4500),
                    })
                    if (!res.ok) throw Error()
                    const latest = schema.safeParse(await res.json())
                    if (!active) return
                    version.current = latest.success ? res.headers.get('etag') : null
                    remote.current = true
                    if (cached?.pending && parsed.success) {
                        if (cached.version === version.current) dirty.current = true
                        else remote.current = false
                        label = remote.current
                            ? 'Đang đồng bộ…'
                            : 'Có thay đổi trên máy khác · đang dùng bản trên máy này'
                    } else {
                        if (latest.success) value = latest.data as T
                        label = 'Đồng bộ theo tài khoản'
                    }
                } catch {
                    label = 'Chưa kết nối · lưu trên máy này'
                }
            }
            if (!active) return
            state.current = value
            setData(value)
            setStatus(label)
            setReady(true)
            flush()
        }
        void load()
        window.addEventListener('pagehide', flush)
        return () => {
            active = false
            window.removeEventListener('pagehide', flush)
            flush()
        }
    }, [owner, key, empty, localKey, url, flush])

    const update = useCallback(
        (change: (old: T) => T, delay = 1200) => {
            const value = change(state.current)
            if (value === state.current) return
            state.current = value
            setData(value)
            try {
                localStorage.setItem(localKey, JSON.stringify({ value, version: version.current, pending: true }))
                setStatus(remote.current ? 'Đang lưu…' : 'Lưu trên máy này')
            } catch {
                setStatus('Không thể lưu trên máy này')
            }
            dirty.current = true
            clearTimeout(timer.current)
            timer.current = setTimeout(flush, delay)
        },
        [flush, localKey],
    )
    return { data, ready, status, update }
}
