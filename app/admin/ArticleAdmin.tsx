'use client'

import { startTransition, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { EditorContent, useEditor } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import Image from '@tiptap/extension-image'
import Placeholder from '@tiptap/extension-placeholder'
import type { CmsArticleInput, CmsArticleRecord, RichTextNode } from '../../functions/_shared/cms'

const emptyDocument: RichTextNode = {
  type: 'doc',
  content: [{ type: 'paragraph' }],
}

const defaultAuthor = 'Macha Venkata Sivarama Krishna'
const localDraftKey = 'hellomacha-admin-unsaved-draft'
const scheduleTimeZone = 'Asia/Kolkata'

function toScheduleInput(value: string | null | undefined) {
  if (!value) return ''
  return new Intl.DateTimeFormat('sv-SE', {
    timeZone: scheduleTimeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).format(new Date(value)).replace(' ', 'T')
}

function toScheduleLabel(value: string) {
  return new Intl.DateTimeFormat('en-IN', {
    timeZone: scheduleTimeZone,
    dateStyle: 'medium',
    timeStyle: 'short',
    hourCycle: 'h23',
  }).format(new Date(value))
}

function scheduleInputToIso(value: string) {
  const date = new Date(`${value}:00+05:30`)
  if (!value || !Number.isFinite(date.getTime())) {
    throw new Error('Choose a valid date and time for scheduled publishing.')
  }
  if (date.getTime() <= Date.now()) {
    throw new Error('Choose a future date and time.')
  }
  return date.toISOString()
}

function emptyArticle(): CmsArticleInput {
  return {
    slug: '',
    title: '',
    seoTitle: '',
    seoDescription: '',
    focusKeyword: '',
    excerpt: '',
    body: emptyDocument,
    category: '',
    tags: [],
    thumbnailUrl: '',
    thumbnailAlt: '',
    thumbnailCredit: '',
    author: defaultAuthor,
  }
}

function slugify(value: string) {
  return value
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
}

function countWords(value: string) {
  const words = value.trim().split(/\s+/).filter(Boolean)
  return words.length
}

function getDocumentText(node: RichTextNode): string {
  const text = node.type === 'text' ? node.text || '' : ''
  return [text, ...(node.content || []).map(getDocumentText)].filter(Boolean).join(' ')
}

export default function ArticleAdmin() {
  const [articles, setArticles] = useState<CmsArticleRecord[]>([])
  const [articleId, setArticleId] = useState<string | null>(null)
  const [form, setForm] = useState<CmsArticleInput>(emptyArticle)
  const [tagsText, setTagsText] = useState('')
  const [status, setStatus] = useState<'draft' | 'published'>('draft')
  const [scheduledAt, setScheduledAt] = useState<string | null>(null)
  const [scheduleTime, setScheduleTime] = useState('')
  const [busy, setBusy] = useState(false)
  const [preview, setPreview] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [bodyText, setBodyText] = useState('')
  const pendingBodyRef = useRef<RichTextNode | null>(null)
  const autoSaveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const autoSavingRef = useRef(false)
  const hasRecoveredRef = useRef(false)

  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit.configure({ heading: { levels: [2, 3, 4, 5, 6] } }),
      Image.configure({ allowBase64: false }),
      Placeholder.configure({ placeholder: 'Start writing your article. Use headings to organize it.' }),
    ],
    content: emptyDocument,
    editorProps: {
      attributes: {
        class: 'min-h-[420px] px-5 py-4 text-base leading-8 text-[var(--article-text)] outline-none',
      },
    },
    onUpdate: ({ editor: currentEditor }) => {
      setForm((current) => ({ ...current, body: currentEditor.getJSON() as RichTextNode }))
      setBodyText(currentEditor.getText())
    },
  })

  const wordCount = useMemo(() => countWords(bodyText), [bodyText])
  const keyword = form.focusKeyword.trim().toLowerCase()
  const keywordInTitle = keyword.length > 0 && form.title.toLowerCase().includes(keyword)
  const keywordInDescription = keyword.length > 0 && form.seoDescription.toLowerCase().includes(keyword)

  const loadArticles = useCallback(async () => {
    const response = await fetch('/api/admin/articles')
    const result = await response.json()
    if (!response.ok) throw new Error(result.error || 'Unable to load articles.')
    setArticles(result.articles as CmsArticleRecord[])
  }, [])

  useEffect(() => {
    let active = true
    fetch('/api/admin/articles')
      .then(async (response) => {
        const result = await response.json()
        if (!response.ok) throw new Error(result.error || 'Unable to load articles.')
        return result.articles as CmsArticleRecord[]
      })
      .then((loadedArticles) => {
        if (active) setArticles(loadedArticles)
      })
      .catch((loadError: unknown) => {
        if (active) setError(loadError instanceof Error ? loadError.message : 'Unable to load articles.')
      })
    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    editor?.setEditable(!preview)
  }, [editor, preview])

  useEffect(() => {
    if (!editor || !pendingBodyRef.current) return
    editor.commands.setContent(pendingBodyRef.current)
    pendingBodyRef.current = null
  }, [editor])

  useEffect(() => {
    if (!editor || hasRecoveredRef.current) return
    hasRecoveredRef.current = true

    try {
      const saved = localStorage.getItem(localDraftKey)
      if (!saved) return
      const recovered = JSON.parse(saved) as {
        articleId: string | null
        form: CmsArticleInput
        tagsText: string
        status: 'draft' | 'published'
        scheduledAt?: string | null
        scheduleTime?: string
      }
      const recoveredForm = { ...emptyArticle(), ...recovered.form }
      startTransition(() => {
        setArticleId(recovered.articleId)
        setForm(recoveredForm)
        setTagsText(recovered.tagsText)
        setStatus(recovered.status)
        setScheduledAt(recovered.scheduledAt || null)
        setScheduleTime(recovered.scheduleTime || toScheduleInput(recovered.scheduledAt))
        setBodyText(getDocumentText(recoveredForm.body))
        setEditorDocument(recoveredForm.body)
        setMessage('Recovered unsaved draft from this browser.')
      })
    } catch {
      localStorage.removeItem(localDraftKey)
    }
  }, [editor])

  useEffect(() => {
    const saveLocalDraft = () => {
      const hasContent = Boolean(
        form.title ||
        form.slug ||
        form.seoTitle ||
        form.excerpt ||
        bodyText.trim() ||
        tagsText
      )
      if (!hasContent) {
        localStorage.removeItem(localDraftKey)
        return
      }
      localStorage.setItem(localDraftKey, JSON.stringify({
        articleId,
        form,
        tagsText,
        status,
        scheduledAt,
        scheduleTime,
      }))
    }

    const timer = window.setTimeout(saveLocalDraft, 1000)
    window.addEventListener('beforeunload', saveLocalDraft)
    return () => {
      window.clearTimeout(timer)
      window.removeEventListener('beforeunload', saveLocalDraft)
    }
  }, [form, tagsText, bodyText, articleId, status, scheduledAt, scheduleTime])

  useEffect(() => {
    if (status === 'published' || autoSavingRef.current) return
    const hasContent = Boolean(form.title || form.slug || bodyText.trim() || tagsText)
    if (!hasContent) return

    if (autoSaveTimerRef.current) clearTimeout(autoSaveTimerRef.current)
    autoSaveTimerRef.current = setTimeout(async () => {
      if (autoSavingRef.current) return
      autoSavingRef.current = true
      setError('')
      try {
        await saveDraft(true, false)
        localStorage.removeItem(localDraftKey)
        setMessage('Draft saved automatically.')
      } catch (saveError) {
        setError(saveError instanceof Error ? saveError.message : 'Automatic draft save failed.')
      } finally {
        autoSavingRef.current = false
      }
    }, 4000)

    return () => {
      if (autoSaveTimerRef.current) clearTimeout(autoSaveTimerRef.current)
    }
  }, [form, tagsText, bodyText, status, articleId])

  function updateField<K extends keyof CmsArticleInput>(key: K, value: CmsArticleInput[K]) {
    setForm((current) => ({ ...current, [key]: value }))
  }

  function setEditorDocument(document: RichTextNode) {
    setBodyText(getDocumentText(document))
    if (editor) editor.commands.setContent(document)
    else pendingBodyRef.current = document
  }

  function startNewArticle() {
    localStorage.removeItem(localDraftKey)
    setArticleId(null)
    setForm(emptyArticle())
    setTagsText('')
    setStatus('draft')
    setScheduledAt(null)
    setScheduleTime('')
    setBodyText('')
    setMessage('')
    setError('')
    setPreview(false)
    setEditorDocument(emptyDocument)
  }

  async function openArticle(id: string) {
    localStorage.removeItem(localDraftKey)
    setBusy(true)
    setError('')
    setMessage('')
    try {
      const response = await fetch(`/api/admin/articles/${id}`)
      const result = await response.json()
      if (!response.ok) throw new Error(result.error || 'Unable to open the article.')
      const article = result.article as CmsArticleRecord
      setArticleId(article.id)
      setStatus(article.status)
      setScheduledAt(article.scheduledAt)
      setScheduleTime(toScheduleInput(article.scheduledAt))
      setForm({
        slug: article.slug,
        title: article.title,
        seoTitle: article.seoTitle,
        seoDescription: article.seoDescription,
        focusKeyword: article.focusKeyword,
        excerpt: article.excerpt,
        body: article.body,
        category: article.category,
        tags: article.tags,
        thumbnailUrl: article.thumbnailUrl,
        thumbnailAlt: article.thumbnailAlt,
        thumbnailCredit: article.thumbnailCredit,
        author: article.author,
      })
      setTagsText(article.tags.join(', '))
      setEditorDocument(article.body)
      setPreview(false)
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : 'Unable to open the article.')
    } finally {
      setBusy(false)
    }
  }

  async function saveDraft(allowIncomplete = false, refreshList = true): Promise<string> {
    if (!editor) throw new Error('The writing editor is still loading.')

    const payload = {
      ...form,
      slug: form.slug || slugify(form.title) || `draft-${Date.now()}`,
      body: editor.getJSON(),
      tags: tagsText.split(',').map((tag) => tag.trim()).filter(Boolean),
    }
    const response = await fetch(
      articleId ? `/api/admin/articles/${articleId}` : '/api/admin/articles',
      {
        method: articleId ? 'PUT' : 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(allowIncomplete ? { 'X-Article-Draft': 'true' } : {}),
        },
        body: JSON.stringify(payload),
      }
    )
    const result = await response.json()
    if (!response.ok) {
      const details = Array.isArray(result.details) ? ` ${result.details.join(' ')}` : ''
      throw new Error(`${result.error || 'Unable to save the article.'}${details}`)
    }

    const savedId = articleId || result.id
    setArticleId(savedId)
    setForm((current) => ({ ...current, body: editor.getJSON() as RichTextNode, tags: payload.tags }))
    if (refreshList) await loadArticles()
    return savedId
  }

  async function handleSave() {
    setBusy(true)
    setError('')
    setMessage('')
    try {
      await saveDraft()
      setMessage('Draft saved.')
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'Unable to save the article.')
    } finally {
      setBusy(false)
    }
  }

  async function handlePublish() {
    setBusy(true)
    setError('')
    setMessage('')
    try {
      const id = await saveDraft()
      const response = await fetch(`/api/admin/publish/${id}`, { method: 'POST' })
      const result = await response.json()
      if (!response.ok) throw new Error(result.error || 'Unable to publish the article.')
      setStatus('published')
      setScheduledAt(null)
      setScheduleTime('')
      setMessage('Published. The site rebuild has started; the page will appear after deployment finishes.')
      await loadArticles()
    } catch (publishError) {
      setError(publishError instanceof Error ? publishError.message : 'Unable to publish the article.')
    } finally {
      setBusy(false)
    }
  }

  async function handleSchedule() {
    setBusy(true)
    setError('')
    setMessage('')
    try {
      const requestedTime = scheduleInputToIso(scheduleTime)
      const id = await saveDraft()
      const response = await fetch(`/api/admin/schedule/${id}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ scheduledAt: requestedTime }),
      })
      const result = await response.json() as { error?: string; scheduledAt?: unknown }
      if (!response.ok) throw new Error(result.error || 'Unable to schedule the article.')
      if (typeof result.scheduledAt !== 'string') {
        throw new Error('The schedule was saved, but its date could not be confirmed. Reload the article to verify it.')
      }
      setScheduledAt(result.scheduledAt)
      setScheduleTime(toScheduleInput(result.scheduledAt))
      setMessage(`Scheduled for ${toScheduleLabel(result.scheduledAt)} IST.`)
      await loadArticles()
    } catch (scheduleError) {
      setError(scheduleError instanceof Error ? scheduleError.message : 'Unable to schedule the article.')
    } finally {
      setBusy(false)
    }
  }

  async function handleCancelSchedule() {
    if (!articleId) return
    setBusy(true)
    setError('')
    setMessage('')
    try {
      const response = await fetch(`/api/admin/schedule/${articleId}`, { method: 'DELETE' })
      const result = await response.json()
      if (!response.ok) throw new Error(result.error || 'Unable to cancel the schedule.')
      setScheduledAt(null)
      setScheduleTime('')
      setMessage('Scheduled publishing cancelled. The article remains a draft.')
      await loadArticles()
    } catch (scheduleError) {
      setError(scheduleError instanceof Error ? scheduleError.message : 'Unable to cancel the schedule.')
    } finally {
      setBusy(false)
    }
  }

  async function handleDelete() {
    if (!articleId || status !== 'draft' || !window.confirm('Delete this draft? This cannot be undone.')) return
    setBusy(true)
    setError('')
    try {
      const response = await fetch(`/api/admin/articles/${articleId}`, { method: 'DELETE' })
      const result = await response.json()
      if (!response.ok) throw new Error(result.error || 'Unable to delete the draft.')
      startNewArticle()
      await loadArticles()
      setMessage('Draft deleted.')
    } catch (deleteError) {
      setError(deleteError instanceof Error ? deleteError.message : 'Unable to delete the draft.')
    } finally {
      setBusy(false)
    }
  }

  function addLink() {
    if (!editor) return
    const href = window.prompt('Enter the link URL')
    if (!href) return
    editor.chain().focus().extendMarkRange('link').setLink({ href }).run()
  }

  function addImage() {
    if (!editor) return
    const src = window.prompt('Enter the image URL')
    if (!src) return
    const alt = window.prompt('Describe the image for accessibility and search', '')
    if (alt === null) return
    editor.chain().focus().setImage({ src, alt }).run()
  }

  return (
    <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <header className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-bold uppercase tracking-widest text-[var(--brand-red)]">HelloMacha</p>
          <h1 className="mt-2 text-3xl font-bold text-[var(--ink)]">Article Studio</h1>
          <p className="mt-2 max-w-2xl text-[var(--muted)]">Write, optimize, preview, and publish guides without editing MDX.</p>
        </div>
        <button type="button" onClick={startNewArticle} className="rounded-lg bg-[var(--brand-red)] px-5 py-3 font-semibold text-white">
          New article
        </button>
      </header>

      <div className="grid gap-6 lg:grid-cols-[250px_minmax(0,1fr)]">
        <aside className="rounded-xl border border-[var(--line)] bg-[var(--surface)] p-4">
          <h2 className="mb-3 font-bold text-[var(--ink)]">Your articles</h2>
          {articles.length === 0 ? (
            <p className="text-sm leading-6 text-[var(--muted)]">No drafts yet. Create an article to get started.</p>
          ) : (
            <ul className="space-y-2">
              {articles.map((article) => (
                <li key={article.id}>
                  <button
                    type="button"
                    onClick={() => openArticle(article.id)}
                    className={`w-full rounded-lg border p-3 text-left ${articleId === article.id ? 'border-[var(--brand-red)] bg-[var(--surface-hover)]' : 'border-[var(--line)]'}`}
                  >
                    <span className="block line-clamp-2 text-sm font-semibold text-[var(--ink)]">{article.title}</span>
                    <span className="mt-1 block text-xs capitalize text-[var(--muted)]">
                      {article.scheduledAt ? `scheduled · ${toScheduleLabel(article.scheduledAt)} IST` : article.status}
                      {' · '}{article.updatedAt.slice(0, 10)}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </aside>

        <section className="min-w-0 rounded-xl border border-[var(--line)] bg-[var(--surface)] p-4 sm:p-6">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-[var(--line)] pb-4">
            <div className="text-sm text-[var(--muted)]">
              {articleId ? `Status: ${scheduledAt ? 'scheduled' : status}` : 'Unsaved article'}
              {scheduledAt && <span className="ml-2">· {toScheduleLabel(scheduledAt)} IST</span>}
              {articleId && status === 'published' && form.slug && (
                <a className="ml-3 text-[var(--brand-red)] underline" href={`/${form.slug}`} target="_blank" rel="noreferrer">View page</a>
              )}
            </div>
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={() => setPreview((value) => !value)} className="rounded-md border border-[var(--line)] px-3 py-2 text-sm font-semibold">
                {preview ? 'Edit' : 'Preview'}
              </button>
              {articleId && status === 'draft' && (
                <button type="button" onClick={handleDelete} disabled={busy} className="rounded-md border border-red-300 px-3 py-2 text-sm font-semibold text-red-700 disabled:opacity-50">
                  Delete draft
                </button>
              )}
              {status === 'draft' && (
                <button type="button" onClick={handleSave} disabled={busy} className="rounded-md border border-[var(--line)] px-4 py-2 text-sm font-semibold disabled:opacity-50">
                  {busy ? 'Saving...' : 'Save draft'}
                </button>
              )}
              {status === 'draft' && scheduledAt && (
                <button type="button" onClick={handleCancelSchedule} disabled={busy} className="rounded-md border border-[var(--line)] px-4 py-2 text-sm font-semibold disabled:opacity-50">
                  Cancel schedule
                </button>
              )}
              {status === 'draft' && (
                <button type="button" onClick={handleSchedule} disabled={busy} className="rounded-md border border-[var(--brand-red)] px-4 py-2 text-sm font-semibold text-[var(--brand-red)] disabled:opacity-50">
                  {busy ? 'Working...' : scheduledAt ? 'Update schedule' : 'Schedule publish'}
                </button>
              )}
              <button type="button" onClick={handlePublish} disabled={busy} className="rounded-md bg-[var(--brand-red)] px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">
                {busy ? 'Working...' : status === 'published' ? 'Save & rebuild' : 'Publish'}
              </button>
            </div>
          </div>

          {message && <p role="status" className="mb-4 rounded-lg bg-green-50 p-3 text-sm text-green-800">{message}</p>}
          {error && <p role="alert" className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-800">{error}</p>}

          <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_300px]">
            <div className="min-w-0 space-y-4">
              <label className="block">
                <span className="mb-1 block text-sm font-semibold">Article title (H1)</span>
                <input value={form.title} onChange={(event) => {
                  const title = event.target.value
                  const previousAutoSlug = slugify(form.title)
                  setForm((current) => ({
                    ...current,
                    title,
                    slug: !current.slug || current.slug === previousAutoSlug ? slugify(title) : current.slug,
                  }))
                }} className="w-full rounded-lg border border-[var(--line)] bg-[var(--surface)] px-3 py-2 text-lg text-[var(--ink)]" />
              </label>

              <label className="block">
                <span className="mb-1 block text-sm font-semibold">Page URL</span>
                <div className="flex items-center rounded-lg border border-[var(--line)] bg-[var(--surface)]">
                  <span className="pl-3 text-sm text-[var(--muted)]">hellomacha.com/</span>
                  <input value={form.slug} onChange={(event) => updateField('slug', slugify(event.target.value))} className="min-w-0 flex-1 rounded-r-lg bg-transparent px-2 py-2 text-[var(--ink)]" />
                </div>
              </label>

              <div className="rounded-lg border border-[var(--line)] bg-[var(--surface)]">
                {!preview && (
                  <div className="flex flex-wrap gap-1 border-b border-[var(--line)] p-2">
                    <button type="button" onClick={() => editor?.chain().focus().toggleBold().run()} className="rounded px-2 py-1 text-sm font-bold hover:bg-gray-100">B</button>
                    <button type="button" onClick={() => editor?.chain().focus().toggleItalic().run()} className="rounded px-2 py-1 text-sm italic hover:bg-gray-100">I</button>
                    <button type="button" onClick={() => editor?.chain().focus().toggleHeading({ level: 2 }).run()} className="rounded px-2 py-1 text-sm hover:bg-gray-100">H2</button>
                    <button type="button" onClick={() => editor?.chain().focus().toggleHeading({ level: 3 }).run()} className="rounded px-2 py-1 text-sm hover:bg-gray-100">H3</button>
                    <button type="button" onClick={() => editor?.chain().focus().toggleBulletList().run()} className="rounded px-2 py-1 text-sm hover:bg-gray-100">Bullets</button>
                    <button type="button" onClick={() => editor?.chain().focus().toggleOrderedList().run()} className="rounded px-2 py-1 text-sm hover:bg-gray-100">Numbered</button>
                    <button type="button" onClick={addLink} className="rounded px-2 py-1 text-sm hover:bg-gray-100">Link</button>
                    <button type="button" onClick={addImage} className="rounded px-2 py-1 text-sm hover:bg-gray-100">Image</button>
                  </div>
                )}
                {preview && <h2 className="px-5 pt-5 text-2xl font-bold text-[var(--ink)]">{form.title || 'Article preview'}</h2>}
                <EditorContent editor={editor} />
                <div className="border-t border-[var(--line)] px-4 py-2 text-right text-xs text-[var(--muted)]">{wordCount} words · aim for at least 500 before publishing</div>
              </div>
            </div>

            <aside className="space-y-4">
              <div className="rounded-lg border border-[var(--line)] bg-[var(--surface)] p-4">
                <h2 className="mb-3 font-bold">Search preview</h2>
                <p className="truncate text-lg text-[var(--brand-red)]">{form.seoTitle || form.title || 'SEO title'}</p>
                <p className="mt-1 break-all text-xs text-[var(--muted)]">https://hellomacha.com/{form.slug || 'article-url'}</p>
                <p className="mt-1 text-sm text-[var(--muted)]">{form.seoDescription || 'Add a concise description to preview how this page may appear in search results.'}</p>
              </div>

              <label className="block rounded-lg border border-[var(--line)] bg-[var(--surface)] p-4">
                <span className="mb-2 block font-bold">SEO title <span className="font-normal text-[var(--muted)]">({form.seoTitle.length}/70)</span></span>
                <input value={form.seoTitle} onChange={(event) => updateField('seoTitle', event.target.value)} maxLength={70} className="w-full rounded border border-[var(--line)] bg-[var(--page)] px-3 py-2 text-[var(--ink)]" />
                <span className="mt-1 block text-xs text-[var(--muted)]">20–70 characters recommended.</span>
              </label>

              <label className="block rounded-lg border border-[var(--line)] bg-[var(--surface)] p-4">
                <span className="mb-2 block font-bold">Meta description <span className="font-normal text-[var(--muted)]">({form.seoDescription.length}/170)</span></span>
                <textarea value={form.seoDescription} onChange={(event) => updateField('seoDescription', event.target.value)} maxLength={170} rows={4} className="w-full rounded border border-[var(--line)] bg-[var(--page)] px-3 py-2 text-[var(--ink)]" />
                <span className="mt-1 block text-xs text-[var(--muted)]">50–170 characters; describe the reader benefit.</span>
              </label>

              <label className="block rounded-lg border border-[var(--line)] bg-[var(--surface)] p-4">
                <span className="mb-2 block font-bold">Focus keyword</span>
                <input value={form.focusKeyword} onChange={(event) => updateField('focusKeyword', event.target.value)} className="w-full rounded border border-[var(--line)] bg-[var(--page)] px-3 py-2 text-[var(--ink)]" />
                <span className="mt-2 block text-xs text-[var(--muted)]">
                  {keywordInTitle ? '✓' : '○'} In title · {keywordInDescription ? '✓' : '○'} In description
                </span>
              </label>

              <label className="block rounded-lg border border-[var(--line)] bg-[var(--surface)] p-4">
                <span className="mb-2 block font-bold">Article summary</span>
                <textarea value={form.excerpt} onChange={(event) => updateField('excerpt', event.target.value)} rows={3} className="w-full rounded border border-[var(--line)] bg-[var(--page)] px-3 py-2 text-[var(--ink)]" />
                <span className="mt-1 block text-xs text-[var(--muted)]">50–240 characters for article cards and sharing.</span>
              </label>

              <label className="block rounded-lg border border-[var(--line)] bg-[var(--surface)] p-4">
                <span className="mb-2 block font-bold">Category</span>
                <input value={form.category} onChange={(event) => updateField('category', event.target.value)} placeholder="Personal finance" className="w-full rounded border border-[var(--line)] bg-[var(--page)] px-3 py-2 text-[var(--ink)]" />
              </label>

              <label className="block rounded-lg border border-[var(--line)] bg-[var(--surface)] p-4">
                <span className="mb-2 block font-bold">Tags (comma-separated)</span>
                <input value={tagsText} onChange={(event) => setTagsText(event.target.value)} placeholder="investing, India" className="w-full rounded border border-[var(--line)] bg-[var(--page)] px-3 py-2 text-[var(--ink)]" />
              </label>

              {status === 'draft' && (
                <label className="block rounded-lg border border-[var(--line)] bg-[var(--surface)] p-4">
                  <span className="mb-2 block font-bold">Schedule publishing</span>
                  <input
                    type="datetime-local"
                    value={scheduleTime}
                    onChange={(event) => setScheduleTime(event.target.value)}
                    className="w-full rounded border border-[var(--line)] bg-[var(--page)] px-3 py-2 text-[var(--ink)]"
                  />
                  <span className="mt-2 block text-xs text-[var(--muted)]">Times use India Standard Time (IST). Scheduled posts are checked every 5 minutes.</span>
                </label>
              )}

              <label className="block rounded-lg border border-[var(--line)] bg-[var(--surface)] p-4">
                <span className="mb-2 block font-bold">Featured image URL</span>
                <input value={form.thumbnailUrl} onChange={(event) => updateField('thumbnailUrl', event.target.value)} placeholder="https://" className="w-full rounded border border-[var(--line)] bg-[var(--page)] px-3 py-2 text-[var(--ink)]" />
                <span className="mb-2 mt-3 block text-sm font-semibold">Image description (alt text)</span>
                <input value={form.thumbnailAlt} onChange={(event) => updateField('thumbnailAlt', event.target.value)} className="w-full rounded border border-[var(--line)] bg-[var(--page)] px-3 py-2 text-[var(--ink)]" />
                <span className="mb-2 mt-3 block text-sm font-semibold">Image credit (optional)</span>
                <input value={form.thumbnailCredit} onChange={(event) => updateField('thumbnailCredit', event.target.value)} maxLength={200} placeholder="Photographer or source, if known" className="w-full rounded border border-[var(--line)] bg-[var(--page)] px-3 py-2 text-[var(--ink)]" />
              </label>

              <label className="block rounded-lg border border-[var(--line)] bg-[var(--surface)] p-4">
                <span className="mb-2 block font-bold">Author</span>
                <input value={form.author} onChange={(event) => updateField('author', event.target.value)} className="w-full rounded border border-[var(--line)] bg-[var(--page)] px-3 py-2 text-[var(--ink)]" />
              </label>

              <div className="rounded-lg border border-[var(--line)] bg-[var(--surface)] p-4 text-sm leading-6 text-[var(--muted)]">
                <p className="font-bold text-[var(--ink)]">SEO checklist</p>
                <p>{form.seoTitle.length >= 20 && form.seoTitle.length <= 70 ? '✓' : '○'} SEO title is 20–70 characters</p>
                <p>{form.seoDescription.length >= 50 && form.seoDescription.length <= 170 ? '✓' : '○'} Description is 50–170 characters</p>
                <p>{wordCount >= 500 ? '✓' : '○'} Article body has at least 500 words</p>
                <p>{keywordInTitle ? '✓' : '○'} Focus keyword appears in title</p>
              </div>
            </aside>
          </div>
        </section>
      </div>
    </main>
  )
}
