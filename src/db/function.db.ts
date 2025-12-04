import db from "../config/database";
import { FunctionWithMenu } from "../types/response";


export async function getFunctionMenuDb(userId: string): Promise<FunctionWithMenu[]> {
  try {
    const { rows } = await db.query<FunctionWithMenu>(
      `SELECT * FROM identity.get_function_menu($1)`,
      [userId] 
    );
    return rows;
  } catch (error) {
    console.error('Error getting function menu:', error);
    throw error;
  }
}