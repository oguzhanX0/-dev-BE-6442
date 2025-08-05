import { Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export class CategoryController {
    async createCategory(req: Request, res: Response) {
        try {
            if (!req.body || !req.body.name) {
                return res.status(400).json({ error: 'Category name is required' });
            }
            
            const { name } = req.body;
            const category = await prisma.category.create({
                data: {
                    name,
                },
            });
            res.status(201).json(category);
        } catch (error) {
            console.error('Error creating category:', error);
            const errorMessage = error instanceof Error ? error.message : 'An unknown error occurred';
            res.status(500).json({ error: 'Failed to create category', details: errorMessage });
        }
    }

    async getCategories(req: Request, res: Response) {
        try {
            const categories = await prisma.category.findMany();
            res.status(200).json(categories);
        } catch (error) {
            res.status(500).json({ error: 'Failed to retrieve categories' });
        }
    }

    async getCategoryById(req: Request, res: Response) {
        try {
            const { id } = req.params;
            const category = await prisma.category.findUnique({
                where: { id: Number(id) },
            });
            
            if (!category) {
                return res.status(404).json({ error: 'Category not found' });
            }
            
            res.status(200).json(category);
        } catch (error) {
            console.error('Error getting category by ID:', error);
            const errorMessage = error instanceof Error ? error.message : 'An unknown error occurred';
            res.status(500).json({ error: 'Failed to retrieve category', details: errorMessage });
        }
    }

    async updateCategory(req: Request, res: Response) {
        const { id } = req.params;
        const { name } = req.body;
        try {
            const category = await prisma.category.update({
                where: { id: Number(id) },
                data: { name },
            });
            res.status(200).json(category);
        } catch (error) {
            res.status(500).json({ error: 'Failed to update category' });
        }
    }

    async deleteCategory(req: Request, res: Response) {
        const { id } = req.params;
        try {
            await prisma.category.delete({
                where: { id: Number(id) },
            });
            res.status(200).json({ message: 'Kategori başarıyla silindi' });
        } catch (error) {
            res.status(500).json({ error: 'Kategori listede bulunmuyor' });
        }
    }
}