import { Request, Response } from 'express';
import { PrismaClient, Prisma } from '@prisma/client';

const prisma = new PrismaClient();

// Define the shape of the post with all its relations
type PostWithRelations = Prisma.PostGetPayload<{
  include: {
    category: true;
    postTags: {
      include: {
        tag: true;
      };
    };
  };
}>;

// Define the shape of the formatted post for API responses
interface FormattedPost {
  id: number;
  title: string;
  content: string;
  created_at: Date;
  published_at: Date | null;
  deleted_at: Date | null;
  category: {
    id: number;
    name: string;
    created_at: Date;
    deleted_at: Date | null;
  } | null;
  tags: Array<{
    id: number;
    name: string;
  }>;
}

// Custom type for the where clause with tag filtering
interface PostWhereInputWithTags extends Prisma.PostWhereInput {
  postTags?: {
    some: {
      tag: {
        id: {
          in: number[];
        };
      };
    };
  };
}

export class PostController {
    async createPost(req: Request, res: Response) {
        const { category_id, title, content, published_at } = req.body;
        
        // Input validation
        if (!category_id || !title || !content) {
            return res.status(400).json({ 
                error: 'Missing required fields',
                required: ['category_id', 'title', 'content']
            });
        }

        try {
            // Check if category exists
            const category = await prisma.category.findUnique({
                where: { id: category_id },
            });

            if (!category) {
                return res.status(404).json({ 
                    error: 'Category not found',
                    details: `Category with ID ${category_id} does not exist`
                });
            }

            const post = await prisma.post.create({
                data: {
                    category_id: Number(category_id),
                    title: String(title),
                    content: String(content),
                    published_at: new Date().toISOString(), // Set to current time in UTC
                },
            });
            
            res.status(201).json(post);
        } catch (error) {
            console.error('Error creating post:', error);
            const errorMessage = error instanceof Error ? error.message : 'An unknown error occurred';
            const errorStack = error instanceof Error && process.env.NODE_ENV === 'development' ? error.stack : undefined;
            res.status(500).json({ 
                error: 'Error creating post',
                details: errorMessage,
                stack: errorStack
            });
        }
    }

    async getPostById(req: Request, res: Response) {
        const { id } = req.params;
        try {
            const post = await prisma.post.findUnique({
                where: { id: Number(id) },
                include: {
                    category: true,
                    postTags: {
                        include: {
                            tag: true
                        }
                    }
                }
            });

            if (!post) {
                return res.status(404).json({ error: 'Post not found' });
            }

            // Format the response to include tag names directly
            const formattedPost = {
                ...post,
                tags: post.postTags.map(pt => ({
                    id: pt.tag.id,
                    name: pt.tag.name
                }))
            };

            res.status(200).json(formattedPost);
        } catch (error) {
            console.error('Error fetching post:', error);
            const errorMessage = error instanceof Error ? error.message : 'An unknown error occurred';
            res.status(500).json({ error: 'Error fetching post', details: errorMessage });
        }
    }

    async getPosts(req: Request, res: Response) {
        try {
            const { tag, tagIds, tags, category } = req.query;
            const whereClause: Prisma.PostWhereInput = {};
            // Define the include clause with explicit types
            const includeClause: {
                category: true;
                postTags: {
                    include: {
                        tag: true;
                    };
                };
            } = {
                category: true,
                postTags: {
                    include: {
                        tag: true
                    }
                }
            };

            // Handle tag filtering - support 'tag', 'tagIds', and 'tags' parameters
            const tagParam = tag || tagIds || tags;
            if (tagParam) {
                const tagIdArray = String(tagParam)
                    .split(',')
                    .map(id => parseInt(id.trim()))
                    .filter(id => !isNaN(id));

                if (tagIdArray.length > 0) {
                    // Use the correct Prisma query for filtering posts by tag IDs
                    whereClause.postTags = {
                        some: {
                            tag: {
                                id: {
                                    in: tagIdArray
                                }
                            }
                        }
                    };
                }
            }

            // Handle category filtering
            if (category) {
                const categoryId = parseInt(String(category).trim(), 10);
                if (!isNaN(categoryId)) {
                    whereClause.category_id = categoryId;
                }
            }

            const posts = await prisma.post.findMany({
                include: includeClause,
                where: whereClause,
                orderBy: {
                    created_at: 'desc'
                }
            });

            // Format the response to include tag names directly
            const formattedPosts: FormattedPost[] = posts.map(post => {
                // Type assertion to handle the dynamic include
                const postWithIncludes = post as unknown as {
                    id: number;
                    category_id: number;
                    title: string;
                    content: string;
                    created_at: Date;
                    published_at: Date | null;
                    deleted_at: Date | null;
                    category: {
                        id: number;
                        name: string;
                        created_at: Date;
                        deleted_at: Date | null;
                    } | null;
                    PostTags: Array<{
                        tag: {
                            id: number;
                            name: string;
                        };
                    }>;
                };

                return {
                    id: postWithIncludes.id,
                    title: postWithIncludes.title,
                    content: postWithIncludes.content,
                    created_at: postWithIncludes.created_at,
                    published_at: postWithIncludes.published_at,
                    deleted_at: postWithIncludes.deleted_at,
                    category: postWithIncludes.category,
                    tags: postWithIncludes.PostTags?.map(postTag => ({
                        id: postTag.tag.id,
                        name: postTag.tag.name
                    })) || []
                };
            });

            res.status(200).json(formattedPosts);
        } catch (error) {
            console.error('Error fetching posts:', error);
            const errorMessage = error instanceof Error ? error.message : 'An unknown error occurred';
            res.status(500).json({ error: 'Error fetching posts', details: errorMessage });
        }
    }

    async updatePost(req: Request, res: Response) {
        const { id } = req.params;
        const { title, content, published_at } = req.body;
        try {
            const post = await prisma.post.update({
                where: { id: Number(id) },
                data: {
                    title,
                    content,
                    published_at: new Date().toISOString(), // Update to current time in UTC
                },
            });
            res.status(200).json(post);
        } catch (error) {
            res.status(500).json({ error: 'Error updating post' });
        }
    }

    async deletePost(req: Request, res: Response) {
        const { id } = req.params;
        try {
            await prisma.post.delete({
                where: { id: Number(id) },
            });
            res.status(200).json({ 
                success: true,
                message: `${id} numaralı gönderi başarıyla silindi.`
            });
        } catch (error) {
            res.status(500).json({ error: 'Error deleting post' });
        }
    }

    async addTagsToPost(req: Request, res: Response) {
        try {
            const { id } = req.params;
            const postId = parseInt(id, 10);
            
            if (isNaN(postId)) {
                return res.status(400).json({ error: 'Invalid post ID' });
            }

            const { tagIds } = req.body;

            if (!Array.isArray(tagIds) || tagIds.length === 0) {
                return res.status(400).json({ error: 'tagIds must be a non-empty array' });
            }

            // Check if post exists
            const post = await prisma.post.findUnique({
                where: { id: postId }
            });

            if (!post) {
                return res.status(404).json({ error: 'Post not found' });
            }

            // Check if tags exist
            const existingTags = await prisma.tag.findMany({
                where: {
                    id: { in: tagIds }
                }
            });

            if (existingTags.length !== tagIds.length) {
                return res.status(404).json({ error: 'One or more tags not found' });
            }

            // Add tags to post (skip existing relations)
            await prisma.postTags.createMany({
                data: tagIds.map(tagId => ({
                    post_id: postId,
                    tag_id: tagId
                })),
                skipDuplicates: true
            });

            // Define the include options with the correct relation name 'PostTags'
            const includeOptions = {
                category: true,
                postTags: {
                    include: {
                        tag: true
                    }
                }
            } as const;

            // Get the updated post with its tags and category
            const updatedPost = await prisma.post.findUnique({
                where: { id: postId },
                include: includeOptions
            });

            if (!updatedPost) {
                return res.status(404).json({ error: 'Post not found after update' });
            }

            // Type assertion to handle the dynamic include
            const postWithIncludes = updatedPost as unknown as {
                id: number;
                title: string;
                content: string;
                created_at: Date;
                published_at: Date | null;
                deleted_at: Date | null;
                category: {
                    id: number;
                    name: string;
                    created_at: Date;
                    deleted_at: Date | null;
                } | null;
                postTags: Array<{
                    tag: {
                        id: number;
                        name: string;
                    };
                }>;
            };

            // Format the response
            const formattedPost: FormattedPost = {
                id: postWithIncludes.id,
                title: postWithIncludes.title,
                content: postWithIncludes.content,
                created_at: postWithIncludes.created_at,
                published_at: postWithIncludes.published_at,
                deleted_at: postWithIncludes.deleted_at,
                category: postWithIncludes.category,
                tags: postWithIncludes.postTags.map(postTag => ({
                    id: postTag.tag.id,
                    name: postTag.tag.name
                }))
            };

            res.status(200).json({
                success: true,
                message: 'Tags added to post successfully',
                post: formattedPost
            });

        } catch (error) {
            console.error('Error adding tags to post:', error);
            const errorMessage = error instanceof Error ? error.message : 'An unknown error occurred';
            res.status(500).json({ 
                error: 'Error adding tags to post',
                details: errorMessage
            });
        }
    }

    async removeTagsFromPost(req: Request, res: Response) {
        try {
            const { id } = req.params;
            const postId = parseInt(id, 10);
            
            if (isNaN(postId)) {
                return res.status(400).json({ error: 'Invalid post ID' });
            }

            const { tagIds } = req.body;

            if (!Array.isArray(tagIds) || tagIds.length === 0) {
                return res.status(400).json({ error: 'tagIds must be a non-empty array' });
            }

            // Check if post exists
            const post = await prisma.post.findUnique({
                where: { id: postId }
            });

            if (!post) {
                return res.status(404).json({ error: 'Post not found' });
            }

            // Remove the specified tags from the post
            await prisma.postTags.deleteMany({
                where: {
                    post_id: postId,
                    tag_id: { in: tagIds }
                }
            });

            // Get the updated post with its remaining tags and category
            const updatedPost = await prisma.post.findUnique({
                where: { id: postId },
                include: {
                    category: true,
                    postTags: {
                        include: {
                            tag: true
                        }
                    }
                }
            });

            if (!updatedPost) {
                return res.status(404).json({ error: 'Post not found after update' });
            }

            // Type assertion to handle the dynamic include
            const postWithIncludes = updatedPost as unknown as {
                id: number;
                title: string;
                content: string;
                created_at: Date;
                published_at: Date | null;
                deleted_at: Date | null;
                category: {
                    id: number;
                    name: string;
                    created_at: Date;
                    deleted_at: Date | null;
                } | null;
                postTags: Array<{
                    tag: {
                        id: number;
                        name: string;
                    };
                }>;
            };

            // Format the response
            const formattedPost: FormattedPost = {
                id: postWithIncludes.id,
                title: postWithIncludes.title,
                content: postWithIncludes.content,
                created_at: postWithIncludes.created_at,
                published_at: postWithIncludes.published_at,
                deleted_at: postWithIncludes.deleted_at,
                category: postWithIncludes.category,
                tags: postWithIncludes.postTags.map(postTag => ({
                    id: postTag.tag.id,
                    name: postTag.tag.name
                }))
            };

            res.status(200).json({
                success: true,
                message: 'Tags removed from post successfully',
                post: formattedPost
            });

        } catch (error) {
            console.error('Error removing tags from post:', error);
            const errorMessage = error instanceof Error ? error.message : 'An unknown error occurred';
            res.status(500).json({ 
                error: 'Error removing tags from post',
                details: errorMessage
            });
        }
    }
}