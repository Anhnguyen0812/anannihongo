"use client"

import { useState, useEffect, useMemo, useRef, useCallback, type ReactNode } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Check, ChevronRight, ChevronLeft, FileText, Video, Menu, X, CheckCircle2, ChevronDown, Folder, Home, BookOpen, GraduationCap, User, Keyboard, Search, PanelRight } from 'lucide-react'
import { completeLesson, uncompleteLesson } from '@/app/learn/actions'
import { useParams, useRouter } from 'next/navigation'
import Link from 'next/link'
import dynamic from 'next/dynamic'
import type { PlayerLesson, Course, OrganizedLessons, FolderNode } from '@/types'
import { flattenLessons, sortedFolders } from '@/lib/lessonTree'
import { preloadModule } from 'react-dom'
import pdfPackage from 'pdfjs-dist/package.json'
import {mediaKind} from '@/lib/media'
import {createClient} from '@/utils/supabase/client'
import LessonAudio, {YoutubeResume} from './LessonAudio'
import ReportButton from './ReportButton'
import { getPdfDriveId } from '@/lib/lessonPdf'

// Lazy load heavy Chatbot component
const Chatbot = dynamic(() => import('@/components/Chatbot'), {
    ssr: false,
})
const LessonPdfViewer = dynamic(() => import('@/components/LessonPdfViewer'), {
    loading: () => <div role="status" className="grid h-full place-items-center text-sm text-slate-600">Đang mở trình đọc PDF…</div>,
    ssr: false,
})

interface LessonPlayerProps {
    owner: string
    organizedLessons: OrganizedLessons
    course: Pick<Course, 'id' | 'title'>
    children: ReactNode
}

// Recursive Folder Component
const FolderItem = ({
    name,
    content,
    courseId,
    currentLessonId,
    level = 0
}: {
    name: string
    content: FolderNode
    courseId: string
    currentLessonId: number
    level?: number
}) => {
    // Check if current lesson is inside this folder or its subfolders
    const containsCurrentLesson = (folderContent: FolderNode): boolean => {
        if (folderContent._lessons?.some((l) => l.id === currentLessonId)) {
            return true
        }
        if (folderContent._children) {
            return Object.values(folderContent._children).some((child) => containsCurrentLesson(child))
        }
        return false
    }

    const isCurrentPath = containsCurrentLesson(content)
    const activeLessonId = isCurrentPath ? currentLessonId : null
    const [folder, setFolder] = useState({ activeLessonId, isOpen: isCurrentPath })
    if (folder.activeLessonId !== activeLessonId) {
        setFolder({ activeLessonId, isOpen: isCurrentPath || folder.isOpen })
    }
    const { isOpen } = folder

    const hasChildren = content._children && Object.keys(content._children).length > 0
    const hasLessons = content._lessons && content._lessons.length > 0

    return (
        <div className="select-none">
            <button
                aria-expanded={isOpen}
                onClick={() => setFolder(previous => ({ ...previous, isOpen: !previous.isOpen }))}
                className={`
          w-full flex items-center gap-2 p-2 hover:bg-primary/5 rounded-lg transition-colors
          ${level === 0 ? 'font-bold text-foreground' : 'text-sm font-medium text-muted-foreground'}
        `}
                style={{ paddingLeft: `${level * 12 + 8}px` }}
            >
                <ChevronDown
                    className={`h-4 w-4 transition-transform ${isOpen ? '' : '-rotate-90'}`}
                />
                {level > 0 && <Folder className={`h-4 w-4 ${isCurrentPath ? 'text-primary' : 'text-primary/50'}`} />}
                <span className={`truncate ${isCurrentPath && level > 0 ? 'text-primary font-semibold' : ''}`}>{name}</span>
            </button>

            <AnimatePresence>
                {isOpen && (
                    <motion.div
                        initial={isCurrentPath ? false : { height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        className="overflow-hidden"
                    >
                        {/* Render Lessons (Sorted Alphabetically) */}
                        {hasLessons && (
                            <div className="space-y-1 mt-1 mb-2">
                                {content._lessons.map((lesson) => (
                                    <Link
                                        key={lesson.id}
                                        href={`/learn/${courseId}/${lesson.id}`}
                                        prefetch={false}
                                        aria-current={lesson.id === currentLessonId ? 'page' : undefined}
                                        scroll={false}
                                        className={`
                      block py-2 pr-2 rounded-lg transition-all text-sm border-l-4
                      ${lesson.id === currentLessonId
                                                ? 'bg-primary/8 text-primary font-semibold border-primary'
                                                : 'border-transparent text-muted-foreground hover:bg-primary/5 hover:text-foreground'
                                            }
                    `}
                                        style={{ paddingLeft: `${(level + 1) * 12 + 24}px` }}
                                    >
                                        <div className="flex items-start gap-2">
                                            <div className="mt-0.5 shrink-0">
                                                {lesson.is_completed ? (
                                                    <CheckCircle2 className="h-4 w-4 text-green-500" />
                                                ) : /\.(pdf|docx?|pptx?|xlsx?)$/i.test(lesson.title || '') ? (
                                                    <FileText className={`h-4 w-4 ${lesson.id === currentLessonId ? 'text-primary fill-primary/20' : ''}`} />
                                                ) : mediaKind(lesson)==='MP3' ? (
                                                    <span className="text-[10px] text-indigo-700">MP3</span>
                                                ) : mediaKind(lesson)==='Video' ? (
                                                    <Video className={`h-4 w-4 ${lesson.id === currentLessonId ? 'text-primary fill-primary/20' : ''}`} />
                                                ) : (
                                                    <FileText className={`h-4 w-4 ${lesson.id === currentLessonId ? 'text-primary fill-primary/20' : ''}`} />
                                                )}
                                            </div>
                                            <span className="line-clamp-2 leading-tight">{lesson.title}</span>
                                        </div>
                                    </Link>
                                ))}
                            </div>
                        )}
                        {/* Render Sub-folders (Sorted Alphabetically) */}
                        {hasChildren && sortedFolders(content._children)
                            .map(([childName, childContent]) => (
                                <FolderItem
                                    key={childName}
                                    name={childName}
                                    content={childContent}
                                    courseId={courseId}
                                    currentLessonId={currentLessonId}
                                    level={level + 1}
                                />
                            ))}
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    )
}

export default function LessonPlayer(props: LessonPlayerProps) {
    const { lessonId } = useParams<{ lessonId: string }>()
    const allLessons = useMemo(() => flattenLessons(props.organizedLessons), [props.organizedLessons])
    const currentLesson = allLessons.find(lesson => String(lesson.id) === lessonId)

    return (
        <>
            {currentLesson && <LessonWorkspace {...props} allLessons={allLessons} currentLesson={currentLesson} />}
            {props.children}
        </>
    )
}

function initialPlayback(lessonId: number) {
    return { lessonId, iframeLoaded: false, isPlaying: false, isMuted: false }
}

function LessonWorkspace({
    owner,
    currentLesson,
    allLessons,
    organizedLessons,
    course,
}: LessonPlayerProps & { currentLesson: PlayerLesson; allLessons: PlayerLesson[] }) {
    const [filter,setFilter] = useState('')
    const [kind,setKind] = useState('')
    const [incomplete,setIncomplete] = useState(false)
    const [warning,setWarning] = useState('')
    const results = useMemo(()=>!incomplete && !filter && !kind ? [] : allLessons.filter(l =>
        (!incomplete || !l.is_completed) && (!kind || mediaKind(l)===kind) &&
        (l.title+' '+(l.section??'')).toLocaleLowerCase('vi').includes(filter.trim().toLocaleLowerCase('vi'))
    ),[filter,kind,incomplete,allLessons])
    useEffect(()=>{
        let active=true
        const timer = setTimeout(async()=>{
            const {error}=await createClient().from('progress').upsert({
                user_id:owner, lesson_id:currentLesson.id,last_watched_at:new Date().toISOString()
            },{onConflict:'user_id,lesson_id'})
            if(active) setWarning(error?'Chưa lưu được vị trí bài học':'')
        },800)
        return ()=>{active=false;clearTimeout(timer)}
    },[currentLesson.id,owner])
    const [isCompleting, setIsCompleting] = useState(false)
    const [sidebarOpen, setSidebarOpen] = useState(false)
    const [showShortcuts, setShowShortcuts] = useState(false)
    const [playback, setPlayback] = useState(() => initialPlayback(currentLesson.id))
    if (playback.lessonId !== currentLesson.id) {
        setPlayback(initialPlayback(currentLesson.id))
    }
    const { iframeLoaded, isPlaying, isMuted } = playback
    const router = useRouter()
    
    // Refs
    const playerContainerRef = useRef<HTMLDivElement>(null)
    const youtubeIframeRef = useRef<HTMLIFrameElement>(null)

    // Check if current lesson is a YouTube video
    const isYouTubeVideo = currentLesson.drive_file_id?.startsWith('yt:')
    const youtubeVideoId = isYouTubeVideo ? currentLesson.drive_file_id?.slice(3) : null
    const pdfDriveId = getPdfDriveId(currentLesson)

    if (pdfDriveId) {
        const root = '/api/pdf-assets/' + pdfPackage.version
        preloadModule(root + '/build/pdf.min.mjs')
        preloadModule(root + '/web/pdf_viewer.mjs')
    }

    // Control YouTube via postMessage API
    const sendYouTubeCommand = useCallback((command: string) => {
        if (youtubeIframeRef.current?.contentWindow) {
            youtubeIframeRef.current.contentWindow.postMessage(
                JSON.stringify({
                    event: 'command',
                    func: command,
                    args: []
                }),
                'https://www.youtube.com'
            )
        }
    }, [])

    // Keyboard shortcuts handler - uses postMessage for YouTube control
    const handleKeyPress = useCallback((e: KeyboardEvent) => {
        // Don't trigger shortcuts when typing in input fields
        if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey ||
            e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement ||
            (e.target instanceof HTMLElement && e.target.isContentEditable)) {
            return
        }
        
        switch (e.key.toLowerCase()) {
            case ' ': // Space - Play/Pause
            case 'k': // K - Play/Pause (YouTube style)
                if (isYouTubeVideo) {
                    e.preventDefault()
                    // Toggle play/pause using internal state
                    if (isPlaying) {
                        sendYouTubeCommand('pauseVideo')
                    } else {
                        sendYouTubeCommand('playVideo')
                    }
                    setPlayback(previous => ({ ...previous, isPlaying: !previous.isPlaying }))
                }
                break
                
            case 'm': // M - Mute/Unmute
                if (isYouTubeVideo) {
                    e.preventDefault()
                    if (isMuted) {
                        sendYouTubeCommand('unMute')
                    } else {
                        sendYouTubeCommand('mute')
                    }
                    setPlayback(previous => ({ ...previous, isMuted: !previous.isMuted }))
                }
                break
                
            case 'f': // F - Fullscreen
                e.preventDefault()
                if (playerContainerRef.current) {
                    if (document.fullscreenElement) {
                        document.exitFullscreen()
                    } else {
                        playerContainerRef.current.requestFullscreen()
                    }
                }
                break
                
            case '?': // ? - Show shortcuts
                e.preventDefault()
                setShowShortcuts(prev => !prev)
                break
                
            case 'n': // N - Next lesson
                e.preventDefault()
                {
                    const idx = allLessons.findIndex(l => l.id === currentLesson.id)
                    const next = idx < allLessons.length - 1 ? allLessons[idx + 1] : null
                    if (next) {
                        router.push(`/learn/${course.id}/${next.id}`, { scroll: false })
                    }
                }
                break
                
            case 'p': // P - Previous lesson
                e.preventDefault()
                {
                    const idx = allLessons.findIndex(l => l.id === currentLesson.id)
                    const prev = idx > 0 ? allLessons[idx - 1] : null
                    if (prev) {
                        router.push(`/learn/${course.id}/${prev.id}`, { scroll: false })
                    }
                }
                break
        }
    }, [isYouTubeVideo, isPlaying, isMuted, router, course.id, allLessons, currentLesson.id, sendYouTubeCommand])

    // Add keyboard event listener
    useEffect(() => {
        window.addEventListener('keydown', handleKeyPress)
        return () => window.removeEventListener('keydown', handleKeyPress)
    }, [handleKeyPress])

    // Helper function to get video embed URL
    // Supports both Google Drive and YouTube videos
    // YouTube videos are stored with 'yt:' prefix in drive_file_id
    const getVideoEmbedUrl = (lesson: PlayerLesson): string | null => {
        if (!lesson.drive_file_id) return null
        
        // Check if it's a YouTube video (prefixed with 'yt:')
        if (lesson.drive_file_id.startsWith('yt:')) {
            const youtubeId = lesson.drive_file_id.slice(3) // Remove 'yt:' prefix
            return `https://www.youtube.com/embed/${youtubeId}?rel=0&modestbranding=1`
        }
        
        // Default: Google Drive
        return `https://drive.google.com/file/d/${lesson.drive_file_id}/preview`
    }

    const videoEmbedUrl = getVideoEmbedUrl(currentLesson)
    const markIframeLoaded = () => {
        setPlayback(previous => previous.lessonId === currentLesson.id
            ? { ...previous, iframeLoaded: true }
            : previous)
    }

    const handleComplete = async () => {
        setIsCompleting(true)
        const result = await completeLesson(currentLesson.id)
        setIsCompleting(false)

        if (result.success) {
            setWarning('')
            router.refresh()
        } else setWarning('Chưa lưu được tiến độ. Vui lòng thử lại.')
    }

    const handleUncomplete = async () => {
        setIsCompleting(true)
        const result = await uncompleteLesson(currentLesson.id)
        setIsCompleting(false)

        if (result.success) {
            setWarning('')
            router.refresh()
        } else setWarning('Chưa lưu được tiến độ. Vui lòng thử lại.')
    }

    // Find next/prev lesson based on SORTED FLAT LIST
    const currentIndex = allLessons.findIndex(l => l.id === currentLesson.id)
    const nextLesson = currentIndex < allLessons.length - 1 ? allLessons[currentIndex + 1] : null
    const prevLesson = currentIndex > 0 ? allLessons[currentIndex - 1] : null

    // Prefetch next lesson route for faster navigation
    useEffect(() => {
        if (nextLesson) {
            router.prefetch(`/learn/${course.id}/${nextLesson.id}`)
        }
    }, [nextLesson, course.id, router])

    // Calculate progress
    const completedLessons = allLessons.filter(l => l.is_completed).length
    const totalLessons = allLessons.length
    const progressPercent = totalLessons > 0 ? Math.round((completedLessons / totalLessons) * 100) : 0
    const exerciseLevel = course.title.match(/\bN[45]\b/i)?.[0].toUpperCase()

    return (
        <div className="h-dvh flex flex-col bg-background overflow-hidden">
            {/* Header */}
            <header className="h-14 bg-card border-b border-border flex items-center justify-between gap-2 px-3 sm:px-5 z-50 shrink-0">
                {/* Left: Logo & Breadcrumb */}
                <div className="flex items-center gap-3 min-w-0 flex-1">
                    <Link prefetch={false} href="/" className="flex items-center gap-2 shrink-0 group">
                        <div className="h-9 w-9 rounded-lg overflow-hidden shadow-sm group-hover:shadow-md transition-shadow">
                            <img src="/logo.svg" alt="AnAn Nihongo Logo" className="h-full w-full object-contain" />
                        </div>
                    </Link>

                    {/* Breadcrumb */}
                    <nav className="hidden md:flex items-center gap-1 text-sm min-w-0">
                        <Link prefetch={false} href="/" className="text-muted-foreground hover:text-primary transition-colors flex items-center gap-1">
                            <Home className="h-3.5 w-3.5" />
                        </Link>
                        <ChevronRight className="h-3.5 w-3.5 text-border shrink-0" />
                        <Link prefetch={false} href="/learn" className="text-muted-foreground hover:text-primary transition-colors flex items-center gap-1">
                            <BookOpen className="h-3.5 w-3.5" />
                            <span>Học</span>
                        </Link>
                        <ChevronRight className="h-3.5 w-3.5 text-border shrink-0" />
                        <Link prefetch={false} href={`/learn/${course?.id}`} className="text-muted-foreground hover:text-primary transition-colors truncate max-w-[120px]">
                            {course?.title}
                        </Link>
                        <ChevronRight className="h-3.5 w-3.5 text-border shrink-0" />
                        <span className="text-heading font-medium truncate max-w-[150px]">{currentLesson.title}</span>
                    </nav>

                    {/* Mobile: Course title */}
                    <span className="md:hidden font-medium text-sm text-heading truncate">{course?.title}</span>
                </div>

                {/* Center: Progress Bar (Desktop) */}
                <div className="hidden lg:flex items-center gap-3 px-4">
                    <div className="flex items-center gap-2">
                        <GraduationCap className="h-4 w-4 text-primary" />
                        <span className="text-xs font-medium text-muted-foreground">Tiến độ</span>
                    </div>
                    <div className="w-32 h-2 bg-zinc-100 rounded-full overflow-hidden">
                        <motion.div
                            className="h-full bg-gradient-to-r from-primary to-accent rounded-full"
                            initial={{ width: 0 }}
                            animate={{ width: `${progressPercent}%` }}
                            transition={{ duration: 0.5, ease: "easeOut" }}
                        />
                    </div>
                    <span className="text-xs font-semibold text-primary">{progressPercent}%</span>
                    <span className="text-xs text-muted-foreground">({completedLessons}/{totalLessons})</span>
                </div>

                {/* Right: Actions */}
                <div className="flex items-center gap-0.5 sm:gap-2 shrink-0">
                    {/* Progress Badge (Mobile) */}
                    <div className="lg:hidden flex items-center gap-1.5 px-2 py-1 bg-primary/10 rounded-full">
                        <div className="w-1.5 h-1.5 rounded-full bg-primary animate-pulse" />
                        <span className="text-xs font-semibold text-primary">{progressPercent}%</span>
                    </div>

                    {/* Profile Link */}
                    <Link
                        prefetch={false}
                        href="/profile"
                        className="hidden sm:flex items-center gap-2 px-3 py-1.5 text-sm text-muted-foreground hover:text-primary hover:bg-primary/5 rounded-lg transition-colors"
                    >
                        <User className="h-4 w-4" />
                        <span className="hidden xl:inline">Hồ sơ</span>
                    </Link>

                    <Chatbot
                        inLesson
                        screenContext={`Khóa: ${course?.title?.slice(0, 30)}. Bài: ${currentLesson.title?.slice(0, 50)}. Link: https://drive.google.com/file/d/${currentLesson.drive_file_id}/view`}
                    />
                    <ReportButton key={currentLesson.id} lessonId={currentLesson.id} />
                    {/* Sidebar Toggle */}
                    <button
                        aria-label="Mục lục bài học"
                        aria-controls="lesson-list"
                        aria-expanded={sidebarOpen}
                        onClick={() => setSidebarOpen(!sidebarOpen)}
                        className="study-icon-button lg:hidden"
                    >
                        {sidebarOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
                    </button>
                </div>
            </header>

            {warning && <p role="alert" className="bg-amber-50 p-1 text-center text-xs text-amber-900">{warning}</p>}
            {isYouTubeVideo && <YoutubeResume key={currentLesson.id} owner={owner} lessonId={currentLesson.id} frame={youtubeIframeRef}/>}
            <div className="relative flex-1 flex overflow-hidden">
                {/* Main Content (Player) */}
                <main className="min-w-0 flex-1 overflow-y-auto bg-muted/60 relative">
                    <div className="mx-auto flex h-full w-full max-w-[1600px] flex-col gap-2 p-2 sm:p-3">

                        {/* Video Player Container */}
                        <div className="flex-1 flex flex-col justify-center min-h-0">
                            {mediaKind(currentLesson)==='MP3' && currentLesson.drive_file_id ? (
                                <LessonAudio key={currentLesson.id} owner={owner} lessonId={currentLesson.id} title={currentLesson.title} driveId={currentLesson.drive_file_id}/>
                            ) : pdfDriveId ? (
                                <div ref={playerContainerRef} className="study-panel h-full min-h-0 w-full overflow-hidden">
                                    <LessonPdfViewer owner={owner} key={currentLesson.id} lessonId={currentLesson.id} title={currentLesson.title} driveId={pdfDriveId} />
                                </div>
                            ) : (
                            <div 
                                ref={playerContainerRef}
                                className="aspect-video bg-black rounded-lg overflow-hidden shadow-xl ring-1 ring-border/50 w-full max-h-full relative group"
                            >

                                {/* Loading Spinner for Video */}
                                {!iframeLoaded && (
                                    <div className="absolute inset-0 flex items-center justify-center bg-card/10 backdrop-blur-sm z-10">
                                        <div className="flex flex-col items-center gap-4">
                                            <div className="relative h-12 w-12">
                                                <motion.div
                                                    className="absolute inset-0"
                                                    animate={{ rotate: 360 }}
                                                    transition={{ duration: 3, repeat: Infinity, ease: "linear" }}
                                                >
                                                    {[0, 1, 2, 3, 4, 5].map((i) => (
                                                        <motion.div
                                                            key={i}
                                                            className="absolute w-2.5 h-2.5 rounded-full bg-primary"
                                                            style={{
                                                                top: 0,
                                                                left: "50%",
                                                                marginLeft: "-5px",
                                                                transformOrigin: "50% 24px",
                                                                transform: `rotate(${i * 60}deg)`,
                                                            }}
                                                            animate={{ scale: [1, 1.2, 1] }}
                                                            transition={{
                                                                duration: 1,
                                                                repeat: Infinity,
                                                                delay: i * 0.1,
                                                                repeatType: "reverse"
                                                            }}
                                                        />
                                                    ))}
                                                </motion.div>
                                            </div>
                                            <p className="text-xs font-medium text-white/80 animate-pulse">Đang tải Tài liệu...</p>
                                        </div>
                                    </div>
                                )}

                                {/* Video Player - YouTube iframe with enablejsapi for postMessage control */}
                                {isYouTubeVideo ? (
                                    <iframe
                                        key={currentLesson.id}
                                        ref={youtubeIframeRef}
                                        src={`https://www.youtube.com/embed/${youtubeVideoId}?enablejsapi=1&rel=0&modestbranding=1&playsinline=1`}
                                        className={`w-full h-full transition-opacity duration-500 ${iframeLoaded ? 'opacity-100' : 'opacity-0'}`}
                                        allow="autoplay; accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                                        allowFullScreen
                                        onLoad={markIframeLoaded}
                                    />
                                ) : (
                                    <iframe
                                        key={currentLesson.id}
                                        src={videoEmbedUrl || ''}
                                        className={`w-full h-full transition-opacity duration-500 ${iframeLoaded ? 'opacity-100' : 'opacity-0'}`}
                                        allow="autoplay; accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                                        allowFullScreen
                                        onLoad={markIframeLoaded}
                                    />
                                )}

                                {/* Keyboard Shortcuts Hint - shows on hover */}
                                {isYouTubeVideo && (
                                    <div className="absolute bottom-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity">
                                        <button
                                            onClick={() => setShowShortcuts(true)}
                                            className="flex items-center gap-1.5 px-2 py-1 bg-black/70 hover:bg-black/90 text-white text-xs rounded-md transition-colors"
                                            title="Phím tắt (?)"
                                        >
                                            <Keyboard className="h-3 w-3" />
                                            <span>Phím tắt</span>
                                        </button>
                                    </div>
                                )}
                            </div>
                            )}
                        </div>

                        {/* Compact Lesson Info & Controls */}
                        <div className="study-panel shrink-0 rounded-xl px-3 py-2 sm:px-4">
                            <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-2 gap-y-0.5">

                                <h1 className="col-span-2 min-w-0 truncate text-sm leading-5 font-bold text-heading sm:col-span-1" title={currentLesson.title}>
                                    {currentLesson.title}
                                </h1>
                                <div className="flex min-w-0 items-center gap-1.5 whitespace-nowrap text-xs text-text-muted sm:col-start-1 sm:row-start-2">
                                    {pdfDriveId || currentLesson.type === 'pdf' ? <FileText className="size-3 shrink-0" /> : <Video className="size-3 shrink-0" />}
                                    <span className="hidden sm:inline">{mediaKind(currentLesson)}</span>
                                    <span>Bài {currentIndex + 1}</span>
                                    {exerciseLevel && (
                                        <Link
                                            prefetch={false}
                                            href={`/practice/exercises?level=${exerciseLevel}`}
                                            aria-label={`Luyện bài tập ${exerciseLevel}`}
                                            className="inline-flex min-h-7 items-center gap-1 rounded-md bg-indigo-50 px-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-100"
                                        >
                                            <BookOpen className="size-3" aria-hidden="true" /> <span className="hidden md:inline">Luyện bài tập</span> {exerciseLevel}
                                        </Link>
                                    )}
                                </div>

                                {/* Right: Controls */}
                                <div className="col-start-2 flex items-center gap-1 sm:row-span-2 sm:row-start-1">
                                    <Link
                                        prefetch={false}
                                        href={prevLesson ? `/learn/${course.id}/${prevLesson.id}` : '#'}
                                        scroll={false}
                                        className={`study-action-secondary min-h-9 gap-1 px-2 py-0 text-xs sm:px-3 ${!prevLesson && 'opacity-50 pointer-events-none'}`}
                                        title="Bài trước" aria-disabled={!prevLesson} tabIndex={prevLesson ? undefined : -1}
                                    >
                                        <ChevronLeft className="h-4 w-4" />
                                        <span className="hidden sm:inline">Trước</span>
                                    </Link>

                                    {currentLesson.is_completed ? (
                                        <button
                                            onClick={handleUncomplete}
                                            disabled={isCompleting}
                                            className="study-action-secondary min-h-9 gap-1 border-green-200 bg-green-50 px-2 py-0 text-xs text-green-700 hover:bg-green-100 dark:border-green-800 dark:bg-green-900/20 dark:text-green-400"
                                        >
                                            <CheckCircle2 className="h-4 w-4" />
                                            <span className="font-medium">Đã xong</span>
                                        </button>
                                    ) : (
                                        <button
                                            onClick={handleComplete}
                                            disabled={isCompleting}
                                            className="study-action-secondary min-h-9 gap-1 px-2 py-0 text-xs"
                                        >
                                            <Check className="h-4 w-4" />
                                            <span>{isCompleting ? '...' : 'Hoàn thành'}</span>
                                        </button>
                                    )}

                                    <Link
                                        prefetch={false}
                                        href={nextLesson ? `/learn/${course.id}/${nextLesson.id}` : '#'}
                                        scroll={false}
                                        className={`study-action min-h-9 gap-1 px-2 py-0 text-xs sm:px-3 ${!nextLesson && 'opacity-50 pointer-events-none'}`}
                                        title="Bài tiếp theo" aria-disabled={!nextLesson} tabIndex={nextLesson ? undefined : -1}
                                    >
                                        <span className="hidden sm:inline">Tiếp</span>
                                        <ChevronRight className="h-4 w-4" />
                                    </Link>
                                </div>
                            </div>
                        </div>

                    </div>
                </main>

                {sidebarOpen && <div aria-hidden="true" className="absolute inset-0 z-30 bg-zinc-950/20 lg:hidden" onClick={() => setSidebarOpen(false)} />}
                {/* Sidebar (Lesson List) */}
                <aside
                    id="lesson-list"
                    onClick={event => {
                        if (event.target instanceof Element && event.target.closest('a')) setSidebarOpen(false)
                    }}
                    className={`${sidebarOpen ? 'flex' : 'hidden'} absolute right-0 z-40 h-full w-[min(21rem,92vw)] shrink-0 flex-col border-l border-border bg-card shadow-xl lg:relative lg:flex lg:shadow-none`}
                >
                    <div className="flex shrink-0 items-center justify-between gap-3 px-4 pt-4 pb-2">
                        <h2 className="flex items-center gap-2 text-base font-bold text-heading"><PanelRight className="size-4 text-primary" aria-hidden="true" /> Mục lục</h2>
                        <span className="text-xs font-medium px-2.5 py-1 bg-primary/10 text-primary rounded-full">
                            {allLessons.length} bài
                        </span>
                    </div>

                    <div className="space-y-2.5 border-b border-border px-4 pb-3 text-sm">
                        <label className="relative block">
                            <Search className="pointer-events-none absolute top-3 left-3 size-4 text-text-muted" aria-hidden="true" />
                            <input type="search" aria-label="Tìm bài học" placeholder="Tìm bài hoặc thư mục…" value={filter}
                                onChange={event => setFilter(event.target.value)} className="study-field w-full pl-9" />
                        </label>
                        <div className="flex items-center justify-between gap-1">
                            <select className="study-field min-h-8 py-1" aria-label="Loại tài liệu" value={kind} onChange={e=>setKind(e.target.value)}>
                                <option value="">Tất cả</option>
                                {['PDF','MP3','Video','Tài liệu','Ảnh'].map(k=><option key={k}>{k}</option>)}
                            </select>
                            <label className="flex items-center gap-1.5 text-xs font-medium text-text-muted"><input type="checkbox" className="size-4 accent-primary" checked={incomplete} onChange={e=>setIncomplete(e.target.checked)}/> Chưa hoàn thành</label>
                        </div>
                    </div>
                    <div className="flex-1 overflow-y-auto p-3 pb-24 custom-scrollbar">
                        {filter || kind || incomplete ? <>
                            <p role="status" className="mb-2 px-2 text-xs text-text-muted">{results.length} kết quả</p>
                            {!results.length && <p className="px-2 py-2 text-sm text-text-muted">Thử từ khóa khác hoặc bỏ bớt bộ lọc.</p>}
                            {results.map(l=><Link key={l.id} scroll={false} prefetch={false} href={`/learn/${course.id}/${l.id}`} aria-current={l.id === currentLesson.id ? 'page' : undefined}
                                className="block rounded-lg px-3 py-2.5 text-sm font-medium text-heading hover:bg-primary/5 aria-[current=page]:bg-primary/8 aria-[current=page]:text-primary">
                                <span className="block truncate text-xs font-normal text-text-muted">{mediaKind(l)} · {l.section}</span>{l.title}
                            </Link>)}
                        </> : sortedFolders(organizedLessons)
                            .map(([folderName, content]) => (
                                <FolderItem
                                    key={folderName}
                                    name={folderName}
                                    content={content}
                                    courseId={course.id}
                                    currentLessonId={currentLesson.id}
                                />
                            ))}
                    </div>
                </aside>
            </div>

            {/* Keyboard Shortcuts Modal */}
            <AnimatePresence>
                {showShortcuts && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4"
                        onClick={() => setShowShortcuts(false)}
                    >
                        <motion.div
                            initial={{ scale: 0.9, opacity: 0 }}
                            animate={{ scale: 1, opacity: 1 }}
                            exit={{ scale: 0.9, opacity: 0 }}
                            className="bg-white rounded-xl shadow-2xl max-w-md w-full max-h-[80vh] overflow-auto"
                            onClick={(e) => e.stopPropagation()}
                        >
                            <div className="p-4 border-b border-border flex items-center justify-between sticky top-0 bg-white rounded-t-xl">
                                <h2 className="font-bold text-lg flex items-center gap-2">
                                    <Keyboard className="h-5 w-5 text-primary" />
                                    Phím tắt Video
                                </h2>
                                <button
                                    onClick={() => setShowShortcuts(false)}
                                    className="p-1 hover:bg-gray-100 rounded-lg transition-colors"
                                >
                                    <X className="h-5 w-5" />
                                </button>
                            </div>
                            
                            <div className="p-4 space-y-4">
                                {/* Playback */}
                                <div>
                                    <h3 className="text-sm font-semibold text-muted-foreground mb-2">Phát lại</h3>
                                    <div className="space-y-2">
                                        <ShortcutRow keys={['Space', 'K']} description="Phát / Tạm dừng" />
                                    </div>
                                </div>
                                
                                {/* Volume */}
                                <div>
                                    <h3 className="text-sm font-semibold text-muted-foreground mb-2">Âm lượng</h3>
                                    <div className="space-y-2">
                                        <ShortcutRow keys={['M']} description="Tắt / Bật tiếng" />
                                    </div>
                                </div>
                                
                                {/* Display */}
                                <div>
                                    <h3 className="text-sm font-semibold text-muted-foreground mb-2">Hiển thị</h3>
                                    <div className="space-y-2">
                                        <ShortcutRow keys={['F']} description="Toàn màn hình" />
                                    </div>
                                </div>
                                
                                {/* Navigation */}
                                <div>
                                    <h3 className="text-sm font-semibold text-muted-foreground mb-2">Điều hướng</h3>
                                    <div className="space-y-2">
                                        <ShortcutRow keys={['N']} description="Bài tiếp theo" />
                                        <ShortcutRow keys={['P']} description="Bài trước" />
                                        <ShortcutRow keys={['?']} description="Hiện / Ẩn phím tắt" />
                                    </div>
                                </div>
                            </div>
                            
                            <div className="p-4 border-t border-border bg-gray-50 rounded-b-xl">
                                <p className="text-xs text-muted-foreground text-center">
                                    💡 Dùng các phím tắt trên YouTube bằng cách click vào video trước
                                </p>
                            </div>
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>

        </div>
    )
}

// Helper component for shortcut rows
function ShortcutRow({ keys, description }: { keys: string[], description: string }) {
    return (
        <div className="flex items-center justify-between">
            <span className="text-sm">{description}</span>
            <div className="flex items-center gap-1">
                {keys.map((key, i) => (
                    <span key={i}>
                        <kbd className="px-2 py-1 text-xs font-mono bg-gray-100 border border-gray-300 rounded shadow-sm">
                            {key}
                        </kbd>
                        {i < keys.length - 1 && <span className="mx-1 text-muted-foreground">/</span>}
                    </span>
                ))}
            </div>
        </div>
    )
}
