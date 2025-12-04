import * as authService from "../services/auth.service";
import * as deviceService from "../services/device.service";
import * as sessionService from "../services/userSession.service";
import {
    sendToken,
    verifyRefreshToken,
    clearAuthCookies,
    generateAccessToken,
    getRefreshTokenFromCookie,
    getAccessTokenFromCookie,
    generateRefreshToken,
    accessTokenOptions,
    generateRefreshTokenOptions,
} from "../utils/jwt";
import config from "../config";
import jwt from "jsonwebtoken";
import * as userService from "../services/user.service";
import { ResponseHelper } from "../utils/response";
import { catchAsyncErrorWithCode } from "../utils/catchAsyncError";
import { AppError } from "../utils/AppError";
import { AuthOnlyRequest, AuthWithBody } from "../types/request";
import { Request } from "express";
import { deviceDb, userSessionDb } from "../db";



/**
 * Handles user login requests.
 * @param req - The Express request object.
 * @param res - The Express response object.
 */
export const login = catchAsyncErrorWithCode(async (req, res) => {
    const { email, userName, password, rememberMe } = req.body;
    const result = await authService.login({ email, userName, password, rememberMe });
    if (result.require2FA) {
        res.status(200).json(
            ResponseHelper.success(
                {
                    require2FA: true,
                    methods: result.methods,
                    userId: result.user.Id.toString(),
                },
                "2FA required",
                "2FA_REQUIRED"
            )
        );
    } else {
        sendToken(result.user, 200, res, req, rememberMe);
    }
}, "LOGIN_ERROR");

export const me = catchAsyncErrorWithCode(async (req: AuthOnlyRequest, res) => {
    const userId = req.user?.id;

    if (!userId) {
        throw new AppError("Người dùng chưa xác thực", 401);
    }

    const user = await userService.getUserByIdWithRoles(req);
    res
        .status(200)
        .json(ResponseHelper.success(user.data, "Lấy thông tin người dùng thành công"));
}, "PROFILE_ERROR");

/**
 * Handles refresh token requests.
 * @param req - The Express request object.
 * @param res - The Express response object.
 */
export const refreshToken = catchAsyncErrorWithCode(async (req, res) => {
    const refresh_token = getRefreshTokenFromCookie(req);
    const access_token = getAccessTokenFromCookie(req);
    if (!refresh_token) {
        throw new AppError("Refresh token is required", 401);
    }

    try {
        // Verify the refresh token
        const decoded = verifyRefreshToken(refresh_token) as any;

        if (!decoded || !decoded.user || !decoded.user.id) {
            throw new AppError("Refresh token không hợp lệ", 401);
        }

        // Get the full user from database using the email from token
        const fullUser = await authService.getUserByEmail(decoded.user.email);

        if (!fullUser) {
            throw new AppError("User not found", 404);
        }

        // Revoke the old session (by old access token and userId)
        if (access_token) {
            try {
                await sessionService.revokeSession({
                    sessionToken: access_token,
                    userId: decoded.user.id,
                });
            } catch (error) {
                console.error("Failed to revoke old session during refresh:", error);
            }
        }
        if (refresh_token) {
            const deletedSession = await userSessionDb.findDeletedSessionTokenByRefreshToken(
                refresh_token
            );

            if (deletedSession) {
                throw new AppError("Refresh token đã bị xóa", 401);
            }

            try {
                await sessionService.revokeSessionByRefreshToken({
                    refreshToken: refresh_token,
                    userId: decoded.user.id,
                });
            } catch (error) {
                console.error("Failed to revoke old session during refresh:", error);
            }
        }

        // Clear old cookies
        clearAuthCookies(res);
        const deviceId = req.cookies?.deviceId || "";
        const isRealDevice = await deviceDb.findActiveDeviceByDeviceId(deviceId);
        if (!isRealDevice) {
            throw new AppError("Thiết bị không hợp lệ", 401);
        }
        
        // Extract rememberMe choice from the original refresh token
        const rememberMe = decoded.user.rememberMe || false;
        
        // Generate new tokens with the same remember me choice
        const newAccessToken = generateAccessToken(fullUser);
        const newRefreshToken = generateRefreshToken(fullUser, rememberMe);

        // Create new session with remember me choice
        await sessionService.createSession({
            user: fullUser,
            sessionToken: newAccessToken,
            refreshToken: newRefreshToken,
            req,
            deviceId: deviceId,
            rememberMe, // Pass the remember me choice
        });

        // Set new tokens in cookies with appropriate expiration
        const refreshOptions = generateRefreshTokenOptions(rememberMe);
        res.cookie("access_token", newAccessToken, accessTokenOptions);
        res.cookie("refresh_token", newRefreshToken, refreshOptions);

        const responseData = {
            accessToken: newAccessToken,
            refreshToken: newRefreshToken,
            tokenType: "Bearer",
        };

        res
            .status(200)
            .json(
                ResponseHelper.success(
                    responseData,
                    "Làm mới token thành công",
                    "TOKEN_REFRESHED"
                )
            );
    } catch (error) {
        if (error instanceof jwt.JsonWebTokenError) {
            throw new AppError("Refresh token không hợp lệ hoặc đã hết hạn", 401);
        }
        throw error;
    }
}, "REFRESH_ERROR");

/**
 * Handles user logout requests.
 * @param req - The Express request object.
 * @param res - The Express response object.
 */
export const logout = catchAsyncErrorWithCode(
    async (req: AuthOnlyRequest, res) => {
        const deviceId = req.cookies?.deviceId;
        const userId = req.user?.id;
        // Revoke session in database if token exists
        if (deviceId) {
            await deviceService.revokeDeviceByUserIdAndDeviceId(deviceId, userId);
        }

        // Clear authentication cookies

        // Clear authentication cookies
        clearAuthCookies(res);

        res
            .status(200)
            .json(
                ResponseHelper.success(null, "Đăng xuất thành công", "LOGOUT_SUCCESS")
            );
    },
    "LOGOUT_ERROR"
);

export const activateAccount = catchAsyncErrorWithCode(async (req, res) => {
    const { token } = req.body;

    if (!token) {
        throw AppError.validation("Thiếu mã kích hoạt tài khoản", "INVALID_TOKEN");
    }

    if (!config.jwt.accessTokenSecret) {
        throw AppError.internal("Chưa cấu hình JWT secret", "INVALID_TOKEN");
    }

    try {
        const decoded = jwt.verify(token, config.jwt.accessTokenSecret) as any;

        if (!decoded || !decoded.user || !decoded.user.id) {
            throw AppError.validation("Mã kích hoạt không hợp lệ", "INVALID_TOKEN");
        }

        try {
            await userService.confirmEmail(decoded.user.id);
        } catch (err: any) {
            if (
                err instanceof AppError &&
                err.message.includes("xác nhận trước đó")
            ) {
                throw AppError.conflict(
                    "Tài khoản đã được xác nhận trước đó, bạn cần đặt mật khẩu để kích hoạt",
                    "ACCOUNT_CONFIRMED_NOT_ACTIVATED"
                );
            }
            throw err;
        }

        res
            .status(200)
            .json(
                ResponseHelper.success(
                    null,
                    "Xác nhận tài khoản thành công, bạn cần đặt mật khẩu để kích hoạt",
                    "ACCOUNT_ACTIVATING"
                )
            );
    } catch (error) {
        if (error instanceof jwt.JsonWebTokenError) {
            throw AppError.validation(
                "Mã kích hoạt không hợp lệ hoặc đã hết hạn",
                "INVALID_TOKEN"
            );
        }
        throw error;
    }
}, "ACTIVATION_ERROR");

export const getActivateAccount = catchAsyncErrorWithCode(async (req, res) => {
    const { token } = req.query;

    if (!token || typeof token !== "string") {
        throw AppError.validation("Thiếu mã kích hoạt tài khoản", "INVALID_TOKEN");
    }

    if (!config.jwt.accessTokenSecret) {
        throw AppError.internal("Chưa cấu hình JWT secret", "INVALID_TOKEN");
    }

    try {
        const decoded = jwt.verify(token, config.jwt.accessTokenSecret) as any;

        if (!decoded || !decoded.user || !decoded.user.id) {
            throw AppError.validation("Mã kích hoạt không hợp lệ", "INVALID_TOKEN");
        }

        try {
            await userService.confirmEmail(decoded.user.id);
        } catch (err: any) {
            if (
                err instanceof AppError &&
                err.message.includes("xác nhận trước đó")
            ) {
                throw AppError.conflict(
                    "Tài khoản đã được xác nhận trước đó, bạn cần đặt mật khẩu để kích hoạt",
                    "ACCOUNT_CONFIRMED_NOT_ACTIVATED"
                );
            }
            throw err;
        }

        res
            .status(200)
            .json(
                ResponseHelper.success(
                    null,
                    "Xác nhận tài khoản thành công, bạn cần đặt mật khẩu để kích hoạt",
                    "ACCOUNT_ACTIVATING"
                )
            );
    } catch (error) {
        if (error instanceof jwt.JsonWebTokenError) {
            throw AppError.validation(
                "Mã kích hoạt không hợp lệ hoặc đã hết hạn",
                "INVALID_TOKEN"
            );
        }
        throw error;
    }
}, "ACTIVATION_ERROR");

export const resendActivationEmail = catchAsyncErrorWithCode(
    async (req, res) => {
        const { email } = req.body;

        await userService.resendActivationEmail(email);

        res
            .status(200)
            .json(
                ResponseHelper.success(
                    null,
                    "Gửi lại email kích hoạt thành công",
                    "EMAIL_SENT"
                )
            );
    },
    "RESEND_ERROR"
);

// Forgot password - send OTP
export const forgotPasswordRequest = catchAsyncErrorWithCode(
    async (req, res) => {
        const { email } = req.body;

        const result = await authService.handleForgotPassword(email);

        res
            .status(200)
            .json(
                ResponseHelper.success(
                    { activationToken: result.token },
                    `OTP đã được gửi đến ${email}`
                )
            );
    }
);

export const verifyOtpCode = catchAsyncErrorWithCode(async (req, res) => {
    const { activation_token, activation_code } = req.body;

    const email = await authService.verifyOtpToken(
        activation_token,
        activation_code
    );
    const resetToken = await authService.generateResetToken(email);
    res
        .status(200)
        .json(
            ResponseHelper.success(
                { email, resetToken },
                "OTP đã được xác minh thành công",
                "OTP_VERIFIED"
            )
        );
});

export const resetPassword = catchAsyncErrorWithCode(async (req, res) => {
    const { resetToken, newPassword } = req.body;

    await authService.resetUserPassword(resetToken, newPassword);

    res
        .status(200)
        .json(
            ResponseHelper.success(
                null,
                "Mật khẩu đã được đặt lại thành công",
                "PASSWORD_RESET_SUCCESSFUL"
            )
        );
});

export const setPasswordWithActivationToken = catchAsyncErrorWithCode(
    async (req, res) => {
        const { token, password } = req.body;
        await authService.setPasswordWithActivationToken(token, password);
        res
            .status(200)
            .json(
                ResponseHelper.success(
                    null,
                    "Đặt mật khẩu thành công và tài khoản đã được kích hoạt",
                    "ACCOUNT_ACTIVATED"
                )
            );
    },
    "SET_PASSWORD_ERROR"
);

/**
 * Gets all active sessions for the authenticated user
 * @param req - The Express request object.
 * @param res - The Express response object.
 */
export const getUserSessions = catchAsyncErrorWithCode(
    async (req: AuthOnlyRequest, res) => {
        const sessions = await sessionService.getUserSessions(req.user.id);
        res
            .status(200)
            .json(
                ResponseHelper.success(
                    sessions,
                    "User sessions retrieved successfully",
                    "SESSIONS_RETRIEVED"
                )
            );
    },
    "GET_SESSIONS_ERROR"
);

/**
 * Revokes all sessions for the authenticated user (force logout from all devices)
 * @param req - The Express request object.
 * @param res - The Express response object.
 */
export const revokeAllSessions = catchAsyncErrorWithCode(
    async (req: AuthOnlyRequest, res) => {
        await sessionService.revokeAllUserSessions(req.user.id);

        // Clear current session cookies
        clearAuthCookies(res);

        res
            .status(200)
            .json(
                ResponseHelper.success(
                    null,
                    "All sessions revoked successfully",
                    "ALL_SESSIONS_REVOKED"
                )
            );
    },
    "REVOKE_SESSIONS_ERROR"
);

/**
 * Revokes a specific session by session ID
 * @param req - The Express request object.
 * @param res - The Express response object.
 */
export const revokeSession = catchAsyncErrorWithCode(
    async (req: AuthWithBody<{ sessionId: string }>, res) => {
        const { sessionId } = req.body;
        await authService.revokeSessionById(req.user.id, sessionId);
        res
            .status(200)
            .json(
                ResponseHelper.success(
                    null,
                    "Session revoked successfully",
                    "SESSION_REVOKED"
                )
            );
    },
    "REVOKE_SESSION_ERROR"
);

export const autoLogin = catchAsyncErrorWithCode(async (req: Request, res) => {
    const result = await authService.autoLogin(req);
    // Set cookies as instructed by the service
    if (result.setCookies && Array.isArray(result.setCookies)) {
        for (const cookie of result.setCookies) {
            res.cookie(cookie.name, cookie.value, cookie.options);
        }
    }
    // Build response data
    const responseData = {
        userId: result.userId || result.user?.Id?.toString(),
        accessToken: result.accessToken,
        refreshToken: result.refreshToken,
        expiresIn: result.expiresIn || 3600,
        tokenType: result.tokenType || "Bearer",
    };
    res
        .status(200)
        .json(
            ResponseHelper.success(
                responseData,
                result.message || "Device is trusted for auto-login"
            )
        );
}, "AUTO_LOGIN_ERROR");
