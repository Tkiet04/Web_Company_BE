import { Router } from "express";
import * as authController from "../../controllers/auth.controller";
import {
  sanitizeInput,
  validateRequest,
} from "../../middleware/validation.middleware";
import {
  generalRateLimiter,
  otpRateLimiter,
  userLoginRateLimiter,
} from "../../middleware/rateLimit.middleware";
import {
  securityHeaders,
  validateContentType,
} from "../../middleware/security.middleware";
import { protect } from "../../middleware/auth.middleware";

const router: Router = Router();

// Apply security headers to all routes
router.use(securityHeaders);
router.use(validateContentType);
router.use(sanitizeInput);

/**
 * @swagger
 * tags:
 *   name: Auth
 *   description: Authentication management
 */

/**
 * @swagger
 * /auth/login:
 *   post:
 *     summary: Log in a user
 *     tags: [Auth]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - email
 *               - password
 *             properties:
 *               email:
 *                 type: string
 *                 format: email
 *                 description: User's email address.
 *               password:
 *                 type: string
 *                 format: password
 *                 description: User's password.
 *             example:
 *               email: jane.doe@example.com
 *               password: securepassword123
 *     responses:
 *       '200':
 *         description: Login successful, returns JWT token.
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 token:
 *                   type: string
 *       '401':
 *         description: Invalid credentials.
 *       '429':
 *         description: Too many login attempts.
 */
router.post("/login", authController.login);

/**
 * @swagger
 * /auth/me:
 *   get:
 *     summary: Get current user
 *     tags: [Auth]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       '200':
 *         description: User information.
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 user:
 *                   type: object
 *                   properties:
 *                     id:
 *                       type: string
 *                     email:
 *                       type: string
 *                     name:
 *                       type: string
 *                     status:
 *                       type: string
 *       '401':
 *         description: Not authorized, token failed or not provided.
 */
router.get("/me", protect, authController.me);

/**
 * @swagger
 * /auth/activate:
 *   post:
 *     summary: Activate user account
 *     tags: [Auth]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - token
 *             properties:
 *               token:
 *                 type: string
 *                 description: Activation token received via email
 *             example:
 *               token: eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
 *     responses:
 *       '200':
 *         description: Account activated successfully.
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 message:
 *                   type: string
 *       '400':
 *         description: Invalid or expired token.
 *       '404':
 *         description: User not found or already confirmed.
 */
router.post("/activate", generalRateLimiter, authController.activateAccount);

/**
 * @swagger
 * /auth/activate:
 *   get:
 *     summary: Activate user account via email link
 *     tags: [Auth]
 *     parameters:
 *       - in: query
 *         name: token
 *         required: true
 *         schema:
 *           type: string
 *         description: Activation token from email link
 *     responses:
 *       '200':
 *         description: Account activated successfully.
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 message:
 *                   type: string
 *       '400':
 *         description: Invalid or expired token.
 *       '404':
 *         description: User not found or already confirmed.
 */
router.get("/activate", authController.getActivateAccount);

/**
 * @swagger
 * /auth/resend-activation-email:
 *   post:
 *     summary: Resend activation email
 *     tags: [Auth]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - email
 *             properties:
 *               email:
 *                 type: string
 *                 format: email
 *             example:
 *               email: johndoe@example.com
 *     responses:
 *       '200':
 *         description: Activation email sent successfully.
 *       '400':
 *         description: Missing email or invalid email.
 *       '404':
 *         description: User not found.
 */
router.post("/resend-activate", protect, authController.resendActivationEmail);

/**
 * @swagger
 * /auth/refresh:
 *   post:
 *     summary: Refresh access token using refresh token
 *     tags: [Auth]
 *     responses:
 *       '200':
 *         description: Access token refreshed successfully.
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 succeeded:
 *                   type: boolean
 *                 data:
 *                   type: object
 *                   properties:
 *                     accessToken:
 *                       type: string
 *                       description: New access token
 *                     expiresIn:
 *                       type: number
 *                       description: Token expiration time in seconds
 *                     tokenType:
 *                       type: string
 *                       description: Token type (Bearer)
 *       '401':
 *         description: Invalid or expired refresh token.
 *       '429':
 *         description: Too many requests.
 */
router.post("/refresh", generalRateLimiter, authController.refreshToken);

/**
 * @swagger
 * /auth/logout:
 *   post:
 *     summary: Logout user and clear authentication cookies
 *     tags: [Auth]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       '200':
 *         description: Logged out successfully.
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 succeeded:
 *                   type: boolean
 *                 message:
 *                   type: string
 *       '401':
 *         description: Not authorized.
 *       '429':
 *         description: Too many requests.
 */
router.post("/logout", protect, generalRateLimiter, authController.logout);

/**
 * @swagger
 * /auth/request-otp:
 *   post:
 *     summary: Request OTP for password recovery
 *     tags: [Auth]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - email
 *             properties:
 *               email:
 *                 type: string
 *                 format: email
 *             example:
 *               email: johndoe@example.com
 *     responses:
 *       '200':
 *         description: OTP has been sent successfully.
 *       '400':
 *         description: Missing email or invalid email.
 *       '404':
 *         description: User not found.
 */
router.post(
  "/request-otp",
  validateRequest("forgotPasswordRequest"),
  authController.forgotPasswordRequest
);

/**
 * @swagger
 * /auth/verify-otp:
 *   post:
 *     summary: Verify OTP code
 *     tags: [Auth]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - activation_token
 *               - activation_code
 *             properties:
 *               activation_token:
 *                 type: string
 *               activation_code:
 *                 type: string
 *             example:
 *               activation_token: eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
 *               activation_code: "123456"
 *     responses:
 *       '200':
 *         description: OTP verified successfully.
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 resetToken:
 *                   type: string
 *                   description: Token để đặt lại mật khẩu, dùng trong bước /reset-password
 *       '400':
 *         description: Invalid or expired OTP.
 */

router.post("/verify-otp", otpRateLimiter, authController.verifyOtpCode);

/**
 * @swagger
 * /auth/reset-password:
 *   post:
 *     summary: Reset password using resetToken
 *     tags: [Auth]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - resetToken
 *               - newPassword
 *             properties:
 *               resetToken:
 *                 type: string
 *                 description: Token nhận được sau khi xác minh OTP
 *               newPassword:
 *                 type: string
 *                 minLength: 8
 *             example:
 *               resetToken: "fc3eeb79-9692-4556-89e3-ec20b7011665"
 *               newPassword: "NewStrongPassword123!"
 *     responses:
 *       '200':
 *         description: Password reset successfully.
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 message:
 *                   type: string
 *       '400':
 *         description: Invalid or expired reset token.
 */

router.post("/reset-password", authController.resetPassword);

/**
 * @swagger
 * /auth/set-password:
 *   post:
 *     summary: Set password with activation token
 *     tags: [Auth]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - token
 *               - Password
 *             properties:
 *               token:
 *                 type: string
 *               Password:
 *                 type: string
 *             example:
 *               token: eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
 *               Password: StrongPassword123!
 *     responses:
 *       '200':
 *         description: Password set successfully.
 *       '400':
 *         description: Invalid token or password format.
 */
router.post(
  "/set-password",
  validateRequest("setPasswordWithActivationToken"),
  authController.setPasswordWithActivationToken
);

/**
 * @swagger
 * /auth/sessions:
 *   get:
 *     summary: Get all active sessions for the authenticated user
 *     tags: [Auth]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       '200':
 *         description: User sessions retrieved successfully.
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 succeeded:
 *                   type: boolean
 *                 data:
 *                   type: array
 *                   items:
 *                     type: object
 *                     properties:
 *                       id:
 *                         type: string
 *                       deviceInfo:
 *                         type: string
 *                       ipAddress:
 *                         type: string
 *                       userAgent:
 *                         type: string
 *                       createdOn:
 *                         type: string
 *                         format: date-time
 *                       lastAccessedOn:
 *                         type: string
 *                         format: date-time
 *                       expiresAt:
 *                         type: string
 *                         format: date-time
 *       '401':
 *         description: Not authorized.
 */
router.get("/sessions", protect, authController.getUserSessions);

/**
 * @swagger
 * /auth/sessions/revoke-all:
 *   post:
 *     summary: Revoke all sessions for the authenticated user (force logout from all devices)
 *     tags: [Auth]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       '200':
 *         description: All sessions revoked successfully.
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 succeeded:
 *                   type: boolean
 *                 message:
 *                   type: string
 *       '401':
 *         description: Not authorized.
 */
router.post("/sessions/revoke-all", protect, authController.revokeAllSessions);

/**
 * @swagger
 * /auth/sessions/revoke:
 *   post:
 *     summary: Revoke a specific session by session ID
 *     tags: [Auth]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - sessionId
 *             properties:
 *               sessionId:
 *                 type: string
 *                 description: ID of the session to revoke
 *     responses:
 *       '200':
 *         description: Session revoked successfully.
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 succeeded:
 *                   type: boolean
 *                 message:
 *                   type: string
 *       '400':
 *         description: Session ID is required.
 *       '401':
 *         description: Not authorized.
 *       '404':
 *         description: Session not found.
 */
router.post("/sessions/revoke", validateRequest("revokeSession"), protect, authController.revokeSession);

/**
 * @swagger
 * /auth/auto-login:
 *   get:
 *     summary: Auto-login using device fingerprint
 *     tags: [Auth]
 *     parameters:
 *       - in: query
 *         name: deviceId
 *         required: true
 *         schema:
 *           type: string
 *         description: Device fingerprint or ID
 *     responses:
 *       '200':
 *         description: Auto-login success or failure.
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 message:
 *                   type: string
 *                 data:
 *                   type: object
 *       '401':
 *         description: Device not trusted or not found.
 */
router.get("/auto-login", authController.autoLogin);

export default router;
