import { Injectable, OnModuleInit } from '@nestjs/common';
import nodemailer from 'nodemailer';
import hbs from 'hbs';
import { join } from 'path';
import { readFileSync, readdirSync } from 'fs';
import appEnv from 'src/env';
import { PrismaService } from 'src/prisma/prisma.service';
import { AppSettingKey, AppSettings, EmailMethodEnum } from '@prisma/client';
import { SendEmailCommand, SESClient } from '@aws-sdk/client-ses';
import { decrypt } from 'src/lib/encryption';

interface ISendEmailInput {
  to: string;
  subject: string;
  templateName: string;
  context: any;
}

@Injectable()
export class MailerService implements OnModuleInit {
  private hbs: typeof Handlebars;
  private sesClient: SESClient;
  private emailMethod: 'smtp' | 'ses' | 'defaultMailHog' = 'defaultMailHog';
  private smtpConfig: { host: string; port: number; user: string; pass: string } | null = null;
  private sesConfig: { accessKeyId: string; secretAccessKey: string; region: string } | null = null;

  constructor(private readonly prismaService: PrismaService) {}
  async onModuleInit() {
    this.hbs = hbs.handlebars;
    this.registerPartials();
    await this.loadAppSettings(); // Load once on startup
  }

  // we can call this method whenever app settings are updated
  public async refreshSettings() {
    await this.loadAppSettings();
  }

  async sendMail({ to, subject, templateName, context }: ISendEmailInput) {
    if (
      this.emailMethod === 'smtp' &&
      this.smtpConfig &&
      this.smtpConfig.host &&
      this.smtpConfig.port &&
      this.smtpConfig.user &&
      this.smtpConfig.pass
    ) {
      context = {
        ...context,
        backendUrl: appEnv.BACKEND_URL,
        frontendUrl: appEnv.FRONTEND_URL,
      };
      const html = this.compileTemplate(templateName, context);
      return this.sendSmtpEmail({ to, subject, html }, this.smtpConfig);
    } else if (
      this.emailMethod === 'ses' &&
      this.sesConfig &&
      !this.sesConfig.accessKeyId &&
      this.sesConfig.secretAccessKey &&
      this.sesConfig.region
    ) {
      const html = this.compileTemplate(templateName, context);
      return this.sendSesEmail({ to, subject, html });
    } else {
      const html = this.compileTemplate(templateName, context);
      return this.sendSmtpEmail({ to, subject, html });
    }
  }

  private async sendSmtpEmail({ to, subject, html }: { to: string; subject: string; html: string }, smtpConfig?: any) {
    const config = smtpConfig ?? {
      host: appEnv.SMTP_HOST,
      port: appEnv.SMTP_PORT,
      user: appEnv.SMTP_USER,
      pass: appEnv.SMTP_PASSWORD,
    };
    console.log(config);
    const transporter = nodemailer.createTransport({
      debug: true,
      logger: true,
      host: config.host,
      port: config.port,
      auth: { user: config.user, pass: config.pass },
    });

    const mailOptions = {
      from: `"${appEnv.MAIL_FROM_USER}" ${appEnv.MAIL_FROM_EMAIL}`,
      to,
      subject,
      html,
    };

    try {
      const info = await transporter.sendMail(mailOptions);
      console.log('Email sent: ' + info.response);
      return info.response;
    } catch (error) {
      console.error('Error sending SMTP email:', error);
      throw error;
    }
  }

  private async sendSesEmail({ to, subject, html }: { to: string; subject: string; html: string }) {
    const command = new SendEmailCommand({
      Destination: { ToAddresses: [to] },
      Message: {
        Body: {
          Html: { Charset: 'UTF-8', Data: html },
        },
        Subject: { Charset: 'UTF-8', Data: subject },
      },
      Source: appEnv.MAIL_FROM_EMAIL,
    });

    try {
      const res = await this.sesClient.send(command);
      console.log('SES Email sent:', res);
      return 'SES email sent successfully';
    } catch (error) {
      console.error('Failed to send SES email.', error);
      throw error;
    }
  }

  private registerPartials() {
    const partialsDir = join(__dirname, '..', '..', 'public', 'templates', 'partials');
    const filenames = readdirSync(partialsDir);

    filenames.forEach((filename) => {
      const partialName = filename.split('.')[0];
      const filePath = join(partialsDir, filename);
      const partialTemplate = readFileSync(filePath, 'utf8');
      hbs.registerPartial(partialName, partialTemplate); // Register each partial
    });
  }
  private compileTemplate(templateName: string, context: any): string {
    const filePath = join(__dirname, '..', '..', 'public', 'templates', `${templateName}.hbs`);
    const source = readFileSync(filePath, 'utf8');
    const template = this.hbs.compile(source);
    return template(context);
  }

  private async loadAppSettings() {
    const settings = await this.prismaService.appSettings.findMany({
      where: { emailMethod: { not: null } },
    });
    if (settings.every((s) => s.emailMethod === EmailMethodEnum.SMTP)) {
      this.emailMethod = 'smtp';
    } else if (settings.every((s) => s.emailMethod === EmailMethodEnum.SES)) {
      this.emailMethod = 'ses';
    } else {
      this.emailMethod = 'defaultMailHog';
    }

    if (this.emailMethod === 'smtp') {
      this.smtpConfig = {
        host: this.getDecryptedSetting(settings, AppSettingKey.SMTP_HOST),
        port: parseInt(this.getDecryptedSetting(settings, AppSettingKey.SMTP_PORT)),
        user: this.getDecryptedSetting(settings, AppSettingKey.SMTP_USER),
        pass: this.getDecryptedSetting(settings, AppSettingKey.SMTP_PASSWORD),
      };
    } else if (this.emailMethod === 'ses') {
      this.sesConfig = {
        accessKeyId: this.getDecryptedSetting(settings, AppSettingKey.SES_KEY),
        secretAccessKey: this.getDecryptedSetting(settings, AppSettingKey.SES_SECRET),
        region: this.getDecryptedSetting(settings, AppSettingKey.SES_REGION),
      };
      this.sesClient = new SESClient({
        credentials: {
          accessKeyId: this.sesConfig.accessKeyId,
          secretAccessKey: this.sesConfig.secretAccessKey,
        },
        region: this.sesConfig.region,
      });
    }
  }

  // get decrypted value
  private getDecryptedSetting(settings: AppSettings[], key: AppSettingKey): string {
    const item = settings.find((s) => s.key === key);
    if (!item) return '';
    return item.isSecret ? decrypt(item.value) : item.value;
  }
}
