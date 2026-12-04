import { UserStatus } from '#enums/user_status'

const connections = new Map<string, number>()
const timers = new Map<string, NodeJS.Timeout>()

export function addConnection(userId: string) {
  const wasOffline = !connections.has(userId)
  clearTimeout(timers.get(userId))
  timers.delete(userId)
  connections.set(userId, (connections.get(userId) ?? 0) + (timers.has(userId) ? 0 : 1))
  return wasOffline
}

export function removeConnection(userId: string, onGone: () => void) {
  const left = (connections.get(userId) ?? 1) - 1
  connections.set(userId, left)
  if (left > 0) return

  timers.set(userId, setTimeout(() => {
    timers.delete(userId)
    connections.delete(userId)
    onGone()
  }, 3000))
}

export function visibleStatus(userId: string, chosen: UserStatus) {
  return connections.has(userId) ? chosen : UserStatus.OFFLINE
}