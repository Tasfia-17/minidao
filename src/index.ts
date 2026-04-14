import 'dotenv/config'
import { Telegraf, Markup } from 'telegraf'
import { VoteSession } from './types'
import { voteSessions, pools } from './state'
import { getTopVaults, formatVault, weeklyEarnings, getPortfolioPositions } from './lifi'
import { getPoolWallet, getUsdcBalance, depositIntoVault } from './wallet'
import { startApiServer } from './api'

const bot = new Telegraf(process.env.TELEGRAM_BOT_TOKEN!)
const VOTE_DURATION = parseInt(process.env.VOTE_DURATION_SECONDS ?? '60') * 1000
const MINI_APP_URL = process.env.MINI_APP_URL ?? 'https://your-app.vercel.app'

// ─── /start ───────────────────────────────────────────────────────────────────
bot.command('start', (ctx) => {
  const chatId = ctx.chat.id
  ctx.reply(
    `👋 *Welcome to MiniDAO Yield!*\n\n` +
    `Your group's idle USDC, put to work — trustlessly.\n\n` +
    `*Commands:*\n` +
    `/pool <amount> — Start a yield vote\n` +
    `/status — Pool balance & earnings\n` +
    `/app — Open the visual dashboard`,
    {
      parse_mode: 'Markdown',
      ...Markup.inlineKeyboard([
        Markup.button.webApp('📊 Open Dashboard', `${MINI_APP_URL}?chatId=${chatId}`),
      ]),
    }
  )
})

// ─── /app — open Mini App ─────────────────────────────────────────────────────
bot.command('app', (ctx) => {
  const chatId = ctx.chat.id
  ctx.reply('📊 Open the MiniDAO Yield dashboard:', {
    ...Markup.inlineKeyboard([
      Markup.button.webApp('Open Dashboard', `${MINI_APP_URL}?chatId=${chatId}`),
    ]),
  })
})

// ─── /pool <amount> ───────────────────────────────────────────────────────────
bot.command('pool', async (ctx) => {
  const chatId = ctx.chat.id
  const amount = parseFloat(ctx.message.text.split(' ')[1] ?? '')

  if (isNaN(amount) || amount <= 0)
    return ctx.reply('Usage: `/pool <amount>` — e.g. `/pool 500`', { parse_mode: 'Markdown' })

  if (voteSessions.has(chatId))
    return ctx.reply('⏳ A vote is already in progress.')

  const loadingMsg = await ctx.reply('🔍 Fetching top yield vaults from LI.FI...')

  let vaults
  try {
    vaults = await getTopVaults(3)
  } catch {
    await ctx.telegram.editMessageText(chatId, loadingMsg.message_id, undefined,
      '❌ Failed to fetch vaults. Try again.')
    return
  }

  if (!vaults.length) {
    await ctx.telegram.editMessageText(chatId, loadingMsg.message_id, undefined,
      '❌ No transactional vaults found.')
    return
  }

  const deadline = Math.floor((Date.now() + VOTE_DURATION) / 1000)
  const vaultLines = vaults.map((v, i) => formatVault(v, i)).join('\n\n')

  const text =
    `🗳 *Yield Vote — $${amount} USDC*\n\n` +
    `${vaultLines}\n\n` +
    `⏰ Voting closes in ${VOTE_DURATION / 1000}s`

  const keyboard = Markup.inlineKeyboard([
    vaults.map((_, i) => Markup.button.callback(`Vote ${i + 1}`, `vote_${chatId}_${i}`)),
    [Markup.button.webApp('📊 Visual Vote', `${MINI_APP_URL}?chatId=${chatId}`)],
  ])

  await ctx.telegram.deleteMessage(chatId, loadingMsg.message_id).catch(() => {})
  const voteMsg = await ctx.reply(text, { parse_mode: 'Markdown', ...keyboard })

  const session: VoteSession = {
    chatId,
    messageId: voteMsg.message_id,
    vaults,
    votes: new Map(),
    endsAt: Date.now() + VOTE_DURATION,
    depositAmount: String(amount),
    initiator: ctx.from.id,
  }
  voteSessions.set(chatId, session)
  setTimeout(() => finalizeVote(chatId), VOTE_DURATION)
})

// ─── Vote callback ─────────────────────────────────────────────────────────────
bot.action(/^vote_(-?\d+)_(\d+)$/, async (ctx) => {
  const chatId = parseInt(ctx.match[1])
  const vaultIndex = parseInt(ctx.match[2])
  const userId = ctx.from.id
  const username = ctx.from.first_name ?? 'Someone'

  const session = voteSessions.get(chatId)
  if (!session) return ctx.answerCbQuery('Vote already closed.')
  if (Date.now() > session.endsAt) return ctx.answerCbQuery('Voting has ended.')

  const prev = session.votes.get(userId)
  session.votes.set(userId, vaultIndex)
  await ctx.answerCbQuery(
    prev !== undefined
      ? `✅ ${username} changed to option ${vaultIndex + 1}`
      : `✅ ${username} voted for option ${vaultIndex + 1}`
  )

  const tally = session.vaults.map((v, i) => {
    const count = [...session.votes.values()].filter(x => x === i).length
    return `${i + 1}. ${v.name}: ${count} vote${count !== 1 ? 's' : ''}`
  }).join('\n')
  await ctx.reply(`📊 *Tally:*\n${tally}`, { parse_mode: 'Markdown' })
})

// ─── Finalize vote ─────────────────────────────────────────────────────────────
async function finalizeVote(chatId: number) {
  const session = voteSessions.get(chatId)
  if (!session) return
  voteSessions.delete(chatId)

  const { vaults, votes, depositAmount } = session
  if (!votes.size) {
    bot.telegram.sendMessage(chatId, '🗳 Vote ended with no votes. No deposit made.')
    return
  }

  const tally = vaults.map((_, i) => ({
    index: i,
    count: [...votes.values()].filter(x => x === i).length,
  }))
  const winner = tally.sort((a, b) => b.count - a.count)[0]
  const vault = vaults[winner.index]

  const tallyText = tally
    .sort((a, b) => a.index - b.index)
    .map(t => `${t.index + 1}. ${vaults[t.index].name}: ${t.count} vote${t.count !== 1 ? 's' : ''}`)
    .join('\n')

  await bot.telegram.sendMessage(chatId,
    `🏁 *Vote closed!*\n\n${tallyText}\n\n` +
    `🏆 Winner: *${vault.name}* (${vault.analytics.apy.total.toFixed(2)}% APY)\n\n` +
    `⏳ Depositing $${depositAmount} USDC via LI.FI Composer...`,
    { parse_mode: 'Markdown' }
  )

  try {
    const txHash = await depositIntoVault(vault, depositAmount)
    const weekly = weeklyEarnings(depositAmount, vault.analytics.apy.total)

    pools.set(chatId, {
      chatId,
      walletAddress: getPoolWallet().address,
      depositedVault: vault,
      depositedAt: Date.now(),
      depositAmountUsdc: depositAmount,
      txHash,
      members: new Set(votes.keys()),
    })

    await bot.telegram.sendMessage(chatId,
      `✅ *Deposit successful!*\n\n` +
      `💰 $${depositAmount} USDC → *${vault.name}*\n` +
      `📈 APY: ${vault.analytics.apy.total.toFixed(2)}%\n` +
      `💵 Est. weekly earnings: *$${weekly}*\n\n` +
      `🔗 [View on Basescan](https://basescan.org/tx/${txHash})`,
      {
        parse_mode: 'Markdown',
        link_preview_options: { is_disabled: true },
        ...Markup.inlineKeyboard([
          Markup.button.webApp('📊 View Dashboard', `${MINI_APP_URL}?chatId=${chatId}`),
        ]),
      }
    )
  } catch (err: any) {
    await bot.telegram.sendMessage(chatId,
      `❌ Deposit failed: ${err.message}\n\nEnsure pool wallet has USDC + ETH for gas.`
    )
  }
}

// ─── /status ──────────────────────────────────────────────────────────────────
bot.command('status', async (ctx) => {
  const chatId = ctx.chat.id
  const wallet = getPoolWallet()
  const [balance, portfolio] = await Promise.all([
    getUsdcBalance(wallet.address).catch(() => '0'),
    getPortfolioPositions(wallet.address).catch(() => ({ positions: [] })),
  ])

  const pool = pools.get(chatId)
  let text = `📊 *Pool Status*\n\n🏦 \`${wallet.address}\`\n💵 Idle: $${parseFloat(balance).toFixed(2)}\n\n`

  if (pool?.depositedVault) {
    const days = ((Date.now() - (pool.depositedAt ?? 0)) / 86400000).toFixed(1)
    const earned = (parseFloat(pool.depositAmountUsdc ?? '0') * (pool.depositedVault.analytics.apy.total / 100) * parseFloat(days) / 365).toFixed(4)
    text += `*Active:* ${pool.depositedVault.name}\n📈 ${pool.depositedVault.analytics.apy.total.toFixed(2)}% APY · ${days}d · ~$${earned} earned`
  } else {
    text += `_No active position. Use /pool to start earning._`
  }

  ctx.reply(text, {
    parse_mode: 'Markdown',
    ...Markup.inlineKeyboard([
      Markup.button.webApp('📊 Open Dashboard', `${MINI_APP_URL}?chatId=${chatId}`),
    ]),
  })
})

// ─── Launch ────────────────────────────────────────────────────────────────────
startApiServer(3001)
bot.launch().then(() => {
  console.log('🚀 MiniDAO Yield bot running!')
  console.log(`🌐 Mini App API on :3001`)
  console.log(`🏦 Pool wallet: ${getPoolWallet().address}`)
})
process.once('SIGINT', () => bot.stop('SIGINT'))
process.once('SIGTERM', () => bot.stop('SIGTERM'))
