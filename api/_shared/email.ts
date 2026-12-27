/**
 * Resend transactional email adapter — delivers the report's unique link after payment.
 * The buyer's email address is used once here and never stored by SajuMemo.
 */
import type { Lang } from '../../src/engine/types';
import type { Env } from './env';
import type { FetchLike } from './llm';

export class EmailError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.name = 'EmailError';
    this.status = status;
  }
}

export function isValidEmail(value: unknown): value is string {
  return typeof value === 'string' && value.length <= 254 && /^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]{2,}$/.test(value.trim());
}

export interface ReportEmailInput {
  to: string;
  lang: Lang;
  productName: string;
  url: string;
  ttlDays: number;
}

const SUBJECT: Record<Lang, (product: string) => string> = {
  ko: (p) => `[SajuMemo] ${p} 리포트 링크가 도착했어요`,
  en: (p) => `[SajuMemo] Your ${p} report link`,
  ja: (p) => `[SajuMemo] ${p} レポートのリンクが届きました`,
};

const BODY: Record<Lang, (p: string, url: string, days: number) => string> = {
  ko: (p, url, days) =>
    [
      'SajuMemo를 찾아 주셔서 고마워요.',
      '',
      `결제가 확인되어 ${p} 리포트를 만들 수 있는 링크를 보내드립니다.`,
      '아래 주소를 열고, 화면의 안내에 따라 이 기기에서 계산한 사주로 리포트를 완성해 주세요.',
      '',
      url,
      '',
      '· 이 링크는 나만의 열람 주소예요. 다른 사람에게 보내지 마세요.',
      `· 리포트는 ${days}일 동안 보관된 뒤 자동으로 삭제돼요.`,
      '· 리포트 화면에서 언제든 데이터를 바로 삭제할 수 있어요.',
      '',
      '재미와 자기이해를 위한 콘텐츠이오니, 의료·법률·투자 같은 전문 조언으로 받아들이지 마세요.',
    ].join('\n'),
  en: (p, url, days) =>
    [
      'Thank you for choosing SajuMemo.',
      '',
      `Your payment is confirmed. Here is the link to build your ${p} report.`,
      'Open it and follow the prompt to finish the report from the chart calculated on this device.',
      '',
      url,
      '',
      '· This link is your private reading address — please do not share it.',
      `· The report is kept for ${days} days and then deleted automatically.`,
      '· You can delete the data at any time from the report screen.',
      '',
      'This content is for self-reflection and enjoyment — not medical, legal or investment advice.',
    ].join('\n'),
  ja: (p, url, days) =>
    [
      'SajuMemoをご利用いただきありがとうございます。',
      '',
      `お支払いが確認できましたので、${p} レポートをお作りいただくリンクをお送りします。`,
      'リンクを開き、画面の案内に沿ってこの端末で計算した命式からレポートを完成させてください。',
      '',
      url,
      '',
      '・このリンクはあなただけの閲覧用アドレスです。ほかの人に送らないでください。',
      `・レポートは${days}日間保管されたあと、自動で削除されます。`,
      '・レポートの画面からいつでもデータをすぐに削除できます。',
      '',
      '自分を知るための娯楽コンテンツです。医療・法律・投資などの専門的な助言として受け取らないでください。',
    ].join('\n'),
};

export async function sendReportLinkEmail(
  env: Env,
  input: ReportEmailInput,
  fetchImpl: FetchLike = fetch,
  timeoutMs = 15000,
): Promise<{ id: string }> {
  return sendResendEmail(env, { to: input.to, subject: SUBJECT[input.lang](input.productName), text: BODY[input.lang](input.productName, input.url, input.ttlDays) }, fetchImpl, timeoutMs);
}

// --- Free public report link (no payment wording) ------------------------------------------

const FREE_SUBJECT: Record<Lang, (product: string) => string> = {
  ko: (p) => `[SajuMemo] ${p} 리포트 링크가 도착했어요`,
  en: (p) => `[SajuMemo] Your ${p} report link`,
  ja: (p) => `[SajuMemo] ${p} レポートのリンクが届きました`,
};

const FREE_BODY: Record<Lang, (p: string, url: string, days: number) => string> = {
  ko: (p, url, days) =>
    [
      'SajuMemo를 찾아 주셔서 고마워요.',
      '',
      `무료 ${p} 리포트를 만들었어요. 아래 주소에서 언제든 다시 열어 볼 수 있어요.`,
      '',
      url,
      '',
      '· 이 링크는 나만의 열람 주소예요. 다른 사람에게 보내지 마세요.',
      `· 리포트는 ${days}일 동안 보관된 뒤 자동으로 삭제돼요.`,
      '· 리포트 화면에서 언제든 데이터를 바로 삭제할 수 있어요.',
      '',
      '재미와 자기이해를 위한 콘텐츠이오니, 의료·법률·투자 같은 전문 조언으로 받아들이지 마세요.',
    ].join('\n'),
  en: (p, url, days) =>
    [
      'Thank you for choosing SajuMemo.',
      '',
      `Your free ${p} is ready. Open the link below to read it again any time.`,
      '',
      url,
      '',
      '· This link is your private reading address — please do not share it.',
      `· The report is kept for ${days} days and then deleted automatically.`,
      '· You can delete the data at any time from the report screen.',
      '',
      'This content is for self-reflection and enjoyment — not medical, legal or investment advice.',
    ].join('\n'),
  ja: (p, url, days) =>
    [
      'SajuMemoをご利用いただきありがとうございます。',
      '',
      `無料の ${p} ができました。下のリンクからいつでも見返せます。`,
      '',
      url,
      '',
      '・このリンクはあなただけの閲覧用アドレスです。ほかの人に送らないでください。',
      `・レポートは${days}日間保管されたあと、自動で削除されます。`,
      '・レポートの画面からいつでもデータをすぐに削除できます。',
      '',
      '自分を知るための娯楽コンテンツです。医療・法律・投資などの専門的な助言として受け取らないでください。',
    ].join('\n'),
};

/** Free report link email — same Resend path, copy that does not mention a payment. */
export async function sendFreeReportLinkEmail(
  env: Env,
  input: ReportEmailInput,
  fetchImpl: FetchLike = fetch,
  timeoutMs = 15000,
): Promise<{ id: string }> {
  return sendResendEmail(env, { to: input.to, subject: FREE_SUBJECT[input.lang](input.productName), text: FREE_BODY[input.lang](input.productName, input.url, input.ttlDays) }, fetchImpl, timeoutMs);
}

async function sendResendEmail(
  env: Env,
  message: { to: string; subject: string; text: string },
  fetchImpl: FetchLike = fetch,
  timeoutMs = 15000,
): Promise<{ id: string }> {
  const apiKey = env.RESEND_API_KEY;
  if (!apiKey) throw new EmailError(503, 'RESEND_API_KEY is not configured.');
  if (!isValidEmail(message.to)) throw new EmailError(400, 'Buyer email is not a valid address.');

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    let res: Response;
    try {
      res = await fetchImpl('https://api.resend.com/emails', {
        method: 'POST',
        headers: { 'content-type': 'application/json', authorization: `Bearer ${apiKey}` },
        body: JSON.stringify({
          from: env.RESEND_FROM || 'SajuMemo <onboarding@resend.dev>',
          to: [message.to.trim()],
          subject: message.subject,
          text: message.text,
        }),
        signal: controller.signal,
      });
    } catch {
      throw new EmailError(502, 'Email provider could not be reached.');
    }
    if (!res.ok) throw new EmailError(502, `Email provider responded with ${res.status}.`);
    let id = '';
    try {
      const data = (await res.json()) as { id?: string };
      id = typeof data.id === 'string' ? data.id : '';
    } catch {
      /* accepted without body */
    }
    return { id };
  } finally {
    clearTimeout(timer);
  }
}
