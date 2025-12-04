import { Router } from "express";
import {
  getAvatar,
  getProfile,
  updateProfile,
  uploadAvatar,
} from "../../controllers/userProfile.controller";
import { protect } from "../../middleware/auth.middleware";
import {
  imageSizeLimit,
  uploadSingleImage,
} from "../../middleware/image.middleware";

const router: Router = Router();

/**
 * @swagger
 * tags:
 *   name: UserProfile
 *   description: Operations related to user avatars
 */

/**
 * @swagger
 * components:
 *   schemas:
 *     AvatarResponse:
 *       type: object
 *       properties:
 *         url:
 *           type: string
 *           description: URL to the uploaded avatar image.
 */

/**
 * @swagger
 * /user-profile/upload-avatar:
 *   post:
 *     summary: Upload user avatar
 *     tags: [UserProfile]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             properties:
 *               image:
 *                 type: string
 *                 format: binary
 *                 description: Image file to upload (max size 5MB, .jpg, .jpeg, .png, .heic, .heif)
 *     responses:
 *       200:
 *         description: Avatar uploaded successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/AvatarResponse'
 *       400:
 *         description: Invalid image format or resolution
 */
router.post(
  "/upload-avatar",
  protect,
  uploadSingleImage,
  imageSizeLimit,
  uploadAvatar
);

/**
 * @swagger
 * /user-profile/get-avatar:
 *   get:
 *     summary: Get user avatar
 *     tags: [UserProfile]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Returns the avatar URL or stream
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/AvatarResponse'
 *       404:
 *         description: Avatar not found
 */
router.get("/get-avatar", protect, getAvatar);

/**
 * @swagger
 * /user-profile/profile:
 *   get:
 *     summary: Get user profile
 *     tags: [UserProfile]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: User profile
 *       401:
 *         description: Not authenticated
 */
router.get("/profile", protect, getProfile);

/**
 * @swagger
 * /user-profile/profile:
 *   put:
 *     summary: Update user profile (only phone, displayName)
 *     tags: [UserProfile]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               phone:
 *                 type: string
 *               displayName:
 *                 type: string
 *     responses:
 *       200:
 *         description: Profile updated successfully
 *       400:
 *         description: Invalid input or trying to change Email
 *       401:
 *         description: Not authenticated
 */
router.put("/profile", protect, updateProfile);

export default router;
