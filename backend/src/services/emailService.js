import { MailtrapClient } from 'mailtrap';
import { config } from '../config/index.js';

const TOKEN = config.email.pass; // Le token API Mailtrap

const client = new MailtrapClient({ token: TOKEN });

const sender = {
  email: 'hello@demomailtrap.co',
  name: 'SchoolPro v2',
};

export const emailService = {
  // Email de bienvenue
  sendWelcome: async (to, name, role, password) => {
    await client.send({
      from: sender,
      to: [{ email: to }],
      subject: `Bienvenue sur SchoolPro v2, ${name} !`,
      html: `
        <div style="font-family: Arial; max-width: 600px; margin: auto; padding: 20px; border: 1px solid #e0e0e0; border-radius: 10px;">
          <div style="text-align: center; background: #2563eb; padding: 20px; border-radius: 10px 10px 0 0;">
            <h1 style="color: white; margin: 0;">SchoolPro v2</h1>
          </div>
          <div style="padding: 20px;">
            <h2>Bienvenue ${name} ! 🎉</h2>
            <p>Votre compte a été créé avec succès.</p>
            <table style="width: 100%; border-collapse: collapse; margin: 20px 0;">
              <tr><td style="padding: 8px;"><strong>Email :</strong></td><td style="padding: 8px;">${to}</td></tr>
              <tr><td style="padding: 8px;"><strong>Mot de passe :</strong></td><td style="padding: 8px;">${password}</td></tr>
              <tr><td style="padding: 8px;"><strong>Rôle :</strong></td><td style="padding: 8px;">${role}</td></tr>
            </table>
            <a href="http://localhost:5173/login" style="display: inline-block; background: #2563eb; color: white; padding: 12px 30px; text-decoration: none; border-radius: 5px;">Se connecter</a>
          </div>
        </div>
      `,
      category: 'Welcome',
    });
  },

  // Rappel de paiement
  sendPaymentReminder: async (to, studentName, amount, dueDate) => {
    await client.send({
      from: sender,
      to: [{ email: to }],
      subject: `⚠️ Rappel de paiement - ${studentName}`,
      html: `
        <div style="font-family: Arial; max-width: 600px; margin: auto; padding: 20px; border: 1px solid #e0e0e0; border-radius: 10px;">
          <h2 style="color: #f59e0b;">Rappel de paiement</h2>
          <p>Un paiement est en attente pour <strong>${studentName}</strong>.</p>
          <p style="font-size: 24px; color: #f59e0b; font-weight: bold;">${amount} MAD</p>
          <p>Échéance : ${new Date(dueDate).toLocaleDateString('fr-FR')}</p>
          <p>Merci de régulariser rapidement.</p>
        </div>
      `,
      category: 'Payment Reminder',
    });
  },

  // Bulletin scolaire
  sendBulletin: async (to, studentName, average, mention) => {
    await client.send({
      from: sender,
      to: [{ email: to }],
      subject: `📄 Bulletin scolaire - ${studentName}`,
      html: `
        <div style="font-family: Arial; max-width: 600px; margin: auto; padding: 20px; border: 1px solid #e0e0e0; border-radius: 10px;">
          <h2 style="color: #2563eb;">Bulletin scolaire</h2>
          <p>Élève : <strong>${studentName}</strong></p>
          <div style="text-align: center; margin: 30px 0;">
            <p style="font-size: 48px; color: #2563eb; font-weight: bold; margin: 0;">${average}/20</p>
            <p style="color: #10b981; font-weight: bold; font-size: 18px;">${mention}</p>
          </div>
          <a href="http://localhost:5173/reports" style="display: inline-block; background: #2563eb; color: white; padding: 12px 30px; text-decoration: none; border-radius: 5px;">Voir le bulletin</a>
        </div>
      `,
      category: 'Bulletin',
    });
  },

  // Email générique
  sendNotification: async (to, subject, message) => {
    await client.send({
      from: sender,
      to: [{ email: to }],
      subject,
      text: message,
      category: 'Notification',
    });
  },

  // Test
  sendTest: async (to) => {
    await client.send({
      from: sender,
      to: [{ email: to }],
      subject: 'Test SchoolPro v2',
      text: 'Si tu reçois cet email, le système de notifications fonctionne ! ✅',
      category: 'Test',
    });
  },
};