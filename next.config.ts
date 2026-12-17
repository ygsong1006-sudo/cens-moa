import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // src/lib/upload.ts의 10MB 파일 크기 제한과 맞춤 — 기본값(1MB)에서는
  // 정상 크기 첨부파일도 Server Action 바디 제한에 걸려 조용히 실패함
  experimental: {
    serverActions: {
      bodySizeLimit: "10mb",
    },
  },
  // Turbopack이 @prisma/client를 번들에 인라인하려다 네이티브 쿼리엔진 로더 경로를 놓쳐
  // Netlify Functions에서 "Cannot find module '@prisma/client-<hash>'" 런타임 에러가 남 —
  // Prisma는 번들링하지 않고 node_modules에서 그대로 require하도록 제외함
  serverExternalPackages: ["@prisma/client", ".prisma/client"],
};

export default nextConfig;
