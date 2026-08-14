# URL Shortener — Node.js + Express + MongoDB

A backend service that shortens URLs and tracks click analytics (timestamp,
referrer, user agent). Supports optional user accounts, custom aliases,
link expiration, and rate limiting.

## Stack

- Node.js + Express
- MongoDB + Mongoose
- JWT auth (bcryptjs for password hashing)
- express-rate-limit for abuse prevention
- nanoid for short code generation

## Setup

1. Install dependencies:
   ```
   npm install
   ```

2. Copy `.env.example` to `.env` and fill in values:
   ```
   cp .env.example .env
   ```
   You need a running MongoDB instance — either locally
   (`mongodb://127.0.0.1:27017/url-shortener`) or a free
   [MongoDB Atlas](https://www.mongodb.com/atlas) cluster.

3. Run it:
   ```
   npm run dev     # with nodemon, auto-restart on changes
   npm start        # plain node
   ```

Server starts on `http://localhost:3000` by default.

## API Reference

### Auth

**Register**
```
POST /api/auth/register
Body: { "email": "you@example.com", "password": "secret123" }
→ { token, user }
```

**Login**
```
POST /api/auth/login
Body: { "email": "you@example.com", "password": "secret123" }
→ { token, user }
```

Use the returned `token` as `Authorization: Bearer <token>` on protected routes.

### Links

**Create a short link** (auth optional — anonymous links allowed)
```
POST /api/links
Body: {
  "originalUrl": "https://example.com/some/long/path",
  "customAlias": "my-link",      // optional
  "expiresInDays": 30             // optional
}
→ { shortUrl, link }
```

**List your links** (auth required)
```
GET /api/links
Header: Authorization: Bearer <token>
→ { links: [...] }
```

**Delete a link** (auth required, must be owner)
```
DELETE /api/links/:id
Header: Authorization: Bearer <token>
```

**Get click analytics for a link** (auth required, must be owner)
```
GET /api/links/:id/stats
Header: Authorization: Bearer <token>
→ { link, totalClicks, clicksByDay, topReferrers, recentClicks }
```

### Redirect (public, the hot path)

```
GET /:shortCode
→ 302 redirect to the original URL, click logged asynchronously
```

### Health check

```
GET /health
→ { status: "ok" }
```

## Design notes

- **Redirect performance**: the redirect handler updates the click counter
  and issues the redirect immediately; detailed click logging (IP,
  referrer, user agent) happens in a fire-and-forget write so it never
  blocks the response.
- **Indexes**: `shortCode` is uniquely indexed for O(log n) lookups;
  `Click` is indexed by `linkId + timestamp` for fast analytics queries.
- **Expiration**: links with `expiresAt` set are auto-removed by a MongoDB
  TTL index — no cron job needed.
- **Anonymous links**: `owner` is nullable, so link creation doesn't
  require an account, but listing/stats/deletion do.
- **Rate limiting**: link creation is capped at 20 requests per 15 minutes
  per IP via `express-rate-limit`.

## Possible extensions

- Redis cache in front of the redirect lookup for very high traffic
- Geo-IP lookup (e.g. `geoip-lite`) to enrich click data with country
- QR code generation for each short link
- Bulk link import/export
- Admin dashboard frontend
