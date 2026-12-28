export async function readChat(reader: ReadableStreamDefaultReader<Uint8Array>, display: (s: string) => void) {
    const decoder = new TextDecoder()
    let pending = '',
        text = ''
    while (true) {
        const { value, done } = await reader.read()
        pending += decoder.decode(value, { stream: !done })
        const lines = pending.split(/\r?\n/)
        pending = done ? '' : (lines.pop() ?? '')
        for (const line of lines) {
            if (!line.startsWith('data: ')) continue
            const data = line.slice(6)
            if (data === '[DONE]') return text
            const part = JSON.parse(data)
            if (part.error) throw Error(part.error)
            if (typeof part.text === 'string') {
                text += part.text
                display(text)
            }
        }
        if (done) return text
    }
}
