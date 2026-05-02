import axios from 'axios'
import type {
  User, Document, Concept, Question, QuizResult,
  ConceptMastery, ScoreTrendPoint, ProgressSummary,
  LeaderboardEntry, ReviewItem, StudySchedule,
  UploadResponse, ExplainResponse, ChatResponse,
  AnswerFeedback, QuizSession, LearningStyle,
  DifficultyMode, QuestionType,
} from '@/types'

const api = axios.create({
  baseURL: '/api',
  timeout: 120_000,  // AI calls can be slow
})

// ─── Users ────────────────────────────────────────────────────────────────

export const usersApi = {
  create: (name: string, learning_style: LearningStyle = 'simple', avatar_color = '#6366F1') =>
    api.post<User>('/users/', { name, learning_style, avatar_color }).then(r => r.data),

  list: () =>
    api.get<User[]>('/users/').then(r => r.data),

  get: (id: number) =>
    api.get<User>(`/users/${id}`).then(r => r.data),

  updateStyle: (id: number, learning_style: LearningStyle) =>
    api.patch(`/users/${id}/style`, { learning_style }).then(r => r.data),
}

// ─── Documents ────────────────────────────────────────────────────────────

export const documentsApi = {
  upload: (formData: FormData) =>
    api.post<UploadResponse>('/documents/upload', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }).then(r => r.data),

  list: (userId: number) =>
    api.get<Document[]>(`/documents/user/${userId}`).then(r => r.data),

  get: (id: number) =>
    api.get<Document>(`/documents/${id}`).then(r => r.data),

  delete: (id: number) =>
    api.delete(`/documents/${id}`).then(r => r.data),
}

// ─── Concepts ─────────────────────────────────────────────────────────────

export const conceptsApi = {
  list: (docId: number, userId?: number) =>
    api.get<Concept[]>(`/concepts/document/${docId}`, {
      params: userId ? { user_id: userId } : undefined,
    }).then(r => r.data),

  get: (id: number) =>
    api.get<Concept>(`/concepts/${id}`).then(r => r.data),

  explain: (conceptId: number, userId: number, documentId: number, learning_style: LearningStyle) =>
    api.post<ExplainResponse>(`/concepts/${conceptId}/explain`, {
      user_id: userId, document_id: documentId, learning_style,
    }).then(r => r.data),

  chat: (conceptId: number, userId: number, documentId: number, learning_style: LearningStyle, message: string) =>
    api.post<ChatResponse>(`/concepts/${conceptId}/chat`, {
      user_id: userId, document_id: documentId, learning_style, message,
    }).then(r => r.data),

  resetChat: (conceptId: number, userId: number) =>
    api.delete(`/concepts/${conceptId}/chat/${userId}`).then(r => r.data),

  markUnderstood: (conceptId: number, userId: number) =>
    api.post<{ concept_id: number; mastery_score: number }>(`/concepts/${conceptId}/mark-understood`, {
      user_id: userId,
    }).then(r => r.data),
}

// ─── Quiz ─────────────────────────────────────────────────────────────────

export const quizApi = {
  start: (
    userId: number,
    documentId: number,
    questionCount = 10,
    difficultyMode: DifficultyMode = 'adaptive',
    questionTypes?: QuestionType[],
    conceptIds?: number[],
  ) =>
    api.post<{ session_id: number; questions: Question[]; question_count: number }>('/quiz/start', {
      user_id: userId,
      document_id: documentId,
      question_count: questionCount,
      difficulty_mode: difficultyMode,
      question_types: questionTypes ?? null,
      concept_ids: conceptIds ?? null,
    }).then(r => r.data),

  submitAnswer: (payload: {
    session_id: number
    concept_id: number
    question_text: string
    question_type: string
    options: string[]
    correct_answer: string
    user_answer: string
    difficulty_level: string
    time_taken_secs?: number
    explanation: string
  }) =>
    api.post<AnswerFeedback>('/quiz/answer', payload).then(r => r.data),

  finish: (sessionId: number) =>
    api.post<QuizResult>('/quiz/finish', { session_id: sessionId }).then(r => r.data),

  sessions: (userId: number) =>
    api.get<QuizSession[]>(`/quiz/sessions/${userId}`).then(r => r.data),
}

// ─── Progress ────────────────────────────────────────────────────────────

export const progressApi = {
  mastery: (userId: number, documentId?: number) =>
    api.get<ConceptMastery[]>(`/progress/mastery/${userId}`, {
      params: documentId ? { document_id: documentId } : undefined,
    }).then(r => r.data),

  scoreTrend: (userId: number, limit = 20) =>
    api.get<ScoreTrendPoint[]>(`/progress/score-trend/${userId}`, { params: { limit } }).then(r => r.data),

  weakConcepts: (userId: number, documentId?: number) =>
    api.get<ConceptMastery[]>(`/progress/weak-concepts/${userId}`, {
      params: documentId ? { document_id: documentId } : undefined,
    }).then(r => r.data),

  rankedConcepts: (userId: number, docId: number) =>
    api.get<Concept[]>(`/progress/ranked-concepts/${userId}/${docId}`).then(r => r.data),

  leaderboard: (docId: number) =>
    api.get<LeaderboardEntry[]>(`/progress/leaderboard/${docId}`).then(r => r.data),

  summary: (userId: number) =>
    api.get<ProgressSummary>(`/progress/summary/${userId}`).then(r => r.data),
}

// ─── Schedule ────────────────────────────────────────────────────────────

export const scheduleApi = {
  reviewQueue: (userId: number) =>
    api.get<ReviewItem[]>(`/schedule/review-queue/${userId}`).then(r => r.data),

  generate: (
    userId: number,
    documentIds: number[],
    deadlineDate: string,
    dailyHours = 2,
    conceptIds?: number[],
  ) =>
    api.post<StudySchedule>('/schedule/generate', {
      user_id: userId,
      document_ids: documentIds,
      deadline_date: deadlineDate,
      daily_hours: dailyHours,
      concept_ids: conceptIds ?? null,
    }).then(r => r.data),

  latest: (userId: number) =>
    api.get<StudySchedule | { schedule: null }>(`/schedule/latest/${userId}`).then(r => r.data),

  completeTask: (scheduleId: number, dayIndex: number, taskIndex: number, completed = true) =>
    api.patch(`/schedule/${scheduleId}/complete-task`, {
      day_index: dayIndex,
      task_index: taskIndex,
      completed,
    }).then(r => r.data),

  updateSchedule: (scheduleId: number, schedule: StudySchedule) =>
    api.put<StudySchedule>(`/schedule/${scheduleId}`, { schedule }).then(r => r.data),
}

export default api
