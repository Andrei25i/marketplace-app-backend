import { Router } from "express";
import { AdsController } from "../controllers/ads.controller";
import {
  authMiddleware,
  optionalAuthMiddleware,
} from "../middlewares/auth.middleware";
import { upload } from "../middlewares/upload.middleware";
import { validate } from "../middlewares/validate.middleware";
import {
  adBody,
  adIdParams,
  deleteAdBody,
  deleteImagesBody,
  getAdsQuery,
} from "../schemas/ads.schema";

const router = Router();
const adsController = new AdsController();

router.get(
  "/",
  optionalAuthMiddleware,
  validate({ query: getAdsQuery }),
  adsController.getAll,
);
router.get(
  "/:id",
  optionalAuthMiddleware,
  validate({ params: adIdParams }),
  adsController.getById,
);
router.post(
  "/",
  authMiddleware,
  validate({ body: adBody }),
  adsController.create,
);
router.post(
  "/photos",
  authMiddleware,
  upload.array("images", 10),
  adsController.uploadImages,
);
router.delete(
  "/photos",
  authMiddleware,
  validate({ body: deleteImagesBody }),
  adsController.deleteImages,
);
router.delete(
  "/:id",
  authMiddleware,
  validate({ params: adIdParams, body: deleteAdBody }),
  adsController.delete,
);
router.put(
  "/:id",
  authMiddleware,
  validate({ params: adIdParams, body: adBody }),
  adsController.update,
);
router.patch(
  "/:id/deactivate",
  authMiddleware,
  validate({ params: adIdParams }),
  adsController.deactivate,
);
router.patch(
  "/:id/activate",
  authMiddleware,
  validate({ params: adIdParams }),
  adsController.activate,
);

export default router;
