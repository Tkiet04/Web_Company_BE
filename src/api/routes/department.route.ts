import { Router } from "express";
import * as departmentController from "../../controllers/department.controller";
import { validateRequest } from "../../middleware/validation.middleware";
import { protect } from "../../middleware/auth.middleware";

const router = Router();

/**
 * @swagger
 * /departments:
 *   get:
 *     summary: Get all departments for select option
 *     tags: [Departments]
 *     responses:
 *       200:
 *         description: List of departments (Id, Name)
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 type: object
 *                 properties:
 *                   Id:
 *                     type: string
 *                   Name:
 *                     type: string
 *             example:
 *               - Id: "1"
 *                 Name: "IT Department"
 */
router.get("/all", protect, validateRequest("getDepartments"), departmentController.getAllDepartments);

/**
 * @swagger
 * /departments/base:
 *   get:
 *     summary: Get all base departments for select option
 *     tags: [Departments]
 *     responses:
 *       200:
 *         description: List of base departments
 */
router.get("/", protect, departmentController.getAllBaseDepartments);

/**
 * @swagger
 * /departments/{id}:
 *   get:
 *     summary: Get department by ID
 *     tags: [Departments]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Department details
 *       404:
 *         description: Department not found
 */
router.get("/:id", protect, validateRequest("getDepartmentById"), departmentController.getDepartmentById);

/**
 * @swagger
 * /departments:
 *   post:
 *     summary: Create a new department
 *     tags: [Departments]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - code
 *               - name
 *             properties:
 *               code:
 *                 type: string
 *               name:
 *                 type: string
 *               parentId:
 *                 type: string
 *               leaderId:
 *                 type: string
 *               departmentType:
 *                 type: string
 *     responses:
 *       201:
 *         description: Department created successfully
 *       400:
 *         description: Validation error
 *       409:
 *         description: Department code or name already exists
 */
router.post("/", protect, validateRequest("createDepartment"), departmentController.createDepartment);

/**
 * @swagger
 * /departments/{id}:
 *   put:
 *     summary: Update department
 *     tags: [Departments]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - code
 *               - name
 *             properties:
 *               code:
 *                 type: string
 *               name:
 *                 type: string
 *               parentId:
 *                 type: string
 *               leaderId:
 *                 type: string
 *               departmentType:
 *                 type: string
 *               status:
 *                 type: string
 *                 enum: [ACT, INA, DEL]
 *                 description: Trạng thái phòng ban. Khi chuyển thành INA, tất cả phòng ban con sẽ thành INA và employee-position sẽ thành DEL
 *     responses:
 *       200:
 *         description: Department updated successfully
 *       400:
 *         description: Validation error
 *       404:
 *         description: Department not found
 *       409:
 *         description: Department code or name already exists
 */
router.put("/:id", protect, validateRequest("updateDepartment"), departmentController.updateDepartment);

/**
 * @swagger
 * /departments/{id}:
 *   delete:
 *     summary: Delete department
 *     tags: [Departments]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Department deleted successfully
 *       404:
 *         description: Department not found
 */
router.delete("/:id", protect, validateRequest("deleteDepartment"), departmentController.deleteDepartment);

export default router;