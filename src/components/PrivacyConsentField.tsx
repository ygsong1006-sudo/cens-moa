"use client";

export function PrivacyConsentField() {
  return (
    <div className="border border-slate-200 rounded-xl p-3">
      <details className="text-xs text-slate-500">
        <summary className="cursor-pointer text-slate-600 font-medium">개인정보 수집·이용 동의 (필수) — 자세히 보기</summary>
        <div className="mt-2 space-y-1.5 leading-relaxed">
          <p>센터스토어(이하 &ldquo;회사&rdquo;)는 회원가입 및 서비스 제공을 위해 아래와 같이 개인정보를 수집·이용합니다.</p>
          <p>1. 수집·이용 목적: 회원 식별 및 가입의사 확인, 서비스(택배 접수·집화·배송·정산) 제공, 고객상담 및 민원처리</p>
          <p>2. 수집 항목: 성명, 아이디, 비밀번호, 연락처, 이메일 주소 (고객사는 사업자등록정보·집화지 주소, 수거기사는 차량번호·주소 포함)</p>
          <p>3. 보유 및 이용 기간: 회원 탈퇴 시까지 (단, 관계 법령에 따라 보존이 필요한 경우 해당 기간 동안 보관)</p>
          <p>4. 동의 거부 권리 및 불이익: 위 개인정보 수집·이용에 대한 동의를 거부할 권리가 있으나, 동의하지 않을 경우 회원가입 및 서비스 이용이 제한됩니다.</p>
          <p>5. 제공받는 자: 센터스토어</p>
        </div>
      </details>
      <label className="flex items-center gap-1.5 text-sm mt-2">
        <input type="checkbox" name="privacyConsent" value="1" required className="accent-brand-navy" />
        (필수) 개인정보 수집·이용에 동의합니다.
      </label>
    </div>
  );
}
