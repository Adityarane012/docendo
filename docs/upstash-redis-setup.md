# Upstash Redis Setup Guide

Redis is used in Docendo as a **short-term working memory cache** for active WebSocket sessions.
Each session's transcript is kept in Redis (last 20 turns) for ultra-fast Groq context assembly,
then flushed to Supabase on disconnect.

> **Free tier:** 10,000 commands/day — more than enough for development and light production traffic.

---

## Step 1 — Create a free account

Go to [https://console.upstash.com](https://console.upstash.com) and sign up.

The fastest option is **"Continue with Google"**.

---

## Step 2 — Create a Redis database

Once logged in:

1. Click **"Create Database"**
2. Fill in the form:

   | Field | Value |
   |---|---|
   | **Name** | `docendo-dev` |
   | **Type** | Regional |
   | **Region** | Pick the closest (e.g. `ap-south-1` for India) |
   | **Eviction** | Disabled (Docendo manages its own key expiry) |

3. Click **"Create"**

---

## Step 3 — Copy your connection URL

After the database is created:

1. Click on your new database to open its dashboard
2. Scroll to the **"Connect"** section
3. Select the **"Redis CLI"** or **".env"** tab
4. Copy the **Connection String** — it looks like:

```
rediss://default:AxxxxxxxxxxxxxxxxxxxxxxxxQ@global-good-pony-30952.upstash.io:6379
```

> ⚠️ Note the double `s` in `rediss://` — that means TLS is enabled. This is correct and required for Upstash.

---

## Step 4 — Add to your `.env` file

Open `.env` in the project root and update the `REDIS_URL` line:

```env
# Redis Configuration
# For local dev: redis://localhost:6379
# For Upstash (prod): rediss://default:<password>@<endpoint>.upstash.io:6379
REDIS_URL=rediss://default:<your-password>@<your-endpoint>.upstash.io:6379
```

Replace `<your-password>` and `<your-endpoint>` with the values from your Upstash dashboard.

---

## Step 5 — Verify the connection

With the URL in your `.env`, run the following from `apps/api/`:

```powershell
C:\Python313\python.exe -c "
import asyncio, os
from dotenv import load_dotenv
load_dotenv('../../.env')
import redis.asyncio as aioredis

async def test():
    r = aioredis.from_url(os.getenv('REDIS_URL'), decode_responses=True)
    result = await r.ping()
    print('Redis ping:', result)
    await r.aclose()

asyncio.run(test())
"
```

Expected output:
```
Redis ping: True
```

---

## How Docendo uses Redis

| Key pattern | Type | TTL | Purpose |
|---|---|---|---|
| `session:{session_id}:transcript` | List | None (DEL on disconnect) | Rolling window of last 20 conversation turns for Groq context |

### Data flow

```
User sends message
    │
    ▼
RPUSH session:{id}:transcript  ← append turn
LTRIM session:{id}:transcript -20 -1  ← keep last 20
    │
    ▼
LRANGE session:{id}:transcript 0 -1  ← read context for Groq prompt
    │
    ▼
[On WebSocket disconnect]
LRANGE → bulk insert to Supabase conversation_events
DEL session:{id}:transcript
```

---

## Troubleshooting

### `Connection refused` on localhost
You're running without a local Redis server. Either:
- Install Redis locally: `winget install Redis.Redis`
- Or use your Upstash URL in `.env` — it works for dev too.

### `SSL: WRONG_VERSION_NUMBER`
Make sure your URL starts with `rediss://` (double s), not `redis://`.

### `AuthenticationError`
Double-check the password in your connection string — copy it fresh from the Upstash dashboard.

### Redis unavailable during dev — is that OK?
Yes. All Redis operations in `main.py` are wrapped in `try/except` and fall back to direct Supabase SQL reads automatically. The app will work correctly without Redis; it just won't have the transcript cache.

---

## Upstash Dashboard reference

| Section | What it shows |
|---|---|
| **Data Browser** | Inspect live Redis keys and values |
| **Metrics** | Command count, latency, hit/miss ratio |
| **Logs** | Recent commands (useful for debugging) |
| **REST API** | HTTP-based alternative to the Redis protocol (not used by Docendo) |
