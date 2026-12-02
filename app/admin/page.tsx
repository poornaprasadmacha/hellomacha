import type { Metadata } from 'next'
import ArticleAdmin from './ArticleAdmin'

export const metadata: Metadata = {
  title: 'Article Studio | HelloMacha',
  robots: { index: false, follow: false },
}

export default function AdminPage() {
  return <ArticleAdmin />
}
