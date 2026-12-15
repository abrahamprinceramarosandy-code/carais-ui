import type { components } from '@/shared/api/schema';

type Schemas = components['schemas'];

export type LoginInput = Schemas['LoginDto'];
export type LoginResponse = Schemas['LoginResponseDto'];
export type VerifyOtpInput = Schemas['VerifyOtpDto'];
export type OtpChallenge = Schemas['OtpChallengeDto'];
export type ForgotPasswordInput = Schemas['ForgotPasswordDto'];
export type ForgotPasswordResponse = Schemas['ForgotPasswordResponseDto'];
export type ResetPasswordInput = Schemas['ResetPasswordDto'];
export type AcceptInvitationInput = Schemas['AcceptInvitationDto'];
export type InvitationInfo = Schemas['InvitationInfoDto'];
export type UpdateProfileInput = Schemas['UpdateProfileDto'];
export type ChangePasswordInput = Schemas['ChangePasswordDto'];
export type RequestContactChangeInput = Schemas['RequestContactChangeDto'];
export type VerifyContactChangeInput = Schemas['VerifyContactChangeDto'];
