import nodemailer, { Transporter } from 'nodemailer';
import ejs from 'ejs';
import path from 'path';
import dotenv from 'dotenv';
dotenv.config();

interface EmailOptions {
  email: string;
  subject: string;
  template: string;
  data: { [key: string]: unknown };
}

// Create a reusable transporter object using SMTP transport
let transporter: Transporter | null = null;

const getTransporter = (): Transporter => {
  if (!transporter) {
    transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: parseInt('587'),
      auth: {
        user: process.env.SMTP_EMAIL,
        pass: process.env.SMTP_PASSWORD,
      },
      // Add connection pooling for better performance
      pool: true,
      maxConnections: 5,
      maxMessages: 100,
    });
  }
  return transporter;
};

const sendMail = async (options: EmailOptions): Promise<void> => {
  const { email, subject, template, data } = options;

  // get the path to the email template file
  const templatePath = path.join(__dirname, '../../mails', `${template}.ejs`);

  // render the email template with EJS, including subject in data
  const html: string = await ejs.renderFile(templatePath, { ...data, subject });

  const mailOptions = {
    from: process.env.SMTP_EMAIL,
    to: email,
    subject,
    html,
  };

  const mailTransporter = getTransporter();
  await mailTransporter.sendMail(mailOptions);
};

export default sendMail;
