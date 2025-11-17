import { Router, Request, Response, NextFunction } from 'express';
import { PrismaClient, SessionStatus } from '@baakapp/database';
import { z } from 'zod';
import { authenticateToken as authenticate, authorizeRole, AuthRequest } from '../middleware/auth';

const router = Router();
const prisma = new PrismaClient();

// Validation schemas
const createSessionSchema = z.object({
  clientId: z.string(),
  startTime: z.string().datetime(),
  endTime: z.string().datetime(),
  location: z.string().optional(),
  notes: z.string().optional(),
});

const updateSessionSchema = z.object({
  startTime: z.string().datetime().optional(),
  endTime: z.string().datetime().optional(),
  status: z.enum(['SCHEDULED', 'COMPLETED', 'CANCELLED', 'NO_SHOW']).optional(),
  location: z.string().optional(),
  notes: z.string().optional(),
  feedback: z.string().optional(),
});

// Middleware to validate session creation
const validateCreateSession = (req: Request, res: Response, next: NextFunction) => {
  try {
    createSessionSchema.parse(req.body);
    next();
  } catch (error: any) {
    res.status(400).json({ error: error.errors || 'Invalid session data' });
  }
};

// Middleware to validate session update
const validateUpdateSession = (req: Request, res: Response, next: NextFunction) => {
  try {
    updateSessionSchema.parse(req.body);
    next();
  } catch (error: any) {
    res.status(400).json({ error: error.errors || 'Invalid session data' });
  }
};

// GET /api/sessions - Get all sessions (filtered by user role)
router.get('/', authenticate, async (req: AuthRequest, res, next) => {
  try {
    const userId = req.user!.id;
    const userRole = req.user!.role;
    const { status, startDate, endDate, clientId } = req.query;

    const where: any = {};

    // If specific clientId is requested and user is trainer/admin, filter by that
    if (clientId && (userRole === 'TRAINER' || userRole === 'ADMIN')) {
      where.clientId = clientId as string;
      where.trainerId = userId; // Ensure trainer can only see their own sessions
    }
    // Otherwise filter based on user role
    else if (userRole === 'TRAINER' || userRole === 'ADMIN') {
      where.trainerId = userId;
    } else {
      where.clientId = userId;
    }

    // Filter by status
    if (status) {
      where.status = status as SessionStatus;
    }

    // Filter by date range
    if (startDate || endDate) {
      where.startTime = {};
      if (startDate) {
        where.startTime.gte = new Date(startDate as string);
      }
      if (endDate) {
        where.startTime.lte = new Date(endDate as string);
      }
    }

    const sessions = await prisma.personalTrainingSession.findMany({
      where,
      include: {
        trainer: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
            profileImage: true,
          },
        },
        client: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
            profileImage: true,
          },
        },
      },
      orderBy: {
        startTime: 'asc',
      },
    });

    res.json(sessions);
  } catch (error) {
    next(error);
  }
});

// GET /api/sessions/:id - Get single session
router.get('/:id', authenticate, async (req: AuthRequest, res, next) => {
  try {
    const { id } = req.params;
    const userId = req.user!.id;
    const userRole = req.user!.role;

    const session = await prisma.personalTrainingSession.findUnique({
      where: { id },
      include: {
        trainer: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
            profileImage: true,
            phoneNumber: true,
          },
        },
        client: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
            profileImage: true,
            phoneNumber: true,
          },
        },
      },
    });

    if (!session) {
      return res.status(404).json({ error: 'Session not found' });
    }

    // Check if user is authorized to view this session
    const isAuthorized =
      userRole === 'ADMIN' ||
      session.trainerId === userId ||
      session.clientId === userId;

    if (!isAuthorized) {
      return res.status(403).json({ error: 'Not authorized to view this session' });
    }

    res.json(session);
  } catch (error) {
    next(error);
  }
});

// POST /api/sessions - Create new session (Trainers/Admins only)
router.post('/', authenticate, authorizeRole('TRAINER', 'ADMIN'), validateCreateSession, async (req: AuthRequest, res, next) => {
  try {
    const { clientId, startTime, endTime, location, notes } = req.body;
    const trainerId = req.user!.id;

    // Validate that end time is after start time
    if (new Date(endTime) <= new Date(startTime)) {
      return res.status(400).json({ error: 'End time must be after start time' });
    }

    // Verify client exists and is actually a client
    const client = await prisma.user.findUnique({
      where: { id: clientId },
    });

    if (!client) {
      return res.status(404).json({ error: 'Client not found' });
    }

    if (client.role !== 'CLIENT') {
      return res.status(400).json({ error: 'User must be a client' });
    }

    // Create trainer-client relationship if it doesn't exist
    const existingRelationship = await prisma.trainerClient.findFirst({
      where: {
        trainerId,
        clientId,
      },
    });

    if (!existingRelationship) {
      await prisma.trainerClient.create({
        data: {
          trainerId,
          clientId,
        },
      });
    }

    // Create the session
    const session = await prisma.personalTrainingSession.create({
      data: {
        trainerId,
        clientId,
        startTime: new Date(startTime),
        endTime: new Date(endTime),
        location,
        notes,
      },
      include: {
        trainer: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            profileImage: true,
          },
        },
        client: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            profileImage: true,
          },
        },
      },
    });

    res.status(201).json(session);
  } catch (error) {
    next(error);
  }
});

// PUT /api/sessions/:id - Update session
router.put('/:id', authenticate, validateUpdateSession, async (req: AuthRequest, res, next) => {
  try {
    const { id } = req.params;
    const { startTime, endTime, status, location, notes, feedback } = req.body;
    const userId = req.user!.id;
    const userRole = req.user!.role;

    // Find existing session
    const existingSession = await prisma.personalTrainingSession.findUnique({
      where: { id },
    });

    if (!existingSession) {
      return res.status(404).json({ error: 'Session not found' });
    }

    // Check authorization
    const isTrainer = existingSession.trainerId === userId;
    const isClient = existingSession.clientId === userId;
    const isAdmin = userRole === 'ADMIN';

    if (!isTrainer && !isClient && !isAdmin) {
      return res.status(403).json({ error: 'Not authorized to update this session' });
    }

    // Clients can only update feedback
    if (isClient && !isTrainer && !isAdmin) {
      if (startTime || endTime || status || location || notes) {
        return res.status(403).json({ error: 'Clients can only update feedback' });
      }
    }

    // Validate times if provided
    const newStartTime = startTime ? new Date(startTime) : existingSession.startTime;
    const newEndTime = endTime ? new Date(endTime) : existingSession.endTime;

    if (newEndTime <= newStartTime) {
      return res.status(400).json({ error: 'End time must be after start time' });
    }

    const updatedSession = await prisma.personalTrainingSession.update({
      where: { id },
      data: {
        ...(startTime && { startTime: new Date(startTime) }),
        ...(endTime && { endTime: new Date(endTime) }),
        ...(status && { status }),
        ...(location !== undefined && { location }),
        ...(notes !== undefined && { notes }),
        ...(feedback !== undefined && { feedback }),
      },
      include: {
        trainer: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            profileImage: true,
          },
        },
        client: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            profileImage: true,
          },
        },
      },
    });

    res.json(updatedSession);
  } catch (error) {
    next(error);
  }
});

// DELETE /api/sessions/:id - Delete session
router.delete('/:id', authenticate, authorizeRole('TRAINER', 'ADMIN'), async (req: AuthRequest, res, next) => {
  try {
    const { id } = req.params;
    const userId = req.user!.id;
    const userRole = req.user!.role;

    // Find existing session
    const existingSession = await prisma.personalTrainingSession.findUnique({
      where: { id },
    });

    if (!existingSession) {
      return res.status(404).json({ error: 'Session not found' });
    }

    // Check if user is the trainer or admin
    if (userRole !== 'ADMIN' && existingSession.trainerId !== userId) {
      return res.status(403).json({ error: 'You can only delete your own sessions' });
    }

    await prisma.personalTrainingSession.delete({
      where: { id },
    });

    res.json({ message: 'Session deleted successfully' });
  } catch (error) {
    next(error);
  }
});

export default router;
