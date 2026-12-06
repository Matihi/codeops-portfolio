import { SetMetadata } from '@nestjs/common';
import { EventAction } from '../policies/event.policy.js';

export const POLICY_KEY = 'policy_action';
export const CheckPolicy = (action: EventAction) =>
  SetMetadata(POLICY_KEY, action);
