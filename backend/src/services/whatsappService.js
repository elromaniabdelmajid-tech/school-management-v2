import twilio from 'twilio';
import { config } from '../config/index.js';

const client = twilio(config.twilio.accountSid, config.twilio.authToken);

const WHATSAPP_FROM = 'whatsapp:+14155238886';

export const whatsappService = {
  sendMessage: async (to, message) => {
    try {
      const response = await client.messages.create({
        from: WHATSAPP_FROM,
        to: `whatsapp:${to}`,
        body: message,
      });
      console.log('✅ WhatsApp envoyé :', response.sid);
      return { success: true, sid: response.sid };
    } catch (error) {
      console.error('❌ WhatsApp error:', error.message);
      throw error;
    }
  },

  sendPaymentReminder: async (to, studentName, amount, dueDate) => {
    const message = `🏫 *SchoolPro v2* - Rappel de paiement\n\nÉlève : *${studentName}*\nMontant : *${amount} MAD*\nÉchéance : ${new Date(dueDate).toLocaleDateString('fr-FR')}\n\nMerci de régulariser rapidement.`;
    return whatsappService.sendMessage(to, message);
  },

  sendBulletin: async (to, studentName, average, mention) => {
    const message = `📄 *Bulletin scolaire*\n\nÉlève : *${studentName}*\nMoyenne : *${average}/20*\nMention : *${mention}*\n\nConsultez le bulletin sur l'application.`;
    return whatsappService.sendMessage(to, message);
  },

  sendWelcome: async (to, name) => {
    const message = `🎉 Bienvenue *${name}* sur SchoolPro v2 !\n\nVotre compte a été créé avec succès.`;
    return whatsappService.sendMessage(to, message);
  },

  sendCustom: async (to, message) => {
    return whatsappService.sendMessage(to, message);
  },
};