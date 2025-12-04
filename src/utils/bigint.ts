/**
 * Utility functions for handling BigInt serialization
 */

/**
 * Converts a BigInt value to a string
 * @param value - The BigInt value to convert
 * @returns The string representation of the BigInt
 */
export const bigIntToString = (
  value: BigInt | null | undefined
): string | null | undefined => {
  if (value === null || value === undefined) {
    return value;
  }
  return value.toString();
};

/**
 * Recursively converts all BigInt values in an object to strings
 * This prevents "Do not know how to serialize a BigInt" errors
 */
export const convertBigIntToString = <T>(obj: T): T => {
  if (obj === null || obj === undefined) {
    return obj;
  }

  // BigInt → string
  if (typeof obj === 'bigint') {
    return obj.toString() as unknown as T;
  }

  // Date → ISO string
  if (obj instanceof Date) {
    return obj.toISOString() as unknown as T;
  }

  // Prisma.Decimal → number (fallback to string if toNumber fails)
  if (
    typeof obj === 'object' &&
    obj !== null &&
    // @ts-ignore
    typeof (obj as any).toNumber === 'function' &&
    // @ts-ignore (heuristic for Prisma Decimal internals)
    ((obj as any).d !== undefined || (obj as any).e !== undefined)
  ) {
    try {
      // @ts-ignore
      return (obj as any).toNumber() as unknown as T;
    } catch {
      // @ts-ignore
      return (obj as any).toString() as unknown as T;
    }
  }

  if (Array.isArray(obj)) {
    return obj.map(convertBigIntToString) as unknown as T;
  }

  if (typeof obj === 'object') {
    const converted: any = {};
    for (const [key, value] of Object.entries(obj)) {
      converted[key] = convertBigIntToString(value);
    }
    return converted as T;
  }

  return obj;
};

/**
 * Converts a Prisma user object to a serializable format
 * @param user - The Prisma user object
 * @returns A serializable user object with string IDs
 */
export const serializeUser = (user: any) => {
  return convertBigIntToString(user);
};
