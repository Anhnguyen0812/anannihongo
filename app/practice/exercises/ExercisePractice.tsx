'use client'

import { useEffect, useRef, useState, type FormEvent } from 'react'
import {
    ArrowLeft,
    ArrowRight,
    BookOpenText,
    Check,
    CircleCheck,
    ClipboardList,
    Clock3,
    NotebookPen,
    Headphones,
    Languages,
    ListChecks,
    ListOrdered,
    PencilLine,
    RotateCcw,
    Volume2,
} from 'lucide-react'
import {
    exerciseBank,
    normalizeExerciseAnswer,
    shuffled,
    type Exercise,
    type ExerciseKind,
    type ExerciseLevel,
} from '@/lib/exercises'
import { useStudy } from '@/hooks/useStudy'
import { blankPractice, recordAnswer } from '@/lib/study'
import { speakJapanese } from '@/lib/ttsUtils'

const modes = {
    mixed: { label: 'Tổng hợp', description: 'Một câu cho mỗi dạng bài', icon: ClipboardList },
    choice: { label: 'Trắc nghiệm', description: 'Chọn từ hoặc ngữ pháp đúng', icon: ListChecks },
    fill: { label: 'Điền từ', description: 'Tự nhập từ ở đúng dạng', icon: PencilLine },
    translation: { label: 'Dịch nghĩa', description: 'Chọn bản dịch tiếng Việt', icon: Languages },
    order: { label: 'Xếp câu', description: 'Ghép các cụm từ theo thứ tự', icon: ListOrdered },
    reading: { label: 'Đọc hiểu', description: 'Tìm thông tin trong đoạn văn', icon: BookOpenText },
    listening: { label: 'Nghe hiểu', description: 'Nghe và chọn thông tin đúng', icon: Headphones },
}

type Mode = 'mixed' | ExerciseKind
const kinds: ExerciseKind[] = ['choice', 'fill', 'translation', 'order', 'reading', 'listening']
const practiceModes: Mode[] = ['mixed', ...kinds]
const buttonPrimary = 'study-action min-h-11'
const buttonSecondary = 'study-action-secondary min-h-11'

type PreparedQuestion = { exercise: Exercise; options: string[] }
type Result = { exercise: Exercise; answer: string; correct: boolean }
type Session = {
    deadline?: number
    review?: boolean
    attempt: number
    questions: PreparedQuestion[]
    seen: Set<string>
}

function prepare(exercises: Exercise[]): PreparedQuestion[] {
    return exercises.map((exercise) => {
        if ('choices' in exercise) return { exercise, options: shuffled(exercise.choices) }
        if (exercise.kind !== 'order') return { exercise, options: [] }

        const options = shuffled(exercise.words)
        if (options.join('') === exercise.answer) options.push(...options.splice(0, 1))
        return { exercise, options }
    })
}

export default function ExercisePractice({ owner, initialLevel }: { owner: string; initialLevel: ExerciseLevel }) {
    const { data, ready, status, update } = useStudy(owner, 'quiz', blankPractice)

    const [level, setLevel] = useState(initialLevel)
    const [mode, setMode] = useState<Mode>('mixed')
    const [session, setSession] = useState<Session | null>(null)
    const bank = exerciseBank[level]
    const missed = bank.filter((q) => data.mistakes.includes(q.id))
    const [topic, setTopic] = useState('')
    const selected = missed.filter((q) => !topic || q.topic === topic)
    function special(exam: boolean, deadline?: number) {
        const exercises = exam ? kinds.flatMap((k) => shuffled(bank.filter((q) => q.kind === k))) : selected
        if (!exercises.length) return
        setSession({
            attempt: 1,
            questions: prepare(exercises),
            seen: new Set(exercises.map((q) => q.id)),
            deadline,
            review: !exam,
        })
    }
    const count = mode === 'mixed' ? kinds.length : bank.filter((exercise) => exercise.kind === mode).length - 1

    function start() {
        const exercises =
            mode === 'mixed'
                ? kinds.map((kind) => shuffled(bank.filter((exercise) => exercise.kind === kind))[0])
                : shuffled(bank.filter((exercise) => exercise.kind === mode)).slice(0, count)

        setSession({
            attempt: 1,
            questions: prepare(exercises),
            seen: new Set(exercises.map((exercise) => exercise.id)),
        })
    }

    function retry(previous: Session, mistakes: Result[]) {
        const seen = new Set(previous.seen)
        const exercises = mistakes.map(({ exercise }) => {
            const alternative = bank.find(
                (item) => item.kind === exercise.kind && item.topic === exercise.topic && !seen.has(item.id),
            )
            const next = alternative ?? exercise
            seen.add(next.id)
            return next
        })
        setSession({ attempt: previous.attempt + 1, questions: prepare(exercises), seen })
    }

    return (
        <main className="zen-container pb-12 pt-6 sm:pt-10">
            {session ? (
                <QuizSession
                    key={session.attempt}
                    level={level}
                    mode={mode}
                    session={session}
                    grade={(result) => update((prev) => recordAnswer(prev, result.exercise.id, result.correct))}
                    onExit={() => setSession(null)}
                    onRetry={(mistakes) => retry(session, mistakes)}
                />
            ) : (
                <>
                    <header className="mb-6 flex flex-wrap items-end justify-between gap-5 border-b border-border pb-5 sm:mb-8 sm:pb-6">
                        <div>
                            <h1 className="text-3xl font-bold tracking-tight text-heading sm:text-4xl">
                                Bài tập tiếng Nhật
                            </h1>
                            <p className="mt-2 text-sm text-text-muted sm:text-base">
                                Chọn dạng bài để luyện hoặc làm đề thi thử có tính giờ.
                            </p>
                        </div>
                        <fieldset>
                            <legend className="mb-1.5 text-xs font-semibold text-text-muted">Cấp độ JLPT</legend>
                            <div className="inline-flex gap-1 rounded-xl border border-border bg-secondary p-1">
                                {(['N5', 'N4'] as const).map((item) => (
                                    <label key={item} className="cursor-pointer">
                                        <input
                                            className="peer sr-only"
                                            type="radio"
                                            name="level"
                                            value={item}
                                            checked={level === item}
                                            onChange={() => {
                                                setLevel(item)
                                                setTopic('')
                                            }}
                                        />
                                        <span className="block rounded-lg px-5 py-2 text-sm font-bold text-body-text peer-checked:bg-card peer-checked:text-primary peer-checked:shadow-sm peer-focus-visible:outline-2 peer-focus-visible:outline-primary">
                                            {item}
                                        </span>
                                    </label>
                                ))}
                            </div>
                        </fieldset>
                    </header>

                    <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(280px,0.44fr)] lg:gap-6">
                        <section className="study-panel p-4 sm:p-6">
                            <fieldset>
                                <legend className="mb-4 text-xl font-bold text-heading">
                                    Luyện theo dạng bài
                                </legend>
                                <div className="grid grid-cols-2 gap-2">
                                    {practiceModes.map((item) => {
                                        const { label, description, icon: Icon } = modes[item]
                                        return (
                                            <label
                                                key={item}
                                                className={`cursor-pointer ${item === 'mixed' ? 'col-span-2' : ''}`}
                                            >
                                                <input
                                                    className="peer sr-only"
                                                    type="radio"
                                                    name="mode"
                                                    value={item}
                                                    checked={mode === item}
                                                    onChange={() => setMode(item)}
                                                    aria-label={label}
                                                />
                                                <span className="group flex h-full items-center gap-2 rounded-xl border border-border px-2 py-2.5 sm:gap-3 sm:px-3 transition-colors hover:bg-muted/50 peer-checked:border-primary/40 peer-checked:bg-primary/[0.06] peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-primary">
                                                    <span className="grid size-7 shrink-0 place-items-center rounded-md bg-primary/8 text-primary sm:size-9">
                                                        <Icon className="size-4.5" aria-hidden="true" />
                                                    </span>
                                                    <span className="min-w-0 flex-1">
                                                        <span className="block text-sm font-bold text-heading">
                                                            {label}
                                                        </span>
                                                        <span className="mt-0.5 hidden text-xs leading-relaxed text-text-muted sm:block">
                                                            {description}
                                                        </span>
                                                    </span>
                                                    {mode === item && (
                                                        <Check
                                                            className="size-4 shrink-0 text-primary"
                                                            aria-hidden="true"
                                                        />
                                                    )}
                                                </span>
                                            </label>
                                        )
                                    })}
                                </div>
                            </fieldset>
                            <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
                                <p className="text-sm text-text-muted">{count} câu mỗi lượt</p>
                                <button type="button" onClick={start} disabled={!ready} className={buttonPrimary}>
                                    Bắt đầu làm bài <ArrowRight className="size-4" aria-hidden="true" />
                                </button>
                            </div>
                        </section>

                        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-1">
                            <section className="study-panel border-primary/20 bg-primary/[0.045] p-5">
                                <Clock3 className="mb-3 size-5 text-primary" aria-hidden="true" />
                                <h2 className="text-lg font-bold text-heading">Thi thử JLPT rút gọn</h2>
                                <p className="mt-1.5 text-sm font-semibold text-body-text">
                                    {bank.length} câu trong 15 phút
                                </p>
                                <p className="mt-2 text-sm leading-relaxed text-text-muted">
                                    Xem kết quả theo kỹ năng sau khi nộp bài.
                                </p>
                                <button
                                    type="button"
                                    disabled={!ready}
                                    className={`${buttonSecondary} mt-4`}
                                    onClick={(event) =>
                                        special(true, performance.timeOrigin + event.timeStamp + 15 * 60 * 1000)
                                    }
                                >
                                    Bắt đầu thi thử
                                </button>
                            </section>
                            <section className="study-panel p-5">
                                <div className="mb-3 flex items-center gap-2">
                                    <NotebookPen className="size-5 text-rose-500" aria-hidden="true" />
                                    <h2 className="flex-1 text-lg font-bold text-heading">Sổ câu sai</h2>
                                    {ready && (
                                        <span className="rounded-full bg-sakura/12 px-2.5 py-1 text-xs font-semibold">
                                            {missed.length} câu
                                        </span>
                                    )}
                                </div>
                                {missed.length > 0 ? (
                                    <div className="space-y-3">
                                        <select
                                            aria-label="Chủ đề ôn"
                                            className="study-field block w-full"
                                            value={topic}
                                            onChange={(event) => setTopic(event.target.value)}
                                        >
                                            <option value="">Tất cả chủ đề</option>
                                            {Array.from(new Set(missed.map((question) => question.topic))).map(
                                                (name) => (
                                                    <option key={name}>{name}</option>
                                                ),
                                            )}
                                        </select>
                                        <button
                                            type="button"
                                            disabled={!selected.length}
                                            className={buttonSecondary}
                                            onClick={() => special(false)}
                                        >
                                            Ôn {selected.length} câu
                                        </button>
                                    </div>
                                ) : (
                                    <p className="text-sm leading-relaxed text-text-muted">
                                        Các câu trả lời sai sẽ xuất hiện ở đây để bạn ôn lại.
                                    </p>
                                )}
                                <p role="status" className="mt-3 text-xs text-text-muted">
                                    {status}
                                </p>
                            </section>
                        </div>
                    </div>
                </>
            )}
        </main>
    )
}

function QuizSession({
    level,
    mode,
    session,
    onExit,
    onRetry,
    grade,
}: {
    grade: (result: Result) => void
    level: ExerciseLevel
    mode: Mode
    session: Session
    onExit: () => void
    onRetry: (mistakes: Result[]) => void
}) {
    const [results, setResults] = useState<Result[]>([])
    const total = session.questions.length
    const current = session.questions[results.length]
    const [seconds, tick] = useState(900)
    const finished = useRef(false)
    function expire() {
        if (finished.current || !current) return
        finished.current = true
        const blanks = session.questions
            .slice(results.length)
            .map(({ exercise }) => ({ exercise, answer: 'Chưa trả lời', correct: false }))
        setResults([...results, ...blanks])
    }
    useEffect(() => {
        const deadline = session.deadline
        if (!deadline || !current) return
        const timer = setInterval(() => {
            const left = Math.max(0, Math.ceil((deadline - Date.now()) / 1000))
            tick(left)
            if (!left) expire()
        }, 500)
        return () => clearInterval(timer)
    })

    return (
        <section className="mx-auto max-w-3xl">
            <button
                type="button"
                onClick={onExit}
                className="mb-4 inline-flex min-h-10 items-center gap-2 rounded-lg px-2 text-sm font-semibold text-indigo-700 hover:bg-indigo-50"
            >
                <ArrowLeft className="size-4" aria-hidden="true" /> Chọn bài tập
            </button>
            {current ? (
                <div className="study-panel overflow-hidden">
                    <header className="border-b border-border bg-primary/5 px-4 py-4 sm:px-7">
                        <div className="flex items-center justify-between gap-2 text-sm font-semibold text-indigo-900">
                            <span>
                                {level} ·{' '}
                                {session.deadline
                                    ? `Thi thử · ${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`
                                    : session.review || session.attempt > 1
                                      ? 'Ôn câu sai'
                                      : modes[mode].label}
                            </span>
                            <span>
                                Câu {results.length + 1} / {total}
                            </span>
                        </div>
                        <progress
                            aria-label="Tiến độ làm bài"
                            className="study-meter mt-3"
                            value={results.length}
                            max={total}
                        />
                    </header>
                    <QuestionCard
                        key={current.exercise.id}
                        question={current}
                        last={results.length + 1 === total}
                        exam={Boolean(session.deadline)}
                        onGrade={grade}
                        onNext={(result) => {
                            if (finished.current) return
                            if (session.deadline && Date.now() >= session.deadline) {
                                expire()
                                return
                            }
                            if (session.deadline) grade(result)
                            setResults([...results, result])
                        }}
                    />
                </div>
            ) : (
                <SessionResult results={results} onRetry={onRetry} onExit={onExit} />
            )}
        </section>
    )
}

function QuestionCard({
    question,
    last,
    onNext,
    exam,
    onGrade,
}: {
    exam: boolean
    onGrade: (result: Result) => void
    question: PreparedQuestion
    last: boolean
    onNext: (result: Result) => void
}) {
    const { exercise, options } = question
    const [input, setInput] = useState('')
    const [tokens, setTokens] = useState<number[]>([])
    const [result, setResult] = useState<Result | null>(null)
    const [audioError, setAudioError] = useState(false)
    const heading = useRef<HTMLHeadingElement>(null)
    const submitButton = useRef<HTMLButtonElement>(null)
    const isOrder = exercise.kind === 'order'
    const isFill = exercise.kind === 'fill'
    const answer = isOrder ? tokens.map((index) => options[index]).join('') : input
    const ready = isOrder
        ? tokens.length === options.length
        : Boolean(isFill ? normalizeExerciseAnswer(answer) : answer)

    useEffect(() => {
        heading.current?.focus()
        if (exercise.kind === 'listening') return () => window.speechSynthesis?.cancel()
    }, [exercise.kind])

    function submit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault()
        if (result || !ready) return

        const correct =
            exercise.kind === 'fill'
                ? [exercise.answer, ...(exercise.accepted ?? [])].some(
                      (value) => normalizeExerciseAnswer(value) === normalizeExerciseAnswer(answer),
                  )
                : answer === exercise.answer

        if (exam) {
            onNext({ exercise, answer, correct })
            return
        }
        onGrade({ exercise, answer, correct })
        setResult({ exercise, answer, correct })
        requestAnimationFrame(() => submitButton.current?.focus())
    }

    const instruction = {
        choice: 'Chọn đáp án đúng',
        fill: 'Điền vào chỗ trống',
        translation: 'Chọn bản dịch đúng',
        order: 'Xếp các cụm từ thành câu tiếng Nhật',
        reading: 'Đọc và trả lời',
        listening: 'Nghe và trả lời',
    }[exercise.kind]

    return (
        <form onSubmit={submit} className="p-4 sm:p-7">
            <h1
                ref={heading}
                tabIndex={-1}
                className="text-xl font-bold text-heading focus:outline-none sm:text-2xl"
            >
                {instruction}
            </h1>
            {exercise.kind === 'reading' && (
                <div
                    lang="ja"
                    className="mt-4 whitespace-pre-line rounded-xl border border-indigo-100 bg-indigo-50/60 p-4 text-base leading-loose text-body-text sm:text-lg"
                >
                    {exercise.passage}
                </div>
            )}
            {exercise.kind === 'listening' && (
                <div className="mt-4 rounded-xl border border-indigo-100 bg-indigo-50/60 p-3 sm:p-4">
                    <button
                        type="button"
                        className={buttonSecondary}
                        onClick={() => {
                            setAudioError(false)
                            speakJapanese(exercise.audio, () => setAudioError(true))
                        }}
                    >
                        <Volume2 className="size-5 text-indigo-700" aria-hidden="true" /> Nghe đoạn hội thoại
                    </button>
                    {audioError && (
                        <p role="status" className="mt-2 text-sm text-slate-700">
                            Trình duyệt chưa phát được giọng tiếng Nhật. Bạn có thể mở lời thoại để luyện đọc.
                        </p>
                    )}
                    {(result || audioError) && (
                        <details className="mt-3 text-sm text-indigo-900">
                            <summary className="cursor-pointer font-semibold">Xem lời thoại</summary>
                            <p lang="ja" className="mt-2 text-base leading-loose text-body-text">
                                {exercise.audio}
                            </p>
                        </details>
                    )}
                </div>
            )}
            <p
                lang={exercise.kind === 'fill' || exercise.kind === 'translation' ? 'ja' : undefined}
                className="mt-4 whitespace-pre-line text-lg leading-relaxed text-heading"
            >
                {exercise.prompt}
            </p>

            {'choices' in exercise && (
                <fieldset className="mt-4 grid gap-2" disabled={Boolean(result)}>
                    <legend className="sr-only">Đáp án</legend>
                    {options.map((option, index) => {
                        const feedback =
                            result && option === exercise.answer
                                ? 'border-emerald-400 bg-emerald-50'
                                : result && option === input
                                  ? 'border-rose-400 bg-rose-50'
                                  : 'border-slate-200'
                        return (
                            <label key={option} className="cursor-pointer has-disabled:cursor-default">
                                <input
                                    type="radio"
                                    name="answer"
                                    className="peer sr-only"
                                    value={option}
                                    checked={input === option}
                                    onChange={() => setInput(option)}
                                />
                                <span
                                    className={`flex min-h-12 items-center gap-3 rounded-xl border px-3 py-2 text-sm leading-relaxed peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-indigo-600 sm:text-base ${feedback} ${result ? '' : 'hover:bg-slate-50 peer-checked:border-indigo-500 peer-checked:bg-indigo-50'}`}
                                >
                                    <span
                                        aria-hidden="true"
                                        className="grid size-7 shrink-0 place-items-center rounded-md bg-slate-100 text-xs font-bold text-text-muted"
                                    >
                                        {'ABCD'[index]}
                                    </span>
                                    <span lang={exercise.kind === 'choice' ? 'ja' : undefined}>{option}</span>
                                </span>
                            </label>
                        )
                    })}
                </fieldset>
            )}

            {exercise.kind === 'fill' && (
                <div className="mt-4">
                    <label htmlFor="fill-answer" className="text-sm font-semibold text-body-text">
                        Đáp án tiếng Nhật
                    </label>
                    <input
                        id="fill-answer"
                        aria-describedby="fill-hint"
                        lang="ja"
                        autoComplete="off"
                        spellCheck={false}
                        value={input}
                        readOnly={Boolean(result)}
                        onChange={(event) => setInput(event.target.value)}
                        className="mt-2 block min-h-12 w-full rounded-xl border border-slate-300 px-3 py-2 text-base focus-visible:outline-2 focus-visible:outline-indigo-600"
                    />
                    <p id="fill-hint" className="mt-2 text-sm text-text-muted">
                        {exercise.hint}
                    </p>
                </div>
            )}

            {isOrder && (
                <div className="mt-4 space-y-3">
                    <fieldset className="flex min-h-14 flex-wrap items-center gap-2 rounded-xl border border-dashed border-indigo-300 bg-indigo-50/60 p-2">
                        <legend className="sr-only">Câu đang xếp</legend>
                        {tokens.length === 0 && (
                            <span className="px-1 text-sm text-text-muted">
                                Chạm vào các cụm bên dưới để ghép câu.
                            </span>
                        )}
                        {tokens.map((index) => (
                            <button
                                key={index}
                                type="button"
                                lang="ja"
                                disabled={Boolean(result)}
                                onClick={() => setTokens(tokens.filter((token) => token !== index))}
                                className="min-h-10 rounded-lg border border-indigo-200 bg-white px-2 text-indigo-900 hover:border-indigo-500 disabled:cursor-default"
                            >
                                {options[index]}
                            </button>
                        ))}
                    </fieldset>
                    <fieldset className="flex flex-wrap gap-2" disabled={Boolean(result)}>
                        <legend className="sr-only">Các cụm từ</legend>
                        {options.map((token, index) => (
                            <button
                                key={index}
                                type="button"
                                lang="ja"
                                disabled={tokens.includes(index)}
                                onClick={() => setTokens([...tokens, index])}
                                className="min-h-11 rounded-lg border border-slate-200 bg-white px-3 text-heading hover:border-indigo-400 disabled:bg-slate-100 disabled:text-slate-500"
                            >
                                {token}
                            </button>
                        ))}
                    </fieldset>
                </div>
            )}

            {result && (
                <div
                    role="status"
                    className={`mt-5 rounded-xl border p-4 text-sm leading-relaxed ${result.correct ? 'border-emerald-200 bg-emerald-50 text-emerald-950' : 'border-rose-200 bg-rose-50 text-rose-950'}`}
                >
                    <p className="font-bold">{result.correct ? 'Chính xác!' : 'Chưa đúng'}</p>
                    {!result.correct && (
                        <p className="mt-1">
                            Đáp án đúng · <strong>{exercise.answer}</strong>
                        </p>
                    )}
                    <p className="mt-1">{exercise.explanation}</p>
                </div>
            )}

            <div className="mt-5 flex justify-end border-t border-slate-100 pt-4">
                {result ? (
                    <button
                        ref={submitButton}
                        type="button"
                        onClick={() => onNext(result)}
                        className={buttonPrimary}
                    >
                        {last ? 'Xem kết quả' : 'Câu tiếp theo'}{' '}
                        <ArrowRight className="size-4" aria-hidden="true" />
                    </button>
                ) : (
                    <button type="submit" disabled={!ready} className={buttonPrimary}>
                        {exam ? (last ? 'Nộp bài' : 'Câu tiếp theo') : 'Kiểm tra'}{' '}
                        <Check className="size-4" aria-hidden="true" />
                    </button>
                )}
            </div>
        </form>
    )
}

function SessionResult({
    results,
    onExit,
    onRetry,
}: {
    results: Result[]
    onExit: () => void
    onRetry: (mistakes: Result[]) => void
}) {
    const mistakes = results.filter((result) => !result.correct)
    const heading = useRef<HTMLHeadingElement>(null)
    useEffect(() => {
        heading.current?.focus()
    }, [])

    return (
        <div className="study-panel overflow-hidden">
            <div className="bg-indigo-50 px-5 py-8 text-center">
                <CircleCheck className="mx-auto size-10 text-indigo-600" aria-hidden="true" />
                <h1
                    ref={heading}
                    tabIndex={-1}
                    className="mt-3 text-2xl font-bold text-indigo-950 focus:outline-none"
                >
                    Kết quả bài tập
                </h1>
                <p className="mt-2 text-lg font-semibold text-indigo-800">
                    Đúng {results.length - mistakes.length} / {results.length} câu
                </p>
            </div>
            <div className="p-4 sm:p-7">
                <div className="mb-4 grid grid-cols-2 gap-2 sm:grid-cols-3">
                    {kinds.map((k) => {
                        const group = results.filter((r) => r.exercise.kind === k)
                        return group.length ? (
                            <div key={k} className="rounded-xl bg-slate-50 p-3 text-sm">
                                {modes[k].label} · {group.filter((r) => r.correct).length}/{group.length}
                            </div>
                        ) : null
                    })}
                </div>
                {mistakes.length > 0 && (
                    <>
                        <h2 className="text-base font-bold text-heading">Câu cần ôn</h2>
                        <ul className="mt-3 space-y-2">
                            {mistakes.map(({ exercise, answer }) => (
                                <li key={exercise.id}>
                                    <details className="rounded-xl border border-slate-200 p-3 text-sm">
                                        <summary className="cursor-pointer font-semibold text-body-text">
                                            {modes[exercise.kind].label} · {exercise.topic}
                                        </summary>
                                        <div className="mt-2 space-y-1.5 leading-relaxed text-slate-700">
                                            <p className="whitespace-pre-line font-medium">{exercise.prompt}</p>
                                            {exercise.kind === 'reading' && (
                                                <p lang="ja" className="whitespace-pre-line">
                                                    {exercise.passage}
                                                </p>
                                            )}
                                            {exercise.kind === 'listening' && <p lang="ja">{exercise.audio}</p>}
                                            <p>Bạn trả lời · {answer}</p>
                                            <p>
                                                Đáp án đúng · <strong>{exercise.answer}</strong>
                                            </p>
                                            <p>{exercise.explanation}</p>
                                        </div>
                                    </details>
                                </li>
                            ))}
                        </ul>
                    </>
                )}
                <div className="mt-4 flex flex-wrap justify-end gap-2">
                    <button type="button" onClick={onExit} className={buttonSecondary}>
                        Chọn bài tập khác
                    </button>
                    {mistakes.length > 0 && (
                        <button type="button" onClick={() => onRetry(mistakes)} className={buttonPrimary}>
                            <RotateCcw className="size-4" aria-hidden="true" /> Làm lại phần sai
                        </button>
                    )}
                </div>
            </div>
        </div>
    )
}
