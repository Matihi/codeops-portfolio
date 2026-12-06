import { Request } from 'express';
import { Role } from './common.types.js';
export interface Page<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface RequestWithUser extends Request {
  user?: Record<string, string[]>;
}

export interface AuthUser {
  id: number;
  email: string;
  roles: Role[];
}
