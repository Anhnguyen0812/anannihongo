import { get, put } from '@vercel/blob'
import { createClient } from '@/utils/supabase/server'
import { isAdmin } from '@/utils/admin'

type Context = { params: Promise<{ id: string }> }
async function transcript(request: Request, { params }: Context) {
    const { id } = await params
    if (!/^[1-9]\d{0,14}$/.test(id)) return new Response(null, { status: 400 })
    const client = await createClient()
    const {
        data: { user },
    } = await client.auth.getUser()
    if (!user) return new Response(null, { status: 401 })
    const { data } = await client.from('lessons').select('title').eq('id', Number(id)).maybeSingle()
    if (!data || !/\.mp3$/i.test(data.title.trim())) return new Response(null, { status: 404 })
    if (!process.env.BLOB_READ_WRITE_TOKEN) return new Response(null, { status: 503 })
    const path = `transcripts/${id}.txt`
    if (request.method === 'POST') {
        if (request.headers.get('x-transcript') !== 'save' || !(await isAdmin()))
            return new Response(null, { status: 403 })
        const body = await request.text()
        if (!body.trim() || body.length > 30000) return new Response(null, { status: 400 })
        await put(path, body, {
            access: 'private',
            allowOverwrite: true,
            addRandomSuffix: false,
            contentType: 'text/plain',
        })
        return new Response(null, { status: 204 })
    }
    const result = await get(path, { access: 'private', useCache: false })
    return new Response(result?.stream ?? null, {
        headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'private, no-store' },
    })
}
export { transcript as GET, transcript as POST }
