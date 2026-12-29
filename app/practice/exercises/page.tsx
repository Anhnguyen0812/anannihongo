import type { Metadata } from 'next'
import { createClient } from '@/utils/supabase/server'
import Navbar from '@/components/Navbar'
import ExercisePractice from './ExercisePractice'

export const metadata: Metadata = {
    title: 'Bài tập N5–N4 | AnAn Nihongo',
    description: 'Luyện trắc nghiệm, điền từ, dịch nghĩa, xếp câu, đọc hiểu và nghe hiểu tiếng Nhật N5–N4.',
}

export default async function ExercisesPage({
    searchParams,
}: {
    searchParams: Promise<{ level?: string | string[] }>
}) {
    const { level } = await searchParams
    const {
        data: { user },
    } = await (await createClient()).auth.getUser()
    return (
        <div lang="vi" className="min-h-screen bg-background text-foreground">
            <Navbar />
            <ExercisePractice
                owner={user?.id ?? 'guest'}
                key={(user?.id ?? 'guest') + level}
                initialLevel={level === 'N4' ? 'N4' : 'N5'}
            />
        </div>
    )
}
