import { AlertTriangle, BookOpen, CheckCircle, Clock } from 'lucide-react'
import { Modal } from '@/components/ui/Modal'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import type { SupervisorProfile } from '@/types/supervisor'

export interface AlternativesModalProps {
  isOpen: boolean
  onClose: () => void
  supervisorName: string
  supervisorId: number
  alternatives: SupervisorProfile[]
  onSelectAlternative: (supervisorId: number) => void
  onJoinWaitlist: () => void
  isSubmitting?: boolean
}

export function AlternativesModal({
  isOpen,
  onClose,
  supervisorName,
  alternatives,
  onSelectAlternative,
  onJoinWaitlist,
  isSubmitting,
}: AlternativesModalProps) {
  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="اكتملت السعة الاستيعابية للمشرف"
      maxWidth="lg"
    >
      <div className="space-y-5">
        {/* Warning Alert Banner */}
        <div className="p-4 bg-amber-50 border border-amber-200 rounded-xl flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
          <div className="text-sm">
            <h4 className="font-bold text-amber-900 mb-1">
              عذراً، المقاعد المتاحة لدى {supervisorName} مكتملة حالياً
            </h4>
            <p className="text-amber-700 leading-relaxed text-xs">
              يقترح النظام المشرفين البدلاء التاليين في نفس التخصص الأكاديمي والذين تتوفر لديهم شواغر تسجيل لمشاريع التخرج:
            </p>
          </div>
        </div>

        {/* Alternatives List */}
        {alternatives.length > 0 ? (
          <div className="space-y-3 max-h-80 overflow-y-auto pe-1">
            {alternatives.map((alt) => {
              const displayName = alt.user?.name
                ? alt.user.name.replace(/\s*\([^)]*\)/g, '').trim()
                : 'مشرف أكاديمي'
              const remaining = Math.max(0, alt.capacity - (alt.active_registrations_count ?? 0))

              return (
                <Card
                  key={alt.id}
                  className="p-4 border-slate-200 hover:border-blue-300 transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <h5 className="font-bold text-slate-900 text-sm">{displayName}</h5>
                      <span className="text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                        متبقي {remaining} مقاعد
                      </span>
                    </div>

                    <p className="text-xs text-slate-500 flex items-center gap-1.5">
                      <BookOpen className="w-3.5 h-3.5 text-blue-600" />
                      {alt.user?.department?.name || alt.user?.faculty?.name}
                    </p>
                  </div>

                  <Button
                    variant="primary"
                    size="sm"
                    loading={isSubmitting}
                    onClick={() => onSelectAlternative(alt.id)}
                    className="bg-blue-800 hover:bg-blue-900 shrink-0 text-xs font-semibold"
                  >
                    <CheckCircle className="w-3.5 h-3.5 me-1" />
                    التسجيل لدى هذا المشرف
                  </Button>
                </Card>
              )
            })}
          </div>
        ) : (
          <div className="p-6 bg-slate-50 rounded-xl text-center text-slate-500 text-xs border border-dashed border-slate-200">
            لا توجد مقاعد شاغرة لدى مشرفين بدلاء في نفس القسم حالياً.
          </div>
        )}

        {/* Footer Actions */}
        <div className="pt-4 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-3">
          <Button
            variant="outline"
            size="sm"
            onClick={onJoinWaitlist}
            loading={isSubmitting}
            className="w-full sm:w-auto text-amber-800 border-amber-300 hover:bg-amber-50 text-xs font-semibold"
          >
            <Clock className="w-3.5 h-3.5 me-1" />
            الانضمام لقائمة الانتظار لدى {supervisorName}
          </Button>

          <Button variant="ghost" size="sm" onClick={onClose} className="w-full sm:w-auto text-xs">
            إغلاق
          </Button>
        </div>
      </div>
    </Modal>
  )
}
