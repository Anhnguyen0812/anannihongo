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
        <main className="mx-auto max-w-4xl space-y-5 p-5">
            <h1 className="text-2xl font-bold">Chất lượng tài liệu</h1>
            <p>
                Mỗi người học được tính một lần cho mỗi loại lỗi trên một bài. Hiển thị tối đa 100 bài nhiều báo
                cáo nhất.
            </p>
            {error || !enabled ? (
                <p>Không kết nối được kho báo lỗi.</p>
            ) : (
                !entries.length && <p>Chưa có báo lỗi.</p>
            )}
            {entries.map(([id, n]) => {
                const lesson = lessons?.find((l) => l.id === id)
                return (
                    <div key={id} className="rounded-xl border bg-white p-4">
                        {lesson ? (
                            <Link className="text-indigo-700" href={`/learn/${lesson.course_id}/${id}`}>
                                {lesson.title} · #{id}
                            </Link>
                        ) : (
                            `Bài #${id}`
                        )}
                        <p>
                            Không mở được {n.link} · Chậm {n.slow} · Sai nội dung {n.format}
                        </p>
                    </div>
                )
            })}
            <TranscriptEditor />
        </main>
    )
}
