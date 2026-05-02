import { create } from 'zustand'
import type { Document, Question, QuizResult } from '@/types'

interface StudyState {
  // Active document selection
  activeDocument: Document | null
  setActiveDocument: (doc: Document | null) => void

  // Active quiz session
  quizSessionId: number | null
  quizQuestions: Question[]
  quizCurrentIndex: number
  quizAnswers: Record<number, string>   // index → answer
  quizResult: QuizResult | null
  setQuizSession: (id: number, questions: Question[]) => void
  recordAnswer: (index: number, answer: string) => void
  nextQuestion: () => void
  setQuizResult: (result: QuizResult) => void
  resetQuiz: () => void

  // Sidebar collapsed state
  sidebarCollapsed: boolean
  toggleSidebar: () => void
}

export const useStudyStore = create<StudyState>((set) => ({
  activeDocument: null,
  setActiveDocument: (doc) => set({ activeDocument: doc }),

  quizSessionId: null,
  quizQuestions: [],
  quizCurrentIndex: 0,
  quizAnswers: {},
  quizResult: null,

  setQuizSession: (id, questions) =>
    set({ quizSessionId: id, quizQuestions: questions, quizCurrentIndex: 0, quizAnswers: {}, quizResult: null }),

  recordAnswer: (index, answer) =>
    set((s) => ({ quizAnswers: { ...s.quizAnswers, [index]: answer } })),

  nextQuestion: () =>
    set((s) => ({ quizCurrentIndex: s.quizCurrentIndex + 1 })),

  setQuizResult: (result) => set({ quizResult: result }),

  resetQuiz: () =>
    set({ quizSessionId: null, quizQuestions: [], quizCurrentIndex: 0, quizAnswers: {}, quizResult: null }),

  sidebarCollapsed: false,
  toggleSidebar: () => set((s) => ({ sidebarCollapsed: !s.sidebarCollapsed })),
}))
