import { notFound } from 'next/navigation'
import { createClient } from '@/utils/supabase/server'

export default async function LessonPage({ params }: { params: Promise<{ courseId: string; lessonId: string }> }) {
    const { courseId, lessonId } = await params
    const supabase = await createClient()
    const { data } = await supabase.from('lessons').select('id')
        .eq('id', Number(lessonId)).eq('course_id', Number(courseId)).maybeSingle()

    if (!data) notFound()
    return null
}
