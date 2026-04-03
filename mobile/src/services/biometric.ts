import * as LocalAuthentication from 'expo-local-authentication';
import { Alert, Platform } from 'react-native';

export type BiometricType = 'fingerprint' | 'facial-recognition' | 'iris-recognition' | 'none';

interface BiometricAuthResult {
  success: boolean;
  error?: string;
}

class BiometricService {
  private isAvailable: boolean = false;
  private biometricTypes: LocalAuthentication.LocalAuthenticationResult[] = [];

  async checkAvailability(): Promise<boolean> {
    try {
      const compatible = await LocalAuthentication.hasHardwareAsync();
      if (!compatible) {
        console.log('Biometric hardware not available');
        return false;
      }

      const enrolled = await LocalAuthentication.isEnrolledAsync();
      if (!enrolled) {
        console.log('Biometric not enrolled');
        return false;
      }

      this.isAvailable = true;
      
      // Get available types
      const types = await LocalAuthentication.supportedAuthenticationTypesAsync();
      this.biometricTypes = types;
      
      return true;
    } catch (error) {
      console.error('Error checking biometric availability:', error);
      return false;
    }
  }

  getBiometricType(): BiometricType {
    if (this.biometricTypes.includes(LocalAuthentication.AuthenticationType.FACIAL_RECOGNITION)) {
      return 'facial-recognition';
    }
    if (this.biometricTypes.includes(LocalAuthentication.AuthenticationType.FINGERPRINT)) {
      return 'fingerprint';
    }
    if (this.biometricTypes.includes(LocalAuthentication.AuthenticationType.IRIS)) {
      return 'iris-recognition';
    }
    return 'none';
  }

  getBiometricTypeName(): string {
    const type = this.getBiometricType();
    switch (type) {
      case 'facial-recognition':
        return Platform.OS === 'ios' ? 'Face ID' : 'Face Recognition';
      case 'fingerprint':
        return Platform.OS === 'ios' ? 'Touch ID' : 'Fingerprint';
      case 'iris-recognition':
        return 'Iris Recognition';
      default:
        return 'Biometric Authentication';
    }
  }

  async authenticate(
    promptMessage: string = 'Confirm your identity',
    fallbackLabel: string = 'Use Passcode'
  ): Promise<BiometricAuthResult> {
    try {
      if (!this.isAvailable) {
        const available = await this.checkAvailability();
        if (!available) {
          return {
            success: false,
            error: 'Biometric authentication not available',
          };
        }
      }

      const result = await LocalAuthentication.authenticateAsync({
        promptMessage,
        fallbackLabel,
        disableDeviceFallback: false,
        cancelLabel: 'Cancel',
      });

      return {
        success: result.success,
        error: result.success ? undefined : 'Authentication failed',
      };
    } catch (error) {
      console.error('Biometric authentication error:', error);
      return {
        success: false,
        error: 'Authentication error occurred',
      };
    }
  }

  // Authenticate for sensitive operations
  async authenticateForTransaction(amount: string, currency: string): Promise<boolean> {
    const typeName = this.getBiometricTypeName();
    const result = await this.authenticate(
      `Confirm transaction of ${amount} ${currency}`,
      'Enter Passcode'
    );
    return result.success;
  }

  // Authenticate for viewing sensitive data
  async authenticateForSensitiveAction(action: string): Promise<boolean> {
    const typeName = this.getBiometricTypeName();
    const result = await this.authenticate(
      `Authenticate to ${action}`,
      'Use Passcode'
    );
    return result.success;
  }

  // Authenticate for app access
  async authenticateForAppAccess(): Promise<boolean> {
    const result = await this.authenticate(
      'Unlock SwapCoin',
      'Use Passcode'
    );
    return result.success;
  }

  // Show setup biometric alert
  showSetupAlert() {
    Alert.alert(
      'Biometric Authentication',
      'Would you like to enable biometric authentication for enhanced security?',
      [
        {
          text: 'Not Now',
          style: 'cancel',
        },
        {
          text: 'Enable',
          onPress: () => {
            // Navigate to settings or enable directly
          },
        },
      ]
    );
  }

  // Show authentication error
  showAuthError(error: string) {
    Alert.alert(
      'Authentication Failed',
      error,
      [{ text: 'OK' }]
    );
  }
}

export const biometricService = new BiometricService();
