import type { HttpContext } from '@adonisjs/core/http'
import { UserStatus } from '#enums/user_status'
import { NotificationPreference } from '#enums/notification_preference'
import { getIo } from '#start/socket'

export default class UsersController {
  /**
   * @updateStatus
   * @tags Users
   * @summary Update user status
   * @requestBody {"status": "dnd"}
   */
  async updateStatus({ request, auth, response }: HttpContext) {
    const user = auth.user!
    const { status } = request.only(['status'])

    if (!Object.values(UserStatus).includes(status)) {
      return response.badRequest({ message: 'Invalid status provided' })
    }

    user.status = status
    await user.save()

    const io = getIo()
    const sockets = io.in(`user_${user.id}`)

    // Якщо користувач стає offline - кидаємо його сокети в кімнату 'offline'
    if (user.status === UserStatus.OFFLINE) {
      sockets.socketsJoin('offline')
    } else {
      // Якщо повертається в online/dnd - виводимо з кімнати 'offline'
      sockets.socketsLeave('offline')
    }
  
    io.emit('user:status-changed', {
      userId: user.id,
      status: user.status
    })

    return response.ok({ message: 'Status updated', status: user.status })
  }

   /**
   * @updatePreferences
   * @tags Users
   * @summary Update user notification preferences
   * @requestBody {"notificationPreference": "mention"}
   */
  async updatePreferences({ request, auth, response }: HttpContext) {
    const user = auth.user!
    const { notificationPreference } = request.only(['notificationPreference'])

    if (!Object.values(NotificationPreference).includes(notificationPreference)) {
      return response.badRequest({ message: 'Invalid notification preference provided' })
    }

    user.notificationPreference = notificationPreference
    await user.save()

    return response.ok({
      message: 'Preferences updated successfully',
      notificationPreference: user.notificationPreference
    })
  }
}