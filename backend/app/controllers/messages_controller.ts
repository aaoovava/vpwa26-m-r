import type { HttpContext } from '@adonisjs/core/http'
import MessageService from '#services/message_service'
import Message from '#models/message'
import ChannelMember from '#models/channel_member'

const messageService = new MessageService()

export default class MessagesController {
  /**
   * @store
   * @tags Messages
   * @summary Send a message
   * @requestBody {"text": "Hello @matej"}
   */
  async store({ request, params, auth, response }: HttpContext) {
    const member = await ChannelMember.query().where('channel_id', params.id)
      .where('user_id', auth.user!.id).where('is_banned', false).first()
    if (!member) return response.forbidden({ message: 'You are not a member of this channel.' })
    try {
      const message = await messageService.sendMessage(auth.user!.id, params.id, request.input('text'))
      await message.load('author')
      await message.load('mentions')
      return response.created(message)
    } catch (e) { return response.badRequest({ message: e instanceof Error ? e.message : "An unexpected error occurred" }) }
  }

  /**
   * @index
   * @tags Messages
   * @summary Get channel messages
   */
  async index({ params, auth, response }: HttpContext) {
    const member = await ChannelMember.query().where('channel_id', params.id)
      .where('user_id', auth.user!.id).where('is_banned', false).first()
    if (!member) return response.forbidden({ message: 'You are not a member of this channel.' })
    const messages = await Message.query()
      .where('channel_id', params.id)
      .preload('author')
      .preload('mentions')
      .orderBy('created_at', 'asc')
      .orderBy('id', 'asc')
    return response.ok(messages)
  }

  // =========================================================================
  // FUTURE: NEW INDEX METHOD WITH PAGINATION (Uncomment when frontend is ready)
  // =========================================================================
  /*

//   /**
//  * @index
//  * @tags Messages
//  * @summary Get channel messages (with pagination)
//  * @paramQuery limit - Number of messages to return (default 30, max 100)
//  * @paramQuery before - ID of the oldest loaded message
//  */
// async index({ params, request, auth, response }: HttpContext) {
//   const member = await ChannelMember.query()
//     .where('channel_id', params.id)
//     .where('user_id', auth.user!.id)
//     .where('is_banned', false)
//     .first()

//   if (!member) {
//     return response.forbidden({ message: 'You are not a member of this channel.' })
//   }

//   const { limit: rawLimit, before } = request.qs()
//   const limit = Math.min(Math.max(Math.trunc(Number(rawLimit)) || 30, 1), 100)

//   const query = Message.query()
//     .where('channel_id', params.id)
//     .preload('author')
//     .preload('mentions')
//     .orderBy('created_at', 'desc')
//     .orderBy('id', 'desc')
//     .limit(limit + 1)

//   if (before) {
//     query.whereRaw(
//       '(created_at, id) < (select created_at, id from messages where id = ? and channel_id = ?)',
//       [before, params.id]
//     )
//   }

//   const rows = await query
//   const hasMore = rows.length > limit
//   const messages = rows.slice(0, limit).reverse()

//   return response.ok({
//     data: messages,
//     meta: {
//       hasMore,
//       nextCursor: hasMore ? messages[0].id : null,
//     },
//   })
// }
}