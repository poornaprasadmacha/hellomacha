'use client'

import { startTransition, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { EditorContent, useEditor } from '@tiptap/react'
import { BubbleMenu } from '@tiptap/react/menus'
import StarterKit from '@tiptap/starter-kit'
import Image from '@tiptap/extension-image'
import Link from '@tiptap/extension-link'
import Placeholder from '@tiptap/extension-placeholder'
import { Table, TableCell, TableHeader, TableRow } from '@tiptap/extension-table'
import { DOMParser as ProseMirrorDOMParser } from '@tiptap/pm/model'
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
    authorCredentials: '',
    reviewer: '',
    reviewerCredentials: '',
    lastUpdatedDate: '',
    sources: [],
    affiliateDisclosure: false,
    faqs: [],
    canonicalUrl: '',
    noindex: false,
    thumbnailWidth: null,
    thumbnailHeight: null,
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

function getDocumentLinks(node: RichTextNode): string[] {
  const links = (node.marks || [])
    .filter((mark) => mark.type === 'link' && typeof mark.attrs?.href === 'string')
    .map((mark) => String(mark.attrs?.href))
  return [...links, ...(node.content || []).flatMap(getDocumentLinks)]
}

function getDocumentImages(node: RichTextNode): { alt: string; src: string }[] {
  const image = node.type === 'image'
    ? [{ alt: String(node.attrs?.alt || ''), src: String(node.attrs?.src || '') }]
    : []
  return [...image, ...(node.content || []).flatMap(getDocumentImages)]
}

function isHttpUrl(value: string) {
  try {
    const url = new URL(value)
    return url.protocol === 'https:' || url.protocol === 'http:'
  } catch {
    return false
  }
}

function normalizeEditorHref(raw: string): string | null {
  const trimmed = raw.trim()
  if (!trimmed) return null
  if ((trimmed.startsWith('/') && !trimmed.startsWith('//')) || trimmed.startsWith('#')) {
    return trimmed
  }
  const candidate = /^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(trimmed)
    ? trimmed
    : /^[^/\s]+\.[^/\s]+/.test(trimmed)
      ? `https://${trimmed}`
      : trimmed
  try {
    const url = new URL(candidate)
    return ['http:', 'https:', 'mailto:'].includes(url.protocol) ? url.href : null
  } catch {
    return null
  }
}

async function parseJsonResponse<T extends Record<string, unknown>>(
  response: Response,
  fallbackError: string
): Promise<T> {
  const contentType = response.headers.get('content-type') || ''
  if (!contentType.toLowerCase().includes('application/json')) {
    if (response.redirected || response.status === 401 || response.status === 403) {
      throw new Error('Your admin session may have expired. Reload the page to sign in again.')
    }
    throw new Error(`${fallbackError} (HTTP ${response.status}).`)
  }
  return (await response.json()) as T
}

function buildDraftSnapshot(
  currentForm: CmsArticleInput,
  currentTagsText: string,
  currentBody: RichTextNode
): string {
  return JSON.stringify({
    ...currentForm,
    body: currentBody,
    tags: currentTagsText.split(',').map((tag) => tag.trim()).filter(Boolean),
  })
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
  const [mobilePreview, setMobilePreview] = useState(false)
  const [focusMode, setFocusMode] = useState(false)
  const [seoDrawerOpen, setSeoDrawerOpen] = useState(false)
  const [uploadingImage, setUploadingImage] = useState(false)
  const [revisionHistory, setRevisionHistory] = useState<{ id: string; createdAt: string }[]>([])
  const [checkingLinks, setCheckingLinks] = useState(false)
  const [checklistErrors, setChecklistErrors] = useState<string[]>([])
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [bodyText, setBodyText] = useState('')
  const editorImageInputRef = useRef<HTMLInputElement>(null)
  const featuredImageInputRef = useRef<HTMLInputElement>(null)
  const pendingBodyRef = useRef<RichTextNode | null>(null)
  const autoSaveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const autoSavingRef = useRef(false)
  const inFlightSaveRef = useRef<Promise<string> | null>(null)
  const lastSavedSnapshotRef = useRef<string>(buildDraftSnapshot(emptyArticle(), '', emptyDocument))
  const articleIdRef = useRef<string | null>(null)
  const hasRecoveredRef = useRef(false)

  useEffect(() => {
    articleIdRef.current = articleId
  }, [articleId])

  async function uploadImageFile(file: File, alt: string) {
    if (!file.type.startsWith('image/') || file.size > 20 * 1024 * 1024) {
      throw new Error('Choose an image smaller than 20 MB.')
    }

    setUploadingImage(true)
    try {
      const bitmap = await createImageBitmap(file)
      const scale = Math.min(1, 1200 / bitmap.width)
      const width = Math.max(1, Math.round(bitmap.width * scale))
      const height = Math.max(1, Math.round(bitmap.height * scale))
      const canvas = document.createElement('canvas')
      canvas.width = width
      canvas.height = height
      const context = canvas.getContext('2d')
      if (!context) throw new Error('Your browser could not process this image.')
      context.drawImage(bitmap, 0, 0, width, height)
      bitmap.close()

      const webp = await new Promise<Blob>((resolve, reject) => {
        canvas.toBlob((blob) => {
          if (blob) resolve(blob)
          else reject(new Error('Your browser could not convert this image to WebP.'))
        }, 'image/webp', 0.82)
      })
      if (webp.size > 2 * 1024 * 1024) {
        throw new Error('The optimized WebP image is larger than 2 MB. Choose a smaller image.')
      }

      const payload = new FormData()
      payload.append('file', webp, 'article-image.webp')
      payload.append('alt', alt.trim())
      const response = await fetch('/api/admin/upload', { method: 'POST', body: payload })
      const result = await parseJsonResponse<Record<string, unknown>>(response, 'Unable to upload the image')
      if (!response.ok) {
        const detail = typeof result.error === 'string'
          ? result.error
          : 'Unable to upload the image.'
        throw new Error(detail)
      }
      if (typeof result.url !== 'string') {
        throw new Error('Image upload returned an invalid response.')
      }
      return { url: result.url, width, height }
    } finally {
      setUploadingImage(false)
    }
  }

  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit.configure({ heading: { levels: [2, 3, 4, 5, 6] }, link: false }),
      Image.extend({
        addAttributes() {
          return {
            ...this.parent?.(),
            width: {
              default: null,
              parseHTML: (element) => Number(element.getAttribute('width')) || null,
              renderHTML: (attributes) => attributes.width ? { width: attributes.width } : {},
            },
            height: {
              default: null,
              parseHTML: (element) => Number(element.getAttribute('height')) || null,
              renderHTML: (attributes) => attributes.height ? { height: attributes.height } : {},
            },
          }
        },
      }).configure({ allowBase64: false }),
      Link.configure({ openOnClick: false, autolink: false }),
      Table.configure({ resizable: true }),
      TableRow,
      TableHeader,
      TableCell,
      Placeholder.configure({ placeholder: 'Start writing your article. Use headings to organize it.' }),
    ],
    content: emptyDocument,
    editorProps: {
      attributes: {
        class: 'min-h-[70vh] px-5 py-6 text-base leading-8 text-[var(--article-text)] outline-none',
      },
      handlePaste: (view, event) => {
        const files = Array.from(event.clipboardData?.items || [])
          .map((item) => item.getAsFile())
          .filter((file): file is File => Boolean(file && file.type.startsWith('image/')))
        if (files.length > 0) {
          event.preventDefault()
          const position = view.state.selection.from
          const alt = window.prompt('Describe the pasted image for accessibility', '')
          if (!alt?.trim()) {
            setError('Add alt text before inserting an image.')
            return true
          }
          void uploadImageFile(files[0], alt).then((image) => {
            const node = view.state.schema.nodes.image.create({
              src: image.url,
              width: image.width,
              height: image.height,
              alt: alt.trim(),
            })
            view.dispatch(view.state.tr.insert(Math.min(position, view.state.doc.content.size), node))
          }).catch((uploadError: unknown) => {
            setError(uploadError instanceof Error ? uploadError.message : 'Unable to upload the pasted image.')
          })
          return true
        }

        const pastedHtml = event.clipboardData?.getData('text/html') || ''
        if (pastedHtml && /<table[\s>]/i.test(pastedHtml)) {
          const htmlDocument = new window.DOMParser().parseFromString(pastedHtml, 'text/html')
          if (htmlDocument.body.querySelector('table')) {
            const slice = ProseMirrorDOMParser.fromSchema(view.state.schema).parseSlice(htmlDocument.body)
            if (slice.content.size > 0) {
              event.preventDefault()
              view.dispatch(view.state.tr.replaceSelection(slice).scrollIntoView())
              return true
            }
          }
        }

        const pastedUrl = event.clipboardData?.getData('text/plain').trim() || ''
        const selection = view.state.selection
        if (!selection.empty && isHttpUrl(pastedUrl)) {
          event.preventDefault()
          const linkMark = view.state.schema.marks.link
          if (linkMark) view.dispatch(view.state.tr.addMark(selection.from, selection.to, linkMark.create({ href: pastedUrl })))
          return true
        }
        return false
      },
      handleDrop: (view, event) => {
        const files = Array.from(event.dataTransfer?.files || [])
          .filter((file) => file.type.startsWith('image/'))
        if (files.length === 0) return false

        event.preventDefault()
        const position = view.posAtCoords({ left: event.clientX, top: event.clientY })?.pos ?? view.state.selection.from
        const alt = window.prompt('Describe the dropped image for accessibility', '')
        if (!alt?.trim()) {
          setError('Add alt text before inserting an image.')
          return true
        }
        void uploadImageFile(files[0], alt).then((image) => {
          const node = view.state.schema.nodes.image.create({
            src: image.url,
            width: image.width,
            height: image.height,
            alt: alt.trim(),
          })
          view.dispatch(view.state.tr.insert(Math.min(position, view.state.doc.content.size), node))
        }).catch((uploadError: unknown) => {
          setError(uploadError instanceof Error ? uploadError.message : 'Unable to upload the dropped image.')
        })
        return true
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
    const result = await parseJsonResponse<{ error?: string; articles?: CmsArticleRecord[] }>(
      response,
      'Unable to load articles'
    )
    if (!response.ok) throw new Error(result.error || 'Unable to load articles.')
    setArticles((result.articles || []) as CmsArticleRecord[])
  }, [])

  async function loadRevisionHistory(id: string) {
    const response = await fetch(`/api/admin/articles/${id}/revisions`)
    const result = await parseJsonResponse<{ error?: string; revisions?: unknown }>(
      response,
      'Unable to load revision history'
    )
    if (!response.ok) throw new Error(result.error || 'Unable to load revision history.')
    setRevisionHistory(Array.isArray(result.revisions)
      ? result.revisions.filter((revision: unknown): revision is { id: string; createdAt: string } =>
          typeof revision === 'object' && revision !== null &&
          'id' in revision && typeof revision.id === 'string' &&
          'createdAt' in revision && typeof revision.createdAt === 'string'
        )
      : [])
  }

  useEffect(() => {
    let active = true
    fetch('/api/admin/articles')
      .then(async (response) => {
        const result = await parseJsonResponse<{ error?: string; articles?: CmsArticleRecord[] }>(
          response,
          'Unable to load articles'
        )
        if (!response.ok) throw new Error(result.error || 'Unable to load articles.')
        return (result.articles || []) as CmsArticleRecord[]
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
    function handleEditorShortcut(event: KeyboardEvent) {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k' && editor?.isFocused) {
        event.preventDefault()
        const rawHref = window.prompt('Enter the link URL')
        if (!rawHref) return
        const href = normalizeEditorHref(rawHref)
        if (!href) {
          setError('Use a valid http://, https://, mailto:, /, or # link URL.')
          return
        }
        editor.chain().focus().extendMarkRange('link').setLink({ href }).run()
      }
    }
    window.addEventListener('keydown', handleEditorShortcut)
    return () => window.removeEventListener('keydown', handleEditorShortcut)
  }, [editor])

  useEffect(() => {
    if (!editor || !pendingBodyRef.current) return
    editor.commands.setContent(pendingBodyRef.current)
    pendingBodyRef.current = null
  }, [editor])

  const setEditorDocument = useCallback((document: RichTextNode) => {
    setBodyText(getDocumentText(document))
    if (editor) editor.commands.setContent(document)
    else pendingBodyRef.current = document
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
        articleIdRef.current = recovered.articleId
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
  }, [editor, setEditorDocument])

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

  const saveDraft = useCallback(async (allowIncomplete = false, refreshList = true): Promise<string> => {
    if (!editor) throw new Error('The writing editor is still loading.')

    if (inFlightSaveRef.current) {
      await inFlightSaveRef.current.catch(() => undefined)
    }

    const runSave = async (): Promise<string> => {
      const currentBody = editor.getJSON() as RichTextNode
      const currentTags = tagsText.split(',').map((tag) => tag.trim()).filter(Boolean)
      const activeId = articleIdRef.current
      const payload = {
        ...form,
        slug: form.slug || slugify(form.title) || `draft-${Date.now()}`,
        body: currentBody,
        tags: currentTags,
      }
      const response = await fetch(
        activeId ? `/api/admin/articles/${activeId}` : '/api/admin/articles',
        {
          method: activeId ? 'PUT' : 'POST',
          headers: {
            'Content-Type': 'application/json',
            ...(allowIncomplete ? { 'X-Article-Draft': 'true' } : {}),
          },
          body: JSON.stringify(payload),
        }
      )
      const result = await parseJsonResponse<{ error?: string; details?: unknown; id?: string }>(
        response,
        'Unable to save the article'
      )
      if (!response.ok) {
        const details = Array.isArray(result.details) ? ` ${result.details.join(' ')}` : ''
        throw new Error(`${result.error || 'Unable to save the article.'}${details}`)
      }

      const savedId = activeId || (typeof result.id === 'string' ? result.id : '')
      if (!savedId) throw new Error('The server did not return an article ID.')

      articleIdRef.current = savedId
      lastSavedSnapshotRef.current = buildDraftSnapshot(form, tagsText, currentBody)
      if (savedId !== articleId) setArticleId(savedId)
      if (!allowIncomplete) {
        setForm((current) => ({ ...current, slug: payload.slug, body: currentBody, tags: currentTags }))
      }
      if (refreshList) await loadArticles()
      return savedId
    }

    const promise = runSave()
    inFlightSaveRef.current = promise
    try {
      return await promise
    } finally {
      if (inFlightSaveRef.current === promise) {
        inFlightSaveRef.current = null
      }
    }
  }, [articleId, editor, form, loadArticles, tagsText])

  useEffect(() => {
    if (status === 'published' || !editor || autoSavingRef.current) return
    const hasContent = Boolean(form.title || form.slug || bodyText.trim() || tagsText)
    if (!hasContent) return

    const currentSnapshot = buildDraftSnapshot(form, tagsText, form.body)
    if (currentSnapshot === lastSavedSnapshotRef.current) return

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
  }, [form, tagsText, bodyText, status, articleId, editor, saveDraft])

  function updateField<K extends keyof CmsArticleInput>(key: K, value: CmsArticleInput[K]) {
    setForm((current) => ({ ...current, [key]: value }))
  }

  function startNewArticle() {
    localStorage.removeItem(localDraftKey)
    const fresh = emptyArticle()
    articleIdRef.current = null
    lastSavedSnapshotRef.current = buildDraftSnapshot(fresh, '', emptyDocument)
    setArticleId(null)
    setForm(fresh)
    setTagsText('')
    setStatus('draft')
    setScheduledAt(null)
    setScheduleTime('')
    setBodyText('')
    setMessage('')
    setError('')
    setPreview(false)
    setMobilePreview(false)
    setRevisionHistory([])
    setSeoDrawerOpen(false)
    setEditorDocument(emptyDocument)
  }

  async function openArticle(id: string) {
    localStorage.removeItem(localDraftKey)
    setBusy(true)
    setError('')
    setMessage('')
    try {
      const response = await fetch(`/api/admin/articles/${id}`)
      const result = await parseJsonResponse<{ error?: string; article?: CmsArticleRecord }>(
        response,
        'Unable to open the article'
      )
      if (!response.ok || !result.article) throw new Error(result.error || 'Unable to open the article.')
      const article = result.article
      const loadedForm: CmsArticleInput = {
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
        authorCredentials: article.authorCredentials || '',
        reviewer: article.reviewer || '',
        reviewerCredentials: article.reviewerCredentials || '',
        lastUpdatedDate: article.lastUpdatedDate || '',
        sources: article.sources || [],
        affiliateDisclosure: article.affiliateDisclosure || false,
        faqs: article.faqs || [],
        canonicalUrl: article.canonicalUrl || '',
        noindex: article.noindex || false,
        thumbnailWidth: article.thumbnailWidth || null,
        thumbnailHeight: article.thumbnailHeight || null,
      }
      const loadedTagsText = article.tags.join(', ')
      articleIdRef.current = article.id
      lastSavedSnapshotRef.current = buildDraftSnapshot(loadedForm, loadedTagsText, article.body)
      setRevisionHistory([])
      setArticleId(article.id)
      setStatus(article.status)
      setScheduledAt(article.scheduledAt)
      setScheduleTime(toScheduleInput(article.scheduledAt))
      setForm(loadedForm)
      setTagsText(loadedTagsText)
      setEditorDocument(article.body)
      setPreview(false)
      setMobilePreview(false)
      await loadRevisionHistory(article.id)
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : 'Unable to open the article.')
    } finally {
      setBusy(false)
    }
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
      const checklist = await checkPublishChecklist()
      if (checklist.length > 0) throw new Error(`Complete the publish checklist: ${checklist.join(' ')}`)
      const id = await saveDraft()
      const response = await fetch(`/api/admin/publish/${id}`, { method: 'POST' })
      const result = await parseJsonResponse<{ error?: string; details?: unknown }>(
        response,
        'Unable to publish the article'
      )
      if (!response.ok) {
        const details = Array.isArray(result.details) ? ` ${result.details.join(' ')}` : ''
        throw new Error(`${result.error || 'Unable to publish the article.'}${details}`)
      }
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
      const result = await parseJsonResponse<{ error?: string; details?: unknown; scheduledAt?: unknown }>(
        response,
        'Unable to schedule the article'
      )
      if (!response.ok) {
        const details = Array.isArray(result.details) ? ` ${result.details.join(' ')}` : ''
        throw new Error(`${result.error || 'Unable to schedule the article.'}${details}`)
      }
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
      const result = await parseJsonResponse<{ error?: string }>(
        response,
        'Unable to cancel the schedule'
      )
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
      const result = await parseJsonResponse<{ error?: string }>(
        response,
        'Unable to delete the draft'
      )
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
    const rawHref = window.prompt('Enter the link URL')
    if (!rawHref) return
    const href = normalizeEditorHref(rawHref)
    if (!href) {
      setError('Use a valid http://, https://, mailto:, /, or # link URL.')
      return
    }
    editor.chain().focus().extendMarkRange('link').setLink({ href }).run()
  }

  function addImage() {
    editorImageInputRef.current?.click()
  }

  async function handleEditorImageUpload(file?: File) {
    if (!editor || !file) return
    const alt = window.prompt('Describe the image for accessibility and search', '')
    if (!alt?.trim()) {
      setError('Add alt text before inserting an image.')
      return
    }
    try {
      const image = await uploadImageFile(file, alt)
      editor.chain().focus().setImage({
        src: image.url,
        width: image.width,
        height: image.height,
        alt: alt.trim(),
      }).run()
      setError('')
    } catch (uploadError) {
      setError(uploadError instanceof Error ? uploadError.message : 'Unable to upload the image.')
    }
  }

  async function handleFeaturedImageUpload(file?: File) {
    if (!file) return
    const alt = window.prompt('Describe the featured image for accessibility and search', '')
    if (!alt?.trim()) {
      setError('Add alt text before uploading a featured image.')
      return
    }
    try {
      const image = await uploadImageFile(file, alt)
      setForm((current) => ({
        ...current,
        thumbnailUrl: image.url,
        thumbnailAlt: alt.trim(),
        thumbnailWidth: image.width,
        thumbnailHeight: image.height,
      }))
      setError('')
    } catch (uploadError) {
      setError(uploadError instanceof Error ? uploadError.message : 'Unable to upload the featured image.')
    }
  }

  function insertTable() {
    editor?.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run()
  }

  async function restoreRevision(revisionId: string) {
    if (!articleId || !window.confirm('Restore this revision? The current version will be saved as a new revision.')) return
    setBusy(true)
    setError('')
    setMessage('')
    try {
      const response = await fetch(`/api/admin/articles/${articleId}/revisions/${revisionId}`, { method: 'POST' })
      const result = await parseJsonResponse<{ error?: string; details?: unknown; rebuildStarted?: boolean }>(
        response,
        'Unable to restore the revision'
      )
      if (!response.ok) {
        const details = Array.isArray(result.details) ? ` ${result.details.join(' ')}` : ''
        throw new Error(`${result.error || 'Unable to restore the revision.'}${details}`)
      }
      await openArticle(articleId)
      setMessage(
        result.rebuildStarted
          ? 'Revision restored and site rebuild started. The previous version is available in history.'
          : 'Revision restored. The previous version is available in history.'
      )
    } catch (restoreError) {
      setError(restoreError instanceof Error ? restoreError.message : 'Unable to restore the revision.')
    } finally {
      setBusy(false)
    }
  }

  async function checkPublishChecklist() {
    const problems: string[] = []
    const title = form.title.trim()
    if (title.length < 20 || title.length > 120) problems.push('Title must be 20–120 characters.')
    if (!form.author.trim() || !form.authorCredentials.trim()) problems.push('Author name and credentials are required.')
    if (form.thumbnailUrl && !form.thumbnailAlt.trim()) problems.push('Featured image alt text is required.')
    if (form.thumbnailUrl && !form.thumbnailUrl.startsWith('/api/media/')) problems.push('Upload the featured image to HelloMacha hosting.')
    for (const image of getDocumentImages(editor?.getJSON() as RichTextNode || form.body)) {
      if (!image.alt.trim()) problems.push('Every article image needs alt text.')
      if (!image.src.startsWith('/api/media/')) problems.push('Upload every article image to HelloMacha hosting.')
    }
    const slug = form.slug || slugify(form.title)
    if (articles.some((article) => article.slug === slug && article.id !== articleId)) {
      problems.push('This URL already exists. Choose a unique page URL.')
    }

    setCheckingLinks(true)
    try {
      const links = [...new Set(getDocumentLinks(editor?.getJSON() as RichTextNode || form.body))]
      for (const link of links) {
        let url: URL
        try {
          url = new URL(link, window.location.origin)
        } catch {
          problems.push(`Invalid link: ${link}`)
          continue
        }
        if (url.origin !== window.location.origin) continue
        try {
          const response = await fetch(url.href, { method: 'HEAD', redirect: 'follow' })
          if (!response.ok) problems.push(`Broken internal link: ${link}`)
        } catch {
          problems.push(`Could not verify internal link: ${link}`)
        }
      }
    } finally {
      setCheckingLinks(false)
    }
    setChecklistErrors(problems)
    return problems
  }

  return (
    <div className={`mx-auto px-4 py-6 sm:px-6 lg:px-8 ${focusMode ? 'max-w-[1600px]' : 'max-w-[1600px]'}`}>
      {!focusMode && <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-bold uppercase tracking-widest text-[var(--brand-red)]">HelloMacha</p>
          <h1 className="mt-2 text-3xl font-bold text-[var(--ink)]">Article Studio</h1>
          <p className="mt-2 max-w-2xl text-[var(--muted)]">Write, optimize, preview, and publish guides without editing MDX.</p>
        </div>
        <button type="button" onClick={startNewArticle} className="rounded-lg bg-[var(--brand-red)] px-5 py-3 font-semibold text-white">
          New article
        </button>
      </header>}

      <div className={`grid gap-6 ${focusMode ? 'grid-cols-1' : 'lg:grid-cols-[250px_minmax(0,1fr)]'}`}>
        {!focusMode && <aside className="rounded-xl border border-[var(--line)] bg-[var(--surface)] p-4">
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
        </aside>}

        <section className={`min-w-0 rounded-xl border border-[var(--line)] bg-[var(--surface)] ${focusMode ? 'border-0 p-0' : 'p-4 sm:p-6'}`}>
          <div className={`${focusMode ? 'sticky top-0 z-30 mb-3 bg-[var(--surface)] py-2' : 'mb-5 border-b border-[var(--line)] pb-4'} flex flex-wrap items-center justify-between gap-3`}>
            <div className="text-sm text-[var(--muted)]">
              {focusMode ? 'Focus mode' : articleId ? `Status: ${scheduledAt ? 'scheduled' : status}` : 'Unsaved article'}
              {scheduledAt && <span className="ml-2">· {toScheduleLabel(scheduledAt)} IST</span>}
              {!focusMode && articleId && status === 'published' && form.slug && (
                <a className="ml-3 text-[var(--brand-red)] underline" href={`/${form.slug}`} target="_blank" rel="noreferrer">View page</a>
              )}
            </div>
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={() => setFocusMode((value) => !value)} className="rounded-md border border-[var(--line)] px-3 py-2 text-sm font-semibold">
                {focusMode ? 'Exit focus' : 'Focus mode'}
              </button>
              {!focusMode && <button type="button" onClick={() => setMobilePreview((value) => !value)} className="rounded-md border border-[var(--line)] px-3 py-2 text-sm font-semibold">
                {mobilePreview ? 'Desktop width' : 'Phone preview'}
              </button>}
              {!focusMode && <button type="button" onClick={() => setSeoDrawerOpen(true)} className="rounded-md border border-[var(--line)] px-3 py-2 text-sm font-semibold">
                Article settings
              </button>}
              {!focusMode && <button type="button" onClick={() => setPreview((value) => !value)} className="rounded-md border border-[var(--line)] px-3 py-2 text-sm font-semibold">
                {preview ? 'Edit' : 'Preview'}
              </button>}
              {!focusMode && articleId && status === 'draft' && (
                <button type="button" onClick={handleDelete} disabled={busy} className="rounded-md border border-red-300 px-3 py-2 text-sm font-semibold text-red-700 disabled:opacity-50">
                  Delete draft
                </button>
              )}
              {!focusMode && status === 'draft' && (
                <button type="button" onClick={handleSave} disabled={busy} className="rounded-md border border-[var(--line)] px-4 py-2 text-sm font-semibold disabled:opacity-50">
                  {busy ? 'Saving...' : 'Save draft'}
                </button>
              )}
              {!focusMode && status === 'draft' && scheduledAt && (
                <button type="button" onClick={handleCancelSchedule} disabled={busy} className="rounded-md border border-[var(--line)] px-4 py-2 text-sm font-semibold disabled:opacity-50">
                  Cancel schedule
                </button>
              )}
              {!focusMode && status === 'draft' && (
                <button type="button" onClick={handleSchedule} disabled={busy} className="rounded-md border border-[var(--brand-red)] px-4 py-2 text-sm font-semibold text-[var(--brand-red)] disabled:opacity-50">
                  {busy ? 'Working...' : scheduledAt ? 'Update schedule' : 'Schedule publish'}
                </button>
              )}
              {!focusMode && <button type="button" onClick={handlePublish} disabled={busy || checkingLinks} className="rounded-md bg-[var(--brand-red)] px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">
                {busy ? 'Working...' : status === 'published' ? 'Save & rebuild' : 'Publish'}
              </button>}
            </div>
          </div>

          {!focusMode && message && <p role="status" className="mb-4 rounded-lg bg-green-50 p-3 text-sm text-green-800">{message}</p>}
          {!focusMode && error && <p role="alert" className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-800">{error}</p>}

          <div className="grid gap-5">
            <div className={`min-w-0 space-y-4 ${mobilePreview ? 'mx-auto w-full max-w-[390px]' : 'w-full'}`}>
              {!focusMode && <label className="block">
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
              </label>}

              {!focusMode && <label className="block">
                <span className="mb-1 block text-sm font-semibold">Page URL</span>
                <div className="flex items-center rounded-lg border border-[var(--line)] bg-[var(--surface)]">
                  <span className="pl-3 text-sm text-[var(--muted)]">hellomacha.com/</span>
                  <input value={form.slug} onChange={(event) => updateField('slug', slugify(event.target.value))} className="min-w-0 flex-1 rounded-r-lg bg-transparent px-2 py-2 text-[var(--ink)]" />
                </div>
              </label>}

              <input
                ref={editorImageInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(event) => {
                  void handleEditorImageUpload(event.target.files?.[0])
                  event.target.value = ''
                }}
              />
              <input
                ref={featuredImageInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(event) => {
                  void handleFeaturedImageUpload(event.target.files?.[0])
                  event.target.value = ''
                }}
              />
              <div className="rounded-lg border border-[var(--line)] bg-[var(--surface)]">
                {!preview && (
                  <div className="sticky top-0 z-20 flex flex-wrap gap-1 border-b border-[var(--line)] bg-[var(--surface)] p-2">
                    <button type="button" onClick={() => editor?.chain().focus().toggleBold().run()} className="rounded px-2 py-1 text-sm font-bold hover:bg-gray-100">B</button>
                    <button type="button" onClick={() => editor?.chain().focus().toggleItalic().run()} className="rounded px-2 py-1 text-sm italic hover:bg-gray-100">I</button>
                    <button type="button" onClick={() => editor?.chain().focus().toggleHeading({ level: 2 }).run()} className="rounded px-2 py-1 text-sm hover:bg-gray-100">H2</button>
                    <button type="button" onClick={() => editor?.chain().focus().toggleHeading({ level: 3 }).run()} className="rounded px-2 py-1 text-sm hover:bg-gray-100">H3</button>
                    <button type="button" onClick={() => editor?.chain().focus().toggleBulletList().run()} className="rounded px-2 py-1 text-sm hover:bg-gray-100">Bullets</button>
                    <button type="button" onClick={() => editor?.chain().focus().toggleOrderedList().run()} className="rounded px-2 py-1 text-sm hover:bg-gray-100">Numbered</button>
                    <button type="button" onClick={addLink} className="rounded px-2 py-1 text-sm hover:bg-gray-100">Link</button>
                    <button type="button" onClick={addImage} className="rounded px-2 py-1 text-sm hover:bg-gray-100">Image</button>
                    <button type="button" onClick={insertTable} className="rounded px-2 py-1 text-sm hover:bg-gray-100">Insert table</button>
                    <button type="button" onClick={() => editor?.chain().focus().addRowAfter().run()} className="rounded px-2 py-1 text-sm hover:bg-gray-100">+ Row</button>
                    <button type="button" onClick={() => editor?.chain().focus().deleteRow().run()} className="rounded px-2 py-1 text-sm hover:bg-gray-100">− Row</button>
                    <button type="button" onClick={() => editor?.chain().focus().addColumnAfter().run()} className="rounded px-2 py-1 text-sm hover:bg-gray-100">+ Column</button>
                    <button type="button" onClick={() => editor?.chain().focus().deleteColumn().run()} className="rounded px-2 py-1 text-sm hover:bg-gray-100">− Column</button>
                    <button type="button" onClick={() => editor?.chain().focus().undo().run()} className="rounded px-2 py-1 text-sm hover:bg-gray-100">Undo</button>
                    <button type="button" onClick={() => editor?.chain().focus().redo().run()} className="rounded px-2 py-1 text-sm hover:bg-gray-100">Redo</button>
                  </div>
                )}
                {preview && <h2 className="px-5 pt-5 text-2xl font-bold text-[var(--ink)]">{form.title || 'Article preview'}</h2>}
                {editor && !preview && (
                  <BubbleMenu editor={editor}>
                    <div className="flex gap-1 rounded-lg border border-[var(--line)] bg-[var(--surface)] p-1 shadow-lg">
                      <button type="button" onClick={addLink} className="rounded px-2 py-1 text-sm hover:bg-gray-100">Link</button>
                      <button type="button" onClick={() => editor.chain().focus().toggleBold().run()} className="rounded px-2 py-1 text-sm font-bold hover:bg-gray-100">Bold</button>
                      <button type="button" onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()} className="rounded px-2 py-1 text-sm hover:bg-gray-100">Heading</button>
                    </div>
                  </BubbleMenu>
                )}
                <EditorContent editor={editor} />
                {!focusMode && <div className="border-t border-[var(--line)] px-4 py-2 text-right text-xs text-[var(--muted)]">{wordCount} words · aim for at least 500 before publishing</div>}
              </div>
            </div>

            {!focusMode && seoDrawerOpen && <>
              <button type="button" aria-label="Close article settings" onClick={() => setSeoDrawerOpen(false)} className="fixed inset-0 z-30 cursor-default bg-black/30" />
              <aside className="fixed inset-y-0 right-0 z-40 w-[min(92vw,440px)] space-y-4 overflow-y-auto border-l border-[var(--line)] bg-[var(--surface)] p-5 shadow-2xl">
              <div className="mb-4 flex items-center justify-between border-b border-[var(--line)] pb-3">
                <h2 className="text-lg font-bold">Article settings</h2>
                <button type="button" onClick={() => setSeoDrawerOpen(false)} className="rounded border border-[var(--line)] px-3 py-1 text-sm">Close</button>
              </div>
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
                <button type="button" onClick={() => featuredImageInputRef.current?.click()} disabled={uploadingImage} className="mb-3 rounded border border-[var(--line)] px-3 py-2 text-sm font-semibold disabled:opacity-50">
                  {uploadingImage ? 'Optimizing and uploading...' : 'Upload featured image'}
                </button>
                <input value={form.thumbnailUrl} onChange={(event) => updateField('thumbnailUrl', event.target.value)} placeholder="https://" className="w-full rounded border border-[var(--line)] bg-[var(--page)] px-3 py-2 text-[var(--ink)]" />
                <span className="mb-2 mt-3 block text-sm font-semibold">Image description (alt text)</span>
                <input value={form.thumbnailAlt} onChange={(event) => updateField('thumbnailAlt', event.target.value)} className="w-full rounded border border-[var(--line)] bg-[var(--page)] px-3 py-2 text-[var(--ink)]" />
                <span className="mb-2 mt-3 block text-sm font-semibold">Image credit (optional)</span>
                <input value={form.thumbnailCredit} onChange={(event) => updateField('thumbnailCredit', event.target.value)} maxLength={200} placeholder="Photographer or source, if known" className="w-full rounded border border-[var(--line)] bg-[var(--page)] px-3 py-2 text-[var(--ink)]" />
                {form.thumbnailUrl && <p className="mt-2 text-xs text-[var(--muted)]">{form.thumbnailWidth} × {form.thumbnailHeight}px</p>}
              </label>

              <div className="space-y-3 rounded-lg border border-[var(--line)] bg-[var(--surface)] p-4">
                <h3 className="font-bold">Byline & review</h3>
                <label className="block text-sm font-semibold">Author name<input value={form.author} onChange={(event) => updateField('author', event.target.value)} className="mt-1 w-full rounded border border-[var(--line)] bg-[var(--page)] px-3 py-2 font-normal text-[var(--ink)]" /></label>
                <label className="block text-sm font-semibold">Author credentials / experience<input value={form.authorCredentials} onChange={(event) => updateField('authorCredentials', event.target.value)} className="mt-1 w-full rounded border border-[var(--line)] bg-[var(--page)] px-3 py-2 font-normal text-[var(--ink)]" /></label>
                <label className="block text-sm font-semibold">Reviewer name (optional)<input value={form.reviewer} onChange={(event) => updateField('reviewer', event.target.value)} className="mt-1 w-full rounded border border-[var(--line)] bg-[var(--page)] px-3 py-2 font-normal text-[var(--ink)]" /></label>
                <label className="block text-sm font-semibold">Reviewer credentials<input value={form.reviewerCredentials} onChange={(event) => updateField('reviewerCredentials', event.target.value)} className="mt-1 w-full rounded border border-[var(--line)] bg-[var(--page)] px-3 py-2 font-normal text-[var(--ink)]" /></label>
                <label className="block text-sm font-semibold">Last updated date<input type="date" value={form.lastUpdatedDate} onChange={(event) => updateField('lastUpdatedDate', event.target.value)} className="mt-1 w-full rounded border border-[var(--line)] bg-[var(--page)] px-3 py-2 font-normal text-[var(--ink)]" /></label>
              </div>

              <label className="flex items-center gap-2 rounded-lg border border-[var(--line)] bg-[var(--surface)] p-4 text-sm font-semibold">
                <input type="checkbox" checked={form.affiliateDisclosure} onChange={(event) => updateField('affiliateDisclosure', event.target.checked)} />
                Add affiliate disclosure automatically
              </label>

              <div className="space-y-3 rounded-lg border border-[var(--line)] bg-[var(--surface)] p-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-bold">Sources</h3>
                  <button type="button" onClick={() => updateField('sources', [...form.sources, { name: '', url: '' }])} className="rounded border border-[var(--line)] px-2 py-1 text-xs font-semibold">Add source</button>
                </div>
                {form.sources.map((source, index) => (
                  <div key={`source-${index}`} className="space-y-2 rounded border border-[var(--line)] p-2">
                    <input aria-label="Source name" value={source.name} onChange={(event) => updateField('sources', form.sources.map((item, itemIndex) => itemIndex === index ? { ...item, name: event.target.value } : item))} placeholder="Source name" className="w-full rounded border border-[var(--line)] bg-[var(--page)] px-2 py-1 text-sm" />
                    <input aria-label="Source URL" value={source.url} onChange={(event) => updateField('sources', form.sources.map((item, itemIndex) => itemIndex === index ? { ...item, url: event.target.value } : item))} placeholder="https://" className="w-full rounded border border-[var(--line)] bg-[var(--page)] px-2 py-1 text-sm" />
                    <button type="button" onClick={() => updateField('sources', form.sources.filter((_, itemIndex) => itemIndex !== index))} className="text-xs text-red-700">Remove source</button>
                  </div>
                ))}
              </div>

              <div className="space-y-3 rounded-lg border border-[var(--line)] bg-[var(--surface)] p-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-bold">FAQs</h3>
                  <button type="button" onClick={() => updateField('faqs', [...form.faqs, { question: '', answer: '' }])} className="rounded border border-[var(--line)] px-2 py-1 text-xs font-semibold">Add FAQ</button>
                </div>
                {form.faqs.map((faq, index) => (
                  <div key={`faq-${index}`} className="space-y-2 rounded border border-[var(--line)] p-2">
                    <input aria-label="FAQ question" value={faq.question} onChange={(event) => updateField('faqs', form.faqs.map((item, itemIndex) => itemIndex === index ? { ...item, question: event.target.value } : item))} placeholder="Question" className="w-full rounded border border-[var(--line)] bg-[var(--page)] px-2 py-1 text-sm" />
                    <textarea aria-label="FAQ answer" value={faq.answer} onChange={(event) => updateField('faqs', form.faqs.map((item, itemIndex) => itemIndex === index ? { ...item, answer: event.target.value } : item))} placeholder="Answer" rows={3} className="w-full rounded border border-[var(--line)] bg-[var(--page)] px-2 py-1 text-sm" />
                    <button type="button" onClick={() => updateField('faqs', form.faqs.filter((_, itemIndex) => itemIndex !== index))} className="text-xs text-red-700">Remove FAQ</button>
                  </div>
                ))}
              </div>

              <label className="block rounded-lg border border-[var(--line)] bg-[var(--surface)] p-4">
                <span className="mb-2 block font-bold">Canonical URL (optional)</span>
                <input value={form.canonicalUrl} onChange={(event) => updateField('canonicalUrl', event.target.value)} placeholder="https://hellomacha.com/article" className="w-full rounded border border-[var(--line)] bg-[var(--page)] px-3 py-2 text-[var(--ink)]" />
              </label>
              <label className="flex items-center gap-2 rounded-lg border border-[var(--line)] bg-[var(--surface)] p-4 text-sm font-semibold">
                <input type="checkbox" checked={form.noindex} onChange={(event) => updateField('noindex', event.target.checked)} />
                Exclude this article from search indexing
              </label>

              <div className="rounded-lg border border-[var(--line)] bg-[var(--surface)] p-4">
                <h3 className="mb-2 font-bold">Internal link suggestions</h3>
                <p className="mb-2 text-xs text-[var(--muted)]">Select text in the editor, then choose a destination.</p>
                <div className="space-y-1">
                  {articles.filter((article) => article.id !== articleId && article.status === 'published').slice(0, 8).map((article) => (
                    <button key={article.id} type="button" onClick={() => editor?.chain().focus().setLink({ href: `/${article.slug}` }).run()} className="block w-full truncate text-left text-sm text-[var(--brand-red)] underline">{article.title}</button>
                  ))}
                </div>
              </div>

              {articleId && <div className="rounded-lg border border-[var(--line)] bg-[var(--surface)] p-4">
                <h3 className="mb-2 font-bold">Revision history</h3>
                {revisionHistory.length === 0 ? <p className="text-sm text-[var(--muted)]">No saved revisions yet.</p> : (
                  <ul className="space-y-2">
                    {revisionHistory.map((revision) => (
                      <li key={revision.id} className="flex items-center justify-between gap-2 text-sm">
                        <time dateTime={revision.createdAt}>{new Date(revision.createdAt).toLocaleString()}</time>
                        <button type="button" disabled={busy} onClick={() => void restoreRevision(revision.id)} className="rounded border border-[var(--line)] px-2 py-1 text-xs">Restore</button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>}

              <div className="rounded-lg border border-[var(--line)] bg-[var(--surface)] p-4 text-sm leading-6 text-[var(--muted)]">
                <p className="font-bold text-[var(--ink)]">SEO checklist</p>
                <p>{form.seoTitle.length >= 20 && form.seoTitle.length <= 70 ? '✓' : '○'} SEO title is 20–70 characters</p>
                <p>{form.seoDescription.length >= 50 && form.seoDescription.length <= 170 ? '✓' : '○'} Description is 50–170 characters</p>
                <p>{wordCount >= 500 ? '✓' : '○'} Article body has at least 500 words</p>
                <p>{keywordInTitle ? '✓' : '○'} Focus keyword appears in title</p>
              </div>

              <div className="rounded-lg border border-[var(--line)] bg-[var(--surface)] p-4">
                <h3 className="mb-2 font-bold">Publish checklist</h3>
                <ul className="space-y-1 text-sm text-[var(--muted)]">
                  <li>{form.title.trim().length >= 20 && form.title.trim().length <= 120 ? '✓' : '○'} Title is 20–120 characters</li>
                  <li>{form.author.trim() && form.authorCredentials.trim() ? '✓' : '○'} Author and credentials are present</li>
                  <li>{!form.thumbnailUrl || form.thumbnailAlt.trim() ? '✓' : '○'} Featured image has alt text</li>
                  <li>{!articles.some((article) => article.slug === (form.slug || slugify(form.title)) && article.id !== articleId) ? '✓' : '○'} URL is unique</li>
                  {checklistErrors.map((problem) => <li key={problem} className="text-red-700">{problem}</li>)}
                </ul>
                <button type="button" onClick={() => void checkPublishChecklist()} disabled={checkingLinks} className="mt-3 rounded border border-[var(--line)] px-3 py-2 text-xs font-semibold disabled:opacity-50">
                  {checkingLinks ? 'Checking links...' : 'Check before publishing'}
                </button>
              </div>

              </aside>
            </>}
          </div>
        </section>
      </div>
    </div>
  )
}
