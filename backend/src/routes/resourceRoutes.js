import { Router } from "express";
import { createResource, deleteResource, dashboard, listResource, updateResource } from "../controllers/resourceController.js";
import { allowRoles } from "../middleware/auth.js";
import { asyncHandler } from "../middleware/asyncHandler.js";

const router = Router();
router.use(allowRoles("Admin", "Teacher", "Student", "Parent"));
router.get("/dashboard", asyncHandler(dashboard));
router.get("/:key", asyncHandler(listResource));
router.post("/:key", asyncHandler(createResource));
router.patch("/:key/:id", asyncHandler(updateResource));
router.delete("/:key/:id", asyncHandler(deleteResource));
export default router;
