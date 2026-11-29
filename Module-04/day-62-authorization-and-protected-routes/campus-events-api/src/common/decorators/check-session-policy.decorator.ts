import { SetMetadata } from '@nestjs/common';
import { SessionAction } from '../policies/session.policy.js';

export const SESSION_POLICY_KEY = 'session_policy_action';
export const CheckSessionPolicy = (action: SessionAction) =>
  SetMetadata(SESSION_POLICY_KEY, action);
