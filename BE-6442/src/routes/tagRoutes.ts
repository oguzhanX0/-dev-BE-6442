import { Router } from 'express';
import { TagController } from '../controllers/tagController';

const router = Router();
const tagController = new TagController();

router.post('/', tagController.createTag.bind(tagController));
router.get('/', tagController.getTags.bind(tagController));
router.get('/:id', tagController.getTagById.bind(tagController));
router.patch('/:id', tagController.updateTag.bind(tagController));
router.delete('/:id', tagController.deleteTag.bind(tagController));

export default router;