import nodemailer from 'nodemailer'

const host = process.env.SMTP_HOST
const port = Number(process.env.SMTP_PORT || 587)
const user = process.env.SMTP_USER
const pass = process.env.SMTP_PASS
const from = process.env.SMTP_FROM || 'CENNA GAME REWARDS <no-reply@cenna.local>'

const transporter = host
  ? nodemailer.createTransport({
      host,
      port,
      secure: port === 465,
      auth: user ? { user, pass } : undefined,
    })
  : null

export const mailerReady = Boolean(transporter)

export async function sendMail({ to, subject, text }) {
  if (!transporter) {
    console.log(`[mail:dev] to=${to} subject="${subject}" body="${text}"`)
    return { sent: false }
  }
  await transporter.sendMail({ from, to, subject, text })
  return { sent: true }
}
