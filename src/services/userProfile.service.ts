import mime from "mime-types";
import path from "path";
import prisma from "../config/prisma.config";
import { normalizePhone } from "../utils/phoneNormalization";
import { ensureUserProfileBucket, getUserProfileBucketName, getPublicUrl } from "../config/minio.config";
import { minioClient } from "../config/minio.config";
import { ResponseHelper } from "../utils/response";
import {
  ALLOWED_IMAGE_EXTS,
  CONTENT_TYPE_FALLBACK,
  DEFAULT_AVATAR,
  DEFAULT_AVATAR_BUCKET,
  USER_BUCKET_PREFIX,
} from "../constant";
import { AuthenticatedRequest, BodyRequest } from "../types/request";
import {
  GetAvatarUrlResponse,
  GetUserProfileResponse,
  UpdateUserProfileResponse,
  UploadAvatarResponse,
  UserProfile,
} from "../types/response/userProfile";
import { AppError } from "../utils/AppError";
import { updateProfileRequest } from "../types/request/userProfile";

const DEFAULT_AVATAR_FILENAME = DEFAULT_AVATAR;

function extractBucketAndPathFromUrl(fileUrl: string): { bucket: string; objectPath: string } | null {
  try {
    const u = new URL(fileUrl);
    const segments = u.pathname.replace(/^\/+/, "").split("/");
    if (segments.length < 2) return null;
    const bucket = segments.shift() as string;
    const objectPath = segments.join("/");
    return { bucket, objectPath };
  } catch {
    return null;
  }
}

async function resolveAvatarUrl(userId: string, avatarUrlField?: string | null) {
  try {
    if (!avatarUrlField || avatarUrlField.trim() === "") {
      await minioClient.statObject(DEFAULT_AVATAR_BUCKET, DEFAULT_AVATAR_FILENAME);
      return getPublicUrl(DEFAULT_AVATAR_BUCKET, DEFAULT_AVATAR_FILENAME);
    }

    const parsed = extractBucketAndPathFromUrl(avatarUrlField);
    if (parsed) {
      await minioClient.statObject(parsed.bucket, parsed.objectPath);
    }
    return avatarUrlField;
  } catch {
    try {
      await minioClient.statObject(DEFAULT_AVATAR_BUCKET, DEFAULT_AVATAR_FILENAME);
      return getPublicUrl(DEFAULT_AVATAR_BUCKET, DEFAULT_AVATAR_FILENAME);
    } catch {
      return "";
    }
  }
}

export const uploadAvatar = async (
  req: AuthenticatedRequest
): Promise<UploadAvatarResponse> => {
  try {
    const userId = req.user?.id;
    if (!userId || !req.file) {
      throw new AppError("Thiếu thông tin người dùng", 400);
    }

    const filePath = req.file.path;
    const objectName = req.file.originalname;

    await ensureUserProfileBucket();
    const bucketName = getUserProfileBucketName();

    const user = await prisma.users.findUnique({
      where: { Id: BigInt(userId) },
      select: { AvatarURL: true },
    });

    if (user?.AvatarURL && user.AvatarURL !== DEFAULT_AVATAR_FILENAME) {
      try {
        const parsed = extractBucketAndPathFromUrl(user.AvatarURL);
        if (parsed) {
          await minioClient.removeObject(parsed.bucket, parsed.objectPath);
        }
      } catch (removeErr) {
        console.warn(`Không thể xóa ảnh cũ: ${String(removeErr)}`);
      }
    }

    let contentType = mime.lookup(objectName) || CONTENT_TYPE_FALLBACK;

    const ext = path.extname(objectName).toLowerCase().replace(".", "");

    if (ALLOWED_IMAGE_EXTS.has(ext)) {
      contentType = `image/${ext}`;
    }

    const avatarPath = `UserProfile/${userId}/${objectName}`;

    await minioClient.fPutObject(bucketName, avatarPath, filePath, {
      "Content-Type": contentType,
    });

    await prisma.users.update({
      where: { Id: BigInt(userId) },
      data: { AvatarURL: getPublicUrl(bucketName, avatarPath) },
    });

    return ResponseHelper.success(getPublicUrl(bucketName, avatarPath));
  } catch (err: any) {
    return ResponseHelper.error(
      "Upload ảnh thất bại",
      "ERR_UPLOAD_FAILED",
      err
    );
  }
};

export const getAvatarUrl = async (
  req: AuthenticatedRequest
): Promise<GetAvatarUrlResponse> => {
  const userId = req.user?.id;
  if (!userId) throw new AppError("Cần đăng nhập lại", 401);
  const user = await prisma.users.findUnique({
    where: { Id: BigInt(userId) },
    select: { AvatarURL: true },
  });
  const defaultUrl = getPublicUrl(DEFAULT_AVATAR_BUCKET, DEFAULT_AVATAR_FILENAME);
  const url = user?.AvatarURL && user.AvatarURL.trim() !== "" ? user.AvatarURL : defaultUrl;
  return ResponseHelper.success(url, "Tải ảnh thành công");
};

export const getUserProfile = async (
  req: AuthenticatedRequest
): Promise<GetUserProfileResponse> => {
  const userId = req.user?.id;
  if (!userId) throw new AppError("Cần đăng nhập lại", 401);
  try {
    const user = await prisma.users.findUnique({
      where: { Id: BigInt(userId) },
      select: {
        UserName: true,
        Email: true,
        Phone: true,
        DisplayName: true,
        IsEmailConfirmed: true,
        IsPhoneConfirmed: true,
        PasswordExpiredOn: true,
        AvatarURL: true,
      },
    });

    if (!user) {
      return ResponseHelper.error(
        "Không tìm thấy người dùng",
        "ERR_USER_NOT_FOUND",
        404
      );
    }

    const bucketAndFilename = user.AvatarURL && user.AvatarURL.trim() !== ""
      ? user.AvatarURL
      : getPublicUrl(DEFAULT_AVATAR_BUCKET, DEFAULT_AVATAR_FILENAME);
    const userProfile: UserProfile = {
      username: user.UserName,
      email: user.Email,
      phone: user.Phone || "",
      displayName: user.DisplayName || "",
      avatarUrl: bucketAndFilename,
      isEmailConfirm: user.IsEmailConfirmed,
      isPhoneConfirm: user.IsPhoneConfirmed,
      passwordExpiredOn: user.PasswordExpiredOn,
    };
    return ResponseHelper.success(
      userProfile,
      "Tải hồ sơ người dùng thành công"
    );
  } catch (err: any) {
    return ResponseHelper.error(
      "Lỗi không tải được hồ sơ người dùng",
      "ERR_PROFILE_LOAD_FAILED",
      err
    );
  }
};

export const updateUserProfile = async (
  req: BodyRequest<updateProfileRequest>
): Promise<UpdateUserProfileResponse> => {
  const userId = req.user?.id;
  if (!userId) throw new AppError("Cần đăng nhập lại", 401);

  if ("email" in req.body && req.body.email !== undefined) {
    throw new AppError("Email không được thay đổi", 400);
  }

  const { phone, displayName } = req.body;

  const data: { phone?: string; displayName?: string } = {};
  if (phone !== undefined) data.phone = phone;
  if (displayName !== undefined) data.displayName = displayName;

  if (Object.keys(data).length === 0) {
    throw new AppError("Không có trường nào bị thay đổi", 400);
  }

  try {
    if (!data.phone) {
      return ResponseHelper.validationError(
        {
          phone: ["Số điện thoại không được để trống."],
        },
        "ERR_INVALID_PHONE"
      );
    }

    const normalized = normalizePhone(data.phone);

    if (!normalized) {
      return ResponseHelper.validationError(
        {
          phone: ["Số điện thoại không hợp lệ."],
        },
        "ERR_INVALID_PHONE"
      );
    }
    const existed = await prisma.users.findFirst({
      where: {
        Phone: normalized,
        Id: { not: BigInt(userId) },
      },
    });

    if (existed) {
      return ResponseHelper.error(
        "Số điện thoại đã được sử dụng",
        "ERR_PHONE_ALREADY_EXISTS",
        400
      );
    }
    data.phone = normalized;

    if (!data.displayName) {
      return ResponseHelper.validationError(
        { displayName: ["Tên hiển thị không được để trống"] },
        "ERR_INVALID_NAME"
      );
    }

    if (data.displayName.length > 200) {
      return ResponseHelper.validationError(
        { displayName: ["Tên hiển thị không được vượt quá 200 ký tự."] },
        "ERR_INVALID__NAME"
      );
    }

    const user = await prisma.users.update({
      where: { Id: BigInt(userId) },
      data: {
        DisplayName: data.displayName,
        Phone: data.phone,
        ModifiedOn: new Date(),
        ModifiedBy: req.user?.name,
      },
      select: {
        Email: true,
        Phone: true,
        UserName: true,
        DisplayName: true,
        AvatarURL: true,
      },
    });

    const userProfile: UserProfile = {
      username: user.UserName,
      email: user.Email,
      phone: user.Phone || "",
      displayName: user.DisplayName || "",
      avatarUrl: await resolveAvatarUrl(userId, user.AvatarURL),
    };
    return ResponseHelper.success(userProfile, "Cập nhật hồ sơ thành công");
  } catch (err: any) {
    return ResponseHelper.error(
      "Cập nhật hồ sơ thất bại",
      "ERR_UPDATE_FAILED",
      err
    );
  }
};
