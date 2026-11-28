import express from 'express'
import { pool } from './db.js'
import { initDb } from './schema.js'
import { HttpError } from './http.js'
import authRoutes from './routes/auth.js'
import userRoutes from './routes/user.js'
import shopRoutes from './routes/shop.js'
import adminRoutes from './routes/admin.js'
import partnerRoutes from './routes/partner.js'

const app = express()
app.set('trust proxy', true)
app.use(express.json({ limit: '2mb' }))

app.get('/api/health', async (req, res) => {
  try {
    await pool.query('SELECT 1')
    res.json({ ok: true, db: 'up', time: new Date().toISOString() })
  } catch (error) {
    res.status(503).json({ ok: false, db: 'down', error: error.message })
  }
})

app.use('/api/auth', authRoutes)
app.use('/api', userRoutes)
app.use('/api', shopRoutes)
app.use('/api/admin', adminRoutes)
app.use('/api/partner', partnerRoutes)

app.use((req, res) => {
  res.status(404).json({ error: 'Không tìm thấy API.' })
})

app.use((error, req, res, next) => {
  if (error instanceof HttpError) {
    return res.status(error.status).json({ error: error.message, ...error.extra })
  }
  if (error?.type === 'entity.too.large') {
    return res.status(413).json({ error: 'Dữ liệu gửi lên quá lớn.' })
  }
  console.error('[api] unhandled error', error)
  res.status(500).json({ error: 'Lỗi hệ thống, vui lòng thử lại.' })
})

const port = Number(process.env.PORT || 4000)

async function start() {
  for (let attempt = 1; attempt <= 30; attempt += 1) {
    try {
      await initDb()
      break
    } catch (error) {
      console.log(`[db] not ready (attempt ${attempt}): ${error.message}`)
      await new Promise((resolve) => setTimeout(resolve, 2000))
      if (attempt === 30) throw error
    }
  }
  app.listen(port, '0.0.0.0', () => {
    console.log(`[api] listening on 0.0.0.0:${port}`)
  })
}

start().catch((error) => {
  console.error('[api] failed to start', error)
  process.exit(1)
})
