import { list } from '@vercel/blob'
import { requireAdmin } from '@/utils/admin'
import { createClient } from '@/utils/supabase/server'
import Link from 'next/link'
import TranscriptEditor from './TranscriptEditor'

export default async function Materials() {
    await requireAdmin()
    const totals = new Map<number, { link: number; slow: number; format: number; total: number }>()
    const enabled = Boolean(process.env.BLOB_READ_WRITE_TOKEN)
    let cursor: string | undefined
    let error = false
    if (enabled)
        try {
            do {
                const batch = await list({ prefix: 'reports/', cursor })
                for (const file of batch.blobs) {
                    const [, id, kind] = file.pathname.split('/')
                    if (kind !== 'link' && kind !== 'slow' && kind !== 'format') continue
                    const counts = totals.get(+id) ?? { link: 0, slow: 0, format: 0, total: 0 }
                    counts[kind]++
                    counts.total++
                    totals.set(+id, counts)
                }
                cursor = batch.cursor
            } while (cursor)
        } catch {
            error = true
        }
    const db = await createClient()
    const entries = Array.from(totals)
        .sort((a, b) => b[1].total - a[1].total)
        .slice(0, 100)
    const lessons = entries.length
        ? (
              await db
                  .from('lessons')
                  .select('id,course_id,title')
                  .in(
                      'id',
                      entries.map(([id]) => id),
                  )
          ).data
        : []
    return (
        <div className="mx-auto max-w-5xl space-y-6 py-3 sm:py-5">
            <header className="border-b border-border pb-4">
                <h1 className="text-2xl font-bold text-heading sm:text-3xl">Chất lượng tài liệu</h1>
                <p className="mt-2 text-sm text-text-muted">
                    Mỗi người học được tính một lần cho mỗi loại lỗi trên một bài. Hiển thị tối đa 100 bài nhiều
                    báo cáo nhất.
                </p>
            </header>
            {error || !enabled ? (
                <p className="rounded-xl bg-amber-50 p-4 text-sm text-amber-900">
                    Không kết nối được kho báo lỗi. Tải lại trang để thử lại.
                </p>
            ) : (
                !entries.length && <p className="study-panel p-5 text-sm text-text-muted">Chưa có báo lỗi.</p>
            )}
            {entries.map(([id, n]) => {
                const lesson = lessons?.find((l) => l.id === id)
                return (
                    <div key={id} className="study-panel p-4">
                        {lesson ? (
                            <Link
                                className="text-sm font-bold text-primary hover:underline"
                                href={`/learn/${lesson.course_id}/${id}`}
                            >
                                {lesson.title} · #{id}
                            </Link>
                        ) : (
                            `Bài #${id}`
                        )}
                        <p className="mt-2 text-sm text-text-muted">
                            Không mở được {n.link} · Chậm {n.slow} · Sai nội dung {n.format}
                        </p>
                    </div>
                )
            })}
            <TranscriptEditor />
        </div>
    )
}
