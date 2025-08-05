import { Router } from 'express';
import { PostController } from '../controllers/postController';

const router = Router();
const postController = new PostController();

// Post routes
router.post('/', postController.createPost.bind(postController));
router.get('/', postController.getPosts.bind(postController));
router.get('/:id', postController.getPostById.bind(postController));
router.put('/:id', postController.updatePost.bind(postController));
router.patch('/:id', postController.updatePost.bind(postController));
router.delete('/:id', postController.deletePost.bind(postController));

// Manage post tags
router.post('/:id/tags', postController.addTagsToPost.bind(postController));
router.delete('/:id/tags', postController.removeTagsFromPost.bind(postController));

export default router;