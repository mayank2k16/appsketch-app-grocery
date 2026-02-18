/**
 * Tenant auth API types
 * Base: https://appsketch.ai/api/
 * Endpoints: tenant/auth/continue/, tenant/auth/verify-otp/
 */

export type AuthNextStep = 'ASK_NAME' | 'VERIFY_OTP';

export type ContinueAuthResponse = {
  is_registered: boolean;
  next_step: AuthNextStep;
  otp_sent_via?: 'email' | 'sms';
};

export type ContinueAuthRequest = {
  email?: string;
  phone?: string;
  name?: string;
};

export type VerifyOtpRequest = {
  otp: string;
  email?: string;
  phone?: string;
};

export type VerifyOtpResponse = {
  token: {
    access: string;
    refresh: string;
  };
  user: any;
  operational: boolean;
  delivery_charge: number;
  default_delivery_charge: number;
};
