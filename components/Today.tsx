'use client'

import Link from 'next/link'
import { ArrowUpRight, BookOpen, Flame, RotateCcw, Target } from 'lucide-react'
import { useStudy } from '@/hooks/useStudy'
import { dayKey, blankPractice } from '@/lib/study'

type Props = { owner: string; due: number | null; recent: { title: string; href: string } | null }

export default function Today({ owner, due, recent }: Props) {
    const { data, update, ready, status } = useStudy(owner, 'quiz', blankPractice)
    const now = new Date()
    const today = data.days[dayKey(now)] ?? 0
    if (!today) now.setDate(now.getDate() - 1)
    let streak = 0
    while (data.days[dayKey(now)]) {
        streak++
        now.setDate(now.getDate() - 1)
    }

    return (
        <section aria-labelledby="today-heading" className="study-panel mb-8 overflow-hidden">
            <div className="grid lg:grid-cols-[minmax(0,1fr)_minmax(300px,0.85fr)]">
                <div className="p-5 sm:p-7">
                    <div className="flex items-center justify-between gap-3">
                        <h2
                            id="today-heading"
                            className="flex items-center gap-2.5 text-xl font-bold text-heading"
                        >
                            <Target className="size-5 text-primary" aria-hidden="true" /> Hôm nay
                        </h2>
                        {ready && streak > 0 && (
                            <span className="inline-flex items-center gap-1.5 rounded-full bg-sakura/12 px-3 py-1.5 text-xs font-semibold text-heading">
                                <Flame className="size-4 text-rose-500" aria-hidden="true" /> {streak} ngày liên
                                tiếp
                            </span>
                        )}
                    </div>
                    <div className="mt-5 flex items-end justify-between gap-3">
                        <p className="text-sm text-text-muted">
                            <strong className="text-3xl font-bold tabular-nums text-heading">
                                {ready ? today : '—'}
                            </strong>
                            <span> / {data.target} câu</span>
                        </p>
                        <label className="flex flex-wrap items-center justify-end gap-2 text-xs font-medium text-text-muted">
                            Mục tiêu
                            <select
                                aria-label="Mục tiêu mỗi ngày"
                                className="study-field min-h-8 px-2 py-1 text-xs"
                                disabled={!ready}
                                value={data.target}
                                onChange={(event) => {
                                    const target = Number(event.target.value)
                                    update((previous) => ({ ...previous, target }))
                                }}
                            >
                                {[5, 10, 20, 30, 50].map((count) => (
                                    <option key={count} value={count}>
                                        {count} câu
                                    </option>
                                ))}
                            </select>
                        </label>
                    </div>
                    <progress
                        aria-label="Tiến độ mục tiêu hôm nay"
                        className="study-meter mt-3"
                        value={Math.min(today, data.target)}
                        max={data.target}
                    />
                    <p role="status" className="mt-3 text-xs text-text-muted">
                        {status}
                    </p>
                </div>

                <div className="min-w-0 space-y-1 border-t border-border bg-primary/[0.035] p-4 sm:p-5 lg:border-t-0 lg:border-l">
                    {recent && (
                        <Link
                            href={recent.href}
                            className="group flex min-w-0 items-center gap-3 rounded-xl bg-primary px-4 py-3 text-primary-foreground hover:bg-indigo-deep hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                        >
                            <BookOpen className="size-5 shrink-0" aria-hidden="true" />
                            <span className="min-w-0 flex-1">
                                <span className="block text-xs font-medium text-white/80">Học tiếp</span>
                                <span className="block truncate text-sm font-bold">{recent.title}</span>
                            </span>
                            <ArrowUpRight className="size-4 shrink-0" aria-hidden="true" />
                        </Link>
                    )}
                    <Link
                        href="/practice/vocabulary"
                        className="flex items-center gap-3 rounded-lg px-3 py-3 text-sm font-semibold text-heading hover:bg-card hover:text-primary"
                    >
                        <RotateCcw className="size-4 shrink-0 text-primary" aria-hidden="true" />
                        {due === null ? 'Ôn từ vựng' : `${due} từ đến hạn ôn`}
                        <ArrowUpRight className="ml-auto size-4 shrink-0 text-primary" aria-hidden="true" />
                    </Link>
                    <Link
                        href="/practice/exercises"
                        className="flex items-center gap-3 rounded-lg px-3 py-3 text-sm font-semibold text-heading hover:bg-card hover:text-primary"
                    >
                        <Target className="size-4 shrink-0 text-primary" aria-hidden="true" />
                        <span className="flex-1">Luyện bài tập và thi thử</span>
                        {data.mistakes.length > 0 && (
                            <span className="shrink-0 text-xs font-medium text-text-muted">
                                {data.mistakes.length} câu sai
                            </span>
                        )}
                        <ArrowUpRight className="size-4 shrink-0 text-primary" aria-hidden="true" />
                    </Link>
                </div>
            </div>
        </section>
    )
}
