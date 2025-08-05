import { Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export class CommentController {
    async createComment(req: Request, res: Response) {
        const { post_id, content, commenter_name } = req.body;
        
        // Validate required fields
        if (!post_id || !content || !commenter_name) {
            return res.status(400).json({ 
                error: 'Missing required fields',
                required: ['post_id', 'content', 'commenter_name'],
                received: { post_id, content, commenter_name }
            });
        }

        try {
            // Check if the post exists
            const postExists = await prisma.post.findUnique({
                where: { id: Number(post_id) }
            });

            if (!postExists) {
                return res.status(404).json({ 
                    error: 'Post not found',
                    post_id: post_id
                });
            }

            const comment = await prisma.comment.create({
                data: {
                    post_id: Number(post_id),
                    content: String(content),
                    commenter_name: String(commenter_name),
                },
            });
            
            console.log('Comment created successfully:', comment);
            return res.status(201).json(comment);
            
        } catch (error: any) {
            console.error('Error creating comment:', error);
            return res.status(500).json({ 
                error: 'Failed to create comment',
                details: error.message,
                code: error.code
            });
        }
    }

    async getComments(req: Request, res: Response) {
        const { post_id } = req.query;
        
        try {
            const whereClause = post_id 
                ? { post_id: Number(post_id) } 
                : {};

            const comments = await prisma.comment.findMany({
                where: whereClause,
                orderBy: {
                    created_at: 'desc'
                },
                include: {
                    post: {
                        select: {
                            title: true
                        }
                    }
                }
            });
            
            const message = post_id 
                ? `Found ${comments.length} comments for post ${post_id}`
                : `Found ${comments.length} total comments`;
                
            console.log(message);
            return res.status(200).json(comments);
            
        } catch (error: any) {
            console.error('Error retrieving comments:', error);
            return res.status(500).json({ 
                error: 'Failed to retrieve comments',
                details: error.message,
                code: error.code
            });
        }
    }

    async getCommentById(req: Request, res: Response) {
        const { id } = req.params;
        
        try {
            const comment = await prisma.comment.findUnique({
                where: { id: Number(id) },
                include: {
                    post: {
                        select: {
                            title: true
                        }
                    }
                }
            });

            if (!comment) {
                return res.status(404).json({ 
                    error: 'Comment not found',
                    comment_id: id
                });
            }

            console.log(`Retrieved comment with ID: ${id}`);
            return res.status(200).json(comment);
            
        } catch (error: any) {
            console.error(`Error retrieving comment ${id}:`, error);
            return res.status(500).json({ 
                error: 'Failed to retrieve comment',
                details: error.message,
                code: error.code
            });
        }
    }

    async updateComment(req: Request, res: Response) {
        const { id } = req.params;
        const { content, commenter_name } = req.body;

        // Validate at least one field is provided for update
        if (!content && !commenter_name) {
            return res.status(400).json({
                error: 'At least one field (content or commenter_name) is required for update'
            });
        }

        try {
            // Check if comment exists first
            const existingComment = await prisma.comment.findUnique({
                where: { id: Number(id) }
            });

            if (!existingComment) {
                return res.status(404).json({
                    error: 'Comment not found',
                    comment_id: id
                });
            }

            // Prepare update data (only include fields that are provided)
            const updateData: any = {};
            if (content !== undefined) updateData.content = String(content);
            if (commenter_name !== undefined) updateData.commenter_name = String(commenter_name);

            const updatedComment = await prisma.comment.update({
                where: { id: Number(id) },
                data: updateData,
                include: {
                    post: {
                        select: {
                            title: true
                        }
                    }
                }
            });

            console.log(`Updated comment with ID: ${id}`);
            return res.status(200).json(updatedComment);
            
        } catch (error: any) {
            console.error(`Error updating comment ${id}:`, error);
            return res.status(500).json({ 
                error: 'Failed to update comment',
                details: error.message,
                code: error.code
            });
        }
    }

    async deleteComment(req: Request, res: Response) {
        const { id } = req.params;
        
        try {
            // First check if the comment exists
            const comment = await prisma.comment.findUnique({
                where: { id: Number(id) }
            });

            if (!comment) {
                return res.status(404).json({
                    success: false,
                    error: 'Comment not found',
                    comment_id: id
                });
            }

            // If it exists, delete it
            await prisma.comment.delete({
                where: { id: Number(id) },
            });
            
            console.log(`Comment with ID ${id} has been deleted`);
            return res.status(200).json({
                success: true,
                message: `Comment with ID ${id} has been successfully deleted`,
                deleted_comment_id: id
            });
            
        } catch (error: any) {
            console.error(`Error deleting comment ${id}:`, error);
            return res.status(500).json({ 
                success: false,
                error: 'Failed to delete comment',
                details: error.message,
                code: error.code
            });
        }
    }
}