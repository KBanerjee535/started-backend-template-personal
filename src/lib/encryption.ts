import * as crypto from 'crypto';
import appEnv from 'src/env';

const algorithm = 'aes-256-cbc';
const key = crypto.scryptSync(appEnv.ENCRYPTION_KEY, 'salt', 32);
const iv = crypto.randomBytes(16);

export function encrypt(text: string): string {
  const cipher = crypto.createCipheriv(algorithm, key, iv);
  let encrypted = cipher.update(text, 'utf8', 'hex');
  encrypted += cipher.final('hex');
  return iv.toString('hex') + ':' + encrypted;
}

export function decrypt(text: string): string {
  const textParts = text.split(':');
  const ivPart = textParts.shift();

  if (!ivPart) {
    return '';
  }
  const iv = Buffer.from(ivPart, 'hex');
  const encryptedText = textParts.join(':');
  const decipher = crypto.createDecipheriv(algorithm, key, iv);
  let decrypted = decipher.update(encryptedText, 'hex', 'utf8');
  decrypted += decipher.final('utf8');
  return decrypted;
}