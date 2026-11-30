import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { createPasswordResetToken } from '@/lib/password-reset';
import { sendPasswordResetEmail } from '@/lib/email';

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const email = typeof body?.email === 'string' ? body.email.trim() : '';

    if (!email) {
      return NextResponse.json(
        { error: 'Please enter your email address.' },
        { status: 400 }
      );
    }

    const user = await prisma.user.findFirst({
      where: {
        email: {
          equals: email,
          mode: 'insensitive',
        },
      },
    });

    if (user) {
      const token = createPasswordResetToken(user.id, user.password);

      const originHeader = req.headers.get('origin');
      const hostHeader = req.headers.get('host');
      const baseUrl =
        process.env.NEXTAUTH_URL?.replace(/\/$/, '') ||
        originHeader?.replace(/\/$/, '') ||
        (hostHeader ? `https://${hostHeader}` : 'https://broxbournefoodcentre.com');

      const resetUrl = `${baseUrl}/reset-password?token=${encodeURIComponent(token)}`;
      const emailResult = await sendPasswordResetEmail(user.email, resetUrl, user.name);

      if (!emailResult.success) {
        return NextResponse.json(
          { error: 'Unable to send reset email right now. Please try again later.' },
          { status: 500 }
        );
      }
    }

    // Return generic success response so account existence is not leaked
    return NextResponse.json({
      success: true,
      message:
        'If an account exists for that email address, we have sent a password reset link. Please check your inbox and spam folder.',
    });
  } catch (error) {
    console.error('Forgot password error:', error);
    return NextResponse.json(
      { error: 'An unexpected error occurred. Please try again.' },
      { status: 500 }
    );
  }
}
