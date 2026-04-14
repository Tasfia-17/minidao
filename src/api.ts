import express from 'express'
import cors from 'cors'
import { pools, voteSessions } from './state'
import { getTopVaults, getPortfolioPositions, weeklyEarnings } from './lifi'
import { getPoolWallet, getUsdcBalance, depositIntoVault } from './wallet'

// Shared HTTP API for the Telegram Mini App frontend
export function startApiServer(port = 3001) {
  const app = express()
  app.use(cors())
  app.use(express.json())

  // GET /pool/:chatId — pool state for the Mini App
  app.get('/pool/:chatId', async (req, res) => {
    const chatId = parseInt(req.params.chatId)
    const pool = pools.get(chatId)
    const wallet = getPoolWallet()

    const [balance, portfolio] = await Promise.all([
      getUsdcBalance(wallet.address).catch(() => '0'),
      getPortfolioPositions(wallet.address).catch(() => ({ positions: [] })),
    ])

    const session = voteSessions.get(chatId)
    const votePayload = session ? {
      amount: session.depositAmount,
      endsAt: session.endsAt,
      options: session.vaults.map((vault, i) => {
        const voters = [...session.votes.entries()]
          .filter(([, vi]) => vi === i)
          .map(([uid]) => String(uid))
        return { vault, votes: voters.length, voters }
      }),
    } : null

    res.json({
      balance,
      activeVault: pool?.depositedVault ?? null,
      activeBalance: pool?.depositAmountUsdc ?? '0',
      weeklyEarned: pool?.depositedVault
        ? weeklyEarnings(pool.depositAmountUsdc ?? '0', pool.depositedVault.analytics.apy.total)
        : '0',
      vote: votePayload,
      positions: portfolio.positions ?? [],
    })
  })

  // POST /vote — cast a vote from Mini App
  app.post('/vote', (req, res) => {
    const { chatId, userId, vaultIndex } = req.body as {
      chatId: string; userId: string; vaultIndex: number
    }
    const session = voteSessions.get(parseInt(chatId))
    if (!session) return res.status(404).json({ error: 'No active vote' })
    if (Date.now() > session.endsAt) return res.status(400).json({ error: 'Vote closed' })
    session.votes.set(parseInt(userId), vaultIndex)
    res.json({ ok: true })
  })

  // POST /execute — execute winning vault deposit from Mini App
  app.post('/execute', async (req, res) => {
    const { chatId } = req.body as { chatId: string }
    const session = voteSessions.get(parseInt(chatId))
    if (!session) return res.status(404).json({ error: 'No active vote' })

    const { vaults, votes, depositAmount } = session
    if (votes.size === 0) return res.status(400).json({ error: 'No votes cast' })

    const tally = vaults.map((_, i) => ({
      index: i,
      count: [...votes.values()].filter(x => x === i).length,
    }))
    const winner = tally.sort((a, b) => b.count - a.count)[0]
    const vault = vaults[winner.index]

    try {
      const txHash = await depositIntoVault(vault, depositAmount)
      voteSessions.delete(parseInt(chatId))
      pools.set(parseInt(chatId), {
        chatId: parseInt(chatId),
        walletAddress: getPoolWallet().address,
        depositedVault: vault,
        depositedAt: Date.now(),
        depositAmountUsdc: depositAmount,
        txHash,
        members: new Set(votes.keys()),
      })
      res.json({ txHash })
    } catch (err: any) {
      res.status(500).json({ error: err.message })
    }
  })

  // GET /vaults — top vaults (cached by Mini App directly from LI.FI, but available here too)
  app.get('/vaults', async (_req, res) => {
    const vaults = await getTopVaults(5).catch(() => [])
    res.json(vaults)
  })

  app.listen(port, () => console.log(`🌐 Mini App API running on :${port}`))
}
