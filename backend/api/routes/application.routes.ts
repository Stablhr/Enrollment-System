import {Router} from 'express';
import {applicationController} from '../controllers/application.controller';
import {requireAuth, requireStudent} from '../middleware/auth';
import {uploadDocuments} from '../middleware/upload';
import {validate} from '../middleware/validation';
import {createApplicationDto} from '../dtos/application.dto';

const router = Router();

router.use(requireAuth);

router.post('/', requireStudent, uploadDocuments, validate(createApplicationDto), applicationController.create);
router.get('/me', requireStudent, applicationController.listMine);
router.delete('/:id', requireStudent, applicationController.withdraw);
router.get('/:id/files/:fileId', applicationController.getFile);

export default router;
