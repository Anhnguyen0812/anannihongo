import type { ReactNode } from 'react'
import { notFound, redirect } from 'next/navigation'
import LessonPlayer from '@/components/LessonPlayer'
import { organizeLessons } from '@/lib/lessonTree'
import { createClient } from '@/utils/supabase/server'
import type { PlayerLesson, Progress } from '@/types'
import { readPages } from '@/lib/readPages'

export default async function LessonLayout({ children, params }: {
    children: ReactNode
    params: Promise<{ courseId: string }>
}) {
    const { courseId } = await params
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) redirect(`/login?redirectTo=/learn/${courseId}`)

    const [{ data: course }, lessons, progress] = await Promise.all([
        supabase.from('courses').select('id, title').eq('id', Number(courseId)).single()
            .overrideTypes<{ id: number; title: string }, { merge: false }>(),
        readPages((from, to) => supabase.from('lessons').select('id, title, section, drive_file_id, type')
            .eq('course_id', Number(courseId)).order('lesson_order').order('id').range(from, to)
            .overrideTypes<PlayerLesson[], { merge: false }>()),
        readPages((from, to) => supabase.from('progress').select('lesson_id, is_completed, lessons!inner(course_id)')
            .eq('user_id', user.id).eq('lessons.course_id', Number(courseId)).order('lesson_id').range(from, to)
            .overrideTypes<Pick<Progress, 'lesson_id' | 'is_completed'>[], { merge: false }>()),
    ])
    if (!course) notFound()
    const completionByLesson = new Map(progress.map(row => [row.lesson_id, row.is_completed]))
    const allLessons = lessons.map(lesson => ({ ...lesson, is_completed: completionByLesson.get(lesson.id) ?? false }))

    return (
        <LessonPlayer
            owner={user.id}
            organizedLessons={organizeLessons(allLessons)}
            course={{ id: String(course.id), title: course.title }}
        >
            {children}
        </LessonPlayer>
    )
}
