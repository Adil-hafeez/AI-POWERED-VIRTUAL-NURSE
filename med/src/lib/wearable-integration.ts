/**
 * Real Wearable Device Integration
 * Using Web Bluetooth API and Health Device Standards
 */

/// <reference types="../types/bluetooth" />

export interface WearableDevice {
  id: string;
  name: string;
  type: "smartwatch" | "fitness_tracker" | "heart_rate_monitor" | "blood_pressure_monitor";
  connected: boolean;
  capabilities: string[];
}

export interface WearableVitals {
  heartRate?: number;
  bloodPressure?: { systolic: number; diastolic: number };
  oxygenLevel?: number;
  temperature?: number;
  steps?: number;
  activity?: string;
  timestamp: Date;
  deviceId: string;
}

export class WearableManager {
  private devices: Map<string, BluetoothDevice> = new Map();
  private characteristics: Map<string, BluetoothRemoteGATTCharacteristic> = new Map();
  private isSupported = false;

  constructor() {
    this.checkBluetoothSupport();
  }

  private checkBluetoothSupport(): void {
    this.isSupported = 'bluetooth' in navigator;
    if (!this.isSupported) {
      console.warn('Bluetooth is not supported in this browser');
    }
  }

  /**
   * Scan for available wearable devices
   */
  async scanForDevices(): Promise<WearableDevice[]> {
    if (!this.isSupported) {
      throw new Error('Bluetooth is not supported in this browser');
    }

    try {
      console.log('Scanning for wearable devices...');
      
      // Request Bluetooth device with health service filters
      const device = await navigator.bluetooth!.requestDevice({
        filters: [
          { services: ['heart_rate'] },
          { services: ['blood_pressure'] },
          { services: ['battery_service'] }
        ],
        optionalServices: ['heart_rate', 'blood_pressure', 'battery_service']
      });

      const wearableDevice: WearableDevice = {
        id: device.id,
        name: device.name || 'Unknown Device',
        type: this.determineDeviceType(device.name || ''),
        connected: device.gatt?.connected || false,
        capabilities: this.determineCapabilities(device.name || '')
      };

      console.log('Found wearable device:', wearableDevice);
      return [wearableDevice];
      
    } catch (error) {
      console.error('Error scanning for devices:', error);
      throw error;
    }
  }

  /**
   * Connect to a specific wearable device
   */
  async connectDevice(deviceId: string): Promise<boolean> {
    if (!this.isSupported) {
      throw new Error('Bluetooth is not supported');
    }

    try {
      console.log('Connecting to device:', deviceId);
      
      // Re-scan to get the device object
      const device = await navigator.bluetooth!.requestDevice({
        filters: [{ name: deviceId }]
      });

      if (!device.gatt) {
        throw new Error('Device does not support GATT');
      }

      const server = await device.gatt.connect();
      console.log('Connected to GATT server');

      // Discover services and characteristics
      await this.discoverServices(server, device.id);
      
      this.devices.set(deviceId, device);
      return true;

    } catch (error) {
      console.error('Error connecting to device:', error);
      throw error;
    }
  }

  /**
   * Discover services and characteristics for a device
   */
  private async discoverServices(server: BluetoothRemoteGATTServer, deviceId: string): Promise<void> {
    try {
      // Heart Rate Service
      try {
        const heartRateService = await server.getPrimaryService('heart_rate');
        const heartRateMeasurement = await heartRateService.getCharacteristic('heart_rate_measurement');
        this.characteristics.set(`${deviceId}-heart_rate`, heartRateMeasurement);
        console.log('Heart rate service discovered');
      } catch (error) {
        console.log('Heart rate service not available');
      }

      // Blood Pressure Service
      try {
        const bloodPressureService = await server.getPrimaryService('blood_pressure');
        const bloodPressureMeasurement = await bloodPressureService.getCharacteristic('blood_pressure_measurement');
        this.characteristics.set(`${deviceId}-blood_pressure`, bloodPressureMeasurement);
        console.log('Blood pressure service discovered');
      } catch (error) {
        console.log('Blood pressure service not available');
      }

      // Battery Service
      try {
        const batteryService = await server.getPrimaryService('battery_service');
        const batteryLevel = await batteryService.getCharacteristic('battery_level');
        this.characteristics.set(`${deviceId}-battery`, batteryLevel);
        console.log('Battery service discovered');
      } catch (error) {
        console.log('Battery service not available');
      }

    } catch (error) {
      console.error('Error discovering services:', error);
    }
  }

  /**
   * Start monitoring vital signs from connected devices
   */
  async startMonitoring(deviceId: string, onVitalsUpdate: (vitals: WearableVitals) => void): Promise<void> {
    const device = this.devices.get(deviceId);
    if (!device) {
      throw new Error('Device not connected');
    }

    console.log('Starting monitoring for device:', deviceId);

    // Monitor heart rate
    const heartRateChar = this.characteristics.get(`${deviceId}-heart_rate`);
    if (heartRateChar) {
      await heartRateChar.startNotifications();
      heartRateChar.addEventListener('characteristicvaluechanged', (event: Event) => {
        const value = (event.target as unknown as BluetoothRemoteGATTCharacteristic).value;
        if (value) {
          const heartRate = this.parseHeartRate(value);
          if (heartRate) {
            onVitalsUpdate({
              heartRate,
              timestamp: new Date(),
              deviceId
            });
          }
        }
      });
    }

    // Monitor blood pressure
    const bloodPressureChar = this.characteristics.get(`${deviceId}-blood_pressure`);
    if (bloodPressureChar) {
      await bloodPressureChar.startNotifications();
      bloodPressureChar.addEventListener('characteristicvaluechanged', (event: Event) => {
        const value = (event.target as unknown as BluetoothRemoteGATTCharacteristic).value;
        if (value) {
          const bloodPressure = this.parseBloodPressure(value);
          if (bloodPressure) {
            onVitalsUpdate({
              bloodPressure,
              timestamp: new Date(),
              deviceId
            });
          }
        }
      });
    }
  }

  /**
   * Stop monitoring a device
   */
  async stopMonitoring(deviceId: string): Promise<void> {
    const heartRateChar = this.characteristics.get(`${deviceId}-heart_rate`);
    if (heartRateChar) {
      await heartRateChar.stopNotifications();
    }

    const bloodPressureChar = this.characteristics.get(`${deviceId}-blood_pressure`);
    if (bloodPressureChar) {
      await bloodPressureChar.stopNotifications();
    }

    console.log('Stopped monitoring for device:', deviceId);
  }

  /**
   * Disconnect from a device
   */
  async disconnectDevice(deviceId: string): Promise<void> {
    const device = this.devices.get(deviceId);
    if (device && device.gatt?.connected) {
      await device.gatt.disconnect();
      this.devices.delete(deviceId);
      console.log('Disconnected from device:', deviceId);
    }
  }

  /**
   * Parse heart rate measurement from Bluetooth characteristic
   */
  private parseHeartRate(value: DataView): number | null {
    try {
      const flags = value.getUint8(0);
      const heartRateFormat = flags & 0x01;
      
      let heartRate: number;
      if (heartRateFormat === 0) {
        // UINT8 format
        heartRate = value.getUint8(1);
      } else {
        // UINT16 format
        heartRate = value.getUint16(1, true); // little-endian
      }
      
      return heartRate;
    } catch (error) {
      console.error('Error parsing heart rate:', error);
      return null;
    }
  }

  /**
   * Parse blood pressure measurement from Bluetooth characteristic
   */
  private parseBloodPressure(value: DataView): { systolic: number; diastolic: number } | null {
    try {
      const flags = value.getUint8(0);
      const pressureUnit = flags & 0x01; // 0 = mmHg, 1 = kPa
      const timestampPresent = flags & 0x02;
      const pulseRatePresent = flags & 0x04;
      
      let offset = 1;
      
      // Systolic pressure
      const systolic = value.getUint16(offset, true); // little-endian
      offset += 2;
      
      // Diastolic pressure
      const diastolic = value.getUint16(offset, true); // little-endian
      offset += 2;
      
      // Mean arterial pressure (skip)
      offset += 2;
      
      // Skip timestamp if present
      if (timestampPresent) {
        offset += 7;
      }
      
      // Skip pulse rate if present
      if (pulseRatePresent) {
        offset += 2;
      }
      
      // Convert kPa to mmHg if needed (1 kPa = 7.50062 mmHg)
      if (pressureUnit === 1) {
        return {
          systolic: Math.round(systolic * 7.50062),
          diastolic: Math.round(diastolic * 7.50062)
        };
      }
      
      return { systolic, diastolic };
    } catch (error) {
      console.error('Error parsing blood pressure:', error);
      return null;
    }
  }

  /**
   * Determine device type based on name
   */
  private determineDeviceType(name: string): WearableDevice['type'] {
    const lowerName = name.toLowerCase();
    
    if (lowerName.includes('watch')) return 'smartwatch';
    if (lowerName.includes('fitbit') || lowerName.includes('band')) return 'fitness_tracker';
    if (lowerName.includes('polar') || lowerName.includes('chest')) return 'heart_rate_monitor';
    if (lowerName.includes('bp') || lowerName.includes('pressure')) return 'blood_pressure_monitor';
    
    return 'smartwatch'; // Default
  }

  /**
   * Determine device capabilities based on name and common features
   */
  private determineCapabilities(name: string): string[] {
    const lowerName = name.toLowerCase();
    const capabilities: string[] = [];
    
    if (lowerName.includes('heart') || lowerName.includes('polar')) {
      capabilities.push('heart_rate');
    }
    
    if (lowerName.includes('pressure') || lowerName.includes('bp')) {
      capabilities.push('blood_pressure');
    }
    
    if (lowerName.includes('spo2') || lowerName.includes('oxygen')) {
      capabilities.push('oxygen_saturation');
    }
    
    if (lowerName.includes('temp') || lowerName.includes('thermo')) {
      capabilities.push('temperature');
    }
    
    // Most smartwatches have basic capabilities
    if (lowerName.includes('watch') || lowerName.includes('garmin') || lowerName.includes('apple')) {
      capabilities.push('heart_rate', 'steps', 'activity');
    }
    
    return capabilities.length > 0 ? capabilities : ['heart_rate']; // Default capability
  }

  /**
   * Get battery level for a device
   */
  async getBatteryLevel(deviceId: string): Promise<number | null> {
    const batteryChar = this.characteristics.get(`${deviceId}-battery`);
    if (!batteryChar) {
      return null;
    }

    try {
      const value = await batteryChar.readValue();
      return value.getUint8(0);
    } catch (error) {
      console.error('Error reading battery level:', error);
      return null;
    }
  }

  /**
   * Get list of connected devices
   */
  getConnectedDevices(): WearableDevice[] {
    const devices: WearableDevice[] = [];
    
    for (const [deviceId, bluetoothDevice] of this.devices.entries()) {
      devices.push({
        id: deviceId,
        name: bluetoothDevice.name || 'Unknown Device',
        type: this.determineDeviceType(bluetoothDevice.name || ''),
        connected: bluetoothDevice.gatt?.connected || false,
        capabilities: this.determineCapabilities(bluetoothDevice.name || '')
      });
    }
    
    return devices;
  }

  /**
   * Check if Bluetooth is supported
   */
  isBluetoothSupported(): boolean {
    return this.isSupported;
  }
}

export const wearableManager = new WearableManager();
