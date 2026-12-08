import Task from '#models/task'
import User from '#models/user'
import { test } from '@japa/runner'
import testUtils from '@adonisjs/core/services/test_utils'

/**
 * `DELETE /api/v1/tasks/:id`. La spec de `tasks` todavía no tiene un requisito
 * de borrado, así que estos tests fijan el contrato del endpoint.
 */
test.group('Tasks | borrado', (group) => {
  group.each.setup(() => testUtils.db().withGlobalTransaction())

  async function cuentaConToken(email: string) {
    const user = await User.create({ fullName: 'Ada Lovelace', email, password: 'secreto123' })
    const token = await User.accessTokens.create(user)

    return { user, token: token.value!.release() }
  }

  async function tareaDe(user: User, title = 'Revisar el informe') {
    return Task.create({ title, status: 'pending', assigneeId: user.id })
  }

  test('borra la tarea y responde 204 sin cuerpo', async ({ client, assert }) => {
    const { user, token } = await cuentaConToken('ada@example.com')
    const task = await tareaDe(user)
    const otra = await tareaDe(user, 'Enviar el informe')

    const respuesta = await client
      .delete(`/api/v1/tasks/${task.id}`)
      .header('Authorization', `Bearer ${token}`)

    respuesta.assertStatus(204)
    assert.isEmpty(respuesta.text())
    assert.isNull(await Task.find(task.id))
    assert.isNotNull(await Task.find(otra.id))
  })

  test('cualquier cuenta con sesión borra una tarea ajena', async ({ client, assert }) => {
    const { user } = await cuentaConToken('ada@example.com')
    const { token } = await cuentaConToken('grace@example.com')
    const task = await tareaDe(user)

    const respuesta = await client
      .delete(`/api/v1/tasks/${task.id}`)
      .header('Authorization', `Bearer ${token}`)

    respuesta.assertStatus(204)
    assert.isNull(await Task.find(task.id))
  })

  test('responde 404 si la tarea no existe', async ({ client }) => {
    const { token } = await cuentaConToken('ada@example.com')

    const respuesta = await client
      .delete('/api/v1/tasks/999999')
      .header('Authorization', `Bearer ${token}`)

    respuesta.assertStatus(404)
  })

  test('responde 401 sin token y la tarea sigue ahí', async ({ client, assert }) => {
    const { user } = await cuentaConToken('ada@example.com')
    const task = await tareaDe(user)

    const respuesta = await client.delete(`/api/v1/tasks/${task.id}`)

    respuesta.assertStatus(401)
    assert.isNotNull(await Task.find(task.id))
  })
})
