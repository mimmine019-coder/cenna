import { HttpError } from './http.js'

export async function applyWalletTx(
  client,
  { userId, kind, amount, reason, actorId = null, orderCode = null, taskRef = null }
) {
  const res = await client.query(
    'SELECT balance_cents FROM wallets WHERE user_id=$1 FOR UPDATE',
    [userId]
  )
  if (!res.rowCount) throw new HttpError(404, 'Ví không tồn tại.')
  const before = Number(res.rows[0].balance_cents)
  const after = before + amount
  if (after < 0) throw new HttpError(400, 'Số dư ví không đủ để thực hiện giao dịch.')

  await client.query(
    'UPDATE wallets SET balance_cents=$1, updated_at=now() WHERE user_id=$2',
    [after, userId]
  )
  await client.query(
    `INSERT INTO wallet_transactions
       (user_id, kind, amount_cents, balance_before, balance_after, reason, actor_id, order_code, task_ref)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)`,
    [userId, kind, amount, before, after, reason, actorId, orderCode, taskRef]
  )
  return { before, after }
}
