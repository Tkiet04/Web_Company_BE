import { Router } from "express";
import * as deviceController from "../../controllers/device.controller";
import { protect } from "../../middleware/auth.middleware";
import { validateRequest } from "../../middleware";

const router = Router();

/**
 * @swagger
 * /device:
 *   post:
 *     summary: Mark device as trusted
 *     tags: [Device]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               deviceId:
 *                 type: string
 *                 description: Unique device identifier
 *               deviceType:
 *                 type: string
 *                 description: Type of device (optional)
 *               appName:
 *                 type: string
 *                 description: Application name (optional)
 *             required:
 *               - deviceId
 *     responses:
 *       200:
 *         description: Device marked as trusted
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 message:
 *                   type: string
 */
router.post("/", protect, deviceController.addDevice);

/**
 * @swagger
 * /device:
 *   patch:
 *     summary: Mark an existing device as trusted
 *     tags: [Device]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               deviceId:
 *                 type: string
 *                 description: Unique device identifier
 *             required:
 *               - deviceId
 *     responses:
 *       200:
 *         description: Device marked as trusted
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 message:
 *                   type: string
 */
router.patch("/", protect, deviceController.markDeviceAsTrusted);

/**
 * @swagger
 * /device/list-devices:
 *   get:
 *     summary: List user's trusted devices
 *     tags: [Device]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Trusted devices retrieved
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
 *                       deviceId:
 *                         type: string
 *                       deviceType:
 *                         type: string
 *                       appName:
 *                         type: string
 *                       createdOn:
 *                         type: string
 *                         format: date-time
 *                       status:
 *                         type: string
 */
router.get("/", protect, deviceController.listDevices);

/**
 * @swagger
 * /device/{deviceId}:
 *   delete:
 *     summary: Remove device trust
 *     tags: [Device]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: deviceId
 *         schema:
 *           type: string
 *         required: true
 *         description: Unique device identifier
 *     responses:
 *       200:
 *         description: Device trust revoked
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 message:
 *                   type: string
 */
router.delete("/:id", protect, deviceController.revokeDevice);

/**
 * @swagger
 * /device/user-stats:
 *   get:
 *     summary: Get list of users with their active device count
 *     tags: [Device]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Users and their device counts retrieved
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
 *                       UserId:
 *                         type: string
 *                       DisplayName:
 *                         type: string
 *                       Email:
 *                         type: string
 *                       Status:
 *                         type: string
 *                       DeviceCount:
 *                         type: integer
 */
router.get("/user-devices", protect, validateRequest("getDeviceCountGroupedByUser"), deviceController.getDeviceCountGroupedByUser);

/**
 * @swagger
 * /device/user-devices/{username}/devices:
 *   get:
 *     summary: Get paginated list of user devices with search and filtering
 *     description: >
 *       Retrieves a paginated list of devices for a specific user with support for:
 *       - Pagination (`pageNum`, `pageSize`)
 *       - Search by keyword (device type, app name, device ID)
 *       - Filtering by `status`, `deviceType`, and `appName`
 *       - Sorting by fields
 *     tags: [Device]
 *     parameters:
 *       - in: path
 *         name: username
 *         schema:
 *           type: string
 *         required: true
 *         description: Username of the user whose devices you want to retrieve
 *       - in: query
 *         name: pageNum
 *         schema:
 *           type: integer
 *           default: 1
 *         description: Page number (starts from 1)
 *       - in: query
 *         name: pageSize
 *         schema:
 *           type: integer
 *           default: 10
 *         description: Number of records per page
 *       - in: query
 *         name: search
 *         schema:
 *           type: string
 *         description: Search term to filter devices (searches in device type, app name, device ID)
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *         description: Filter by device status (e.g., ACT, INA, REV)
 *       - in: query
 *         name: deviceType
 *         schema:
 *           type: string
 *         description: Filter by device type (case-insensitive partial match)
 *       - in: query
 *         name: appName
 *         schema:
 *           type: string
 *         description: Filter by application name (case-insensitive partial match)
 *       - in: query
 *         name: sortBy
 *         schema:
 *           type: string
 *           enum: [createdOn, deviceType, appName, status, lastAccessedOn]
 *           default: createdOn
 *         description: Field to sort by
 *       - in: query
 *         name: sortDirection
 *         schema:
 *           type: string
 *           enum: [asc, desc]
 *           default: desc
 *         description: Sort direction
 *     responses:
 *       200:
 *         description: Paginated list of user devices
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 succeeded:
 *                   type: boolean
 *                   example: true
 *                 message:
 *                   type: string
 *                   example: "Lấy danh sách thiết bị và phiên truy cập gần nhất thành công"
 *                 statusCode:
 *                   type: number
 *                   example: 200
 *                 code:
 *                   type: string
 *                   example: "SUCCESS"
 *                 pageNum:
 *                   type: integer
 *                   example: 1
 *                 pageSize:
 *                   type: integer
 *                   example: 10
 *                 total:
 *                   type: integer
 *                   example: 25
 *                 data:
 *                   type: array
 *                   items:
 *                     type: object
 *                     properties:
 *                       id:
 *                         type: string
 *                         example: "1750000000000"
 *                       deviceId:
 *                         type: string
 *                         example: "device_123456"
 *                       deviceType:
 *                         type: string
 *                         example: "Mobile"
 *                       appName:
 *                         type: string
 *                         example: "Chrome"
 *                       status:
 *                         type: string
 *                         example: "ACT"
 *                       ipAddress:
 *                         type: string
 *                         example: "192.168.1.100"
 *                       lastAccessedOn:
 *                         type: string
 *                         format: date-time
 *                         example: "2024-01-15T10:30:00Z"
 *                       userId:
 *                         type: string
 *                         example: "1750000000001"
 *                       sessionId:
 *                         type: string
 *                         example: "1750000000002"
 *                       createdOn:
 *                         type: string
 *                         format: date-time
 *                         example: "2024-01-10T09:00:00Z"
 *                 errors:
 *                   type: string
 *                   nullable: true
 *                   example: null
 *       404:
 *         description: User not found
 *       401:
 *         description: Unauthorized - missing or invalid token
 *       429:
 *         description: Too many requests - rate limit exceeded
 */
router.get(
  "/user-devices/:username/devices",
  validateRequest("getUserDevices"),
  deviceController.getUserDevices
);

/**
 * @swagger
 * /device/user-devices/{userId}/devices/{deviceId}/revoke:
 *   patch:
 *     summary: Revoke a user's device (admin only)
 *     tags: [Device]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: userId
 *         schema:
 *           type: string
 *         required: true
 *         description: ID of the user
 *       - in: path
 *         name: deviceId
 *         schema:
 *           type: string
 *         required: true
 *         description: ID of the device to revoke
 *     responses:
 *       200:
 *         description: Device successfully revoked
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 succeeded:
 *                   type: boolean
 *                 message:
 *                   type: string
 */
router.patch(
  "/user-devices/revoke",
  protect,
  deviceController.revokeDeviceByAdmin
);

export default router; 
