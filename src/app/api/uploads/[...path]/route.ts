import { NextResponse } from "next/server";
import { getStore } from "@netlify/blobs";

// Netlify Blobs에 저장된 업로드 파일(사업자등록증 등 첨부자료)을 서빙함 — src/lib/upload.ts의
// saveUploadedFile()이 Netlify 배포 환경에서 발급하는 /api/uploads/... URL이 이 라우트로 옴
export async function GET(_request: Request, { params }: { params: Promise<{ path: string[] }> }) {
  const { path: segments } = await params;
  const key = segments.join("/");

  const store = getStore("uploads");
  const result = await store.getWithMetadata(key, { type: "arrayBuffer" });
  if (!result) {
    return new NextResponse("Not found", { status: 404 });
  }

  const contentType = (result.metadata?.contentType as string | undefined) ?? "application/octet-stream";
  return new NextResponse(result.data, {
    headers: {
      "content-type": contentType,
      "cache-control": "private, max-age=31536000, immutable",
    },
  });
}
