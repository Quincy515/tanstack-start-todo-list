import { createFileRoute, Link, useRouter } from '@tanstack/react-router'
import { createServerFn, useServerFn } from '@tanstack/react-start'
import { Badge } from '#/components/ui/badge.tsx'
import { Button } from '#/components/ui/button.tsx'
import { Checkbox } from '#/components/ui/checkbox'
import { EditIcon, ListTodoIcon, PlusIcon, Trash2Icon } from 'lucide-react'
import type { InferSelectModel } from 'drizzle-orm'
import { eq } from 'drizzle-orm'

import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle, } from '#/components/ui/empty.tsx'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow, } from '#/components/ui/table.tsx'
import { cn } from '#/lib/utils.ts'
import { ActionButton } from '#/components/ui/action-button.tsx'
import { z } from 'zod'
import { db } from '#/db'
import { todos as todosTable } from '#/db/schema.ts'
import { startTransition, useState } from 'react'
import { LocalCountButton } from '#/components/local-count-button.tsx'

/**
 * Type Inference from Drizzle Schema - 从 Drizzle Schema 推断类型
 *
 * InferSelectModel<typeof todos> automatically generates the TypeScript type
 * from the database schema definition, keeping types in sync with the DB.
 * InferSelectModel<typeof todos> 自动从数据库 schema 定义生成 TypeScript 类型，
 * 保持类型与数据库同步，避免手动维护出错。
 */
export type Todo = InferSelectModel<typeof todosTable>

/**
 * Server Function - 服务端函数
 *
 * createServerFn creates an RPC-style function that only runs on the server.
 * createServerFn 创建一个只在服务端运行的 RPC 风格函数。
 *
 * Key point: Use dynamic import() for Node.js-only dependencies (like database drivers)
 * inside the handler, NOT top-level imports. Top-level imports get bundled into the
 * client bundle too, causing "module externalized for browser compatibility" errors.
 * 关键点：在 handler 内部使用动态 import() 导入 Node.js 专属依赖（如数据库驱动），
 * 而不是顶层 import。顶层 import 会被打包到客户端 bundle 中，
 * 导致 "module externalized for browser compatibility" 错误。
 */
const serverLoader = createServerFn({ method: 'GET' }).handler(async () => {
  return db.query.todos.findMany()
})

/**
 * Route Definition - 路由定义
 *
 * createFileRoute('/') defines the index route (homepage).
 * createFileRoute('/') 定义首页路由。
 *
 * - component: The React component to render for this route.
 *   component: 该路由渲染的 React 组件。
 *
 * - loader: Runs before the component renders, fetches data via the server function.
 *   The returned data is available in the component via Route.useLoaderData().
 *   loader: 在组件渲染前执行，通过服务端函数获取数据。
 *   返回的数据可以在组件中通过 Route.useLoaderData() 访问。
 */
export const Route = createFileRoute('/')({
  component: App,
  loader: () => {
    return serverLoader()
  },
})

/**
 * Page Component - 页面组件
 *
 * Route.useLoaderData() returns the data fetched by the loader (type-safe).
 * On SSR, the loader runs on the server and the result is serialized to the client.
 * On client navigation, TanStack Router calls the server function via RPC automatically.
 * Route.useLoaderData() 返回 loader 获取的数据（类型安全）。
 * SSR 时，loader 在服务端运行，结果序列化传给客户端。
 * 客户端导航时，TanStack Router 自动通过 RPC 调用服务端函数。
 */
function App() {
  const todos = Route.useLoaderData()
  const completedCount = todos.filter((t) => t.isComplete).length
  const totalCount = todos.length
  return (
    <div className="min-h-screen container space-y-0">
      <div className="flex justify-between items-center gap-4">
        <div className="space-y-2">
          <h1 className="text-4xl font-bold"> Todo List</h1>
          {totalCount > 0 && (
            <Badge variant="outline">
              {completedCount} of {totalCount} completed
            </Badge>
          )}
        </div>
        <div className="flex gap-2">
          <LocalCountButton />
          <Button size="sm" asChild>
            <Link to={'/todos/new'}>
              <PlusIcon /> Add Todo
            </Link>
          </Button>
        </div>
      </div>

      <TodoListTable todos={todos} />
    </div>
  )
}

function TodoListTable({ todos }: { todos: Todo[] }) {
  if (todos.length === 0) {
    return (
      <Empty className="border border-dashed">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <ListTodoIcon />
          </EmptyMedia>
          <EmptyTitle>No Todos</EmptyTitle>
          <EmptyDescription>Try doing a new todo</EmptyDescription>
          <EmptyContent>
            <Button asChild>
              <Link to="/todos/new">
                <PlusIcon />
                Add Todo
              </Link>
            </Button>
          </EmptyContent>
        </EmptyHeader>
      </Empty>
    )
  }

  return (
    <Table>
      <TableHeader>
        <TableRow className="hover:bg-transparent">
          <TableHead></TableHead>
          <TableHead>Task</TableHead>
          <TableHead>Created On</TableHead>
          <TableHead className="w-0"></TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {todos.map((todo) => (
          <TodoTableRow key={todo.id} {...todo} />
        ))}
      </TableBody>
    </Table>
  )
}

const deleteTodo = createServerFn({ method: 'POST' })
  .inputValidator(z.object({ id: z.string().min(1) }))
  .handler(async ({ data }) => {
    await db.delete(todosTable).where(eq(todosTable.id, data.id))

    return { error: false }
  })

const completeTodo = createServerFn({ method: 'POST' })
  .inputValidator(z.object({ id: z.string().min(1), isComplete: z.boolean() }))
  .handler(async ({ data }) => {
    await new Promise((resolve) => setTimeout(resolve, 1000))
    await db
      .update(todosTable)
      .set({ isComplete: data.isComplete })
      .where(eq(todosTable.id, data.id))
  })

function TodoTableRow({ createdAt, id, isComplete, name }: Todo) {
  const deleteFn = useServerFn(deleteTodo)
  const completeFn = useServerFn(completeTodo)
  const [isDone, setIsDone] = useState(isComplete)
  const router = useRouter()

  return (
    <TableRow>
      <TableCell
        onClick={(e) => {
          const target = e.target as HTMLElement
          if (target.closest('[data-actions]')) return

          setIsDone((c) => !c)
          startTransition(async () => {
            await completeFn({ data: { id, isComplete: !isDone } })
            await router.invalidate()
          })
        }}
      >
        <Checkbox checked={isDone ?? false} />
      </TableCell>
      <TableCell
        className={cn(
          'font-medium',
          isDone && 'text-muted-foreground line-through',
        )}
      >
        {name}
      </TableCell>
      <TableCell className="text-sm text-muted-foreground">
        {formatDate(createdAt)}
      </TableCell>
      <TableCell data-actions>
        <div className="flex items-center justify-end gap-1">
          <Button variant="ghost" size="icon-sm" asChild>
            <Link to="/todos/$id/edit" params={{ id }}>
              <EditIcon />
            </Link>
          </Button>
          <ActionButton
            action={async () => {
              const res = await deleteFn({ data: { id } })
              await router.invalidate()
              return res
            }}
            variant="destructive"
            size="icon-sm"
          >
            <Trash2Icon />
          </ActionButton>
        </div>
      </TableCell>
    </TableRow>
  )
}

function formatDate(date: Date) {
  const formatter = new Intl.DateTimeFormat('en-US', { dateStyle: 'short' })
  return formatter.format(date)
}
