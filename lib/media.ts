import type { PlayerLesson } from '@/types'
import { getPdfDriveId } from './lessonPdf'

export function mediaKind(lesson: PlayerLesson) {
    const title = lesson.title.trim()
    if (/\.mp3$/i.test(title)) return 'MP3'
    if (/\.(png|gif|webp|jpe?g)$/i.test(title)) return 'Ảnh'
    if (getPdfDriveId(lesson)) return 'PDF'
    if (lesson.type === 'pdf' || /\.(docx?|xlsx?|pptx?)$/i.test(title)) return 'Tài liệu'
    return 'Video'
}
