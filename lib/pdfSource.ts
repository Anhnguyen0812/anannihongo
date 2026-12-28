// Next can omit Content-Length on streamed responses. Read the size from
// Content-Range and deliver each requested byte interval to PDF.js directly.
export const chunkSize = 1024 * 1024

export async function readChunk(
    url: string,
    begin: number,
    end: number,
    signal: AbortSignal,
    onSize?: (size: number) => void,
) {
    const result = await fetch(url, { headers: { Range: `bytes=${begin}-${end - 1}` }, signal })
    if (result.status === 200) {
        const data = new Uint8Array(await result.arrayBuffer())
        return { total: data.length, data: begin === 0 ? data : data.slice(begin, end) }
    }
    const range = result.headers.get('content-range')?.match(/^bytes (\d+)-(\d+)\/(\d+)$/i)
    if (
        result.status !== 206 ||
        !range ||
        Number(range[1]) !== begin ||
        Number(range[2]) + 1 !== Math.min(end, Number(range[3]))
    ) {
        await result.body?.cancel()
        throw Error('Invalid document range')
    }
    onSize?.(Number(range[3]))
    const data = new Uint8Array(await result.arrayBuffer())
    if (data.length !== Number(range[2]) + 1 - begin) throw Error('Incomplete document range')
    return { total: Number(range[3]), data }
}

// Most non-linearized documents have their cross-reference table at the end.
// Start that read while the first block is still arriving.
export async function startPdf(url: string, signal: AbortSignal) {
    let tail: Promise<Awaited<ReturnType<typeof readChunk>> | null> | undefined
    const first = await readChunk(url, 0, chunkSize, signal, (total) => {
        if (total > chunkSize) {
            const last = Math.floor((total - 1) / chunkSize) * chunkSize
            tail = readChunk(url, last, total, signal).catch(() => null)
        }
    })
    return { ...first, tail }
}

export function pdfSource(
    pdf: typeof import('pdfjs-dist'),
    url: string,
    initial: Awaited<ReturnType<typeof startPdf>>,
    signal: AbortSignal,
    fail: () => void,
) {
    if (initial.data.length === initial.total) return { data: initial.data }
    class Transport extends pdf.PDFDataRangeTransport {
        override requestDataRange(begin: number, end: number) {
            const prefetched =
                end === initial.total && begin % chunkSize === 0 && end - begin <= chunkSize
                    ? initial.tail
                    : undefined
            void Promise.resolve(prefetched)
                .then((part) => part ?? readChunk(url, begin, end, signal))
                .then((part) => {
                    if (part.total !== initial.total || part.data.length !== end - begin)
                        throw Error('Document changed')
                    if (!signal.aborted) this.onDataRange(begin, part.data)
                })
                .catch(() => {
                    if (!signal.aborted) fail()
                })
        }
    }
    return { range: new Transport(initial.total, initial.data, true), length: initial.total, disableStream: true }
}
