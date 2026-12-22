import { FormEvent, useEffect, useState } from 'react'
import {
  DEFAULT_POLICY_CONTENT,
  getResolvedPolicy,
  isPolicyCustomized,
  POLICY_ORDER,
  POLICY_SETTING_KEYS,
  PolicyDocument,
  PolicyKind,
  PolicySection,
} from '../../data/policies'
import { todayIsoLocal } from '../../lib/adminI18n'
import { useI18n } from '../../lib/i18n'
import { DateField } from '../DateField'
import { DropdownIcon } from '../DropdownIcon'
import { AutoTextarea } from './AutoTextarea'
import { ConfirmModal } from './ConfirmModal'

interface PoliciesEditorProps {
  settings: Record<string, string>
  onSaveSetting: (patch: Record<string, string>) => Promise<void>
}

const fieldCls =
  'mt-1.5 block min-h-[2.6rem] w-full rounded-xl border border-sand bg-ivory/70 px-3.5 py-2 text-sm text-ink focus:border-teal focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal/15'

function cloneDoc(doc: PolicyDocument): PolicyDocument {
  return {
    titleEn: doc.titleEn,
    titleVi: doc.titleVi,
    summaryEn: doc.summaryEn,
    summaryVi: doc.summaryVi,
    updatedAt: doc.updatedAt,
    sectionsEn: doc.sectionsEn.map(s => ({ ...s })),
    sectionsVi: doc.sectionsVi.map(s => ({ ...s })),
  }
}

export function PoliciesEditor({ settings, onSaveSetting }: PoliciesEditorProps) {
  const { lang } = useI18n()
  const vi = lang === 'vi'

  const [selectedKind, setSelectedKind] = useState<PolicyKind>('booking')
  const [editLang, setEditLang] = useState<'vi' | 'en'>(vi ? 'vi' : 'en')
  const [draft, setDraft] = useState<PolicyDocument>(() => cloneDoc(getResolvedPolicy('booking', settings)))
  const [saving, setSaving] = useState(false)
  const [confirmReset, setConfirmReset] = useState(false)
  const [pendingDeleteIdx, setPendingDeleteIdx] = useState<number | null>(null)

  useEffect(() => {
    setDraft(cloneDoc(getResolvedPolicy(selectedKind, settings)))
  }, [selectedKind, settings])

  const sectionsKey = editLang === 'vi' ? 'sectionsVi' : 'sectionsEn'
  const titleKey = editLang === 'vi' ? 'titleVi' : 'titleEn'
  const summaryKey = editLang === 'vi' ? 'summaryVi' : 'summaryEn'
  const sections = draft[sectionsKey]

  const updateSection = (idx: number, patch: Partial<PolicySection>) => {
    setDraft(prev => ({
      ...prev,
      [sectionsKey]: prev[sectionsKey].map((sec, i) => (i === idx ? { ...sec, ...patch } : sec)),
    }))
  }

  const addSection = () => {
    const nextNum = sections.length + 1
    setDraft(prev => ({
      ...prev,
      [sectionsKey]: [
        ...prev[sectionsKey],
        {
          heading: editLang === 'vi' ? `${nextNum}. Mục mới` : `${nextNum}. New section`,
          body: '',
        },
      ],
    }))
  }

  const moveSection = (idx: number, dir: -1 | 1) => {
    const target = idx + dir
    if (target < 0 || target >= sections.length) return
    setDraft(prev => {
      const next = [...prev[sectionsKey]]
      ;[next[idx], next[target]] = [next[target], next[idx]]
      return { ...prev, [sectionsKey]: next }
    })
  }

  const removeSection = (idx: number) => {
    setDraft(prev => ({
      ...prev,
      [sectionsKey]: prev[sectionsKey].filter((_, i) => i !== idx),
    }))
    setPendingDeleteIdx(null)
  }

  const handleSave = async (e: FormEvent) => {
    e.preventDefault()
    const cleanDoc: PolicyDocument = {
      titleVi: draft.titleVi.trim() || DEFAULT_POLICY_CONTENT[selectedKind].titleVi,
      titleEn: draft.titleEn.trim() || DEFAULT_POLICY_CONTENT[selectedKind].titleEn,
      summaryVi: draft.summaryVi.trim(),
      summaryEn: draft.summaryEn.trim(),
      updatedAt: draft.updatedAt || todayIsoLocal(),
      sectionsVi: draft.sectionsVi.map(s => ({ heading: s.heading.trim(), body: s.body.trim() })).filter(s => s.heading || s.body),
      sectionsEn: draft.sectionsEn.map(s => ({ heading: s.heading.trim(), body: s.body.trim() })).filter(s => s.heading || s.body),
    }
    setSaving(true)
    try {
      await onSaveSetting({ [POLICY_SETTING_KEYS[selectedKind]]: JSON.stringify(cleanDoc) })
    } finally {
      setSaving(false)
    }
  }

  const handleResetDefault = async () => {
    setConfirmReset(false)
    setSaving(true)
    try {
      await onSaveSetting({ [POLICY_SETTING_KEYS[selectedKind]]: '' })
      setDraft(cloneDoc(DEFAULT_POLICY_CONTENT[selectedKind]))
    } finally {
      setSaving(false)
    }
  }

  const selectedMeta = POLICY_ORDER.find(p => p.kind === selectedKind)!
  const customized = isPolicyCustomized(selectedKind, settings)

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-serif text-2xl font-bold text-ink md:text-3xl">
          {vi ? 'Quản lý Chính sách' : 'Policy Pages Editor'}
        </h1>
        <p className="mt-1 text-sm font-medium text-ink/80">
          {vi
            ? 'Chỉnh sửa nội dung 6 trang chính sách song ngữ (Việt / Anh). Mọi thay đổi sẽ cập nhật trực tiếp lên website.'
            : 'Edit all 6 bilingual policy pages (Vietnamese / English). Changes go live immediately.'}
        </p>
      </div>

      <div className="grid gap-5 lg:grid-cols-12">
        {/* Policy Selector: compact dropdown on mobile, sticky list sidebar on desktop */}
        <aside className="min-w-0 lg:col-span-4 xl:col-span-3">
          {/* Mobile dropdown switcher */}
          <div className="rounded-2xl border border-sand bg-white p-3.5 shadow-sm lg:hidden">
            <label
              htmlFor="policy-mobile-select"
              className="block text-[11px] font-bold uppercase tracking-[0.16em] text-teal-dark"
            >
              {vi ? 'Chọn chính sách cần chỉnh sửa' : 'Select policy to edit'}
            </label>
            <div className="relative mt-2">
              <select
                id="policy-mobile-select"
                value={selectedKind}
                onChange={e => setSelectedKind(e.target.value as PolicyKind)}
                className="w-full appearance-none rounded-xl border border-teal/30 bg-ivory px-3.5 py-2.5 pr-10 text-sm font-bold text-teal-dark shadow-sm focus:border-teal focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal/20"
              >
                {POLICY_ORDER.map(item => {
                  const isEdited = isPolicyCustomized(item.kind, settings)
                  const label = vi ? item.labelVi : item.labelEn
                  return (
                    <option key={item.kind} value={item.kind}>
                      {isEdited ? `${label} (${vi ? 'Đã sửa' : 'Edited'})` : label}
                    </option>
                  )
                })}
              </select>
              <DropdownIcon className="pointer-events-none absolute right-3 top-1/2 h-5 w-5 -translate-y-1/2 text-teal-dark" />
            </div>
          </div>

          {/* Desktop sticky sidebar list */}
          <div className="hidden rounded-2xl border border-sand bg-white p-3.5 shadow-sm lg:sticky lg:top-24 lg:block">
            <p className="px-2 pb-2 text-[11px] font-bold uppercase tracking-[0.16em] text-teal-dark">
              {vi ? 'Danh sách chính sách' : 'All Policies'}
            </p>
            <div className="space-y-1">
              {POLICY_ORDER.map(item => {
                const active = item.kind === selectedKind
                const isEdited = isPolicyCustomized(item.kind, settings)
                return (
                  <button
                    key={item.kind}
                    type="button"
                    onClick={() => setSelectedKind(item.kind)}
                    className={`flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2.5 text-left text-sm transition ${
                      active
                        ? 'bg-teal font-bold text-white shadow-sm'
                        : 'text-ink/85 hover:bg-sand/60 hover:text-teal-dark'
                    }`}
                  >
                    <span className="truncate">{vi ? item.labelVi : item.labelEn}</span>
                    {isEdited && (
                      <span
                        className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                          active ? 'bg-white/25 text-white' : 'bg-teal/15 text-teal-dark'
                        }`}
                      >
                        {vi ? 'Đã sửa' : 'Edited'}
                      </span>
                    )}
                  </button>
                )
              })}
            </div>
          </div>
        </aside>

        {/* Policy Editor Form */}
        <form
          onSubmit={handleSave}
          className="min-w-0 space-y-5 rounded-2xl border border-sand bg-white p-4 shadow-sm sm:p-6 lg:col-span-8 xl:col-span-9"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-sand pb-4">
            <div>
              <h2 className="font-serif text-xl font-bold text-teal-dark">
                {vi ? selectedMeta.labelVi : selectedMeta.labelEn}
              </h2>
              <a
                href={selectedMeta.path}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-0.5 inline-flex items-center gap-1 text-xs font-semibold text-teal hover:underline"
              >
                <span>{vi ? 'Xem trang thực tế' : 'Preview live page'}</span>
                <span aria-hidden="true">↗</span>
              </a>
            </div>

            <div className="inline-flex rounded-xl border border-sand bg-ivory p-1">
              {(
                [
                  { id: 'vi', label: 'Tiếng Việt' },
                  { id: 'en', label: 'English' },
                ] as const
              ).map(tab => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setEditLang(tab.id)}
                  className={`rounded-lg px-3.5 py-1.5 text-xs font-bold transition ${
                    editLang === tab.id
                      ? 'bg-teal text-white shadow-sm'
                      : 'text-ink/75 hover:text-teal-dark'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <label className="text-sm font-semibold text-ink sm:col-span-2">
              {editLang === 'vi' ? 'Tiêu đề chính sách (VI)' : 'Policy title (EN)'}{' '}
              <span className="text-red-600">*</span>
              <input
                required
                className={fieldCls}
                value={draft[titleKey]}
                onChange={e => setDraft(prev => ({ ...prev, [titleKey]: e.target.value }))}
              />
            </label>
            <label className="text-sm font-semibold text-ink">
              {vi ? 'Ngày cập nhật' : 'Last updated'}
              <DateField
                className={fieldCls}
                value={draft.updatedAt}
                onChange={v => setDraft(prev => ({ ...prev, updatedAt: v }))}
              />
            </label>
          </div>

          <label className="block text-sm font-semibold text-ink">
            {editLang === 'vi' ? 'Tóm tắt ngắn (VI)' : 'Short summary (EN)'}
            <AutoTextarea
              minRows={2}
              className={fieldCls}
              value={draft[summaryKey]}
              onChange={e => setDraft(prev => ({ ...prev, [summaryKey]: e.target.value }))}
            />
          </label>

          {/* Sections */}
          <div className="space-y-3 border-t border-sand pt-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-bold uppercase tracking-wide text-teal-dark">
                {editLang === 'vi' ? `Các điều khoản (${sections.length})` : `Sections (${sections.length})`}
              </h3>
              <button
                type="button"
                onClick={addSection}
                className="rounded-full border border-teal/40 bg-teal/5 px-4 py-1.5 text-xs font-bold text-teal-dark transition hover:bg-teal hover:text-white"
              >
                + {editLang === 'vi' ? 'Thêm mục' : 'Add section'}
              </button>
            </div>

            {sections.map((sec, idx) => (
              <div
                key={`${selectedKind}-${editLang}-${idx}`}
                className="space-y-3 rounded-xl border border-sand bg-ivory/45 p-4"
              >
                <div className="flex items-start gap-2">
                  <input
                    placeholder={editLang === 'vi' ? 'Tiêu đề mục (VD: 1. Đơn vị vận hành)' : 'Section heading'}
                    className={`${fieldCls} mt-0 flex-1 bg-white font-semibold`}
                    value={sec.heading}
                    onChange={e => updateSection(idx, { heading: e.target.value })}
                  />
                  <div className="flex shrink-0 items-center gap-1 pt-1">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => moveSection(idx, -1)}
                      title={vi ? 'Di chuyển lên' : 'Move up'}
                      className="flex h-8 w-8 items-center justify-center rounded-lg border border-sand bg-white text-xs font-bold text-ink/70 hover:border-teal hover:text-teal disabled:opacity-35"
                    >
                      ↑
                    </button>
                    <button
                      type="button"
                      disabled={idx === sections.length - 1}
                      onClick={() => moveSection(idx, 1)}
                      title={vi ? 'Di chuyển xuống' : 'Move down'}
                      className="flex h-8 w-8 items-center justify-center rounded-lg border border-sand bg-white text-xs font-bold text-ink/70 hover:border-teal hover:text-teal disabled:opacity-35"
                    >
                      ↓
                    </button>
                    <button
                      type="button"
                      disabled={sections.length <= 1}
                      onClick={() => setPendingDeleteIdx(idx)}
                      title={vi ? 'Xóa mục này' : 'Delete section'}
                      className="flex h-8 w-8 items-center justify-center rounded-lg border border-red-200 bg-red-50 text-xs font-bold text-red-600 hover:bg-red-600 hover:text-white disabled:opacity-35"
                    >
                      ×
                    </button>
                  </div>
                </div>
                <AutoTextarea
                  minRows={2}
                  placeholder={editLang === 'vi' ? 'Nội dung chi tiết của mục này...' : 'Detailed section content...'}
                  className={`${fieldCls} mt-0 bg-white leading-relaxed`}
                  value={sec.body}
                  onChange={e => updateSection(idx, { body: e.target.value })}
                />
              </div>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-sand pt-4">
            <button
              type="button"
              disabled={saving || !customized}
              onClick={() => setConfirmReset(true)}
              className="rounded-full border border-sand bg-white px-4 py-2 text-xs font-semibold text-ink/75 transition hover:border-red-300 hover:text-red-700 disabled:opacity-40"
            >
              {vi ? 'Khôi phục mặc định' : 'Reset to default'}
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-full bg-teal px-6 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-teal-dark disabled:opacity-60"
            >
              {saving ? (vi ? 'Đang lưu...' : 'Saving...') : vi ? 'Lưu chính sách' : 'Save policy'}
            </button>
          </div>
        </form>
      </div>

      <ConfirmModal
        open={confirmReset}
        title={vi ? 'Khôi phục nội dung mặc định' : 'Reset policy to default'}
        message={
          vi
            ? `Bạn có chắc muốn khôi phục "${selectedMeta.labelVi}" về nội dung mặc định ban đầu?`
            : `Reset "${selectedMeta.labelEn}" back to the original default content?`
        }
        confirmLabel={vi ? 'Khôi phục' : 'Reset'}
        cancelLabel={vi ? 'Hủy' : 'Cancel'}
        variant="warning"
        onConfirm={handleResetDefault}
        onCancel={() => setConfirmReset(false)}
      />

      <ConfirmModal
        open={pendingDeleteIdx !== null}
        title={vi ? 'Xóa mục chính sách' : 'Delete policy section'}
        message={
          vi
            ? 'Bạn có chắc muốn xóa mục này khỏi bản nháp chính sách?'
            : 'Remove this section from the policy draft?'
        }
        confirmLabel={vi ? 'Xóa' : 'Delete'}
        cancelLabel={vi ? 'Hủy' : 'Cancel'}
        onConfirm={() => {
          if (pendingDeleteIdx !== null) removeSection(pendingDeleteIdx)
        }}
        onCancel={() => setPendingDeleteIdx(null)}
      />
    </div>
  )
}
