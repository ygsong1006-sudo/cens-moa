import { writeFile, mkdir } from "fs/promises";
import path from "path";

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

// 업로드 파일은 서버 PC의 public/uploads 폴더에 저장하고 정적 파일로 서빙함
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

  const dir = path.join(UPLOAD_ROOT, subDir);
  await mkdir(dir, { recursive: true });
  await writeFile(path.join(dir, safeName), Buffer.from(arrayBuffer));
  return { ok: true, url: `/uploads/${subDir}/${safeName}`, name: file.name };
}
