import test from 'node:test'
import assert from 'node:assert/strict'
import { destination } from '../lib/destination'
import { readChat } from '../lib/chatStream'
import { flattenLessons, organizeLessons } from '../lib/lessonTree'
import { readPages } from '../lib/readPages'
import { blankPractice, recordAnswer, readingSchema, quizSchema } from '../lib/study'
import { exerciseBank } from '../lib/exercises'
import { mediaKind } from '../lib/media'
import { readChunk, startPdf, chunkSize } from '../lib/pdfSource'

test('return to a local lesson or practice page after login', () => {
    assert.equal(destination('/learn/2/5'), '/learn/2/5')
    assert.equal(destination('/practice/exercises?level=N4'), '/practice/exercises?level=N4')
    for (const invalid of [
        null,
        '//invalid.example',
        '/learn/../../login',
        'https://invalid.example',
        '/learn/..//invalid.example',
    ])
        assert.equal(destination(invalid), '/learn')
})
test('course entry order matches numbered lessons then subfolders', () => {
    const rows = [
        { id: 1, title: 'Bài 10', section: 'N5' },
        { id: 2, title: 'Bài 2', section: 'N5' },
        { id: 3, title: 'Bài 1', section: 'N5 > Nghe' },
    ]
    assert.deepEqual(
        flattenLessons(organizeLessons(rows)).map((l) => l.id),
        [2, 1, 3],
    )
    assert.equal(mediaKind({ ...rows[0], title: 'Audio.MP3', type: 'video' }), 'MP3')
    assert.equal(mediaKind({ ...rows[0], title: 'Bài 1.docx', type: 'pdf', drive_file_id: 'abc' }), 'Tài liệu')
})
test('pagination preserves every row and reports read failures', async () => {
    for (const n of [0, 999, 1000, 1001, 2000, 2001]) {
        const rows = Array.from({ length: n }, (_, i) => i)
        assert.deepEqual(await readPages(async (a, b) => ({ data: rows.slice(a, b + 1), error: null })), rows)
    }
    await assert.rejects(() => readPages(async () => ({ data: null, error: { message: 'failed' } })), /failed/)
})
test('split chat frames preserve multibyte Japanese text', async () => {
    const payload = new TextEncoder().encode(
        'data: {"text":"日本語"}\n\ndata: {"text":" rất hay"}\n\ndata: [DONE]\n',
    )
    const stream = new ReadableStream({
        start(c) {
            for (const byte of payload) c.enqueue(new Uint8Array([byte]))
            c.close()
        },
    })
    assert.equal(await readChat(stream.getReader(), () => {}), '日本語 rất hay')
})
test('exercise IDs are distinct, correct answers retire mistakes, daily counts survive serialization', () => {
    const ids = Object.values(exerciseBank)
        .flat()
        .map((q) => q.id)
    assert.equal(new Set(ids).size, ids.length)
    const date = new Date(2026, 4, 1)
    const saved = quizSchema.parse(recordAnswer(blankPractice, ids[0], false, date))
    assert.deepEqual(saved.mistakes, [ids[0]])
    assert.deepEqual(recordAnswer(saved, ids[0], true, date).mistakes, [])
    assert.equal(saved.days['2026-05-01'], 1)
    assert.equal(readingSchema.safeParse({ page: -2 }).success, false)
})
test('PDF handles ranges without content-length and rejects incorrect intervals', async (t) => {
    const signal = new AbortController().signal
    const total = chunkSize + 20
    t.mock.method(globalThis, 'fetch', async (_url: string, init: RequestInit) => {
        const start = (init.headers as { Range: string }).Range.startsWith('bytes=0-') ? 0 : chunkSize
        const end = start === 0 ? chunkSize : total
        return new Response(new Uint8Array(end - start), {
            status: 206,
            headers: { 'Content-Range': `bytes ${start}-${end - 1}/${total}` },
        })
    })
    const first = await startPdf('/sample', signal)
    assert.equal(first.total, total)
    assert.equal((await first.tail)?.data.length, 20)
    await assert.rejects(() => readChunk('/sample', 3, 5, signal), /Invalid/)
})
test('a server returning a complete response still opens a PDF', async (t) => {
    t.mock.method(globalThis, 'fetch', async () => new Response(new Uint8Array(37)))
    const initial = await startPdf('/sample', new AbortController().signal)
    assert.equal(initial.data.length, 37)
    assert.equal(initial.tail, undefined)
})
