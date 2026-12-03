import Message from '#models/message'
import MessageMention from '#models/message_mention'
import Channel from '#models/channel'
import ChannelMember from '#models/channel_member'
import User from '#models/user'
import { DateTime } from 'luxon'
import db from '@adonisjs/lucid/services/db'
import { getIo } from '#start/socket'
import { UserStatus } from '#enums/user_status'
import { NotificationPreference } from '#enums/notification_preference'

// The lookbehind skips cases like "user@example.com" (a word char or "@" right before "@").
// The 'g' flag ensures we find ALL mentions in the message.
const MENTION_REGEX = /(?<![\w@])@([\w-]+)/g;

export default class MessageService {
  /**
   * Send a message to a channel and handle @mentions.
   */
  async sendMessage(userId: string, channelId: string, text: string) {
    if (typeof text !== 'string' || !text.trim()) throw new Error('Message cannot be empty.')
    text = text.trim()

    const isMember = await ChannelMember.query()
      .where('channel_id', channelId)
      .where('user_id', userId)
      .where('is_banned', false)
      .first()

    if (!isMember) throw new Error('You are not a member of this channel.')

    // Extract @mentions using the improved regex
    const mentionNicks = [...new Set([...text.matchAll(MENTION_REGEX)].map((match) => match[1].toLowerCase()))]

    // 1. SAVE TO DATABASE (Using Transaction)
    const message = await db.transaction(async (trx) => {
      // Create the message
      const newMessage = new Message()
      newMessage.useTransaction(trx)
      newMessage.channelId = channelId
      newMessage.authorId = userId
      newMessage.text = text
      await newMessage.save()

      // Update channel's last activity timestamp
      const channel = await Channel.findOrFail(channelId)
      channel.useTransaction(trx)
      channel.lastMessageAt = DateTime.now()
      await channel.save()

      // Save mentions
      if (mentionNicks.length > 0) {
        for (const nick of mentionNicks) {
          const targetUser = await User.query()
            .whereRaw('LOWER(nick_name) = ?', [nick])
            .whereHas('channelMemberships', (members) => {
              members.where('channel_id', channelId).where('is_banned', false)
            }).first()
          if (targetUser) {
            const mention = new MessageMention()
            mention.useTransaction(trx)
            mention.messageId = newMessage.id
            mention.userId = targetUser.id
            await mention.save()
          }
        }
      }
      return newMessage
    })

    // 2. EMIT SOCKET EVENTS (Outside transaction to ensure data is safely in DB)
    try {
      const io = getIo()

      // Load relations so the frontend receives the author's name and mentions array
      await message.load('author')
      await message.load('mentions')

      // Notify everyone in the channel room (Chat UI update)
      io.to(`channel_${channelId}`).except('offline').emit('message:new', message)

      // Fetch other members for notifications
      const allMembers = await ChannelMember.query()
        .where('channel_id', channelId)
        .where('user_id', '!=', userId)
        .where('is_banned', false)
        .preload('user')

      allMembers.forEach((member) => {
        const targetUser = member.user

        // Skip notifications for DND or Offline users
        if (targetUser.status === UserStatus.DND || targetUser.status === UserStatus.OFFLINE) return

        // Check if this user was mentioned
        const isMentioned = message.mentions?.some((m) => m.userId === targetUser.id)

        // If mentioned, send a specific mention notification
        if (isMentioned) {
          io.to(`user_${targetUser.id}`).emit('notification:mention', message)
          return
        }

        // Skip regular notifications if user only wants mentions
        if (targetUser.notificationPreference === NotificationPreference.MENTION) return

        // Send regular message notification
        io.to(`user_${targetUser.id}`).emit('notification:message', message)
      })
    } catch (error) {
      console.error('Socket emission failed:', error)
    }

    return message
  }
}