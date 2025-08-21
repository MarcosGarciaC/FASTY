import { registerPlugin } from '@capacitor/core';

export interface AlarmPlugin {
  startAlarmService(): Promise<{ success: boolean; error?: string }>;
  stopAlarmService(): Promise<{ success: boolean; error?: string }>;
  playAlarm(): Promise<{ success: boolean; error?: string }>;
  stopAlarm(): Promise<{ success: boolean; error?: string }>;
}

// Registrar el plugin
const Alarm = registerPlugin<AlarmPlugin>('Alarm');

export interface AlarmServiceResponse {
  success: boolean;
  error?: string;
}

export class AlarmService {
  static async startAlarmService(): Promise<AlarmServiceResponse> {
    try {
      const result = await Alarm.startAlarmService();
      return result;
    } catch (error: any) {
      console.error('Error starting alarm service:', error);
      return { success: false, error: error.message };
    }
  }

  static async stopAlarmService(): Promise<AlarmServiceResponse> {
    try {
      const result = await Alarm.stopAlarmService();
      return result;
    } catch (error: any) {
      console.error('Error stopping alarm service:', error);
      return { success: false, error: error.message };
    }
  }

  static async playAlarm(): Promise<AlarmServiceResponse> {
    try {
      const result = await Alarm.playAlarm();
      return result;
    } catch (error: any) {
      console.error('Error playing alarm:', error);
      return { success: false, error: error.message };
    }
  }

  static async stopAlarm(): Promise<AlarmServiceResponse> {
    try {
      const result = await Alarm.stopAlarm();
      return result;
    } catch (error: any) {
      console.error('Error stopping alarm:', error);
      return { success: false, error: error.message };
    }
  }
}