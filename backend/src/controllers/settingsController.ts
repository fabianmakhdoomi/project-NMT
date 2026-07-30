import { Request, Response, NextFunction } from 'express';
import { settingsService } from '../services/settingsService';
import { z } from 'zod';

const updateSettingSchema = z.object({
  key: z.string().min(1, 'Setting key is required'),
  value: z.string().min(0, 'Setting value is required')
});

const updateMultipleSettingsSchema = z.array(updateSettingSchema);

// Updated ping settings schema with proper email handling
const pingSettingsSchema = z.object({
  pingIntervalSec: z.number().min(10).max(3600).optional(),
  retryCount: z.number().min(1).max(10).optional(),
  notificationEmail: z.string().optional(), // Accept any string, including empty
  timeout: z.number().min(1000).max(30000).optional(),
})
.transform((data) => {
  // Handle email field specially
  if (data.notificationEmail !== undefined) {
    if (data.notificationEmail.trim() === '') {
      // Empty email = disable notifications
      data.notificationEmail = null; // Store as null to disable
      console.log('🔧 Email field is empty - disabling notifications (storing null)');
    } else {
      // Non-empty email = validate and enable notifications
      const emailSchema = z.string().email('Invalid email format');
      try {
        data.notificationEmail = emailSchema.parse(data.notificationEmail.trim());
        console.log('🔧 Email field validated - notifications will be enabled');
      } catch (error) {
        throw new z.ZodError([{
          code: 'custom',
          message: 'Invalid email format',
          path: ['notificationEmail']
        }]);
      }
    }
  }
  return data;
})
.refine(
  (data) => {
    // At least one field must be provided
    return Object.keys(data).length > 0;
  },
  {
    message: "At least one setting field must be provided",
  }
);

export class SettingsController {
  // Main settings endpoint - returns formatted ping settings
  async getAllSettings(req: Request, res: Response, next: NextFunction) {
    try {
      console.log('🔧 GET /api/settings - Getting formatted ping settings from database...');
      
      const result = await settingsService.getAllSettings();
      console.log('🔧 Raw settings from database:', result.settings);

      // Format the settings for frontend with email notification logic
      const hasValidEmail = !!(result.settings.notification_email && result.settings.notification_email.trim() !== '');
      const formattedSettings = {
        pingIntervalSec: parseInt(result.settings.ping_interval || '60', 10),
        retryCount: parseInt(result.settings.retry_count || '3', 10),
        notificationEmail: result.settings.notification_email || '', // Return empty string if null/undefined
        timeout: parseInt(result.settings.ping_timeout || '5000', 10),
        // Add notification status for frontend reference
        notificationsEnabled: hasValidEmail,
        emailNotifications: hasValidEmail
      };

      console.log('🔧 GET /api/settings - Formatted settings for frontend:', formattedSettings);

      res.status(200).json({
        success: true,
        message: 'Settings retrieved successfully',
        data: formattedSettings
      });
    } catch (error) {
      console.error('❌ Error getting main settings:', error);
      next(error);
    }
  }

  async getApplicationSettings(req: Request, res: Response, next: NextFunction) {
    try {
      const settings = await settingsService.getApplicationSettings();

      res.status(200).json({
        success: true,
        message: 'Application settings retrieved successfully',
        data: settings
      });
    } catch (error) {
      next(error);
    }
  }

  async getPingSettings(req: Request, res: Response, next: NextFunction) {
    try {
      console.log('🔧 GET /api/settings/ping - Getting ping settings...');
      const settings = await settingsService.getAllSettings();
      
      // Extract ping-related settings with email notification logic
      const hasValidEmail = !!(settings.settings.notification_email && settings.settings.notification_email.trim() !== '');
      const pingSettings = {
        pingIntervalSec: parseInt(settings.settings.ping_interval || '60', 10),
        retryCount: parseInt(settings.settings.retry_count || '3', 10),
        notificationEmail: settings.settings.notification_email || '', // Return empty string if null/undefined
        timeout: parseInt(settings.settings.ping_timeout || '5000', 10),
        notificationsEnabled: hasValidEmail,
        emailNotifications: hasValidEmail
      };

      console.log('🔧 GET /api/settings/ping - Current ping settings:', pingSettings);

      res.status(200).json({
        success: true,
        message: 'Ping settings retrieved successfully',
        data: pingSettings
      });
    } catch (error) {
      console.error('❌ Error getting ping settings:', error);
      next(error);
    }
  }

  // Main settings update with enhanced email handling
  async updatePingSettings(req: Request, res: Response, next: NextFunction) {
    try {
      console.log('🔧 PUT /api/settings - Raw request body:', JSON.stringify(req.body, null, 2));

      // Pre-filter the request body - DON'T remove empty strings for email field
      const filteredBody = Object.entries(req.body).reduce((acc, [key, value]) => {
        if (value !== undefined && value !== null) {
          // Keep empty strings for email field (they mean "disable notifications")
          if (key === 'notificationEmail' || value !== '') {
            acc[key] = value;
          }
        }
        return acc;
      }, {} as any);

      console.log('🔧 PUT /api/settings - Filtered body (preserving empty email):', JSON.stringify(filteredBody, null, 2));

      // Check if this is empty after filtering
      if (Object.keys(filteredBody).length === 0) {
        return res.status(400).json({
          success: false,
          message: 'At least one setting field must be provided'
        });
      }

      // Validate the fields
      let validatedData;
      try {
        validatedData = pingSettingsSchema.parse(filteredBody);
        console.log('🔧 PUT /api/settings - Validation successful:', JSON.stringify(validatedData, null, 2));
      } catch (validationError) {
        console.error('❌ Validation error:', validationError);
        if (validationError instanceof z.ZodError) {
          const errors = validationError.errors.map(err => ({
            field: err.path[0],
            message: err.message
          }));
          return res.status(400).json({
            success: false,
            message: 'Validation error',
            errors
          });
        }
        throw validationError;
      }

      // Build update array for database
      const updates: Array<{ key: string; value: string | null }> = [];

      if (validatedData.pingIntervalSec !== undefined) {
        updates.push({ key: 'ping_interval', value: validatedData.pingIntervalSec.toString() });
        console.log('🔧 Adding ping_interval update:', validatedData.pingIntervalSec);
      }
      if (validatedData.retryCount !== undefined) {
        updates.push({ key: 'retry_count', value: validatedData.retryCount.toString() });
        console.log('🔧 Adding retry_count update:', validatedData.retryCount);
      }
      if (validatedData.notificationEmail !== undefined) {
        updates.push({ 
          key: 'notification_email', 
          value: validatedData.notificationEmail // This will be null for empty emails
        });
        
        // AUTO-SYNC: Set email_notifications flag based on email presence
        const emailNotificationsValue = validatedData.notificationEmail !== null ? 'true' : 'false';
        updates.push({ 
          key: 'email_notifications', 
          value: emailNotificationsValue
        });
        
        if (validatedData.notificationEmail === null) {
          console.log('🔧 Adding notification_email update: NULL (notifications disabled)');
          console.log('🔧 AUTO-SYNC: Setting email_notifications to false');
        } else {
          console.log('🔧 Adding notification_email update:', validatedData.notificationEmail, '(notifications enabled)');
          console.log('🔧 AUTO-SYNC: Setting email_notifications to true');
        }
      }
      if (validatedData.timeout !== undefined) {
        updates.push({ key: 'ping_timeout', value: validatedData.timeout.toString() });
        console.log('🔧 Adding ping_timeout update:', validatedData.timeout);
      }

      console.log('🔧 PUT /api/settings - Final database updates:', JSON.stringify(updates, null, 2));

      // Update settings in database
      if (updates.length > 0) {
        await settingsService.updateMultipleSettings(updates);
        console.log('🔧 Settings updated in database successfully');
      } else {
        console.log('🔧 No updates to process');
      }

      // Get updated settings from database to return current state
      const currentSettings = await settingsService.getAllSettings();
      const hasValidEmail = !!(currentSettings.settings.notification_email && currentSettings.settings.notification_email.trim() !== '');
      const updatedSettings = {
        pingIntervalSec: parseInt(currentSettings.settings.ping_interval || '60', 10),
        retryCount: parseInt(currentSettings.settings.retry_count || '3', 10),
        notificationEmail: currentSettings.settings.notification_email || '', // Return empty string if null
        timeout: parseInt(currentSettings.settings.ping_timeout || '5000', 10),
        notificationsEnabled: hasValidEmail,
        emailNotifications: hasValidEmail
      };

      console.log('🔧 PUT /api/settings - Final response:', JSON.stringify(updatedSettings, null, 2));

      res.status(200).json({
        success: true,
        message: 'Settings updated successfully',
        data: updatedSettings
      });
    } catch (error) {
      console.error('❌ Error updating settings:', error);
      next(error);
    }
  }

  async getSettingByKey(req: Request, res: Response, next: NextFunction) {
    try {
      const { key } = req.params;

      const setting = await settingsService.getSettingByKey(key);

      res.status(200).json({
        success: true,
        message: 'Setting retrieved successfully',
        data: setting
      });
    } catch (error) {
      next(error);
    }
  }

  async updateSetting(req: Request, res: Response, next: NextFunction) {
    try {
      const { key } = req.params;
      const { value } = req.body;

      if (!value && value !== '') {
        return res.status(400).json({
          success: false,
          message: 'Value is required'
        });
      }

      const setting = await settingsService.updateSetting(key, value);

      res.status(200).json({
        success: true,
        message: 'Setting updated successfully',
        data: setting
      });
    } catch (error) {
      next(error);
    }
  }

  async updateMultipleSettings(req: Request, res: Response, next: NextFunction) {
    try {
      const validatedData = updateMultipleSettingsSchema.parse(req.body) as Array<{
        key: string;
        value: string;
      }>;
      const results = await settingsService.updateMultipleSettings(validatedData);

      res.status(200).json({
        success: true,
        message: 'Settings updated successfully',
        data: results
      });
    } catch (error) {
      next(error);
    }
  }

  async deleteSetting(req: Request, res: Response, next: NextFunction) {
    try {
      const { key } = req.params;

      const result = await settingsService.deleteSetting(key);

      res.status(200).json({
        success: true,
        message: result.message
      });
    } catch (error) {
      next(error);
    }
  }

  async getSnmpSettings(req: Request, res: Response, next: NextFunction) {
    try {
      const settings = await settingsService.getAllSettings();
      
      // Extract SNMP-related settings
      const snmpSettings = {
        enabled: settings.settings.enable_background_jobs === 'true' && settings.settings.snmp_interval !== '0',
        pollIntervalSec: parseInt(settings.settings.snmp_interval || '300', 10)
      };

      res.status(200).json(snmpSettings);
    } catch (error) {
      next(error);
    }
  }

  async updateSnmpSettings(req: Request, res: Response, next: NextFunction) {
    try {
      const { enabled, pollIntervalSec } = req.body;

      const updates = [
        { key: 'snmp_interval', value: pollIntervalSec?.toString() || '300' }
      ];

      if (enabled !== undefined) {
        updates.push({ key: 'enable_background_jobs', value: enabled.toString() });
      }

      await settingsService.updateMultipleSettings(updates);

      const updatedSettings = {
        enabled: enabled ?? true,
        pollIntervalSec: pollIntervalSec || 300
      };

      res.status(200).json(updatedSettings);
    } catch (error) {
      next(error);
    }
  }

  async resetToDefaults(req: Request, res: Response, next: NextFunction) {
    try {
      await settingsService.resetToDefaults();

      res.status(200).json({
        success: true,
        message: 'Settings reset to defaults successfully'
      });
    } catch (error) {
      next(error);
    }
  }
}

export const settingsController = new SettingsController();
