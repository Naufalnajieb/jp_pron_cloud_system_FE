export interface AuthUser {
  sub: string;
  email: string;
  name: string;
}

export interface SignUpResult {
  email: string;
  confirmationRequired: boolean;
  deliveryDestination?: string;
}