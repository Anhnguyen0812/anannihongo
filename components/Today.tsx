'use client'
import Link from 'next/link'
import { useStudy } from '@/hooks/useStudy'
import { dayKey, blankPractice } from '@/lib/study'

export default function Today({
    owner,
    due,
    recent,
}: {
    owner: string
    due: number | null
    recent: { title: string; href: string } | null
}) {
    const { data, update, ready, status } = useStudy(owner, 'quiz', blankPractice)
    const now = new Date()
    const today = data.days[dayKey(now)] ?? 0
    if (!today) now.setDate(now.getDate() - 1)
    let streak = 0
    while (data.days[dayKey(now)]) {
        streak++
        now.setDate(now.getDate() - 1)
    }
    const percent = Math.min(100, Math.max(0, Math.round((today / Math.max(1, data.target)) * 100)))
    return (
        <section className="mb-7 grid items-center gap-5 rounded-2xl border border-indigo-100 bg-linear-to-r from-indigo-50 to-sky-50 p-5 sm:grid-cols-2">
            <div className="min-w-0">
                <h2 className="text-xl font-bold text-indigo-950">Hôm nay</h2>
                <p className="my-2 text-sm text-indigo-950">
                    {ready
                        ? `${today} / ${data.target} câu · ${streak} ngày luyện tập liên tiếp`
                        : 'Đang tải tiến độ…'}
                </p>
                <div
                    role="progressbar"
                    aria-label="Tiến độ mục tiêu hôm nay"
                    aria-valuemin={0}
                    aria-valuemax={data.target}
                    aria-valuenow={Math.min(today, data.target)}
                    className="h-2 w-full overflow-hidden rounded-full bg-indigo-100"
                >
                    <div
                        className="h-full rounded-full bg-indigo-600 transition-all duration-500"
                        style={{ width: `${percent}%` }}
                    />
                </div>
                <label className="mt-3 flex flex-wrap items-center gap-2 text-sm text-indigo-950">
                    <span>Mục tiêu mỗi ngày</span>
                    <select
                        disabled={!ready}
                        className="rounded-lg border border-indigo-200 bg-white px-2.5 py-1.5 text-sm text-indigo-950 shadow-sm transition-colors focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 disabled:cursor-not-allowed disabled:opacity-60"
                        value={data.target}
                        onChange={(e) => {
                            const target = Number(e.target.value)
                            update((prev) => ({ ...prev, target }))
                        }}
                    >
                        {[5, 10, 20, 30, 50].map((n) => (
                            <option key={n} value={n}>
                                {n} câu
                            </option>
                        ))}
                    </select>
                </label>
                <p className="mt-1 text-xs text-slate-500">{status}</p>
            </div>
            <div className="grid min-w-0 gap-2 text-sm font-semibold text-indigo-800">
                {recent && (
                    <Link
                        className="truncate rounded-xl bg-indigo-600 p-3 text-white shadow-sm transition-colors hover:bg-indigo-700 hover:text-white"
                        href={recent.href}
                    >
                        Học tiếp · {recent.title}
                    </Link>
                )}
                <Link
                    className="rounded-xl bg-white p-3 text-indigo-800 shadow-sm transition-colors hover:bg-indigo-50 hover:text-indigo-950"
                    href="/practice/vocabulary"
                >
                    {due === null ? 'Ôn từ vựng' : `${due} từ đến hạn ôn`} →
                </Link>
                <Link
                    className="rounded-xl bg-white p-3 text-indigo-800 shadow-sm transition-colors hover:bg-indigo-50 hover:text-indigo-950"
                    href="/practice/exercises"
                >
                    Thi thử và ôn {data.mistakes.length} câu sai →
                </Link>
            </div>
        </section>
    )
}
