import { Button } from '#/components/ui/button.tsx'
import { useEffect, useState } from 'react'
import { ClientOnly } from '@tanstack/react-router'

/**
 * Client-Only Rendering Pattern — 纯客户端渲染模式
 *
 * ## Why ClientOnly? — 为什么需要 ClientOnly？
 *
 * In SSR (Server-Side Rendering), components render on the server first,
 * then "hydrate" on the client. But some browser APIs like `localStorage`
 * don't exist on the server, causing hydration mismatches:
 * 在 SSR 中，组件先在服务端渲染，然后在客户端"水合"。
 * 但 `localStorage` 等浏览器 API 在服务端不存在，会导致水合不匹配：
 *
 *   Server renders: count = 0 (no localStorage on server)
 *   Client hydrates: count = 42 (read from localStorage)
 *   → React warns about mismatch, UI flickers from 0 → 42
 *
 * ## Solution — 解决方案
 *
 * `<ClientOnly>` skips server rendering entirely. The component only
 * mounts after hydration on the client, so browser APIs are always available.
 * `<ClientOnly>` 完全跳过服务端渲染。组件只在客户端水合后才挂载，
 * 所以浏览器 API 始终可用。
 *
 * ## Architecture Pattern — 架构模式
 *
 * Export a wrapper (LocalCountButton) that uses `<ClientOnly>`,
 * keep the actual logic in a private component (ClientSection).
 * This way the parent doesn't need to know about the client-only constraint.
 * 导出一个使用 `<ClientOnly>` 的包装组件（LocalCountButton），
 * 把实际逻辑放在私有组件（ClientSection）中。
 * 这样父组件不需要关心客户端渲染的限制。
 *
 * ## Alternative approach (not used) — 替代方案（未使用）
 *
 * `createClientOnlyFn` can mark individual functions as client-only,
 * but wrapping the entire component with `<ClientOnly>` is simpler
 * and avoids the need for extra API imports.
 * `createClientOnlyFn` 可以将单个函数标记为仅客户端执行，
 * 但用 `<ClientOnly>` 包裹整个组件更简单，不需要额外的 API 导入。
 */
export function LocalCountButton() {
  return (
    <ClientOnly fallback="loading">
      <ClientSection />
    </ClientOnly>
  )
}

/**
 * ClientSection — The actual client-side component
 * ClientSection — 实际的客户端组件
 *
 * ## Key patterns — 核心模式
 *
 * 1. `useState(loadCount)` — Lazy initialization: pass a function (not a
 *    function call) to useState. React calls it only once on mount,
 *    reading localStorage exactly once instead of on every re-render.
 *    延迟初始化：传入函数引用（不是函数调用结果）给 useState。
 *    React 只在组件挂载时调用一次，避免每次重渲染都读取 localStorage。
 *
 *    ✅ useState(loadCount)      — function reference, called once
 *    ❌ useState(loadCount())    — called immediately on every render
 *
 * 2. `useEffect` syncs state → localStorage. This is a "write-through"
 *    pattern: state is the source of truth, localStorage is the persistence layer.
 *    useEffect 将状态同步到 localStorage。这是"写穿"模式：
 *    state 是数据源，localStorage 是持久化层。
 *
 * 3. `setCount((c) => c + 1)` — Updater function pattern: always use
 *    the callback form when the new value depends on the previous value.
 *    This avoids stale closure issues.
 *    更新函数模式：当新值依赖旧值时，始终使用回调形式，避免闭包过期问题。
 */
function ClientSection() {
  const [count, setCount] = useState(loadCount)

  useEffect(() => {
    localStorage.setItem('count', count.toString())
  }, [count])

  return (
    <Button variant="outline" size="sm" onClick={() => setCount((c) => c + 1)}>
      {count}
    </Button>
  )
}

/**
 * Load count from localStorage — 从 localStorage 读取计数
 *
 * Used as useState's lazy initializer. Only runs on the client
 * (guaranteed by the <ClientOnly> wrapper above).
 * 作为 useState 的延迟初始化函数。只在客户端运行
 *（由上层的 <ClientOnly> 保证）。
 */
function loadCount() {
  const storeCount = localStorage.getItem('count')
  return storeCount ? parseInt(storeCount) : 0
}
