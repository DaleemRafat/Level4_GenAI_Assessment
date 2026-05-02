import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { motion, AnimatePresence } from 'framer-motion'
import toast from 'react-hot-toast'
import { BookOpen, Upload, FileText } from 'lucide-react'
import { PageWrapper } from '../components/layout/PageWrapper'
import { FileUploader } from '../components/features/materials/FileUploader'
import { DocumentCard } from '../components/features/materials/DocumentCard'
import { ConceptList } from '../components/features/materials/ConceptList'
import { Tabs } from '../components/ui/Tabs'
import { Input, Textarea } from '../components/ui/Input'
import { Button } from '../components/ui/Button'
import { Skeleton, SkeletonCard, SkeletonList } from '../components/ui/Skeleton'
import { EmptyState } from '../components/ui/Alert'
import { documentsApi, conceptsApi } from '../lib/api'
import { useUserStore } from '../store/userStore'
import { useStudyStore } from '../store/studyStore'
import type { Document } from '../types'

const TABS = [
  { id: 'upload', label: 'Upload File', icon: <Upload size={14} /> },
  { id: 'paste', label: 'Paste Text', icon: <FileText size={14} /> },
]

export default function MaterialsPage() {
  const { activeUser } = useUserStore()
  const { activeDocument, setActiveDocument } = useStudyStore()
  const queryClient = useQueryClient()

  const [activeTab, setActiveTab] = useState('upload')
  const [uploadTitle, setUploadTitle] = useState('')
  const [uploadFile, setUploadFile] = useState<File | null>(null)
  const [pasteTitle, setPasteTitle] = useState('')
  const [pasteText, setPasteText] = useState('')

  const userId = activeUser?.id ?? 0

  const { data: documents = [], isLoading: docsLoading } = useQuery({
    queryKey: ['documents', userId],
    queryFn: () => documentsApi.list(userId),
    enabled: userId > 0,
  })

  const { data: concepts = [], isLoading: conceptsLoading } = useQuery({
    queryKey: ['concepts', activeDocument?.id],
    queryFn: () => conceptsApi.list(activeDocument!.id, userId),
    enabled: !!activeDocument,
  })

  const uploadMutation = useMutation({
    mutationFn: (formData: FormData) => documentsApi.upload(formData),
    onSuccess: () => {
      toast.success('All set! Your document is ready to study 📖')
      queryClient.invalidateQueries({ queryKey: ['documents', userId] })
      setUploadTitle('')
      setUploadFile(null)
    },
    onError: (err: any) => {
      const detail = err?.response?.data?.detail ?? err?.message ?? 'Upload failed'
      const isRateLimit = err?.response?.status === 503
      toast.error(detail, { duration: isRateLimit ? 8000 : 4000 })
    },
  })

  const deleteMutation = useMutation({
    mutationFn: (docId: number) => documentsApi.delete(docId),
    onSuccess: (_, docId) => {
      toast.success('Removed - all clear')
      if (activeDocument?.id === docId) setActiveDocument(null)
      queryClient.invalidateQueries({ queryKey: ['documents', userId] })
    },
    onError: () => toast.error("Couldn't remove that document. Try again?"),
  })

  const handleUploadSubmit = () => {
    if (!uploadFile) return toast.error('Please select a file')
    if (!uploadTitle.trim()) return toast.error('Please enter a title')
    if (!activeUser) return toast.error('Please select a user first')

    const fd = new FormData()
    fd.append('file', uploadFile)
    fd.append('title', uploadTitle.trim())
    fd.append('user_id', String(activeUser.id))
    uploadMutation.mutate(fd)
  }

  const handlePasteSubmit = () => {
    if (!pasteText.trim()) return toast.error('Please paste some text')
    if (!pasteTitle.trim()) return toast.error('Please enter a title')
    if (!activeUser) return toast.error('Please select a user first')

    const fd = new FormData()
    fd.append('title', pasteTitle.trim())
    fd.append('pasted_text', pasteText.trim())
    fd.append('user_id', String(activeUser.id))
    uploadMutation.mutate(fd)
    setPasteTitle('')
    setPasteText('')
  }

  return (
    <PageWrapper title="Study Materials">
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 h-full">
        {/* Left: Upload + Library */}
        <div className="xl:col-span-2 flex flex-col gap-6">
          {/* Upload card */}
          <div className="card p-5">
            <div className="flex items-center gap-2 mb-4">
              <Upload size={18} className="text-primary" />
              <h2 className="font-semibold text-text-primary">Add Study Material</h2>
            </div>
            <Tabs
              tabs={TABS}
              activeTab={activeTab}
              onChange={setActiveTab}
              className="mb-4"
            />

            <AnimatePresence mode="wait">
              {activeTab === 'upload' ? (
                <motion.div
                  key="upload"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  className="flex flex-col gap-4"
                >
                  <Input
                    label="Document Title"
                    placeholder="e.g. Chapter 5 – Thermodynamics"
                    value={uploadTitle}
                    onChange={e => setUploadTitle(e.target.value)}
                  />
                  <FileUploader
                    onFileSelected={setUploadFile}
                    selectedFile={uploadFile}
                  />
                  <Button
                    variant="primary"
                    onClick={handleUploadSubmit}
                    loading={uploadMutation.isPending}
                    disabled={!uploadFile || !uploadTitle.trim()}
                    className="self-end"
                  >
                    Process Document
                  </Button>
                </motion.div>
              ) : (
                <motion.div
                  key="paste"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  className="flex flex-col gap-4"
                >
                  <Input
                    label="Document Title"
                    placeholder="e.g. Lecture Notes – Week 3"
                    value={pasteTitle}
                    onChange={e => setPasteTitle(e.target.value)}
                  />
                  <Textarea
                    label="Paste your text"
                    placeholder="Paste textbook content, lecture notes, or any study material here..."
                    value={pasteText}
                    onChange={e => setPasteText(e.target.value)}
                    rows={8}
                  />
                  <Button
                    variant="primary"
                    onClick={handlePasteSubmit}
                    loading={uploadMutation.isPending}
                    disabled={!pasteText.trim() || !pasteTitle.trim()}
                    className="self-end"
                  >
                    Process Text
                  </Button>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Document library */}
          <div>
            <div className="flex items-center gap-2 mb-3">
              <BookOpen size={16} className="text-text-muted" />
              <h2 className="font-semibold text-text-primary">
                Your Library
                {documents.length > 0 && (
                  <span className="ml-2 text-xs font-normal text-text-muted">
                    {documents.length} document{documents.length !== 1 ? 's' : ''}
                  </span>
                )}
              </h2>
            </div>

            {docsLoading ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {[...Array(4)].map((_, i) => <SkeletonCard key={i} />)}
              </div>
            ) : documents.length === 0 ? (
              <EmptyState
                icon={BookOpen}
                title="Your library is empty"
                description="Upload a PDF, DOCX, or paste notes above and I'll turn them into study concepts."
              />
            ) : (
              <motion.div
                className="grid grid-cols-1 sm:grid-cols-2 gap-4"
                initial="hidden"
                animate="show"
                variants={{
                  hidden: {},
                  show: { transition: { staggerChildren: 0.05 } },
                }}
              >
                {documents.map((doc: Document) => (
                  <motion.div
                    key={doc.id}
                    variants={{
                      hidden: { opacity: 0, y: 12 },
                      show: { opacity: 1, y: 0 },
                    }}
                  >
                    <DocumentCard
                      doc={doc}
                      active={activeDocument?.id === doc.id}
                      onClick={() => setActiveDocument(doc)}
                      onDelete={() => deleteMutation.mutate(doc.id)}
                    />
                  </motion.div>
                ))}
              </motion.div>
            )}
          </div>
        </div>

        {/* Right: Concepts panel */}
        <div className="card p-5 flex flex-col min-h-0">
          <div className="flex items-center gap-2 mb-4">
            <BookOpen size={18} className="text-primary" />
            <h2 className="font-semibold text-text-primary">
              {activeDocument ? activeDocument.title : 'Concepts'}
            </h2>
          </div>

          {!activeDocument ? (
            <EmptyState
              icon={BookOpen}
              title="Pick a document to explore"
              description="Once you choose one, your extracted concepts will appear here."
            />
          ) : conceptsLoading ? (
            <SkeletonList count={4} />
          ) : (
            <div className="overflow-y-auto flex-1">
              <ConceptList concepts={concepts} />
            </div>
          )}
        </div>
      </div>
    </PageWrapper>
  )
}
