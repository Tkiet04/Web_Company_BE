export interface CreateUserRequest {
  id: string;
  userName: string;
  email: string;
  phone?: string;
  displayName: string; 
  createdBy: string | null;
}

export type UserCreateData = {
  id: string;
  displayName: string;
  email: string;
  phone?: string;
  userName: string;
  createdBy: string | null;
};

export interface UserImportData {
  id: string;
  username: string;
  displayName: string;
  email: string;
  phone: string;
  createdBy?: string | null;
}

/**
 * User update request body
 */
export interface UpdateUserRequest {
  displayName: string;
  phone: string;
  email: string;
  status: string;
}

/**
 * Password update request body
 */
export interface UpdatePasswordRequest {
    currentPassword: string;
    newPassword: string;
}

/**
 * User information update request body
 */
export interface UpdateUserRequest {
    id: string;
    displayName: string;
    phone: string;
    email: string;
    status: string;
    userName?: string;
}


/**
 * User activation request body
 */
export interface ActivateUserRequest {
  token: string;
}

/**
 * Resend activation email request body
 */
export interface ResendActivationRequest{
  email: string;
}

export type GetUserByEmailRequest = {
  email: string;
};

export interface UserIdentifier {
  userId?: string;
}
