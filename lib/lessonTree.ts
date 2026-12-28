import type { PlayerLesson, OrganizedLessons } from '@/types'

const collator = new Intl.Collator('vi', { numeric: true })

export function sortedFolders(tree: OrganizedLessons) {
    return Object.entries(tree).sort(([a], [b]) => collator.compare(a, b))
}

// The sidebar, course entry and previous/next controls use this order.
export function flattenLessons(tree: OrganizedLessons): PlayerLesson[] {
    return sortedFolders(tree).flatMap(([, folder]) => [
        ...folder._lessons,
        ...flattenLessons(folder._children),
    ])
}

export function organizeLessons(lessons: PlayerLesson[]): OrganizedLessons {
    const root: OrganizedLessons = {}

    for (const lesson of [...lessons].sort((a, b) => collator.compare(a.title, b.title))) {
        const sections = (lesson.section || 'Khác').split('>').map(section => section.trim())
        let currentLevel = root

        sections.forEach((section, index) => {
            currentLevel[section] ??= { _type: 'folder', _title: section, _children: {}, _lessons: [] }
            const folder = currentLevel[section]
            if (index === sections.length - 1) {
                folder._lessons.push(lesson)
            } else {
                currentLevel = folder._children
            }
        })
    }

    return root
}
