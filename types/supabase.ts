/**
 * Supabase Database Types
 * 
 * These types are based on the SQL schema defined in the project.
 * They provide full TypeScript type safety for database operations.
 * 
 * To auto-generate these types from your actual Supabase database:
 * 1. Install Supabase CLI: npm install -g supabase
 * 2. Login: supabase login
 * 3. Link project: supabase link --project-ref your-project-ref
 * 4. Generate types: supabase gen types typescript --local > types/supabase.ts
 * 
 * For now, we're using manually defined types based on the schema.
 */

export type Json =
    | string
    | number
    | boolean
    | null
    | { [key: string]: Json | undefined }
    | Json[]

export interface Database {
    public: {
        Tables: {
            user_vocabulary_progress: {
                Relationships: []
                Row: import('@/lib/srsUtils').VocabularyProgress & Record<string, unknown>
                Insert: import('@/lib/srsUtils').VocabularyProgress & Record<string, unknown>
                Update: Partial<import('@/lib/srsUtils').VocabularyProgress> & Record<string, unknown>
            }
            vocabulary: {
                Relationships: []
                Row: { id: number; kanji: string; hiragana: string; han_viet: string; meaning: string; part_of_speech: string; level: string }
                Insert: never
                Update: never
            }
            profiles: {
                Relationships: []
                Row: {
                    id: string // uuid
                    email: string | null
                    full_name: string | null
                    avatar_url: string | null
                    role: 'admin' | 'user'
                    updated_at: string // timestamp
                }
                Insert: {
                    id: string
                    email?: string | null
                    full_name?: string | null
                    avatar_url?: string | null
                    role?: 'admin' | 'user'
                    updated_at?: string
                }
                Update: {
                    id?: string
                    email?: string | null
                    full_name?: string | null
                    avatar_url?: string | null
                    role?: 'admin' | 'user'
                    updated_at?: string
                }
            }
            courses: {
                Relationships: []
                Row: {
                    id: number // bigint
                    title: string
                    description: string | null
                    thumbnail_url: string | null
                    slug: string | null
                    price: number // bigint (0 = free)
                    created_at: string // timestamp
                }
                Insert: {
                    id?: number
                    title: string
                    description?: string | null
                    thumbnail_url?: string | null
                    slug?: string | null
                    price?: number
                    created_at?: string
                }
                Update: {
                    id?: number
                    title?: string
                    description?: string | null
                    thumbnail_url?: string | null
                    slug?: string | null
                    price?: number
                    created_at?: string
                }
            }
            lessons: {
                Relationships: []
                Row: {
                    id: number // bigint
                    course_id: number // foreign key to courses
                    title: string
                    section?: string
                    drive_file_id: string // Google Drive file ID
                    type: 'video' | 'pdf'
                    lesson_order: number
                    is_free: boolean
                    created_at: string // timestamp
                }
                Insert: {
                    id?: number
                    course_id: number
                    title: string
                    section?: string
                    drive_file_id: string
                    type?: 'video' | 'pdf'
                    lesson_order: number
                    is_free?: boolean
                    created_at?: string
                }
                Update: {
                    id?: number
                    course_id?: number
                    title?: string
                    drive_file_id?: string
                    type?: 'video' | 'pdf'
                    lesson_order?: number
                    is_free?: boolean
                    created_at?: string
                }
            }
            progress: {
                Relationships: []
                Row: {
                    id: number // bigint
                    user_id: string // uuid, foreign key to auth.users
                    lesson_id: number // foreign key to lessons
                    is_completed: boolean
                    last_watched_at: string // timestamp
                }
                Insert: {
                    id?: number
                    user_id: string
                    lesson_id: number
                    is_completed?: boolean
                    last_watched_at?: string
                }
                Update: {
                    id?: number
                    user_id?: string
                    lesson_id?: number
                    is_completed?: boolean
                    last_watched_at?: string
                }
            }
            notifications: {
                Relationships: []
                Row: {
                    id: number // bigint
                    title: string
                    content: string
                    type: 'general' | 'course' | 'announcement'
                    target_type: 'all' | 'selected'
                    created_by: string | null // uuid
                    created_at: string // timestamp
                }
                Insert: {
                    id?: number
                    title: string
                    content: string
                    type?: 'general' | 'course' | 'announcement'
                    target_type?: 'all' | 'selected'
                    created_by?: string | null
                    created_at?: string
                }
                Update: {
                    id?: number
                    title?: string
                    content?: string
                    type?: 'general' | 'course' | 'announcement'
                    target_type?: 'all' | 'selected'
                    created_by?: string | null
                    created_at?: string
                }
            }
            user_notifications: {
                Relationships: []
                Row: {
                    id: number // bigint
                    user_id: string // uuid
                    notification_id: number // bigint
                    is_read: boolean
                    read_at: string | null // timestamp
                    created_at: string // timestamp
                }
                Insert: {
                    id?: number
                    user_id: string
                    notification_id: number
                    is_read?: boolean
                    read_at?: string | null
                    created_at?: string
                }
                Update: {
                    id?: number
                    user_id?: string
                    notification_id?: number
                    is_read?: boolean
                    read_at?: string | null
                    created_at?: string
                }
            }
        }
        Views: {
            [_ in never]: never
        }
        Functions: {
            send_notification_to_all: {
                Args: { notification_id_param: number }
                Returns: void
            }
            send_notification_to_users: {
                Args: { notification_id_param: number; user_ids: string[] }
                Returns: void
            }
        }
        Enums: {
            [_ in never]: never
        }
    }
}

// Helper types for easier usage
export type Profile = Database['public']['Tables']['profiles']['Row']
export type Course = Database['public']['Tables']['courses']['Row']
export type Lesson = Database['public']['Tables']['lessons']['Row']
export type Progress = Database['public']['Tables']['progress']['Row']
export type Notification = Database['public']['Tables']['notifications']['Row']
export type UserNotification = Database['public']['Tables']['user_notifications']['Row']

// Insert types
export type ProfileInsert = Database['public']['Tables']['profiles']['Insert']
export type CourseInsert = Database['public']['Tables']['courses']['Insert']
export type LessonInsert = Database['public']['Tables']['lessons']['Insert']
export type ProgressInsert = Database['public']['Tables']['progress']['Insert']
export type NotificationInsert = Database['public']['Tables']['notifications']['Insert']
export type UserNotificationInsert = Database['public']['Tables']['user_notifications']['Insert']

// Update types
export type ProfileUpdate = Database['public']['Tables']['profiles']['Update']
export type CourseUpdate = Database['public']['Tables']['courses']['Update']
export type LessonUpdate = Database['public']['Tables']['lessons']['Update']
export type ProgressUpdate = Database['public']['Tables']['progress']['Update']
export type NotificationUpdate = Database['public']['Tables']['notifications']['Update']
export type UserNotificationUpdate = Database['public']['Tables']['user_notifications']['Update']

// Extended types with relations (for joins)
export type CourseWithLessons = Course & {
    lessons: Lesson[]
}

export type LessonWithProgress = Lesson & {
    progress: Progress | null
}

export type CourseWithLessonsAndProgress = Course & {
    lessons: LessonWithProgress[]
}

// Notification with read status
export type NotificationWithStatus = Notification & {
    user_notifications: UserNotification | null
}
