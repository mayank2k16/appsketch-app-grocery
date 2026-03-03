/**
 * Tenant auth API client
 * Base URL: https://appsketch.ai/api/
 */

import axios from 'axios';
import { signIn } from '@/lib/auth';
import type {
  ContinueAuthRequest,
  ContinueAuthResponse,
  VerifyOtpRequest,
  VerifyOtpResponse,
} from './types';

const AUTH_BASE_URL = 'https://appsketch.ai/app/93d160d2-e44d-4098-a91d-7150f78a9c55/api';
const AUTH_ORIGIN = 'https://appsketch.ai/app/93d160d2-e44d-4098-a91d-7150f78a9c55';

const authClient = axios.create({
  baseURL: AUTH_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
    // Required by backend referer/origin check (Django/uvicorn)
    Origin: AUTH_ORIGIN,
    Referer: `${AUTH_ORIGIN}/`,
    'User-Agent': 'FashionApp/1.0 (React Native)',
  },
});

export async function continueAuth(
  payload: ContinueAuthRequest
): Promise<ContinueAuthResponse> {
  const { data } = await authClient.post<ContinueAuthResponse>(
    'account/tenant/auth/continue/',
    payload
  );
  return data;
}

export async function verifyOtp(
  payload: VerifyOtpRequest
): Promise<VerifyOtpResponse> {
  const { data } = await authClient.post<VerifyOtpResponse>(
    'account/tenant/auth/verify-otp/',
    payload
  );
  return data;
}

export function signInAfterVerify(response: VerifyOtpResponse): void {
  signIn({
    access: response.token.access,
    refresh: response.token.refresh,
  });
}
