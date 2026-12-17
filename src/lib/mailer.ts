import nodemailer from "nodemailer";

// SMTP_HOST 등 환경변수가 설정되지 않은 개발 환경에서는 실제 발송 대신 서버 콘솔에 내용만 출력함 —
// 운영 전 실제 메일서버(SMTP_HOST/PORT/USER/PASS, MAIL_FROM)를 .env에 설정하면 그대로 실발송으로 전환됨.
function getTransport() {
  const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS } = process.env;
  if (!SMTP_HOST) return null;
  return nodemailer.createTransport({
    host: SMTP_HOST,
    port: Number(SMTP_PORT ?? 587),
    secure: Number(SMTP_PORT ?? 587) === 465,
    auth: SMTP_USER ? { user: SMTP_USER, pass: SMTP_PASS } : undefined,
  });
}

export async function sendMail(to: string, subject: string, text: string): Promise<void> {
  const transport = getTransport();
  if (!transport) {
    console.log(`[mailer] SMTP 미설정 — 메일 발송 대신 콘솔에 출력합니다.\nTo: ${to}\nSubject: ${subject}\n${text}`);
    return;
  }
  try {
    await transport.sendMail({
      from: process.env.MAIL_FROM ?? "CENS-택배모아 <no-reply@centerstore.local>",
      to,
      subject,
      text,
    });
  } catch (err) {
    // 메일 발송 실패가 계정 승인/발급 자체를 막으면 안 되므로 로그만 남기고 흐름은 계속 진행
    console.error("[mailer] 메일 발송 실패:", err);
  }
}

export async function sendInitialPasswordMail(to: string, loginId: string, password: string): Promise<void> {
  await sendMail(
    to,
    "[CENS-택배모아] 계정 초기 비밀번호 안내",
    `안녕하세요. CENS-택배모아입니다.\n\n아이디: ${loginId}\n초기 비밀번호: ${password}\n\n최초 로그인 시 비밀번호 변경이 요구됩니다.`
  );
}
