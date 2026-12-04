import { Request, Response } from 'express';
import { prisma } from '@serviceops/database';
import { IAdminKBArticle } from '@serviceops/interfaces';
import { AuthRequest } from '@serviceops/middleware';

function mapArticle(row: any): IAdminKBArticle {
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    status: row.status,
    category: row.category,
    createdAt: row.createdAt ? row.createdAt.toISOString() : null,
    updatedAt: row.updatedAt ? row.updatedAt.toISOString() : null,
  };
}

export class KnowledgeBaseController {
  /** Parses and validates an article id route param. */
  private parseId(req: Request, res: Response): number | null {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ message: 'Invalid article id' });
      return null;
    }
    return id;
  }

  /** List all KB articles (readable by any authenticated user) */
  list = async (req: Request, res: Response): Promise<void> => {
    try {
      const articles = await prisma.knowledgeBaseArticle.findMany({
        orderBy: { createdAt: 'desc' },
      });
      res.json({
        data: articles.map(mapArticle),
        message: 'Knowledge base articles retrieved successfully',
      });
    } catch (error: any) {
      res.status(500).json({ message: error.message || 'Failed to fetch knowledge base articles' });
    }
  };

  /** Get a single article by ID */
  getById = async (req: Request, res: Response): Promise<void> => {
    try {
      const articleId = this.parseId(req, res);
      if (articleId === null) return;
      const article = await prisma.knowledgeBaseArticle.findUnique({
        where: { id: articleId },
      });
      if (!article) {
        res.status(404).json({ message: 'Article not found' });
        return;
      }
      res.json({ data: mapArticle(article), message: 'Article retrieved successfully' });
    } catch (error: any) {
      res.status(500).json({ message: error.message || 'Failed to fetch article' });
    }
  };

  /** Create a new article (admin only) */
  create = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      const { title, description, category, status } = req.body;
      if (!title) {
        res.status(400).json({ message: 'title is required' });
        return;
      }
      const article = await prisma.knowledgeBaseArticle.create({
        data: {
          title,
          description: description ?? null,
          category: category ?? null,
          status: status ?? 'published',
          // Attribute to the authenticated admin rather than a client-supplied
          // value — the write is admin-gated, so the session user is authoritative.
          createdBy: req.user?.name ?? 'system',
        },
      });
      res.status(201).json({ data: mapArticle(article), message: 'Article created successfully' });
    } catch (error: any) {
      res.status(500).json({ message: error.message || 'Failed to create article' });
    }
  };

  /** Update an article (admin only) */
  update = async (req: Request, res: Response): Promise<void> => {
    try {
      const articleId = this.parseId(req, res);
      if (articleId === null) return;
      const { title, description, category, status } = req.body;

      const existing = await prisma.knowledgeBaseArticle.findUnique({
        where: { id: articleId },
      });
      if (!existing) {
        res.status(404).json({ message: 'Article not found' });
        return;
      }

      const article = await prisma.knowledgeBaseArticle.update({
        where: { id: articleId },
        data: {
          ...(title !== undefined && { title }),
          ...(description !== undefined && { description }),
          ...(category !== undefined && { category }),
          ...(status !== undefined && { status }),
        },
      });
      res.json({ data: mapArticle(article), message: 'Article updated successfully' });
    } catch (error: any) {
      res.status(500).json({ message: error.message || 'Failed to update article' });
    }
  };

  /** Delete an article (admin only) */
  delete = async (req: Request, res: Response): Promise<void> => {
    try {
      const articleId = this.parseId(req, res);
      if (articleId === null) return;
      const existing = await prisma.knowledgeBaseArticle.findUnique({
        where: { id: articleId },
      });
      if (!existing) {
        res.status(404).json({ message: 'Article not found' });
        return;
      }
      await prisma.knowledgeBaseArticle.delete({ where: { id: articleId } });
      res.json({ message: 'Article deleted successfully' });
    } catch (error: any) {
      res.status(500).json({ message: error.message || 'Failed to delete article' });
    }
  };
}
