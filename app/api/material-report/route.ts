import { put } from '@vercel/blob'
import { createClient } from '@/utils/supabase/server'
import { z } from 'zod'

export async function POST(request: Request) {
    if (!request.headers.get('Content-Type')?.startsWith('application/json'))
        return new Response(null, { status: 400 })
    const client = await createClient()
    const {
        data: { user },
    } = await client.auth.getUser()
    if (!user) return new Response(null, { status: 401 })
    const params = z
        .object({ lessonId: z.number().int().positive(), kind: z.enum(['link', 'slow', 'format']) })
        .safeParse(await request.json().catch(() => null))
    if (!params.success) return new Response(null, { status: 400 })
    const { lessonId, kind } = params.data
    const { data } = await client.from('lessons').select('id').eq('id', lessonId).maybeSingle()
    if (!data) return new Response(null, { status: 404 })
    if (!process.env.BLOB_READ_WRITE_TOKEN) return new Response(null, { status: 503 })
    await put(`reports/${lessonId}/${kind}/${user.id}.json`, '{}', {
        access: 'private',
        allowOverwrite: true,
        addRandomSuffix: false,
    })
    return new Response(null, { status: 204 })
}
