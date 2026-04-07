import { defineConfig } from 'vite'
import { devtools } from '@tanstack/devtools-vite'
import tsconfigPaths from 'vite-tsconfig-paths'

import { tanstackStart } from '@tanstack/react-start/plugin/vite'

import viteReact from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

const config = defineConfig({
  plugins: [
    devtools(),
    tsconfigPaths({ projects: ['./tsconfig.json'] }),
    tailwindcss(),
    tanstackStart(),
    viteReact(),
  ],
  /**
   * Fix: TanStack Start known bug — AsyncLocalStorage leaks into client bundle
   * 修复：TanStack Start 已知 bug — AsyncLocalStorage 泄漏到客户端 bundle
   *
   * @tanstack/start-storage-context imports `node:async_hooks` (AsyncLocalStorage)
   * at the top level. Without this config, Vite externalizes it for browser compatibility,
   * but the module still ends up in the client bundle, causing:
   *   "TypeError: AsyncLocalStorage is not a constructor"
   * This breaks createServerFn's client-side RPC mechanism, making all POST
   * server functions (insert, update, delete) silently fail.
   *
   * @tanstack/start-storage-context 在顶层导入了 `node:async_hooks`（AsyncLocalStorage）。
   * 如果不加这个配置，Vite 会为了浏览器兼容性将其外部化，但该模块仍然会出现在客户端 bundle 中，
   * 导致 "TypeError: AsyncLocalStorage is not a constructor" 错误。
   * 这会破坏 createServerFn 的客户端 RPC 机制，使所有 POST 类型的
   * server function（增、改、删）静默失败。
   *
   * @see https://github.com/TanStack/router/issues/4729
   * @see https://github.com/TanStack/router/issues/5006
   */
  ssr: {
    noExternal: ['@tanstack/start-storage-context'],
  },
})

export default config
