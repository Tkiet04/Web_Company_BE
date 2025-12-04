import { 
  revokeAllSessionsController,
  getAllUsersWithSessionCountController,
  getUserSessionsByUserIdController,
  revokeSessionByIdController,
  revokeSessionWith2FA,
  getAllUserDevices,
} from "../../controllers/userSession.controller";
import { Router } from "express";
import { protect } from "../../middleware/auth.middleware";
import { strictRateLimiter } from "../../middleware/rateLimit.middleware";
import { validateRequest } from "../../middleware";


const router: Router = Router();

/**
 * @swagger
 * /user-session/all-users-info:
 *   get:
 *     summary: Get all users info with session count (Admin only)
 *     tags: [UserSession]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       '200':
 *         description: All users info with session count retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 succeeded:
 *                   type: boolean
 *                 message:
 *                   type: string
 *                 data:
 *                   type: array
 *                   items:
 *                     type: object
 *                     properties:
 *                       id:
 *                         type: string
 *                       displayName:
 *                         type: string
 *                       email:
 *                         type: string
 *                       totalSessions:
 *                         type: number
 *                       activeSessions:
 *                         type: number
 *       '401':
 *         description: Not authorized
 */
router.get(
  "/all-users-info",
  protect,
  getAllUsersWithSessionCountController
);

/**
 * @swagger
 * /user-session/user/{userId}/sessions:
 *   get:
 *     summary: Get all sessions for a specific user
 *     tags: [UserSession]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: userId
 *         required: true
 *         schema:
 *           type: string
 *         description: ID của user cần lấy thông tin phiên
 *     responses:
 *       '200':
 *         description: User sessions retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 succeeded:
 *                   type: boolean
 *                 message:
 *                   type: string
 *                 data:
 *                   type: array
 *                   items:
 *                     type: object
 *                     properties:
 *                       id:
 *                         type: string
 *                       sessionToken:
 *                         type: string
 *                         description: Token đã được ẩn một phần vì bảo mật
 *                       deviceInfo:
 *                         type: string
 *                       ipAddress:
 *                         type: string
 *                       userAgent:
 *                         type: string
 *                       expiresAt:
 *                         type: string
 *                         format: date-time
 *                       lastAccessedOn:
 *                         type: string
 *                         format: date-time
 *                       revokedOn:
 *                         type: string
 *                         format: date-time
 *                       status:
 *                         type: string
 *                       createdOn:
 *                         type: string
 *                         format: date-time
 *                       deviceId:
 *                         type: string
 *                       deviceType:
 *                         type: string
 *                         description: Loại thiết bị từ bảng user_device
 *                       appName:
 *                         type: string
 *                         description: Tên ứng dụng từ bảng user_device
 *                       isActive:
 *                         type: boolean
 *       '401':
 *         description: Not authorized
 *       '404':
 *         description: User not found
 */
router.get(
  "/user/:userId/sessions",
  protect,
  getUserSessionsByUserIdController
);

/**
 * @swagger
 * /user-session/session/{sessionId}/revoke:
 *   put:
 *     summary: Revoke a specific session by session ID
 *     tags: [UserSession]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: sessionId
 *         required: true
 *         schema:
 *           type: string
 *         description: ID của session cần thu hồi
 *     responses:
 *       '200':
 *         description: Session revoked successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 succeeded:
 *                   type: boolean
 *                 message:
 *                   type: string
 *                 data:
 *                   type: object
 *                   nullable: true
 *       '401':
 *         description: Not authorized
 *       '404':
 *         description: Session not found or already revoked
 */
router.put(
  "/session/:sessionId/revoke",
  protect,
  strictRateLimiter,
  revokeSessionByIdController
);

/**
 * @swagger
 * /user-session/revoke-sessions:
 *   put:
 *     summary: Revoke all active sessions for the current user
 *     tags: [UserSession]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       '200':
 *         description: All active sessions for the current user have been revoked.
 *       '401':
 *         description: Not authorized.
 */
router.put(
  "/revoke-sessions",
  protect,
  strictRateLimiter,
  revokeAllSessionsController
);

/**
 * @swagger
 * /user-session:
 *   get:
 *     summary: Get all devices of current user
 *     tags: [UserSession]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: List of devices retrieved successfully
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
 *                   type: array
 *                   items:
 *                     type: object
 *                     properties:
 *                       DeviceId:
 *                         type: string
 *                       DeviceType:
 *                         type: string
 *                       AppName:
 *                         type: string
 *                       Status:
 *                         type: string
 *                       CreatedOn:
 *                         type: string
 *                         format: date-time
 *                       LastAccessedOn:
 *                         type: string
 *                         format: date-time
 *                       IpAddress:
 *                         type: string
 */
router.get("/all-user-devices", protect, validateRequest("listAllDevices"), getAllUserDevices);

router.post("/revoke-with-2fa", protect, revokeSessionWith2FA);

export default router;
