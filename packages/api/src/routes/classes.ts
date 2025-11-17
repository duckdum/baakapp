import { Router, Request, Response, NextFunction } from 'express';
import { PrismaClient, ClassType } from '@baakapp/database';
import { z } from 'zod';
import { authenticateToken as authenticate, authorizeRole, AuthRequest } from '../middleware/auth';

const router = Router();
const prisma = new PrismaClient();

// Validation schemas
const createClassSchema = z.object({
  name: z.string().min(1, 'Class name is required'),
  description: z.string().nullable().optional(),
  type: z.nativeEnum(ClassType),
  studioId: z.string(),
  startTime: z.string().datetime(),
  endTime: z.string().datetime(),
  maxCapacity: z.number().int().positive(),
  isRecurring: z.boolean().optional(),
  recurrenceRule: z.string().nullable().optional(),
});

const updateClassSchema = createClassSchema.partial();

// Middleware to validate class creation
const validateCreateClass = (req: Request, res: Response, next: NextFunction) => {
  try {
    console.log('Validating class creation with body:', req.body);
    createClassSchema.parse(req.body);
    next();
  } catch (error: any) {
    console.error('Class validation failed:', error.errors);
    res.status(400).json({ error: error.errors || 'Invalid class data' });
  }
};

// Middleware to validate class update
const validateUpdateClass = (req: Request, res: Response, next: NextFunction) => {
  try {
    updateClassSchema.parse(req.body);
    next();
  } catch (error: any) {
    res.status(400).json({ error: error.errors || 'Invalid class data' });
  }
};

// GET /api/classes - Get all classes with filters
router.get('/', authenticate, async (req: AuthRequest, res, next) => {
  try {
    const { type, studioId, startDate, endDate, instructorId } = req.query;

    const where: any = {};

    if (type) {
      where.type = type as ClassType;
    }

    if (studioId) {
      where.studioId = studioId as string;
    }

    if (instructorId) {
      where.instructorId = instructorId as string;
    }

    if (startDate || endDate) {
      where.startTime = {};
      if (startDate) {
        where.startTime.gte = new Date(startDate as string);
      }
      if (endDate) {
        where.startTime.lte = new Date(endDate as string);
      }
    }

    const classes = await prisma.class.findMany({
      where,
      include: {
        instructor: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            profileImage: true,
          },
        },
        studio: {
          select: {
            id: true,
            name: true,
            address: true,
            city: true,
          },
        },
        bookings: {
          select: {
            id: true,
            status: true,
          },
        },
        _count: {
          select: {
            bookings: true,
          },
        },
      },
      orderBy: {
        startTime: 'asc',
      },
    });

    // Add available spots to each class
    const classesWithAvailability = classes.map((classItem) => ({
      ...classItem,
      bookedSpots: classItem.bookings.filter((b) => b.status === 'CONFIRMED').length,
      availableSpots: classItem.maxCapacity - classItem.bookings.filter((b) => b.status === 'CONFIRMED').length,
    }));

    res.json(classesWithAvailability);
  } catch (error) {
    next(error);
  }
});

// GET /api/classes/my/taught - Get classes taught by current instructor
router.get('/my/taught', authenticate, authorizeRole('TRAINER', 'ADMIN'), async (req: AuthRequest, res, next) => {
  try {
    const instructorId = req.user!.id;

    const classes = await prisma.class.findMany({
      where: {
        instructorId,
      },
      include: {
        studio: {
          select: {
            id: true,
            name: true,
            address: true,
            city: true,
          },
        },
        bookings: {
          where: {
            status: 'CONFIRMED',
          },
          include: {
            user: {
              select: {
                id: true,
                firstName: true,
                lastName: true,
                email: true,
                profileImage: true,
              },
            },
          },
        },
        _count: {
          select: {
            bookings: true,
          },
        },
      },
      orderBy: {
        startTime: 'asc',
      },
    });

    const classesWithStats = classes.map((classItem) => ({
      ...classItem,
      bookedSpots: classItem.bookings.length,
      availableSpots: classItem.maxCapacity - classItem.bookings.length,
    }));

    res.json(classesWithStats);
  } catch (error) {
    next(error);
  }
});

// GET /api/classes/my/bookings - Get user's bookings
router.get('/my/bookings', authenticate, async (req: AuthRequest, res, next) => {
  try {
    const userId = req.user!.id;
    const now = new Date();

    const bookings = await prisma.booking.findMany({
      where: {
        userId,
        status: {
          in: ['CONFIRMED', 'WAITLISTED'],
        },
      },
      include: {
        class: {
          include: {
            instructor: {
              select: {
                id: true,
                firstName: true,
                lastName: true,
                profileImage: true,
              },
            },
            studio: {
              select: {
                id: true,
                name: true,
                address: true,
                city: true,
              },
            },
          },
        },
      },
      orderBy: {
        class: {
          startTime: 'asc',
        },
      },
    });

    const upcoming = bookings.filter((booking) => new Date(booking.class.startTime) >= now);
    const past = bookings.filter((booking) => new Date(booking.class.startTime) < now);

    res.json({
      bookings,
      upcoming,
      past,
    });
  } catch (error) {
    next(error);
  }
});

// GET /api/classes/:id - Get single class
router.get('/:id', authenticate, async (req: AuthRequest, res, next) => {
  try {
    const { id } = req.params;

    const classItem = await prisma.class.findUnique({
      where: { id },
      include: {
        instructor: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            profileImage: true,
            email: true,
          },
        },
        studio: {
          select: {
            id: true,
            name: true,
            description: true,
            address: true,
            city: true,
            state: true,
            zipCode: true,
            phoneNumber: true,
            website: true,
          },
        },
        bookings: {
          where: {
            status: 'CONFIRMED',
          },
          include: {
            user: {
              select: {
                id: true,
                firstName: true,
                lastName: true,
                profileImage: true,
              },
            },
          },
        },
        _count: {
          select: {
            bookings: true,
          },
        },
      },
    });

    if (!classItem) {
      return res.status(404).json({ error: 'Class not found' });
    }

    const bookedSpots = classItem.bookings.length;
    const availableSpots = classItem.maxCapacity - bookedSpots;

    // Check if current user has booked this class
    const userBooking = await prisma.booking.findUnique({
      where: {
        userId_classId: {
          userId: req.user!.id,
          classId: id,
        },
      },
    });

    res.json({
      ...classItem,
      bookedSpots,
      availableSpots,
      userBooking,
    });
  } catch (error) {
    next(error);
  }
});

// POST /api/classes - Create new class (Trainers/Admins only)
router.post('/', authenticate, authorizeRole('TRAINER', 'ADMIN'), validateCreateClass, async (req: AuthRequest, res, next) => {
  try {
    const { name, description, type, studioId, startTime, endTime, maxCapacity, isRecurring, recurrenceRule } = req.body;
    const instructorId = req.user!.id;

    // Validate that end time is after start time
    if (new Date(endTime) <= new Date(startTime)) {
      return res.status(400).json({ error: 'End time must be after start time' });
    }

    // Verify studio exists
    const studio = await prisma.studio.findUnique({
      where: { id: studioId },
    });

    if (!studio) {
      return res.status(404).json({ error: 'Studio not found' });
    }

    const newClass = await prisma.class.create({
      data: {
        name,
        description,
        type,
        instructorId,
        studioId,
        startTime: new Date(startTime),
        endTime: new Date(endTime),
        maxCapacity,
        isRecurring: isRecurring || false,
        recurrenceRule,
      },
      include: {
        instructor: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            profileImage: true,
          },
        },
        studio: {
          select: {
            id: true,
            name: true,
            address: true,
            city: true,
          },
        },
      },
    });

    res.status(201).json(newClass);
  } catch (error) {
    next(error);
  }
});

// PUT /api/classes/:id - Update class (Instructor or Admin only)
router.put('/:id', authenticate, authorizeRole('TRAINER', 'ADMIN'), validateUpdateClass, async (req: AuthRequest, res, next) => {
  try {
    const { id } = req.params;
    const { name, description, type, studioId, startTime, endTime, maxCapacity, isRecurring, recurrenceRule } = req.body;

    // Find existing class
    const existingClass = await prisma.class.findUnique({
      where: { id },
    });

    if (!existingClass) {
      return res.status(404).json({ error: 'Class not found' });
    }

    // Check if user is the instructor or admin
    if (req.user!.role !== 'ADMIN' && existingClass.instructorId !== req.user!.id) {
      return res.status(403).json({ error: 'You can only edit your own classes' });
    }

    // Validate times if provided
    const newStartTime = startTime ? new Date(startTime) : existingClass.startTime;
    const newEndTime = endTime ? new Date(endTime) : existingClass.endTime;

    if (newEndTime <= newStartTime) {
      return res.status(400).json({ error: 'End time must be after start time' });
    }

    const updatedClass = await prisma.class.update({
      where: { id },
      data: {
        ...(name && { name }),
        ...(description !== undefined && { description }),
        ...(type && { type }),
        ...(studioId && { studioId }),
        ...(startTime && { startTime: new Date(startTime) }),
        ...(endTime && { endTime: new Date(endTime) }),
        ...(maxCapacity && { maxCapacity }),
        ...(isRecurring !== undefined && { isRecurring }),
        ...(recurrenceRule !== undefined && { recurrenceRule }),
      },
      include: {
        instructor: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            profileImage: true,
          },
        },
        studio: {
          select: {
            id: true,
            name: true,
            address: true,
            city: true,
          },
        },
      },
    });

    res.json(updatedClass);
  } catch (error) {
    next(error);
  }
});

// DELETE /api/classes/:id - Delete class (Instructor or Admin only)
router.delete('/:id', authenticate, authorizeRole('TRAINER', 'ADMIN'), async (req: AuthRequest, res, next) => {
  try {
    const { id } = req.params;

    // Find existing class
    const existingClass = await prisma.class.findUnique({
      where: { id },
      include: {
        bookings: true,
      },
    });

    if (!existingClass) {
      return res.status(404).json({ error: 'Class not found' });
    }

    // Check if user is the instructor or admin
    if (req.user!.role !== 'ADMIN' && existingClass.instructorId !== req.user!.id) {
      return res.status(403).json({ error: 'You can only delete your own classes' });
    }

    // Check if class has bookings
    if (existingClass.bookings.length > 0) {
      return res.status(400).json({ error: 'Cannot delete class with existing bookings' });
    }

    await prisma.class.delete({
      where: { id },
    });

    res.json({ message: 'Class deleted successfully' });
  } catch (error) {
    next(error);
  }
});

// POST /api/classes/:classId/book - Book a class
router.post('/:classId/book', authenticate, async (req: AuthRequest, res, next) => {
  try {
    const { classId } = req.params;
    const userId = req.user!.id;

    // Find the class
    const classItem = await prisma.class.findUnique({
      where: { id: classId },
      include: {
        bookings: {
          where: {
            status: 'CONFIRMED',
          },
        },
      },
    });

    if (!classItem) {
      return res.status(404).json({ error: 'Class not found' });
    }

    // Check if class is in the past
    if (new Date(classItem.startTime) < new Date()) {
      return res.status(400).json({ error: 'Cannot book a class in the past' });
    }

    // Check if user already has a booking
    const existingBooking = await prisma.booking.findUnique({
      where: {
        userId_classId: {
          userId,
          classId,
        },
      },
    });

    if (existingBooking) {
      if (existingBooking.status === 'CONFIRMED' || existingBooking.status === 'WAITLISTED') {
        return res.status(400).json({ error: 'You already have a booking for this class' });
      }
    }

    // Check capacity
    const bookedSpots = classItem.bookings.length;
    const availableSpots = classItem.maxCapacity - bookedSpots;

    const status = availableSpots > 0 ? 'CONFIRMED' : 'WAITLISTED';

    // Create or update booking
    const booking = await prisma.booking.upsert({
      where: {
        userId_classId: {
          userId,
          classId,
        },
      },
      update: {
        status,
      },
      create: {
        userId,
        classId,
        status,
      },
      include: {
        class: {
          include: {
            instructor: {
              select: {
                id: true,
                firstName: true,
                lastName: true,
              },
            },
            studio: {
              select: {
                id: true,
                name: true,
                address: true,
                city: true,
              },
            },
          },
        },
      },
    });

    res.json({
      message: status === 'CONFIRMED' ? 'Class booked successfully' : 'Added to waitlist',
      booking,
    });
  } catch (error) {
    next(error);
  }
});

// DELETE /api/classes/:classId/book - Cancel booking
router.delete('/:classId/book', authenticate, async (req: AuthRequest, res, next) => {
  try {
    const { classId } = req.params;
    const userId = req.user!.id;

    // Find the booking
    const booking = await prisma.booking.findUnique({
      where: {
        userId_classId: {
          userId,
          classId,
        },
      },
    });

    if (!booking) {
      return res.status(404).json({ error: 'Booking not found' });
    }

    if (booking.status === 'CANCELLED') {
      return res.status(400).json({ error: 'Booking already cancelled' });
    }

    // Update booking status to cancelled
    await prisma.booking.update({
      where: {
        userId_classId: {
          userId,
          classId,
        },
      },
      data: {
        status: 'CANCELLED',
      },
    });

    // If this was a confirmed booking, check waitlist
    if (booking.status === 'CONFIRMED') {
      const waitlistedBooking = await prisma.booking.findFirst({
        where: {
          classId,
          status: 'WAITLISTED',
        },
        orderBy: {
          createdAt: 'asc',
        },
      });

      if (waitlistedBooking) {
        await prisma.booking.update({
          where: {
            id: waitlistedBooking.id,
          },
          data: {
            status: 'CONFIRMED',
          },
        });
      }
    }

    res.json({ message: 'Booking cancelled successfully' });
  } catch (error) {
    next(error);
  }
});

export default router;
