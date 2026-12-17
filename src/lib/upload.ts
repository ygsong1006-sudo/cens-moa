import { writeFile, mkdir } from "fs/promises";
import path from "path";
import { getStore } from "@netlify/blobs";

const UPLOAD_ROOT = path.join(process.cwd(), "public", "uploads");
const MAX_SIZE_BYTES = 10 * 1024 * 1024; // 10MB

// 실행/스크립트 파일이나 무제한 크기 업로드가 그대로 공개 서빙되는 것을 막기 위한 화이트리스트
export const ALLOWED_EXT: Record<string, string> = {
  ".pdf": "application/pdf",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".gif": "image/gif",
  ".doc": "application/msword",
  ".docx": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
};

export type UploadResult = { ok: true; url: string; name: string } | { ok: false; error: string };

// Netlify에 배포된 서버리스 함수는 파일시스템이 읽기전용(EROFS)이라 로컬 디스크에 저장할 수
// 없음 — Netlify Blobs에 저장하고 /api/uploads/[...path] 라우트로 서빙함. 배포 환경 감지를
// process.env.NETLIFY 같은 특정 변수 이름에 의존하면(Next.js 런타임에 그 변수가 항상 전달된다는
// 보장이 없어 실제로 누락되는 사례가 있었음) 조용히 깨질 수 있으므로, 대신 Blobs 사용을 먼저
// "시도"해보고 컨텍스트가 없을 때만(로컬 개발) 파일시스템으로 폴백하는 방식으로 감지 자체를 없앰.
export async function saveUploadedFile(file: File, subDir: string): Promise<UploadResult> {
  const ext = path.extname(file.name).toLowerCase();
  if (!ALLOWED_EXT[ext]) {
    return { ok: false, error: "허용되지 않는 파일 형식입니다. (PDF, JPG, PNG, GIF, DOC, DOCX만 업로드 가능)" };
  }
  if (file.size > MAX_SIZE_BYTES) {
    return { ok: false, error: "파일 크기는 10MB를 초과할 수 없습니다." };
  }

  const safeName = `${Date.now()}_${Math.random().toString(36).slice(2, 8)}${ext}`;
  const arrayBuffer = await file.arrayBuffer();
  const key = `${subDir}/${safeName}`;

  try {
    const store = getStore("uploads");
    await store.set(key, arrayBuffer, { metadata: { contentType: ALLOWED_EXT[ext] } });
    return { ok: true, url: `/api/uploads/${key}`, name: file.name };
  } catch {
    // Netlify Blobs 컨텍스트가 없는 로컬 개발 환경 — 기존처럼 public/uploads에 그대로 저장
    const dir = path.join(UPLOAD_ROOT, subDir);
    await mkdir(dir, { recursive: true });
    await writeFile(path.join(dir, safeName), Buffer.from(arrayBuffer));
    return { ok: true, url: `/uploads/${subDir}/${safeName}`, name: file.name };
  }
}
