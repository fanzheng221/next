import { Resend } from 'resend';

// Lazy initialization to avoid build errors
let resendInstance: Resend | null = null;

export function getResendClient(): Resend {
  if (!process.env.RESEND_API_KEY) {
    throw new Error('RESEND_API_KEY is not defined');
  }
  if (!resendInstance) {
    resendInstance = new Resend(process.env.RESEND_API_KEY);
  }
  return resendInstance;
}

export async function sendVerificationEmail(email: string, token: string) {
  const verifyUrl = `${process.env.NEXTAUTH_URL}/api/auth/verify-email?token=${token}`;

  await getResendClient().emails.send({
    from: 'StoryForge AI <noreply@fzfy.online>',
    to: email,
    subject: '验证您的邮箱 - StoryForge AI',
    html: `
      <h2>欢迎来到 StoryForge AI!</h2>
      <p>请点击下方链接验证您的邮箱地址：</p>
      <a href="${verifyUrl}">验证邮箱</a>
      <p>此链接将在24小时后过期。</p>
    `,
  });
}

export async function sendPasswordResetEmail(email: string, token: string) {
  const resetUrl = `${process.env.NEXTAUTH_URL}/reset-password?token=${token}`;

  await getResendClient().emails.send({
    from: 'StoryForge AI <noreply@fzfy.online>',
    to: email,
    subject: '重置密码 - StoryForge AI',
    html: `
      <h2>重置您的密码</h2>
      <p>请点击下方链接重置您的密码：</p>
      <a href="${resetUrl}">重置密码</a>
      <p>此链接将在1小时后过期。</p>
      <p>如果您没有请求重置密码，请忽略此邮件。</p>
    `,
  });
}
