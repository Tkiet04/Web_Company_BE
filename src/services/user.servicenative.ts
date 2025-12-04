// Import the raw SQL data access layer and its specific types.
import * as userDb from '../db/user.db';
import { CreateUserDataRaw, UserRecord } from '../db/user.db';

// ... (getAllUsers and getUserById are the same)

// Import bcrypt for password hashing.
import bcrypt from 'bcryptjs';

/**
 * Creates a new user using the raw SQL data access layer.
 * This service handles the business logic of hashing the password.
 * @param userData - The raw user data (name, email, plain-text password).
 * @returns A Promise that resolves to the created user record, or undefined on failure.
 */
export const createUser = async (
  userData: CreateUserDataRaw
): Promise<UserRecord | undefined> => {
  const { name, email, password } = userData;

  // 1. Hash the password before storing it.
  // The 'hashedPassword' variable is correctly inferred as a string.
  const hashedPassword = await bcrypt.hash(password, 10);

  // 2. Call the data access layer's create function with the hashed password.
  // We use `userDb.createRaw` to call the function from user.raw.db.ts.
  const user = await userDb.createRaw({
    name,
    email,
    password: hashedPassword,
  });

  // 3. Return the created user record.
  // The 'user' variable is correctly inferred as `UserRecord | undefined`.
  return user;
};
