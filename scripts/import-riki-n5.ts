import { createClient } from '@supabase/supabase-js'
import fs from 'fs'
import path from 'path'
import dotenv from 'dotenv'

// Load environment variables
dotenv.config({ path: '.env' })

/**
 * Import Script: YouTube Playlist to Supabase
 * 
 * This script imports YouTube videos from a playlist into the database as a course.
 * Videos are stored with their YouTube video_url for embedding/playback.
 */

interface VideoData {
    index: number
    title: string
    id: string // YouTube video ID (will be stored in drive_file_id with 'yt:' prefix)
    url: string // Full YouTube URL (for reference)
    section?: string // Optional section/folder for organizing lessons
}

async function importRikiCourse() {
    console.log('🚀 Starting Riki N5 YouTube Playlist import...')

    // 1. Read JSON data
    const jsonPath = path.join(process.cwd(), 'scripts', 'riki-n5-videos.json')
    const fileContent = fs.readFileSync(jsonPath, 'utf-8')
    const videos: VideoData[] = JSON.parse(fileContent)

    console.log(`📊 Found ${videos.length} videos to import`)

    // 2. Setup Supabase
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
    const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

    if (!supabaseUrl || !supabaseKey) {
        throw new Error('Missing Supabase credentials in .env.local')
    }

    const supabase = createClient(supabaseUrl, supabaseKey)

    // 3. Course Configuration
    const courseName = 'N5 Riki'
    const courseDescription = 'Khóa học tiếng Nhật N5 từ kênh Riki Nihongo - Bao gồm bảng chữ cái, từ vựng, ngữ pháp và luyện tập'
    const playlistUrl = 'https://www.youtube.com/playlist?list=PLP_AG3822jrn-r7elJae1qO0-RGcwyAX3'

    // 4. Create or Get Course
    let courseId: number

    const { data: existingCourse } = await supabase
        .from('courses')
        .select('id')
        .eq('title', courseName)
        .single()

    if (existingCourse) {
        courseId = existingCourse.id
        console.log(`✅ Course "${courseName}" exists with ID: ${courseId}`)
        
        // Ask user if they want to continue or skip
        console.log('   ⚠️  Existing lessons will be skipped (no duplicates)')
    } else {
        const { data: newCourse, error: courseError } = await supabase
            .from('courses')
            .insert({
                title: courseName,
                description: courseDescription,
                thumbnail_url: `https://img.youtube.com/vi/${videos[0]?.id}/maxresdefault.jpg`, // Use first video thumbnail
            })
            .select('id')
            .single()

        if (courseError) {
            console.error(`❌ Error creating course:`, courseError.message)
            throw courseError
        }

        courseId = newCourse.id
        console.log(`✅ Created new course "${courseName}" with ID: ${courseId}`)
    }

    // 5. Import Lessons
    let successCount = 0
    let skippedCount = 0
    let errorCount = 0

    for (let i = 0; i < videos.length; i++) {
        const video = videos[i]

        // Check if lesson already exists (by YouTube video ID with 'yt:' prefix in drive_file_id)
        const youtubeFileId = `yt:${video.id}` // Prefix to distinguish from Google Drive IDs
        const { data: existingLesson } = await supabase
            .from('lessons')
            .select('id')
            .eq('course_id', courseId)
            .eq('drive_file_id', youtubeFileId)
            .single()

        if (existingLesson) {
            skippedCount++
            continue
        }

        // Insert Lesson
        // Store YouTube video ID with 'yt:' prefix in drive_file_id to distinguish from Google Drive IDs
        const { error: lessonError } = await supabase
            .from('lessons')
            .insert({
                course_id: courseId,
                title: video.title,
                drive_file_id: youtubeFileId, // 'yt:VIDEO_ID' format
                type: 'video',
                lesson_order: video.index,
                section: video.section || 'Khác',
            })

        if (lessonError) {
            console.error(`   ❌ Error inserting "${video.title}":`, lessonError.message)
            errorCount++
        } else {
            successCount++
        }

        // Log progress
        if ((i + 1) % 5 === 0 || i === videos.length - 1) {
            console.log(`   ...processed ${i + 1}/${videos.length}`)
        }
    }

    // 6. Summary
    console.log(`\n📊 Import Summary for "${courseName}":`)
    console.log(`   ✅ Imported: ${successCount}`)
    console.log(`   ⏭️  Skipped:  ${skippedCount}`)
    console.log(`   ❌ Errors:   ${errorCount}`)
    console.log(`\n🔗 Original Playlist: ${playlistUrl}`)
    console.log(`\n🎉 Import complete!`)
}

// Run the import
importRikiCourse()
    .then(() => {
        console.log('\n✅ Script finished successfully')
        process.exit(0)
    })
    .catch((error: Error) => {
        console.error('\n❌ Script failed:', error)
        process.exit(1)
    })
