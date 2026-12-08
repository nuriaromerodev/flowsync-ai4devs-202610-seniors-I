import Task from '#models/task'
import User from '#models/user'
import testUtils from '@adonisjs/core/services/test_utils'
import { test } from '@japa/runner'

test.group('Tasks | delete', (group) => {
  group.each.setup(() => testUtils.db().withGlobalTransaction())

  async function createTask() {
    const user = await User.create({ email: 'ada@example.com', password: 'secreto123' })
    const task = await Task.create({ title: 'Report', status: 'pending', assigneeId: user.id })
    return { user, task }
  }

  test('deletes the task and answers 204 without a body', async ({ client, assert }) => {
    const { user, task } = await createTask()
    const token = await User.accessTokens.create(user)

    const response = await client
      .delete(`/api/v1/tasks/${task.id}`)
      .bearerToken(token.value!.release())

    response.assertStatus(204)
    assert.equal(response.text(), '')
    assert.isNull(await Task.find(task.id))
  })

  test('answers 404 for a task that does not exist', async ({ client }) => {
    const { user, task } = await createTask()
    const token = await User.accessTokens.create(user)

    const response = await client
      .delete(`/api/v1/tasks/${task.id + 1000}`)
      .bearerToken(token.value!.release())

    response.assertStatus(404)
  })

  test('answers 401 without a session and keeps the task', async ({ client, assert }) => {
    const { task } = await createTask()

    const response = await client.delete(`/api/v1/tasks/${task.id}`)

    response.assertStatus(401)
    assert.isNotNull(await Task.find(task.id))
  })
})
