import { getTableColumns } from 'drizzle-orm'
import { describe, expect, it } from 'vitest'

describe('todos schema', () => {
  it('can be imported and exposes the completion column', async () => {
    const { todos } = await import('./schema.ts')
    const columns = getTableColumns(todos)

    expect(columns.isComplete).toBeDefined()
  })
})
