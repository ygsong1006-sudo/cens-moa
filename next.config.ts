import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // src/lib/upload.ts의 10MB 파일 크기 제한과 맞춤 — 기본값(1MB)에서는
  // 정상 크기 첨부파일도 Server Action 바디 제한에 걸려 조용히 실패함
  experimental: {
    serverActions: {
      bodySizeLimit: "10mb",
    },
  },
  // Prisma는 번들에 넣지 않고 node_modules에서 그대로 require함(번들 시 쿼리엔진 경로를 못 찾는 문제 방지)
  serverExternalPackages: ["@prisma/client", ".prisma/client"],
};

export default nextConfig;
