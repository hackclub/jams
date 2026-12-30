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

    // Match the replacements in the Workshops library for retired jams and batches.
    const moved = {
      'animated-3d-model': '/guides/3d-models-with-zdog/',
      'components-in-a-cap': '/?topic=PCB#guides',
      'erc-20-token': '/?topic=Software#guides',
      'onboard-grant': '/ysws/onboard/',
      'web-ai-comic': '/?topic=AI#guides',
      'web-ar': '/guides/3d-website/',
      'wizard-orpheus': '/?topic=Games#guides',
      'artificial-intelligence': '/guides/teachable-machine/',
      'sparkletilt-pcb': '/guides/custom-devboard/',
      'sprig': '/guides/sprig-first-game/',
      'usb-hub': '/guides/macondo-docs-en-usb-hub-index/',
      'webOS': '/?topic=Web#guides'
    }

    // Both the short links and /jam/<slug>/<language> point to the same guide.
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

    // Only batches that kept their lessons have section links.
    for (const slug of readdirSync('./jams/batches')) {
      if (slug.startsWith('.')) continue
      const source = `/:prefix(batch)?/${slug}`
      const path = moved[slug] ?? `/guides/${slug.toLowerCase()}/`
      routes.push(redirect(source, path))
      for (const part of readdirSync(`./jams/batches/${slug}`)) {
        if (!/^part-\d+$/.test(part)) continue
        const id = batchParts[slug]?.[part]
        const target = id ? `${path}#${id}` : path
        routes.push(redirect(`${source}/${part}/:language?`, target))
      }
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
