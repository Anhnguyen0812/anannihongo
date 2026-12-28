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
    return (
        <section className="mb-7 grid items-center gap-5 rounded-2xl border border-indigo-100 bg-linear-to-r from-indigo-50 to-sky-50 p-5 sm:grid-cols-2">
            <div>
                <h2 className="text-xl font-bold text-indigo-950">Hôm nay</h2>
                <p className="my-2 text-sm">
                    {ready
                        ? `${today} / ${data.target} câu · ${streak} ngày luyện tập liên tiếp`
                        : 'Đang tải tiến độ…'}
                </p>
                <progress value={today} max={data.target} className="w-full accent-indigo-600" />
                <label className="mt-2 block text-sm">
                    Mục tiêu mỗi ngày
                    <select
                        disabled={!ready}
                        className="mx-2 rounded-lg bg-white p-1.5"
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
                    <Link className="truncate rounded-xl bg-indigo-600 p-3 text-white" href={recent.href}>
                        Học tiếp · {recent.title}
                    </Link>
                )}
                <Link className="rounded-xl bg-white p-3" href="/practice/vocabulary">
                    {due === null ? 'Ôn từ vựng' : `${due} từ đến hạn ôn`} →
                </Link>
                <Link className="rounded-xl bg-white p-3" href="/practice/exercises">
                    Thi thử và ôn {data.mistakes.length} câu sai →
                </Link>
            </div>
        </section>
    )
}
