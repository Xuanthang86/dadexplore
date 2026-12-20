// Generate SQL to bootstrap the first super_admin account safely using environment variables.
// Usage:
//   ADMIN_EMAIL="you@yourdomain.com" ADMIN_NAME="Hoang Ngo" ADMIN_PASSWORD="strong-password" node scripts/bootstrap-admin.mjs
// Then execute the printed SQL with: npx wrangler d1 execute dad-explore-db --remote --file=/tmp/admin.sql

import { randomBytes, pbkdf2Sync, randomUUID } from 'node:crypto'

const email = (process.env.ADMIN_EMAIL || '').trim().toLowerCase()
const name = (process.env.ADMIN_NAME || 'DAD Explore Admin').trim()
const password = process.env.ADMIN_PASSWORD || ''

if (!email || !password || password.length < 10) {
  console.error('Error: Set ADMIN_EMAIL and ADMIN_PASSWORD (min 10 chars) via environment variables.')
  process.exit(1)
}

const iterations = 100000
const salt = randomBytes(16)
const derived = pbkdf2Sync(password, salt, iterations, 32, 'sha256')
const hash = `pbkdf2$${iterations}$${salt.toString('hex')}$${derived.toString('hex')}`
const id = randomUUID()
const esc = s => s.replace(/'/g, "''")

console.log(
  `INSERT INTO users (id, email, name, password_hash, role, active) VALUES ('${id}', '${esc(email)}', '${esc(name)}', '${hash}', 'super_admin', 1);`
)
