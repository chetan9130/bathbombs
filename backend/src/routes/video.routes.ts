import { Router } from 'express';
import { videoController } from '../controllers/video.controller';

export const videoRouter = Router();

videoRouter.get('/', videoController.listPublic);
videoRouter.get('/:slugOrId', videoController.getPublicDetail);
