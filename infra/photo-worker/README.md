# Bawi photo studio (Cloudflare Worker)

Every photo a seller uploads is sent here by the backend
(`apps/backend/src/product-images/standardize.ts`) before it is saved. The Worker
removes the background with Cloudflare Images (`segment=foreground`), centres the
item on Bawi's light grey (#F2F2F2) with even margins, and returns a 1024×1024 JPEG.
The product then waits for admin approval as usual.

## Set up

1. `npx wrangler login`
2. `npx wrangler deploy` (from this folder) and note the `*.workers.dev` URL.
3. Make a long random secret and store it in the Worker: `npx wrangler secret put PHOTO_WORKER_SECRET`
4. On Render (backend) set `PHOTO_WORKER_URL` to the Worker URL and `PHOTO_WORKER_SECRET` to the same secret.

Cloudflare Images must be enabled on the account. Each photo is billed as one
image transformation (5,000 free a month, then $0.50 per 1,000).
