import db from "../config/database"; // Assuming your raw pg pool is in database.ts

// Since we don't have Prisma, we must manually define the shape of our data.
export interface UserRecord {
  id: string; // The database will return a string for BIGINT
  name: string;
  email: string;
  status?: string; // Add status field
}

// Interface for data needed to create a user. The DB generates the ID.
export interface CreateUserDataRaw {
  name: string;
  email: string;
  password: string; // Hashed password
}

/**
 * Finds all users using raw SQL.
 * @returns A Promise resolving to an array of user records.
 */
export const findAllRaw = async (): Promise<UserRecord[]> => {
  // FIX: Provide an empty array for the parameters argument
  const { rows } = await db.query<UserRecord>(
    "SELECT id, name, email FROM identity.users",
    []
  );
  return rows;
};

/**
 * Finds all users with optional status filtering using raw SQL.
 * @param statuses - Optional array of statuses to filter by
 * @returns A Promise resolving to an array of user records.
 */
export const findAllWithStatusFilterRaw = async (
  statuses?: string[]
): Promise<UserRecord[]> => {
  let query = "SELECT id, name, email, status FROM identity.users";
  let params: string[] = [];

  if (statuses && statuses.length > 0) {
    // Create placeholders for the IN clause
    const placeholders = statuses.map((_, index) => `$${index + 1}`).join(", ");
    query += ` WHERE status IN (${placeholders})`;
    params = statuses;
  }

  const { rows } = await db.query<UserRecord>(query, params);
  return rows;
};

/**
 * Finds a single user by ID using raw SQL.
 * @param id - The user's ID.
 * @returns A Promise resolving to a user record or undefined if not found.
 */
export const findByIdRaw = async (
  id: string
): Promise<UserRecord | undefined> => {
  const { rows } = await db.query<UserRecord>(
    "SELECT id, name, email FROM identity.users WHERE id = $1",
    [id]
  );
  return rows[0];
};

/**
 * Finds a single user by email using raw SQL, including the password.
 * @param email - The user's email address.
 * @returns A Promise resolving to a full user record (with password) or undefined.
 */
export const findByEmailRaw = async (
  email: string
): Promise<(UserRecord & { password: string }) | undefined> => {
  const { rows } = await db.query<UserRecord & { password: string }>(
    "SELECT * FROM identity.users WHERE email = $1",
    [email]
  );
  return rows[0];
};

/**
 * Creates a new user using raw SQL.
 * @param userData - The data for the new user.
 * @returns A Promise resolving to the newly created user record.
 */
export const createRaw = async ({
  name,
  email,
  password,
}: CreateUserDataRaw): Promise<UserRecord | undefined> => {
  // NOTE: Your original raw SQL query had a typo 'username'. I have corrected it to 'name'.
  const { rows } = await db.query<UserRecord>(
    "INSERT INTO identity.users (name, email, password) VALUES ($1, $2, $3) RETURNING id, name, email",
    [name, email, password]
  );
  return rows[0];
};
