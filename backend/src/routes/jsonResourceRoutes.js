import { Router } from "express";
import {
  createJsonResource,
  deleteJsonResource,
  jsonDashboard,
  listJsonResource,
  updateJsonResource
} from "../controllers/jsonResourceController.js";
import { allowRoles } from "../middleware/auth.js";
import { asyncHandler } from "../middleware/asyncHandler.js";

const router = Router();
router.use(allowRoles("Admin", "Teacher", "Student", "Parent"));
router.get("/dashboard", asyncHandler(jsonDashboard));
router.get("/:key", asyncHandler(listJsonResource));
router.post("/:key", asyncHandler(createJsonResource));
router.patch("/:key/:id", asyncHandler(updateJsonResource));
router.delete("/:key/:id", asyncHandler(deleteJsonResource));
export default router;
