// Type-only re-export of the gateway's tRPC router. This is the one
// intentional exception to "packages/* never import from apps/*": the type
// is erased at compile time (import type), so there's no runtime coupling —
// clients (apps/mobile, apps/tv) get end-to-end type safety without pulling
// in any gateway server code. This is the standard tRPC monorepo pattern.
export type { AppRouter } from "../../../apps/gateway/src/trpc/router.js";
