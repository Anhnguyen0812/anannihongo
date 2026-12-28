import { createClient } from '@/utils/supabase/server'
import { redirect } from 'next/navigation'
import type { PlayerLesson } from '@/types'
import { flattenLessons, organizeLessons } from '@/lib/lessonTree'
import { readPages } from '@/lib/readPages'

interface PageProps {
    params: Promise<{
        courseId: string
    }>
}

export default async function CoursePage({ params }: PageProps) {
    const { courseId } = await params
    const supabase = await createClient()

    // Check auth
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
        redirect(`/login?redirectTo=/learn/${courseId}`)
    }

    // 1. Try to find the last watched lesson in this course
    const { data: progressList } = await supabase
        .from('progress')
        .select('lesson_id, lessons!inner(id, course_id)')
        .eq('user_id', user.id)
        .eq('lessons.course_id', Number(courseId))
        .order('last_watched_at', { ascending: false })
        .limit(1)
        .overrideTypes<{ lesson_id: number }[], { merge: false }>()

    if (progressList && progressList.length > 0) {
        redirect(`/learn/${courseId}/${progressList[0].lesson_id}`)
    }

    // 2. If no progress, find the first lesson based on tree structure
    const allLessons = await readPages((from, to) => supabase
        .from('lessons')
        .select('id, title, section')
        .eq('course_id', Number(courseId))
        .order('lesson_order').order('id').range(from, to)
        .overrideTypes<PlayerLesson[], { merge: false }>())

    const [firstLesson] = flattenLessons(organizeLessons(allLessons))
    if (firstLesson) redirect(`/learn/${courseId}/${firstLesson.id}`)

    // 3. If no lessons found
    return (
        <div className="min-h-screen flex items-center justify-center">
            <div className="text-center">
                <h1 className="text-2xl font-bold mb-2">Khóa học chưa có bài học</h1>
                <p className="text-muted-foreground">Vui lòng quay lại sau.</p>
            </div>
        </div>
    )
}
