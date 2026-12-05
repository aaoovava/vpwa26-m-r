import app from '@adonisjs/core/services/app'
import server from '@adonisjs/core/services/server'
import { Server, Socket } from 'socket.io'
import { Secret } from '@adonisjs/core/helpers'
import User from '#models/user'
import ChannelMember from '#models/channel_member'
import { UserStatus } from '#enums/user_status'
import { addConnection, removeConnection } from '#services/presence'

let io: Server | undefined

app.ready(async () => {
  io = new Server(server.getNodeServer(), {
    cors: {
      origin: 'http://localhost:9000',
      credentials: true,
    },
  })

  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth.token
      if (typeof token !== 'string' || !token) return next(new Error('Authentication error: Token missing'))

      const accessToken = await User.accessTokens.verify(new Secret(token))
      if (!accessToken) return next(new Error('Authentication error: Invalid token'))

      const user = await User.find(accessToken.tokenableId)
      if (!user) return next(new Error('Authentication error: User not found'))

      socket.data.user = user
      next()
    } catch (error) {
      next(new Error('Authentication error: Invalid or expired token'))
    }
  })

  io.on('connection', (socket: Socket) => {
    const user = socket.data.user

    if (addConnection(user.id)) {
      io?.emit('user:status-changed', { userId: user.id, status: user.status })
    }

    socket.join(`user_${user.id}`)
    if (user.status === UserStatus.OFFLINE) socket.join('offline')

    socket.on('channel:join', async (channelId: string) => {
      if (!channelId || typeof channelId !== 'string') return

      const member = await ChannelMember.query()
        .where('channel_id', channelId)
        .where('user_id', user.id)
        .where('is_banned', false)
        .first()

      if (!member) {
        socket.emit('error:message', 'You are not a member of this channel.')
        return
      }
      socket.join(`channel_${channelId}`)
    })

    socket.on('channel:leave', (channelId: string) => {
      socket.leave(`channel_${channelId}`)
    })

    const emitTyping = (channelId: string, isTyping: boolean, draft: string | null) => {
      if (!socket.rooms.has(`channel_${channelId}`)) return
      socket.to(`channel_${channelId}`).except('offline').emit('user:typing', {
        userId: user.id,
        nickName: user.nickName,
        isTyping,
        draft,
      })
    }

    socket.on('typing:start', (channelId: string) => emitTyping(channelId, true, null))
    socket.on('typing:draft', (p: { channelId: string; text: string }) => emitTyping(p.channelId, true, p.text))
    socket.on('typing:stop', (channelId: string) => emitTyping(channelId, false, null))

    socket.on('disconnecting', () => {
      for (const room of socket.rooms) {
        if (room.startsWith('channel_')) emitTyping(room.slice('channel_'.length), false, null)
      }
    })

    socket.on('disconnect', () => {
      removeConnection(user.id, () => {
        io?.emit('user:status-changed', { userId: user.id, status: UserStatus.OFFLINE })
      })
    })
  })

  console.log('WebSockets initialized')
})

export function getIo(): Server {
  if (!io) throw new Error('Socket.io is not initialized yet')
  return io
}

export function notifyChannelRemoved(channelId: string, userIds: string[]) {
  if (!io || !userIds.length) return
  const recipients = io.in(userIds.map((id) => `user_${id}`))
  recipients.socketsLeave(`channel_${channelId}`)
  recipients.emit('channel:removed', { channelId })
}
