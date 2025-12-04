export interface ValidateSessionRequest {
  sessionToken: string;
  refreshToken?: string;
}

export interface RevokeSessionByRefreshToken {
  refreshToken: string;
  userId?: string;
}

export interface RevokeSessionRequest {
  sessionToken: string;
  userId?: string;
}

export interface GetUserDevicesRequest {
    Status?: string;          
    DeviceType?: string;      
    AppName?: string;         
    search?: string;       
    sortBy?: string;          
    sortDirection?: "asc" | "desc";  
    pageNum?: number; 
    pageSize?: number; 
}

export interface RevokeDeviceRequest {
    deviceId: string;
    method: string;
    provider?: string;
    code: string;
    token?: string;
  }
