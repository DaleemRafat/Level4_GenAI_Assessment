// ─── Core Domain Types ─────────────────────────────────────────────────────

export interface User {
  id: number
  name: string
  learning_style: LearningStyle
  avatar_color: string
  created_at?: string
}

export type LearningStyle = 'simple' | 'technical' | 'visual' | 'auditory' | 'kinesthetic'

export interface Document {
  id: number
  user_id: number
  title: string
  source_type: 'pdf' | 'docx' | 'txt' | 'paste'
  content_hash: string
  page_count: number
  word_count: number
  concept_count?: number
  created_at?: string
}

export interface Concept {
  id: number
  document_id: number
  name: string
  description: string
  difficulty: 1 | 2 | 3 | 4 | 5
  topic_tags: string[]
  mastery_score?: number
  mastery_label?: MasteryLabel
  next_review_date?: string
  interval_days?: number
  created_at?: string
}

export type MasteryLabel = 'weak' | 'learning' | 'improving' | 'mastered'

// ─── Quiz Types ────────────────────────────────────────────────────────────

export type QuestionType = 'mcq' | 'true_false' | 'short_answer' | 'fill_blank'
export type DifficultyMode = 'easy' | 'medium' | 'hard' | 'adaptive' | 'mixed'

export interface Question {
  question_text: string
  question_type: QuestionType
  options: string[]
  correct_answer: string
  explanation: string
  difficulty_level: 'easy' | 'medium' | 'hard'
  concept_id: number
}

export interface QuizSession {
  id: number
  user_id: number
  document_id: number
  document_title?: string
  question_count: number
  score: number
  difficulty_mode: DifficultyMode
  started_at?: string
  ended_at?: string
}

export interface QuizResponse {
  id: number
  session_id: number
  concept_id: number
  question_text: string
  question_type: QuestionType
  options: string[]
  correct_answer: string
  user_answer: string
  is_correct: boolean
  difficulty_level: string
  time_taken_secs?: number
  explanation: string
}

export interface QuizResult {
  session_id: number
  correct: number
  total: number
  score: number
  percentage: number
  responses: QuizResponse[]
}

// ─── Progress Types ────────────────────────────────────────────────────────

export interface ConceptMastery {
  id: number
  user_id: number
  concept_id: number
  concept_name: string
  difficulty: number
  topic_tags: string[]
  mastery_score: number
  mastery_label: MasteryLabel
  ef_factor: number
  interval_days: number
  repetitions: number
  next_review_date?: string
  last_reviewed?: string
}

export interface ScoreTrendPoint {
  id: number
  score: number
  question_count: number
  started_at: string
  document_title: string
}

export interface ProgressSummary {
  total_sessions: number
  avg_score: number
  avg_score_pct: number
  total_concepts: number
  mastered_count: number
  weak_count: number
  due_for_review: number
}

export interface LeaderboardEntry {
  user_id: number
  name: string
  avatar_color: string
  best_score: number
  sessions_count: number
  avg_score: number
}

// ─── Schedule Types ────────────────────────────────────────────────────────

export interface ReviewItem {
  id: number
  user_id: number
  concept_id: number
  concept_name: string
  description: string
  difficulty: number
  document_title: string
  document_id: number
  mastery_score: number
  next_review_date: string
  overdue_days: number
  interval_days: number
}

export interface ScheduleTask {
  type: 'learn' | 'review' | 'quiz' | 'practice'
  concept: string
  duration_mins: number
  description: string
  completed?: boolean
}

export interface ScheduleDay {
  day: number
  date: string
  focus_area: string
  tasks: ScheduleTask[]
  total_duration_mins: number
  tip: string
}

export interface StudySchedule {
  schedule_id?: number
  days: ScheduleDay[]
  generated_at: string
  deadline: string
  total_days: number
  daily_hours: number
}

// ─── Chat Types ────────────────────────────────────────────────────────────

export interface ChatMessage {
  role: 'user' | 'model'
  content: string
}

// ─── API Response Wrappers ────────────────────────────────────────────────

export interface UploadResponse {
  document_id: number
  title: string
  word_count: number
  page_count: number
  chunk_count: number
  concept_count: number
}

export interface ExplainResponse {
  explanation: string
  learning_style: LearningStyle
}

export interface ChatResponse {
  reply: string
  history: ChatMessage[]
}

export interface AnswerFeedback {
  is_correct: boolean
  correct_answer: string
  correction?: string
}
