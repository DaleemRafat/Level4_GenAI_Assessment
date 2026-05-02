import { useCallback, useState } from 'react'
import { useDropzone } from 'react-dropzone'
import { Upload, FileText, FileType, File } from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'
import { cn } from '@/lib/utils'

const ACCEPT_MAP = {
  'application/pdf': ['.pdf'],
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['.docx'],
  'text/plain': ['.txt'],
}

const EXT_ICONS: Record<string, React.ReactNode> = {
  pdf:  <FileText size={32} className="text-danger-500" />,
  docx: <FileType size={32} className="text-primary-400" />,
  txt:  <File size={32} className="text-success-500" />,
}

interface FileUploaderProps {
  onFileSelected: (file: File | null) => void
  selectedFile: File | null
  disabled?: boolean
}

export function FileUploader({ onFileSelected, selectedFile, disabled }: FileUploaderProps) {
  const [dragActive, setDragActive] = useState(false)

  const onDrop = useCallback((accepted: File[]) => {
    onFileSelected(accepted[0] ?? null)
    setDragActive(false)
  }, [onFileSelected])

  const { getRootProps, getInputProps, isDragReject } = useDropzone({
    onDrop,
    accept: ACCEPT_MAP,
    maxFiles: 1,
    maxSize: 20 * 1024 * 1024,
    disabled,
    onDragEnter: () => setDragActive(true),
    onDragLeave: () => setDragActive(false),
  })

  const ext = selectedFile?.name.split('.').pop()?.toLowerCase() ?? ''

  return (
    <div>
      <div
        {...getRootProps()}
        className={cn(
          'relative flex flex-col items-center justify-center rounded-2xl border-2 border-dashed p-10',
          'cursor-pointer transition-all duration-200',
          dragActive  && 'border-[var(--primary)] bg-[var(--primary-subtle)] scale-[1.01]',
          isDragReject && 'border-[var(--danger)] bg-[var(--danger-subtle)]',
          !dragActive && !isDragReject && 'border-[var(--border)] hover:border-[var(--primary)] hover:bg-[var(--primary-subtle)]',
          disabled && 'opacity-50 cursor-not-allowed',
        )}
      >
        <input {...getInputProps()} />

        <AnimatePresence mode="wait">
          {selectedFile ? (
            <motion.div
              key="selected"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className="flex flex-col items-center gap-3 text-center"
            >
              {EXT_ICONS[ext] ?? <File size={32} style={{ color: 'var(--text-muted)' }} />}
              <div>
                <p className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
                  {selectedFile.name}
                </p>
                <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
                  {(selectedFile.size / 1024).toFixed(1)} KB · click to change
                </p>
              </div>
            </motion.div>
          ) : (
            <motion.div
              key="empty"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="flex flex-col items-center gap-4 text-center"
            >
              <div
                className="w-14 h-14 rounded-2xl flex items-center justify-center"
                style={{ background: 'var(--primary-subtle)' }}
              >
                <Upload size={24} style={{ color: 'var(--primary)' }} />
              </div>
              <div>
                <p className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
                  Drop your file here
                </p>
                <p className="text-xs mt-1" style={{ color: 'var(--text-muted)' }}>
                  PDF, DOCX, TXT · max 20 MB
                </p>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  )
}
