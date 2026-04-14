import { VoteSession, Pool } from './types'

// Shared in-memory state — used by both the bot and the HTTP API
export const voteSessions = new Map<number, VoteSession>()
export const pools = new Map<number, Pool>()
