import { Helmet } from 'react-helmet-async'
import { DESKTOP_REPO, DESKTOP_LICENSE } from '../../config/desktop.js'

const SITE_URL = 'https://doxmind.com'
const DOWNLOAD_URL = `${SITE_URL}/download`
const IMAGE_URL = `${SITE_URL}/og-image.png`
const APP_ICON_URL = `${SITE_URL}/doxmind-app-icon.png`

const title = 'doXmind — Fully Local Markdown Knowledge Workspace'
const description =
  'doXmind is an open-source Markdown app for Mac, licensed under Apache-2.0. Write and link local files without an account, cloud sync, telemetry, or AI runtime.'

const structuredData = (version) => [
  {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: 'doXmind',
    url: SITE_URL,
    logo: APP_ICON_URL,
    sameAs: ['https://github.com/doXmind'],
  },
  {
    '@context': 'https://schema.org',
    '@type': 'SoftwareApplication',
    name: 'doXmind',
    applicationCategory: 'ProductivityApplication',
    operatingSystem: 'macOS',
    softwareVersion: version,
    license: DESKTOP_LICENSE,
    sameAs: [DESKTOP_REPO],
    description,
    downloadUrl: DOWNLOAD_URL,
    featureList: [
      'Rich Markdown Pages backed by portable files',
      'Real local folders and filesystem ownership',
      'Read-only PDF, spreadsheet, and HTML Attachments',
      'Portable Markdown links',
      'Fully local filesystem storage',
      'Offline desktop operation',
    ],
  },
]

export default function SEO({ path = '/', version }) {
  const canonicalUrl = path === '/download' ? DOWNLOAD_URL : SITE_URL

  return (
    <Helmet>
      <title>{title}</title>
      <meta name="title" content={title} />
      <meta name="description" content={description} />
      <meta name="keywords" content="local knowledge workspace, open-source desktop Markdown editor, portable markdown, local files, offline notes" />
      <link rel="canonical" href={canonicalUrl} />

      <meta property="og:type" content="website" />
      <meta property="og:url" content={canonicalUrl} />
      <meta property="og:title" content={title} />
      <meta property="og:description" content={description} />
      <meta property="og:image" content={IMAGE_URL} />
      <meta property="og:site_name" content="doXmind" />

      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content={title} />
      <meta name="twitter:description" content={description} />
      <meta name="twitter:image" content={IMAGE_URL} />

      {structuredData(version).map((schema) => (
        <script key={schema['@type']} type="application/ld+json">
          {JSON.stringify(schema)}
        </script>
      ))}
    </Helmet>
  )
}
