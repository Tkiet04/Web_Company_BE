import sendMail from './sendMail';
import { generateActivationToken } from './jwt';
import config from '../config';

/**
 * Sends activation email for a user
 */
export const sendActivationEmail = async (user: any): Promise<void> => {
  const activationToken = generateActivationToken(user);
  const activationLink = `${config.swagger.frontendUrl}/auth/activate?token=${activationToken}`;

  await sendMail({
    email: user.Email,
    subject: 'Activate Your PHUHOAFRESH Account',
    template: 'activation-mail',
    data: {
      user: { name: user.UserName },
      activationLink,
    },
  });
};

/**
 * Sends password reset email
 */
export const sendPasswordResetEmail = async (
  email: string,
  name: string,
  password: string
): Promise<void> => {
  await sendMail({
    email,
    subject: 'Password has been reset',
    template: 'reset-password',
    data: { name, password },
  });
};

/**
 * Generates a strong password
 */
export const generateStrongPassword = (): string => {
  const length = 12;
  const charset =
    'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$%^&*()_+-=<>?';
  let password = '';
  for (let i = 0, n = charset.length; i < length; ++i) {
    password += charset.charAt(Math.floor(Math.random() * n));
  }
  return password;
};
