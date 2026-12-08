import Task from '#models/task'
import User from '#models/user'
import { test } from '@japa/runner'
import testUtils from '@adonisjs/core/services/test_utils'

test.group('Tasks | borrado', (group) => {
  group.each.setup(() => testUtils.db().withGlobalTransaction())

  async function cuentaConTarea() {
    const user = await User.create({
      fullName: 'Ada Lovelace',
      email: 'ada@example.com',
      password: 'secreto123',
    })
    const task = await Task.create({
      title: 'Revisar el informe',
      status: 'pending',
      assigneeId: user.id,
    })

    return { user, task }
  }

  test('borra la tarea y responde 204 sin cuerpo', async ({ client, assert }) => {
    const { user, task } = await cuentaConTarea()
    const otra = await Task.create({ title: 'Otra', status: 'pending', assigneeId: user.id })

    const response = await client.delete(`/api/v1/tasks/${task.id}`).loginAs(user)

    response.assertStatus(204)
    assert.isEmpty(response.text())
    assert.isNull(await Task.find(task.id))
    assert.isNotNull(await Task.find(otra.id))
  })

  test('responde 404 si la tarea no existe', async ({ client, assert }) => {
    const { user, task } = await cuentaConTarea()

    const response = await client.delete(`/api/v1/tasks/${task.id + 1000}`).loginAs(user)

    response.assertStatus(404)
    assert.isNotNull(await Task.find(task.id))
  })

  test('responde 401 sin token y no borra nada', async ({ client, assert }) => {
    const { task } = await cuentaConTarea()

    const response = await client.delete(`/api/v1/tasks/${task.id}`)

    response.assertStatus(401)
    assert.isNotNull(await Task.find(task.id))
  })
})
