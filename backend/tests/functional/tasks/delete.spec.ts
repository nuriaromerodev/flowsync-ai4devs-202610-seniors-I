import Task from '#models/task'
import User from '#models/user'
import { test } from '@japa/runner'
import testUtils from '@adonisjs/core/services/test_utils'

/**
 * `DELETE /api/v1/tasks/:id`. The criteria come from the story
 * `docs/backlog/E2-gestion-tareas/us-borrar-tarea.md` (CA-1, CA-3, CA-10,
 * CA-11): the living spec has no deletion requirement yet.
 */
test.group('Tasks | delete', (group) => {
  group.each.setup(() => testUtils.db().withGlobalTransaction())

  async function createUser(email: string) {
    return User.create({ fullName: 'Ada Lovelace', email, password: 'secreto123' })
  }

  async function tokenFor(user: User) {
    const token = await User.accessTokens.create(user)
    return token.value!.release()
  }

  async function createTask(assignee: User) {
    return Task.create({ title: 'Review the report', status: 'pending', assigneeId: assignee.id })
  }

  test('deletes the task and answers 204 without a body', async ({ client, assert }) => {
    const user = await createUser('ada@example.com')
    const task = await createTask(user)
    const other = await createTask(user)

    const response = await client
      .delete(`/api/v1/tasks/${task.id}`)
      .header('Authorization', `Bearer ${await tokenFor(user)}`)

    response.assertStatus(204)
    assert.isEmpty(response.text())
    assert.isNull(await Task.find(task.id))
    assert.isNotNull(await Task.find(other.id))
  })

  test('deletes a task assigned to someone else', async ({ client, assert }) => {
    const owner = await createUser('ada@example.com')
    const stranger = await createUser('grace@example.com')
    const task = await createTask(owner)

    const response = await client
      .delete(`/api/v1/tasks/${task.id}`)
      .header('Authorization', `Bearer ${await tokenFor(stranger)}`)

    response.assertStatus(204)
    assert.isNull(await Task.find(task.id))
  })

  test('answers 401 without a session and deletes nothing', async ({ client, assert }) => {
    const task = await createTask(await createUser('ada@example.com'))

    const response = await client.delete(`/api/v1/tasks/${task.id}`)

    response.assertStatus(401)
    assert.isNotNull(await Task.find(task.id))
  })

  test('answers 404 when the task is already gone', async ({ client }) => {
    const user = await createUser('ada@example.com')
    const task = await createTask(user)
    const token = await tokenFor(user)
    await task.delete()

    const response = await client
      .delete(`/api/v1/tasks/${task.id}`)
      .header('Authorization', `Bearer ${token}`)

    response.assertStatus(404)
  })
})
