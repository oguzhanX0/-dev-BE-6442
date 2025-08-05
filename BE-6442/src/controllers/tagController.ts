import { Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export class TagController {
    async createTag(req: Request, res: Response) {
        const { name } = req.body;
        try {
            const tag = await prisma.tag.create({
                data: {
                    name,
                },
            });
            res.status(201).json(tag);
        } catch (error) {
            res.status(500).json({ error: 'Error creating tag' });
        }
    }

    async getTags(req: Request, res: Response) {
        try {
            const tags = await prisma.tag.findMany();
            res.status(200).json(tags);
        } catch (error) {
            res.status(500).json({ error: 'Error fetching tags' });
        }
    }

    async getTagById(req: Request, res: Response) {
        const { id } = req.params;
        try {
            const tag = await prisma.tag.findUnique({
                where: { id: Number(id) },
            });

            if (!tag) {
                return res.status(404).json({ error: 'Tag not found' });
            }

            res.status(200).json(tag);
        } catch (error) {
            console.error('Error fetching tag:', error);
            const errorMessage = error instanceof Error ? error.message : 'An unknown error occurred';
            res.status(500).json({ 
                error: 'Error fetching tag',
                details: errorMessage 
            });
        }
    }

    async updateTag(req: Request, res: Response) {
        const { id } = req.params;
        const { name } = req.body;

        // Input validation
        if (!name) {
            return res.status(400).json({ 
                error: 'Name is required',
                details: 'Please provide a name for the tag' 
            });
        }

        try {
            // Check if tag exists
            const existingTag = await prisma.tag.findUnique({
                where: { id: Number(id) },
            });

            if (!existingTag) {
                return res.status(404).json({ error: 'Tag not found' });
            }

            // Update the tag
            const updatedTag = await prisma.tag.update({
                where: { id: Number(id) },
                data: { name: String(name) },
            });

            res.status(200).json(updatedTag);
        } catch (error) {
            console.error('Error updating tag:', error);
            const errorMessage = error instanceof Error ? error.message : 'An unknown error occurred';
            res.status(500).json({ 
                error: 'Error updating tag',
                details: errorMessage 
            });
        }
    }

    async deleteTag(req: Request, res: Response) {
        const { id } = req.params;
        try {
            // First get the tag to include its name in the response
            const tag = await prisma.tag.findUnique({
                where: { id: Number(id) },
            });

            if (!tag) {
                return res.status(404).json({ 
                    message: `Tag with ID ${id} not found`
                });
            }

            // Delete the tag
            await prisma.tag.delete({
                where: { id: Number(id) },
            });

            res.status(200).json({
                message: `Tag successfully deleted: ${tag.name} (ID: ${tag.id})`,
                deletedTag: tag
            });
        } catch (error) {
            console.error('Error deleting tag:', error);
            const errorMessage = error instanceof Error ? error.message : 'An unknown error occurred';
            res.status(500).json({ 
                error: 'Error deleting tag',
                details: errorMessage 
            });
        }
    }
}