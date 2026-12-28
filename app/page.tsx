import { createClient } from '@supabase/supabase-js'
import Navbar from '@/components/Navbar'
import HomeContent from '@/components/HomeContent'
import ChatbotWrapper from '@/components/ChatbotWrapper'

export const revalidate = 900

export default async function Home() {
  const client = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!)
  const { data } = await client.from('courses').select('id,title,description')
    .order('id').abortSignal(AbortSignal.timeout(4000))

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <HomeContent courses={data ?? []} />
      <ChatbotWrapper screenContext="Trang chủ AnAn Nihongo - Nền tảng học tiếng Nhật trực tuyến" />
    </div>
  )
}
