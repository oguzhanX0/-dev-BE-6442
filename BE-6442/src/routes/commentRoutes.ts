import { Router } from 'express';
import { CommentController } from '../controllers/commentController';

const router = Router();
const commentController = new CommentController();

router.post('/', commentController.createComment.bind(commentController));
router.get('/', commentController.getComments.bind(commentController));
router.get('/:id', commentController.getCommentById.bind(commentController));
router.put('/:id', commentController.updateComment.bind(commentController));
router.patch('/:id', commentController.updateComment.bind(commentController)); // Add PATCH support
router.delete('/:id', commentController.deleteComment.bind(commentController));

export default router;