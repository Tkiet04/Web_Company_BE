export const VALID_COLUMNS = [
  'id', 'userName', 'displayName', 'phone', 'email', 'isEmailConfirmed', 
  'isPhoneConfirmed', 'roleName', 'status', 'createdOn', 
  'createdBy', 'modifiedOn', 'modifiedBy'
] as const;
export type ValidColumn = typeof VALID_COLUMNS[number];
export const VALID_STATUSES = ['ACT', 'INA', 'ACTG', 'PND', 'BAN', 'DEL', 'EXP', 'REV'] as const;
export type CodeStatus = typeof VALID_STATUSES[number];
export const VALID_SEARCH_FIELDS = ['userName', 'email', 'displayName', 'phone'] as const;
export type ValidSearchField = typeof VALID_SEARCH_FIELDS[number];
export const VALID_SORT_DIRECTIONS = ['asc', 'desc'] as const;

export const MAX_EXCEL_EXPORT_PAGE_SIZE = 10000;
export const MIN_EXCEL_EXPORT_PAGE_SIZE = 0;
export const IMPORT_CONFIG = {
  BATCH_SIZE: 100,
  DELAY_BETWEEN_BATCHES: 50,
} as const;
