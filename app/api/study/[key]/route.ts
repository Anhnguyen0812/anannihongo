import { get, put } from '@vercel/blob'
import { createClient } from '@/utils/supabase/server'
import { readingSchema, quizSchema } from '@/lib/study'

type Context = { params: Promise<{ key: string }> }
const headers = { 'Cache-Control': 'private, no-store' }

async function study(request: Request, { params }: Context) {
    const { key } = await params
    if (!/^(quiz|[1-9]\d{0,14})$/.test(key)) return new Response(null, { status: 404 })
    const db = await createClient()
    const {
        data: { user },
    } = await db.auth.getUser()
    if (!user || user.id !== request.headers.get('x-study-user')) return new Response(null, { status: 401 })
    if (!process.env.BLOB_READ_WRITE_TOKEN) return new Response(null, { status: 503 })
    const path = `study/${user.id}/${key}.json`
    try {
        if (request.method === 'GET') {
            const file = await get(path, { access: 'private', useCache: false })
            if (!file?.stream) return Response.json(null, { headers })
            return new Response(file.stream, {
                headers: { ...headers, 'Content-Type': 'application/json', ETag: file.blob.etag },
            })
        }
        if (Number(request.headers.get('content-length')) > 60000) return new Response(null, { status: 413 })
        const schema = key === 'quiz' ? quizSchema : readingSchema
        const result = schema.safeParse(await request.json().catch(() => null))
        if (!result.success) return new Response(null, { status: 400 })
        if (key !== 'quiz') {
            const { data } = await db.from('lessons').select('id').eq('id', Number(key)).maybeSingle()
            if (!data) return new Response(null, { status: 404 })
        }
        const version = request.headers.get('if-match')
        const saved = await put(path, JSON.stringify(result.data), {
            access: 'private',
            contentType: 'application/json',
            addRandomSuffix: false,
            ...(version ? { ifMatch: version } : { allowOverwrite: false }),
        })
        return Response.json({ version: saved.etag }, { headers })
    } catch {
        return new Response(null, { status: request.method === 'GET' ? 503 : 409 })
    }
}

export { study as GET, study as POST }
