/** Stable error codes are independent of HTTP, SQL and framework details. */
export type ErrorCode =
  | "validation"
  | "business_rule"
  | "not_found"
  | "conflict"
  | "unauthenticated"
  | "forbidden"
  | "unavailable";
export class ApplicationError extends Error {
  constructor(
    public readonly code: ErrorCode,
    message: string,
  ) {
    super(message);
    this.name = new.target.name;
  }
}
export class ValidationError extends ApplicationError {
  constructor(message: string) {
    super("validation", message);
  }
}
export class BusinessRuleError extends ApplicationError {
  constructor(message: string) {
    super("business_rule", message);
  }
}
export class NotFoundError extends ApplicationError {
  constructor(message: string) {
    super("not_found", message);
  }
}
export class ConflictError extends ApplicationError {
  constructor(message: string) {
    super("conflict", message);
  }
}
export class AuthenticationError extends ApplicationError {
  constructor(message: string) {
    super("unauthenticated", message);
  }
}
export class AuthorizationError extends ApplicationError {
  constructor(message: string) {
    super("forbidden", message);
  }
}
export class InfrastructureError extends ApplicationError {
  constructor(message: string) {
    super("unavailable", message);
  }
}
