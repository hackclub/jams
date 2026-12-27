const { readdirSync } = require('node:fs')
const batchParts = require('./batch-parts.json')

function redirect(source, path) {
  return {
    source,
    destination: `https://workshops.hackclub.com${path}`,
    permanent: true
  }
}

module.exports = {
  skipTrailingSlashRedirect: true,
  async redirects() {
    const routes = [
      redirect('/', '/'),
      redirect('/guides', '/'),
      redirect('/tag/:keyword', '/?q=:keyword')
    ]

    // Both the short links and /jam/<slug>/<language> point to the same guide.
    const moved = {
      'animated-3d-model': '/guides/3d-models-with-zdog/',
      'onboard-grant': '/ysws/onboard/'
    }
    for (const dir of readdirSync('./jams/singles')) {
      const slug = dir.replaceAll(' ', '-')
      const path = moved[slug] ?? `/guides/${slug}/`
      routes.push(redirect(`/:prefix(jam)?/${slug}/:language?`, path))
      if (dir !== slug) {
        routes.push(
          redirect(`/:prefix(jam)?/${encodeURIComponent(dir)}/:language?`, path)
        )
      }
    }

    // Each batch is now one page with a heading for each part.
    for (const [slug, parts] of Object.entries(batchParts)) {
      const source = `/:prefix(batch)?/${slug}`
      const path = `/guides/${slug.toLowerCase()}/`
      routes.push(redirect(source, path))
      parts.forEach((id, i) => {
        routes.push(
          redirect(`${source}/part-${i + 1}/:language?`, `${path}#${id}`)
        )
      })
    }
    return routes
  },
  i18n: {
    locales: ['en-US'],
    defaultLocale: 'en-US'
  },
  images: {
    remotePatterns: [
      { protocol: 'https', hostname: '**.vercel.app' },
      { protocol: 'https', hostname: 'github.com' },
      { protocol: 'https', hostname: 'cdn.hackclub.com' },
      {
        protocol: 'https',
        hostname: 'hc-cdn.hel1.your-objectstorage.com'
      },
      { protocol: 'https', hostname: 'i.ibb.co' },
      { protocol: 'https', hostname: 'camo.githubusercontent.com' }
    ]
  }
}
