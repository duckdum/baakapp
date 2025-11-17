import { Router } from 'express';
import { PrismaClient } from '@baakapp/database';
import { authenticateToken as authenticate, AuthRequest } from '../middleware/auth';

const router = Router();
const prisma = new PrismaClient();

// GET /api/studios - Get all studios
router.get('/', authenticate, async (req: AuthRequest, res, next) => {
  try {
    const studios = await prisma.studio.findMany({
      select: {
        id: true,
        name: true,
        description: true,
        address: true,
        city: true,
        state: true,
        zipCode: true,
        country: true,
        phoneNumber: true,
        email: true,
        website: true,
      },
      orderBy: {
        name: 'asc',
      },
    });

    res.json(studios);
  } catch (error) {
    next(error);
  }
});

// GET /api/studios/:id - Get single studio
router.get('/:id', authenticate, async (req: AuthRequest, res, next) => {
  try {
    const { id } = req.params;

    const studio = await prisma.studio.findUnique({
      where: { id },
      include: {
        classes: {
          where: {
            startTime: {
              gte: new Date(),
            },
          },
          take: 10,
          orderBy: {
            startTime: 'asc',
          },
        },
      },
    });

    if (!studio) {
      return res.status(404).json({ error: 'Studio not found' });
    }

    res.json(studio);
  } catch (error) {
    next(error);
  }
});

export default router;
