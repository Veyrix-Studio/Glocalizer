import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { sentryVitePlugin } from '@sentry/bundler-plugins/vite'

// https://vite.dev/config/
export default defineConfig(({ isSsrBuild }) => {
  // Vercel 운영 환경에만 토큰이 있다. 프리렌더용 SSR 빌드는 브라우저에 나가지 않아 올리지 않는다.
  const upload = Boolean(process.env.SENTRY_AUTH_TOKEN) && !isSsrBuild
  return {
    plugins: [
      react(),
      tailwindcss(),
      // 플러그인은 마지막에 둔다.
      upload && sentryVitePlugin({
        org: process.env.SENTRY_ORG,
        project: process.env.SENTRY_PROJECT,
        authToken: process.env.SENTRY_AUTH_TOKEN,
        telemetry: false,
        // 업로드가 실패해도 소스맵은 배포하지 않는다.
        sourcemaps: { delete: true },
        // Sentry가 멈춰도 배포는 막지 않는다.
        errorHandler: (error) => console.warn(`Sentry 소스맵 업로드 실패: ${error.message}`),
      }),
    ],
    build: { sourcemap: upload ? 'hidden' as const : false },
  }
})
