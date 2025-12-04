export interface DeviceListItem {
  deviceId: string;
  deviceType?: string;
  appName?: string;
  createdOn?: Date;
  status?: string;
}

export interface GetDeviceStatsOptions {
  pageNum: number;
  pageSize: number;
  search?: string;
  sortBy?: string;
  sortDirection?: "asc" | "desc";
}

export type ListDevicesResponse = DeviceListItem[];

export interface UserDeviceItem {
  id: string;
  deviceId: string;
  deviceType: string | null;
  appName: string | null;
  status: string;
  ipAddress: string | null;
  lastAccessedOn: Date | null;
  userId: string;
  sessionId: string | null;
  createdOn: Date;
}

export interface GetUserDevicesResponse {
  data: UserDeviceItem[];
  pageNum: number;
  pageSize: number;
  total: number;
}

