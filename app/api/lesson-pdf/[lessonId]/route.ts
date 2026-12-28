import { mediaKind } from '@/lib/media'
import { createClient } from '@/utils/supabase/server'
import type { Lesson } from '@/types'

const privateHeaders = { 'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff' }

export async function GET(request: Request, { params }: { params: Promise<{ lessonId: string }> }) {
    const start = performance.now()
    const audio = new URL(request.url).searchParams.get('format') === 'mp3'
    const { lessonId } = await params
    if (!/^\d+$/.test(lessonId)) return new Response(null, { status: 404, headers: privateHeaders })

    // This route refreshes sessions itself because it is excluded from middleware.
    const supabase = await createClient({ preserveSessionOnly: true })
    const {
        data: { user },
    } = await supabase.auth.getUser()
    if (!user) return new Response(null, { status: 401, headers: privateHeaders })

    const authTime = performance.now()
    const { data: lesson } = await supabase
        .from('lessons')
        .select('title, type, drive_file_id')
        .eq('id', Number(lessonId))
        .maybeSingle()
        .overrideTypes<Pick<Lesson, 'title' | 'type' | 'drive_file_id'>, { merge: false }>()
    const lookupTime = performance.now()
    const driveId = lesson?.drive_file_id
    if (
        !lesson ||
        !driveId ||
        !/^[\w-]+$/.test(driveId) ||
        mediaKind({ ...lesson, id: Number(lessonId) }) !== (audio ? 'MP3' : 'PDF')
    )
        return new Response(null, { status: 404, headers: privateHeaders })

    const url = new URL('https://drive.usercontent.google.com/download')
    url.searchParams.set('id', driveId)
    url.searchParams.set('export', 'download')

    const upstreamHeaders = new Headers({ 'Accept-Encoding': 'identity' })
    const range = request.headers.get('Range')
    if (range && /^bytes=\d+-\d*$/.test(range)) upstreamHeaders.set('Range', range)

    // Opt-in pilot only for PDFs mirrored to the project's private Supabase bucket.
    const pilot =
        !audio &&
        process.env.PDF_STORAGE_LESSON_IDS?.split(',')
            .map((id) => id.trim())
            .includes(lessonId)
    const load = (source: URL | string) =>
        fetch(source, {
            headers: upstreamHeaders,
            redirect: 'manual',
            cache: 'no-store',
            signal: AbortSignal.any([request.signal, AbortSignal.timeout(60_000)]),
        })
    let upstream: Response | undefined
    let source = 'drive'
    if (pilot) {
        try {
            const { data } = await supabase.storage.from('lesson-pdfs').createSignedUrl(`${lessonId}.pdf`, 60)
            if (data) {
                const stored = await load(data.signedUrl)
                if (
                    stored.ok &&
                    stored.headers.get('content-type')?.startsWith('application/pdf') &&
                    (!range || stored.status === 206)
                ) {
                    upstream = stored
                    source = 'storage'
                } else await stored.body?.cancel()
            }
        } catch {
            /* Drive remains the fallback for this pilot. */
        }
    }
    try {
        upstream ??= await load(url)
    } catch {
        return new Response(null, { status: 502, headers: privateHeaders })
    }

    const mime = upstream.headers.get('Content-Type')?.split(';')[0]
    const disposition = upstream.headers.get('Content-Disposition') ?? ''
    const isPdf =
        mime === 'application/pdf' ||
        (mime === 'application/octet-stream' && /\.pdf(?:["';\s]|$)/i.test(disposition))
    const isAudio =
        mime === 'audio/mpeg' ||
        mime === 'audio/mp3' ||
        (mime === 'application/octet-stream' && /\.mp3(?:["';\s]|$)/i.test(disposition))
    if (!upstream.ok || !upstream.body || !(audio ? isAudio : isPdf)) {
        await upstream.body?.cancel()
        return new Response(null, { status: 404, headers: privateHeaders })
    }

    const responseHeaders = new Headers({
        ...privateHeaders,
        'Content-Type': audio ? 'audio/mpeg' : 'application/pdf',
        'Server-Timing': `auth;dur=${Math.round(authTime - start)}, lesson;dur=${Math.round(lookupTime - authTime)}, ${source};dur=${Math.round(performance.now() - lookupTime)}`,
    })
    const encoding = upstream.headers.get('Content-Encoding')
    if (!encoding || encoding === 'identity') {
        for (const name of ['Accept-Ranges', 'Content-Range', 'Content-Length']) {
            const value = upstream.headers.get(name)
            if (value) responseHeaders.set(name, value)
        }
    }

    return new Response(upstream.body, { status: upstream.status, headers: responseHeaders })
}
