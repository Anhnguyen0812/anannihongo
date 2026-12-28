import type { Lesson } from '@/types'

export function getPdfDriveId(lesson: Pick<Lesson, 'drive_file_id' | 'title' | 'type'>) {
    const id = lesson.drive_file_id
    if (!id || !/^[a-zA-Z0-9_-]+$/.test(id)) return null

    const title = lesson.title.trim()
    if (/\.pdf$/i.test(title)) return id
    // Older imports use "pdf" for several Google Drive document formats.
    if (lesson.type === 'pdf' && !/\.(docx?|pptx?|xlsx?|rtf|txt|epub)$/i.test(title)) return id
    return null
}
