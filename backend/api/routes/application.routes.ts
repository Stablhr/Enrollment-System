import {Router} from 'express';
import {applicationController} from '../controllers/application.controller';
import {requireAdmin, requireAuth, requireStudent} from '../middleware/auth';
import {uploadDocuments} from '../middleware/upload';
import {validate} from '../middleware/validation';
import {createApplicationDto, decisionDto} from '../dtos/application.dto';

const router = Router();

router.use(requireAuth);

// Student
router.post('/', requireStudent, uploadDocuments, validate(createApplicationDto), applicationController.create);
router.get('/me', requireStudent, applicationController.listMine);
router.delete('/:id', requireStudent, applicationController.withdraw);

// Faculty (`/stats` must stay above `/:id`)
router.get('/stats', requireAdmin, applicationController.stats);
router.get('/', requireAdmin, applicationController.list);
router.get('/:id', requireAdmin, applicationController.getById);
router.patch('/:id/decision', requireAdmin, validate(decisionDto), applicationController.decide);
router.post('/:id/letter', requireAdmin, applicationController.resendLetter);

// Both (ownership checked in the service)
router.get('/:id/files/:fileId', applicationController.getFile);

export default router;
