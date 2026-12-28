import Markdown, { type Options } from 'react-markdown'
import remarkGfm from 'remark-gfm'

export default function ChatMarkdown(props: Options) {
    return <Markdown {...props} remarkPlugins={[remarkGfm]} />
}
