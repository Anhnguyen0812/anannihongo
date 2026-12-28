import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import pdfPackage from 'pdfjs-dist/package.json'

const assets = {
    build: { extensions: /^(?:pdf|pdf\.worker)\.min\.mjs$/, contentType: 'text/javascript; charset=utf-8' },
    web: { extensions: /^pdf_viewer\.mjs$/, contentType: 'text/javascript; charset=utf-8' },
    cmaps: { extensions: /\.bcmap$/, contentType: 'application/octet-stream' },
    standard_fonts: { extensions: /\.(pfb|ttf)$/, contentType: 'application/octet-stream' },
    wasm: { extensions: /\.wasm$/, contentType: 'application/wasm' },
}

export async function GET(_request: Request, { params }: { params: Promise<{ version: string; asset: string[] }> }) {
    const { version, asset } = await params
    if (version !== pdfPackage.version) return new Response(null, { status: 404 })

    const [directory, file] = asset
    let contentType: string
    if (asset.length !== 2 || !/^[a-zA-Z0-9_.-]+$/.test(file)) {
        return new Response(null, { status: 404 })
    }

    if (directory === 'wasm' && file === 'openjpeg_nowasm_fallback.js') {
        contentType = 'text/javascript; charset=utf-8'
    } else {
        const rule = assets[directory as keyof typeof assets]
        if (!rule?.extensions?.test(file)) return new Response(null, { status: 404 })
        contentType = rule.contentType
    }

    try {
        const data = await readFile(join(process.cwd(), 'node_modules', 'pdfjs-dist', directory, file))
        return new Response(new Uint8Array(data), {
            headers: {
                'Content-Type': contentType,
                'Cache-Control': 'public, max-age=31536000, immutable',
                'X-Content-Type-Options': 'nosniff',
            },
        })
    } catch {
        return new Response(null, { status: 404 })
    }
}
