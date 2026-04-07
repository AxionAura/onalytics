# Onalytics

**Open source, privacy-first web analytics.**

No cookies. No tracking. No BS.

## What is Onalytics?

A lightweight, self-hosted analytics tool that gives you the insights you need without compromising your visitors' privacy. Drop in one `<script>` tag, run the server, done.

- Zero cookies
- No fingerprints
- No PII collection
- No third-party dependencies
- Single SQLite file for storage
- < 1KB tracker script

## Quick Start

```bash
cd onalytics
npm install
npm start
```

Dashboard: http://localhost:4000

## Usage

Add this to your site's HTML:

```html
<script src="http://your-server:4000/onalytics.js" data-site="my-site" defer></script>
```

Replace `your-server` with your Onalytics server URL and `my-site` with any identifier.

### Custom server URL

```html
<script src="/onalytics.js" data-site="my-site" data-host="http://your-server:4000" defer></script>
```

## Dashboard

Visit `http://localhost:4000` to see:

- Page views & unique visitors
- Views over time (24h / 7d / 30d)
- Top pages & referrers
- Device, browser, and OS breakdown

## API

### Collect a pageview

```
POST /collect
{
  "site_id": "my-site",
  "path": "/about",
  "referrer": "https://google.com"
}
```

### Get dashboard data

```
GET /api/dashboard?site_id=my-site&range=7d
```

### List all sites

```
GET /api/sites
```

## Environment Variables

| Variable | Default | Description |
|----------|---------|-------------|
| `PORT`   | `4000`  | Server port |

## Philosophy

Onalytics is built by [AxionAura](https://github.com/AxionAura) — an open source organization that believes in freedom by default.

- **Open by default**
- **No vendor lock-in**
- **Simple over complex**
- **Community-driven**

> Open source by default. Free for everyone.

## License

MIT. Use it, fork it, host it, share it.
