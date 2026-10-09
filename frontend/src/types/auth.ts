/**
 * Core TypeScript types for the Graduation Projects Platform.
 * These mirror the OpenAPI schema and API Resources exactly.
 * Source: API Contract, Database Schema §12.
 */

// ─── Enums ───────────────────────────────────────────────────────────────────

export type UserStatus = 'pending' | 'active' | 'suspended' | 'disabled'

export type UserRoleScope =
  | 'student'
  | 'team_leader'
  | 'supervisor'
  | 'coordinator'
  | 'admin'

// ─── Core Entities ───────────────────────────────────────────────────────────

export interface Role {
  id: number
  name: UserRoleScope
  display_name: string
}

export interface User {
  id: number
  name: string
  university_email: string
  university_id: string | null    // nullable per DB Schema §12
  role: Role
  faculty_id: number
  department_id: number | null    // nullable — admin/coordinator may not have one
  supervisor_profile_id?: number | null
  faculty?: { id: number; name: string; code: string }
  department?: { id: number; name: string; code: string } | null
  status: UserStatus
  email_verified_at: string | null  // ISO 8601 | null
  last_login_at: string | null      // ISO 8601 | null
  created_at: string
  updated_at: string
}

// ─── Auth API Payloads ────────────────────────────────────────────────────────

export interface LoginPayload {
  university_email: string
  password: string
}

export interface RegisterPayload {
  name: string
  university_email: string
  university_id: string
  faculty_id: number
  department_id?: number | null
  password: string
  password_confirmation: string
}

// ─── Auth API Responses ───────────────────────────────────────────────────────

export interface AuthLoginResponse {
  message: string
  data: {
    user: User
    token: string
  }
}

export interface AuthRegisterResponse {
  message: string
  data: User
}

export interface AuthMeResponse {
  data: User
}

// ─── API Error Shape ──────────────────────────────────────────────────────────

export interface ApiValidationError {
  message: string
  errors: Record<string, string[]>
}
