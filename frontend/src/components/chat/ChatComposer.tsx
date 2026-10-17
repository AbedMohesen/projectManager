import { useState, useRef, type KeyboardEvent, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { Send, Loader2, Lock } from 'lucide-react'
import { clsx } from 'clsx'

interface ChatComposerProps {
  onSendMessage: (body: string) => Promise<void> | void
  isSending?: boolean
  isArchived?: boolean
  placeholder?: string
}

export function ChatComposer({
  onSendMessage,
  isSending = false,
  isArchived = false,
  placeholder,
}: ChatComposerProps) {
  const { t } = useTranslation()
  const [text, setText] = useState('')
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  const handleSubmit = async (e?: FormEvent) => {
    if (e) e.preventDefault()
    const trimmed = text.trim()
    if (!trimmed || isSending || isArchived) return

    try {
      await onSendMessage(trimmed)
      setText('')
      if (textareaRef.current) {
        textareaRef.current.style.height = 'auto'
      }
    } catch {
      // Handled in parent mutation error handler
    }
  }

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSubmit()
    }
  }

  const handleInput = () => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto'
      textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 140)}px`
    }
  }

  if (isArchived) {
    return (
      <div className="p-4 bg-slate-100 border-t border-slate-200 flex items-center justify-center gap-2 text-slate-500 text-sm">
        <Lock className="w-4 h-4 text-slate-400" />
        <span>{t('chat.composerArchived', 'تم إغلاق المحادثة وأرشفتها. لا يمكن إرسال رسائل جديدة.')}</span>
      </div>
    )
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="p-3 sm:p-4 bg-white border-t border-slate-200 flex items-end gap-2.5 sm:gap-3"
    >
      <div className="flex-1 relative">
        <textarea
          ref={textareaRef}
          rows={1}
          value={text}
          onChange={(e) => {
            setText(e.target.value)
            handleInput()
          }}
          onKeyDown={handleKeyDown}
          disabled={isSending}
          maxLength={5000}
          placeholder={
            placeholder ??
            t('chat.placeholder', 'اكتب رسالتك هنا... (اضغط Enter للإرسال، وShift+Enter لسطر جديد)')
          }
          className={clsx(
            'w-full resize-none rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900',
            'focus:border-blue-700 focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-blue-100',
            'placeholder:text-slate-400 transition-all disabled:opacity-60 disabled:cursor-not-allowed',
            'max-h-[140px] leading-relaxed'
          )}
        />
        {text.length > 4000 && (
          <span className="absolute bottom-2 left-2 text-[10px] text-amber-600 font-medium">
            {5000 - text.length}
          </span>
        )}
      </div>

      <button
        type="submit"
        disabled={!text.trim() || isSending}
        className={clsx(
          'inline-flex items-center justify-center rounded-xl p-2.5 sm:px-4 sm:py-2.5 text-sm font-semibold transition-all shadow-xs',
          'focus:outline-hidden focus:ring-2 focus:ring-blue-500 focus:ring-offset-1',
          text.trim() && !isSending
            ? 'bg-blue-800 text-white hover:bg-blue-900 active:bg-blue-950 shadow-blue-800/10'
            : 'bg-slate-100 text-slate-400 cursor-not-allowed'
        )}
        title={t('chat.send', 'إرسال')}
      >
        {isSending ? (
          <Loader2 className="w-5 h-5 animate-spin" />
        ) : (
          <div className="flex items-center gap-1.5">
            <Send className="w-4 h-4 rtl:rotate-180" />
            <span className="hidden sm:inline">{t('chat.send', 'إرسال')}</span>
          </div>
        )}
      </button>
    </form>
  )
}
