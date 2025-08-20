// src/controllers/checklistController.ts
import { Request, Response } from 'express';
import prisma from '../config/database';
import { AuthRequest, CreateChecklistItemRequest, UpdateChecklistItemRequest } from '../utils/types';

export const getChecklistItems = async (req: any, res: Response) => {
  try {
    const { type, completed, priority } = req.query;
    
    const whereClause: any = {};

    if (type && ['DAILY', 'WEEKLY', 'MONTHLY'].includes(type as string)) {
      whereClause.type = type;
    }

    if (completed !== undefined) {
      whereClause.completed = completed === 'true';
    }

    if (priority && ['LOW', 'MEDIUM', 'HIGH', 'URGENT'].includes(priority as string)) {
      whereClause.priority = priority;
    }

    const items = await prisma.checklistItem.findMany({
      where: whereClause,
      orderBy: [
        { completed: 'asc' },
        { priority: 'desc' },
        { dueDate: 'asc' },
        { createdAt: 'desc' }
      ]
    });

    res.json(items);
  } catch (error) {
    console.error('Get checklist items error:', error);
    res.status(500).json({ error: 'Failed to fetch checklist items' });
  }
};

export const createChecklistItem = async (req: any, res: Response) => {
  try {
    const { title, description, type, dueDate, priority }: CreateChecklistItemRequest = req.body;

    const item = await prisma.checklistItem.create({
      data: {
        title,
        description,
        type,
        dueDate: dueDate ? new Date(dueDate) : null,
        priority: priority || 'MEDIUM',
        ...(req.user?.id && { userId: req.user.id })
      }
    });

    res.status(201).json({
      message: 'Checklist item created successfully',
      item
    });
  } catch (error) {
    console.error('Create checklist item error:', error);
    res.status(500).json({ error: 'Failed to create checklist item' });
  }
};

export const updateChecklistItem = async (req: any, res: Response) => {
  try {
    const { id } = req.params;
    const { title, description, completed, dueDate, priority }: UpdateChecklistItemRequest = req.body;

    // Check if item exists and belongs to user
    const existingItem = await prisma.checklistItem.findFirst({
      where: {
        id,
      }
    });

    if (!existingItem) {
      return res.status(404).json({ error: 'Checklist item not found' });
    }

    const updateData: any = {};
    
    if (title !== undefined) updateData.title = title;
    if (description !== undefined) updateData.description = description;
    if (completed !== undefined) updateData.completed = completed;
    if (dueDate !== undefined) updateData.dueDate = dueDate ? new Date(dueDate) : null;
    if (priority !== undefined) updateData.priority = priority;

    const item = await prisma.checklistItem.update({
      where: { id },
      data: updateData
    });

    res.json({
      message: 'Checklist item updated successfully',
      item
    });
  } catch (error) {
    console.error('Update checklist item error:', error);
    res.status(500).json({ error: 'Failed to update checklist item' });
  }
};

export const deleteChecklistItem = async (req: any, res: Response) => {
  try {
    const { id } = req.params;

    // Check if item exists and belongs to user
    const existingItem = await prisma.checklistItem.findFirst({
      where: {
        id,
        userId: req.user!.id
      }
    });

    if (!existingItem) {
      return res.status(404).json({ error: 'Checklist item not found' });
    }

    await prisma.checklistItem.delete({
      where: { id }
    });

    res.json({ message: 'Checklist item deleted successfully' });
  } catch (error) {
    console.error('Delete checklist item error:', error);
    res.status(500).json({ error: 'Failed to delete checklist item' });
  }
};

export const getChecklistStats = async (req: any, res: Response) => {
  try {
    const [daily, weekly, monthly] = await Promise.all([
      prisma.checklistItem.groupBy({
        by: ['completed'],
        where: { type: 'DAILY' },
        _count: { completed: true }
      }),
      prisma.checklistItem.groupBy({
        by: ['completed'],
        where: { type: 'WEEKLY' },
        _count: { completed: true }
      }),
      prisma.checklistItem.groupBy({
        by: ['completed'],
        where: { type: 'MONTHLY' },
        _count: { completed: true }
      })
    ]);

    const formatStats = (stats: any[]) => {
      const completedCount = stats.find(s => s.completed)?.['_count'].completed || 0;
      const pendingCount = stats.find(s => !s.completed)?.['_count'].completed || 0;
      return {
        completed: completedCount,
        pending: pendingCount,
        total: completedCount + pendingCount
      };
    };

    res.json({
      daily: formatStats(daily),
      weekly: formatStats(weekly),
      monthly: formatStats(monthly)
    });
  } catch (error) {
    console.error('Get checklist stats error:', error);
    res.status(500).json({ error: 'Failed to fetch checklist statistics' });
  }
};
