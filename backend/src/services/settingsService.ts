import prisma from '../config/database';
import { UpdateSettingsInput } from '../utils/validation';
import { ApiError } from '../middleware/errorHandler';

export class SettingsService {
  async getAllSettings() {
    const settings = await prisma.settings.findMany({
      orderBy: {
        key: 'asc'
      }
    });

    // Convert to key-value object for easier use
    const settingsMap = settings.reduce((acc, setting) => {
      acc[setting.key] = setting.value;
      return acc;
    }, {} as Record<string, string>);

    return {
      settings: settingsMap,
      raw: settings
    };
  }

  async getSettingByKey(key: string) {
    const setting = await prisma.settings.findUnique({
      where: { key }
    });

    if (!setting) {
      throw new ApiError('Setting not found', 404);
    }

    return setting;
  }

  async updateSetting(key: string, value: string | null) {
    console.log(`🔧 SettingsService.updateSetting: ${key} = ${value}`);
    
    if (value === null) {
      // For null values, delete the setting entirely
      console.log(`🔧 Deleting setting ${key} (null value = disabled)`);
      try {
        await prisma.settings.delete({
          where: { key }
        });
        console.log(`🔧 Setting ${key} deleted successfully`);
        return { key, value: null, deleted: true };
      } catch (error) {
        // Setting might not exist, that's okay
        console.log(`🔧 Setting ${key} didn't exist, no need to delete`);
        return { key, value: null, deleted: false };
      }
    } else {
      // For non-null values, upsert normally
      const setting = await prisma.settings.upsert({
        where: { key },
        update: { value },
        create: { key, value }
      });
      
      console.log(`🔧 SettingsService.updateSetting result:`, setting);
      return setting;
    }
  }

  async updateMultipleSettings(updates: Array<{key: string; value: string | null}>) {
    console.log(`🔧 SettingsService.updateMultipleSettings:`, updates);
    
    const results = await Promise.all(
      updates.map(({ key, value }) => this.updateSetting(key, value))
    );

    console.log(`🔧 SettingsService.updateMultipleSettings results:`, results);
    return results;
  }

  async deleteSetting(key: string) {
    const existingSetting = await prisma.settings.findUnique({
      where: { key }
    });

    if (!existingSetting) {
      throw new ApiError('Setting not found', 404);
    }

    await prisma.settings.delete({
      where: { key }
    });

    return { message: 'Setting deleted successfully' };
  }

  async getApplicationSettings() {
    const settings = await this.getAllSettings();
    
    // Return structured application settings
    return {
      app: {
        name: settings.settings.app_name || 'Network Management System',
        version: '1.0.0'
      },
      monitoring: {
        maxNodes: parseInt(settings.settings.max_nodes || '1000', 10),
        pingInterval: parseInt(settings.settings.ping_interval || '60', 10),
        snmpTimeout: parseInt(settings.settings.snmp_timeout || '5000', 10),
        logRetentionDays: parseInt(settings.settings.log_retention_days || '30', 10),
        metricRetentionDays: parseInt(settings.settings.metric_retention_days || '30', 10)
      },
      notifications: {
        emailEnabled: !!(settings.settings.notification_email && settings.settings.notification_email.trim() !== ''),
        notificationEmail: settings.settings.notification_email || '',
        smtpHost: settings.settings.smtp_host || '',
        smtpPort: parseInt(settings.settings.smtp_port || '587', 10)
      },
      dashboard: {
        refreshInterval: parseInt(settings.settings.dashboard_refresh_interval || '30', 10),
        showLatencyChart: settings.settings.show_latency_chart !== 'false',
        showSnmpMetrics: settings.settings.show_snmp_metrics !== 'false'
      }
    };
  }

  async resetToDefaults() {
    const defaultSettings = [
      { key: 'app_name', value: 'Network Management System' },
      { key: 'max_nodes', value: '1000' },
      { key: 'ping_interval', value: '60' },
      { key: 'retry_count', value: '3' },
      // Don't set a default notification_email - let it be null (disabled)
      { key: 'ping_timeout', value: '5000' },
      { key: 'snmp_interval', value: '300' },
      { key: 'snmp_timeout', value: '5000' },
      { key: 'log_retention_days', value: '30' },
      { key: 'metric_retention_days', value: '30' },
      { key: 'max_concurrent_pings', value: '10' },
      { key: 'max_concurrent_snmp', value: '5' },
      { key: 'email_notifications', value: 'false' },
      { key: 'dashboard_refresh_interval', value: '30' },
      { key: 'show_latency_chart', value: 'true' },
      { key: 'show_snmp_metrics', value: 'true' },
      { key: 'enable_background_jobs', value: 'true' }
    ];

    // Delete all existing settings
    await prisma.settings.deleteMany({});

    // Create default settings (notification_email will be null/missing)
    const results = await Promise.all(
      defaultSettings.map(setting => 
        prisma.settings.create({ data: setting })
      )
    );

    return results;
  }

  // Ensure default ping settings exist in database (except email)
  async ensurePingSettingsExist() {
    const requiredPingSettings = [
      { key: 'ping_interval', value: '60' },
      { key: 'retry_count', value: '3' },
      { key: 'ping_timeout', value: '5000' }
      // Don't create default notification_email - let it be null (disabled)
    ];

    for (const setting of requiredPingSettings) {
      await prisma.settings.upsert({
        where: { key: setting.key },
        update: {}, // Don't overwrite existing values
        create: setting
      });
    }
    
    // IMPORTANT: Ensure email_notifications flag is synced on startup
    await this.syncEmailNotificationFlag();
  }

  // Helper method to check if notifications are enabled
  async areNotificationsEnabled(): Promise<boolean> {
    const settings = await this.getAllSettings();
    const email = settings.settings.notification_email;
    return !!(email && email.trim() !== '');
  }

  // Helper method to get notification email (null if disabled)
  async getNotificationEmail(): Promise<string | null> {
    const settings = await this.getAllSettings();
    const email = settings.settings.notification_email;
    return email && email.trim() !== '' ? email : null;
  }

  // Helper method to sync email_notifications flag with notification_email
  async syncEmailNotificationFlag(): Promise<void> {
    console.log('🔧 SettingsService.syncEmailNotificationFlag: Syncing email notification flag...');
    
    const settings = await this.getAllSettings();
    const hasValidEmail = !!(settings.settings.notification_email && settings.settings.notification_email.trim() !== '');
    
    const flagValue = hasValidEmail ? 'true' : 'false';
    
    console.log('🔧 Current notification_email:', settings.settings.notification_email);
    console.log('🔧 Current email_notifications flag:', settings.settings.email_notifications);
    console.log('🔧 Should be:', flagValue);
    
    // Only update if different
    if (settings.settings.email_notifications !== flagValue) {
      await this.updateSetting('email_notifications', flagValue);
      console.log('🔧 Updated email_notifications flag to:', flagValue);
    } else {
      console.log('🔧 Email notification flag already in sync');
    }
  }

  // Enhanced method to get email notification status
  async getEmailNotificationStatus(): Promise<{ enabled: boolean; email: string | null }> {
    const settings = await this.getAllSettings();
    const email = settings.settings.notification_email;
    const hasValidEmail = !!(email && email.trim() !== '');
    
    return {
      enabled: hasValidEmail,
      email: hasValidEmail ? email : null
    };
  }
}

export const settingsService = new SettingsService();
