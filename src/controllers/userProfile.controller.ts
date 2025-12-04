import fs from "fs";
import * as userProfileService from "../services/userProfile.service";
import { catchAsyncErrorWithCode } from "../utils/catchAsyncError";
import { AppError } from "../utils/AppError";
import { AuthenticatedRequest, BodyRequest } from "../types/request/base";
import { Response } from "express";
import { updateProfileRequest } from "../types/request/userProfile";
import { GetAvatarUrlResponse, GetUserProfileResponse, UpdateUserProfileResponse, UploadAvatarResponse } from "../types/response/userProfile";

export const uploadAvatar = catchAsyncErrorWithCode(
  async (req: AuthenticatedRequest, res: Response<UploadAvatarResponse>) => {
    if (!req.file) {
      throw new AppError("Thiếu thông tin file", 400);
    }
    const filePath = req.file.path;
    const result = await userProfileService.uploadAvatar(req);
    fs.unlinkSync(filePath);
    res.status(result.statusCode).json(result);
  },
  "ERR_UPLOAD_FAILED"
);

export const getAvatar = catchAsyncErrorWithCode(
  async (req: AuthenticatedRequest, res: Response<GetAvatarUrlResponse>) => {
    const result = await userProfileService.getAvatarUrl(req);
    res.status(result.statusCode).json(result);
  },
  "GET_AVATAR_ERROR"
);

export const getProfile = catchAsyncErrorWithCode(
  async (req: AuthenticatedRequest, res: Response<GetUserProfileResponse>) => {
    const result = await userProfileService.getUserProfile(req);
    res.status(result.statusCode).json(result);
  },
  "GET_PROFILE_ERROR"
);

export const updateProfile = catchAsyncErrorWithCode(
  async (req: BodyRequest<updateProfileRequest>, res: Response<UpdateUserProfileResponse>) => {
    const result = await userProfileService.updateUserProfile(req);
    res.status(result.statusCode).json(result);
  },
  "ERR_UPDATE_FAILED"
);
