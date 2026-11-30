import nodemailer from 'nodemailer';

const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS,
    },
});

export const sendOrderNotification = async (order: any, items: any[]) => {
    const notifyTo = process.env.EMAIL_NOTIFY_TO?.split(',') || [];

    if (notifyTo.length === 0) {
        console.warn('No notification emails configured.');
        return;
    }

    const formatCurrency = (amount: number) => {
        return new Intl.NumberFormat('en-GB', { style: 'currency', currency: 'GBP' }).format(amount);
    };

    const itemsHtml = items.map((item) => `
        <tr>
            <td style="padding: 8px; border-bottom: 1px solid #ddd;">${item.name || 'Product'} ${item.variantName ? `(${item.variantName})` : ''}</td>
            <td style="padding: 8px; border-bottom: 1px solid #ddd; text-align: center;">${item.quantity}</td>
            <td style="padding: 8px; border-bottom: 1px solid #ddd; text-align: right;">${formatCurrency(item.price || item.priceAtBuy)}</td>
        </tr>
    `).join('');

    const htmlContent = `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; color: #333;">
            <h2 style="color: #047857; text-align: center;">YENİ SİPARİŞ GELDİ! 🎉</h2>
            
            <div style="background-color: #f3f4f6; padding: 16px; border-radius: 8px; margin-bottom: 24px;">
                <h3 style="margin-top: 0; color: #111827;">Sipariş Özeti (#${order.orderNumber})</h3>
                <p><strong>Müşteri:</strong> ${order.guestEmail || 'Üye Müşteri'}</p>
                <p><strong>Teslimat Adresi:</strong> ${order.deliveryAddress}</p>
                <p><strong>Teslimat Zamanı:</strong> ${order.deliveryTimePref || 'Belirtilmedi'}</p>
                <p><strong>Ödeme Yöntemi:</strong> ${order.paymentMethod}</p>
                <p><strong>Toplam Tutar:</strong> ${formatCurrency(order.totalAmount)}</p>
            </div>

            <h3 style="color: #111827;">Sepet İçeriği</h3>
            <table style="width: 100%; border-collapse: collapse; margin-bottom: 24px;">
                <thead>
                    <tr style="background-color: #f9fafb;">
                        <th style="padding: 8px; text-align: left; border-bottom: 2px solid #ddd;">Ürün</th>
                        <th style="padding: 8px; text-align: center; border-bottom: 2px solid #ddd;">Adet</th>
                        <th style="padding: 8px; text-align: right; border-bottom: 2px solid #ddd;">Birim Fiyat</th>
                    </tr>
                </thead>
                <tbody>
                    ${itemsHtml}
                </tbody>
            </table>

            <p style="text-align: center; font-size: 14px; color: #6b7280; margin-top: 32px;">
                Bu e-posta Broxbourne Food Centre web sitesinden otomatik olarak gönderilmiştir.
            </p>
        </div>
    `;

    try {
        const mailOptions = {
            from: `"Broxbourne Web Sipariş" <${process.env.EMAIL_USER}>`,
            to: notifyTo.join(', '),
            subject: `🚨 YENİ SİPARİŞ: #${order.orderNumber} - ${formatCurrency(order.totalAmount)}`,
            html: htmlContent,
        };

        const info = await transporter.sendMail(mailOptions);
        console.log('Order notification email sent:', info.messageId);
        return { success: true, messageId: info.messageId };
    } catch (error) {
        console.error('Error sending order notification email:', error);
        return { success: false, error };
    }
};

export const sendPasswordResetEmail = async (
    toEmail: string,
    resetUrl: string,
    userName?: string | null
) => {
    if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) {
        console.error('EMAIL_USER or EMAIL_PASS is not configured.');
        return { success: false, error: 'Email service is not configured.' };
    }

    const greeting = userName ? `Hi ${userName},` : 'Hello,';

    const htmlContent = `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; color: #1f2937; padding: 24px; border: 1px solid #e5e7eb; border-radius: 12px;">
            <h2 style="color: #047857; text-align: center; margin-bottom: 24px;">Reset Your Password</h2>
            <p style="font-size: 15px; line-height: 1.6;">${greeting}</p>
            <p style="font-size: 15px; line-height: 1.6;">
                We received a request to reset the password for your <strong>Broxbourne Food Centre</strong> account.
                Click the button below to choose a new password:
            </p>
            <div style="text-align: center; margin: 32px 0;">
                <a href="${resetUrl}" style="display: inline-block; background-color: #000000; color: #ffffff; text-decoration: none; font-weight: bold; padding: 14px 28px; border-radius: 8px; font-size: 15px;">
                    Reset Password
                </a>
            </div>
            <p style="font-size: 13px; color: #6b7280; line-height: 1.6;">
                This link will expire in <strong>1 hour</strong> and can only be used once. If you didn&apos;t request a password reset, you can safely ignore this email.
            </p>
            <p style="font-size: 12px; color: #9ca3af; word-break: break-all; margin-top: 24px; border-top: 1px solid #e5e7eb; padding-top: 16px;">
                If the button doesn&apos;t work, copy and paste this link into your browser:<br />
                <a href="${resetUrl}" style="color: #047857;">${resetUrl}</a>
            </p>
        </div>
    `;

    try {
        const info = await transporter.sendMail({
            from: `"Broxbourne Food Centre" <${process.env.EMAIL_USER}>`,
            to: toEmail,
            subject: 'Reset your password — Broxbourne Food Centre',
            html: htmlContent,
        });
        console.log('Password reset email sent:', info.messageId);
        return { success: true, messageId: info.messageId };
    } catch (error) {
        console.error('Error sending password reset email:', error);
        return { success: false, error };
    }
};
