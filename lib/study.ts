import { z } from 'zod'

export const readingSchema = z.object({
    page: z.number().int().positive().default(1),
    seconds: z.number().min(0).max(864000).default(0),
    marks: z
        .record(
            z.string().regex(/^\d+$/),
            z.object({
                bookmark: z.boolean(),
                note: z.string().max(2000),
                quotes: z.array(z.string().max(500)).max(20),
            }),
        )
        .default({}),
})
export const quizSchema = z.object({
    mistakes: z.array(z.string().max(300)).max(250),
    days: z.record(z.string().regex(/^\d{4}-\d{2}-\d{2}$/), z.number().int().nonnegative()),
    target: z.number().int().min(1).max(100),
})
export type Reading = z.infer<typeof readingSchema>
export type Practice = z.infer<typeof quizSchema>
export const blankReading: Reading = { page: 1, seconds: 0, marks: {} }
export const blankPractice: Practice = { mistakes: [], days: {}, target: 10 }

export function dayKey(date: Date) {
    return [
        date.getFullYear(),
        String(date.getMonth() + 1).padStart(2, '0'),
        String(date.getDate()).padStart(2, '0'),
    ].join('-')
}

export function recordAnswer(data: Practice, id: string, correct: boolean, now = new Date()): Practice {
    const mistakes = data.mistakes.filter((key) => key !== id)
    if (!correct) mistakes.unshift(id)
    const today = dayKey(now)
    const days = { ...data.days, [today]: (data.days[today] ?? 0) + 1 }
    return {
        ...data,
        mistakes: mistakes.slice(0, 250),
        days: Object.fromEntries(Object.entries(days).sort().slice(-365)),
    }
}
