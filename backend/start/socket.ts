import app from '@adonisjs/core/services/app'
import server from '@adonisjs/core/services/server'
import { Server, Socket } from 'socket.io'
import { Secret } from '@adonisjs/core/helpers'
import User from '#models/user'
import ChannelMember from '#models/channel_member'
import { UserStatus } from '#enums/user_status'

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

  io.on('connection', async (socket: Socket) => {
    const user = socket.data.user

    if (user.status !== UserStatus.DND) {
        user.status = UserStatus.ONLINE
        await user.save();
        io?.emit('user:status-changed', { userId: user.id, status: user.status })
    }

    console.log(`User connected: ${user.nickName} (${socket.id})`)

    socket.join(`user_${user.id}`)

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
      console.log(`${user.nickName} joined room: channel_${channelId}`)
    })

    socket.on('channel:leave', (channelId: string) => {
      socket.leave(`channel_${channelId}`)
    })

    // --- Typing Indicator & Draft ---
    socket.on('typing:start', (channelId: string) => {
      socket.to(`channel_${channelId}`).emit('user:typing', {
        userId: user.id,
        nickName: user.nickName,
        isTyping: true,
        draft: null,
      })
    })

    socket.on('typing:draft', (payload: { channelId: string, text: string }) => {
      socket.to(`channel_${payload.channelId}`).emit('user:typing', {
        userId: user.id,
        nickName: user.nickName,
        isTyping: true,
        draft: payload.text,
      })
    })

    socket.on('typing:stop', (channelId: string) => {
      socket.to(`channel_${channelId}`).emit('user:typing', {
        userId: user.id,
        nickName: user.nickName,
        isTyping: false,
        draft: null,
      })
    })

    socket.on('disconnect', async () => {
      console.log(`User disconnected: ${user.nickName}`)

      Array.from(socket.rooms).forEach((room) => {
        if (room.startsWith('channel_')) {
          socket.to(room).emit('user:typing', {
            userId: user.id,
            nickName: user.nickName,
            isTyping: false,
            draft: null,
          })
        }
      })
      user.status = UserStatus.OFFLINE
      await user.save()
      io?.emit('user:status-changed', { userId: user.id, status: user.status })
    })
  })

  console.log(' WebSockets initialized')
})

export function getIo(): Server {
  if (!io) throw new Error('Socket.io is not initialized yet')
  return io
}