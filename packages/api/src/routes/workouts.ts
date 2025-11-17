import { Router } from 'express';
import { AuthRequest, authorizeRole } from '../middleware/auth';
import { prisma } from '@baakapp/database';
import { body, validationResult } from 'express-validator';

const router = Router();

// Get all workouts for the current user
router.get('/my-workouts', async (req: AuthRequest, res, next) => {
  try {
    const userId = req.user?.id;
    const userRole = req.user?.role;
    const { status, page = '1', limit = '10', category, search } = req.query;

    const skip = (parseInt(page as string) - 1) * parseInt(limit as string);
    const take = parseInt(limit as string);

    // For trainers, return workouts they created
    if (userRole === 'TRAINER' || userRole === 'ADMIN') {
      const whereClause: any = { creatorId: userId };

      if (category && category !== 'all') {
        whereClause.category = {
          name: category as string
        };
      }

      if (search) {
        whereClause.OR = [
          { name: { contains: search as string, mode: 'insensitive' } },
          { description: { contains: search as string, mode: 'insensitive' } }
        ];
      }

      const [workouts, categories, total] = await Promise.all([
        prisma.workout.findMany({
          where: whereClause,
          skip,
          take,
          include: {
            category: true,
            creator: {
              select: {
                id: true,
                firstName: true,
                lastName: true
              }
            },
            _count: {
              select: {
                exercises: true,
                userWorkouts: true
              }
            }
          },
          orderBy: { createdAt: 'desc' }
        }),
        prisma.category.findMany({
          select: {
            id: true,
            name: true,
            description: true,
            color: true,
            _count: {
              select: { workouts: true }
            }
          }
        }),
        prisma.workout.count({ where: whereClause })
      ]);

      return res.json({
        workouts,
        categories,
        total,
        page: parseInt(page as string),
        totalPages: Math.ceil(total / take)
      });
    }

    // For clients, return assigned workouts with completion data
    const userWorkouts = await prisma.userWorkout.findMany({
      where: { userId },
      include: {
        workout: {
          include: {
            category: true,
            creator: {
              select: {
                id: true,
                firstName: true,
                lastName: true
              }
            },
            _count: {
              select: {
                exercises: true,
                userWorkouts: true
              }
            }
          }
        }
      }
      // Note: Sorting will be done after filtering by status
    });

    // Get all completions for these workouts
    const workoutIds = userWorkouts.map(uw => uw.workoutId);
    const userWorkoutIds = userWorkouts.map(uw => uw.id);
    const completions = await prisma.workoutCompletion.findMany({
      where: {
        userId,
        OR: [
          { workoutId: { in: workoutIds } },
          { userWorkoutId: { in: userWorkoutIds } }
        ]
      },
      select: {
        workoutId: true,
        userWorkoutId: true,
        completedAt: true,
        duration: true,
        notes: true
      },
      orderBy: { completedAt: 'desc' }
    });

    // Create map for completions by userWorkoutId (specific instance matching)
    const completionByUserWorkoutMap = new Map();

    completions.forEach(completion => {
      // Only use completions that are linked to specific UserWorkout instances
      if (completion.userWorkoutId) {
        if (!completionByUserWorkoutMap.has(completion.userWorkoutId)) {
          completionByUserWorkoutMap.set(completion.userWorkoutId, completion);
        }
      }
    });

    // Transform and filter workouts based on status
    let filteredWorkouts = userWorkouts.map((uw) => {
      // Match by userWorkoutId (specific instance)
      const completion = completionByUserWorkoutMap.get(uw.id);

      return {
        ...uw.workout,
        scheduledDate: uw.scheduledDate,
        userWorkoutId: uw.id,
        notes: uw.notes,
        completedAt: completion?.completedAt || null,
        actualDuration: completion?.duration || null,
        completionNotes: completion?.notes || null
      };
    });

    // Apply status filter
    if (status === 'pending') {
      filteredWorkouts = filteredWorkouts.filter(w => !w.completedAt);
    } else if (status === 'completed') {
      filteredWorkouts = filteredWorkouts.filter(w => w.completedAt);
    }
    // If status is undefined or 'all', return all workouts

    // Sort workouts by proximity to today (overdue/today first, then upcoming by date)
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    filteredWorkouts.sort((a, b) => {
      if (!a.scheduledDate || !b.scheduledDate) {
        // Workouts without dates go to the end
        if (!a.scheduledDate && !b.scheduledDate) return 0;
        return a.scheduledDate ? -1 : 1;
      }

      const dateA = new Date(a.scheduledDate);
      const dateB = new Date(b.scheduledDate);
      dateA.setHours(0, 0, 0, 0);
      dateB.setHours(0, 0, 0, 0);

      const isOverdueA = dateA < today;
      const isOverdueB = dateB < today;
      const isTodayA = dateA.getTime() === today.getTime();
      const isTodayB = dateB.getTime() === today.getTime();

      // Overdue workouts first (sorted by date descending - oldest overdue first)
      if (isOverdueA && !isOverdueB) return -1;
      if (!isOverdueA && isOverdueB) return 1;
      if (isOverdueA && isOverdueB) return dateA.getTime() - dateB.getTime();

      // Today's workouts next
      if (isTodayA && !isTodayB) return -1;
      if (!isTodayA && isTodayB) return 1;

      // Future workouts last (sorted by date ascending - soonest first)
      return dateA.getTime() - dateB.getTime();
    });

    // Apply pagination
    const paginatedWorkouts = filteredWorkouts.slice(skip, skip + take);

    res.json({
      workouts: paginatedWorkouts,
      total: filteredWorkouts.length,
      page: parseInt(page as string),
      totalPages: Math.ceil(filteredWorkouts.length / take)
    });
  } catch (error) {
    console.error('Error fetching my workouts:', error);
    next(error);
  }
});

// Get workouts assigned to a specific client (trainer/admin only)
router.get('/assigned/:clientId', authorizeRole('TRAINER', 'ADMIN'), async (req: AuthRequest, res, next) => {
  try {
    const { clientId } = req.params;
    const { page = '1', limit = '10' } = req.query;

    const skip = (parseInt(page as string) - 1) * parseInt(limit as string);
    const take = parseInt(limit as string);

    const [userWorkouts, total] = await Promise.all([
      prisma.userWorkout.findMany({
        where: { userId: clientId },
        skip,
        take,
        include: {
          workout: {
            include: {
              category: true,
              creator: {
                select: {
                  id: true,
                  firstName: true,
                  lastName: true
                }
              },
              _count: {
                select: {
                  exercises: true
                }
              }
            }
          }
        },
        orderBy: { scheduledDate: 'desc' }
      }),
      prisma.userWorkout.count({ where: { userId: clientId } })
    ]);

    const workouts = userWorkouts.map((uw) => ({
      ...uw,
      workout: uw.workout
    }));

    res.json(workouts);
  } catch (error) {
    next(error);
  }
});

// Get workout library
router.get('/library', async (req: AuthRequest, res, next) => {
  try {
    const { category, search, page = '1', limit = '12' } = req.query;

    const skip = (parseInt(page as string) - 1) * parseInt(limit as string);
    const take = parseInt(limit as string);

    const whereClause: any = { isPublic: true };

    if (category) {
      whereClause.category = {
        name: category as string
      };
    }

    if (search) {
      whereClause.OR = [
        { name: { contains: search as string, mode: 'insensitive' } },
        { description: { contains: search as string, mode: 'insensitive' } }
      ];
    }

    const [workouts, categories, total] = await Promise.all([
      prisma.workout.findMany({
        where: whereClause,
        skip,
        take,
        include: {
          category: true,
          creator: {
            select: {
              id: true,
              firstName: true,
              lastName: true
            }
          },
          _count: {
            select: {
              exercises: true,
              userWorkouts: true
            }
          }
        },
        orderBy: { createdAt: 'desc' }
      }),
      prisma.category.findMany({
        select: {
          id: true,
          name: true,
          description: true,
          color: true,
          _count: {
            select: { workouts: true }
          }
        }
      }),
      prisma.workout.count({ where: whereClause })
    ]);

    res.json({
      workouts,
      categories,
      total,
      page: parseInt(page as string),
      totalPages: Math.ceil(total / take)
    });
  } catch (error) {
    next(error);
  }
});

// Update scheduled workout date (UserWorkout instance) - MUST be before /:id routes
router.patch('/scheduled/:userWorkoutId', async (req: AuthRequest, res, next) => {
  try {
    const { userWorkoutId } = req.params;
    const { scheduledDate, notes } = req.body;
    const userId = req.user?.id;

    // Check if scheduled workout exists and belongs to user
    const userWorkout = await prisma.userWorkout.findUnique({
      where: { id: userWorkoutId }
    });

    if (!userWorkout) {
      return res.status(404).json({ error: 'Scheduled workout not found' });
    }

    if (userWorkout.userId !== userId) {
      return res.status(403).json({ error: 'You can only update your own scheduled workouts' });
    }

    // Update the scheduled workout
    const updated = await prisma.userWorkout.update({
      where: { id: userWorkoutId },
      data: {
        scheduledDate: scheduledDate ? new Date(scheduledDate) : userWorkout.scheduledDate,
        notes: notes !== undefined ? notes : userWorkout.notes
      }
    });

    res.json({
      message: 'Scheduled workout updated successfully',
      userWorkout: updated
    });
  } catch (error) {
    console.error('Error updating scheduled workout:', error);
    next(error);
  }
});

// Delete scheduled workout (UserWorkout instance) - MUST be before /:id routes
router.delete('/scheduled/:userWorkoutId', async (req: AuthRequest, res, next) => {
  try {
    const { userWorkoutId } = req.params;
    const userId = req.user?.id;

    // Check if scheduled workout exists and belongs to user
    const userWorkout = await prisma.userWorkout.findUnique({
      where: { id: userWorkoutId }
    });

    if (!userWorkout) {
      return res.status(404).json({ error: 'Scheduled workout not found' });
    }

    if (userWorkout.userId !== userId) {
      return res.status(403).json({ error: 'You can only delete your own scheduled workouts' });
    }

    // Delete the scheduled workout
    await prisma.userWorkout.delete({
      where: { id: userWorkoutId }
    });

    res.json({
      message: 'Scheduled workout deleted successfully'
    });
  } catch (error) {
    console.error('Error deleting scheduled workout:', error);
    next(error);
  }
});

// Get workout by ID
router.get('/:id', async (req: AuthRequest, res, next) => {
  try {
    const { id } = req.params;
    const userId = req.user?.id;

    const workout = await prisma.workout.findUnique({
      where: { id },
      include: {
        category: true,
        creator: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            profileImage: true
          }
        },
        exercises: {
          orderBy: { order: 'asc' }
        },
        favorites: {
          where: { userId },
          select: { id: true }
        },
        _count: {
          select: {
            userWorkouts: true,
            favorites: true
          }
        }
      }
    });

    if (!workout) {
      return res.status(404).json({ error: 'Workout not found' });
    }

    // Check if user has access to private workout
    if (!workout.isPublic && workout.creatorId !== userId) {
      const hasAccess = await prisma.userWorkout.findFirst({
        where: {
          workoutId: id,
          userId
        }
      });

      if (!hasAccess) {
        return res.status(403).json({ error: 'Access denied to this workout' });
      }
    }

    const workoutWithFavorite = {
      ...workout,
      isFavorited: workout.favorites.length > 0,
      favorites: undefined
    };

    res.json({ workout: workoutWithFavorite });
  } catch (error) {
    next(error);
  }
});

// Validation for creating workout
const validateCreateWorkout = [
  body('name').notEmpty().trim().isLength({ max: 100 }),
  body('description').optional().trim(),
  body('categoryId').notEmpty().isString().trim(), // CUID format, not UUID
  body('duration').isInt({ min: 1, max: 300 }),
  body('difficulty').isIn(['BEGINNER', 'INTERMEDIATE', 'ADVANCED']),
  body('isPublic').optional().isBoolean(),
  body('exercises').isArray({ min: 1 }),
  body('exercises.*.name').notEmpty().trim(),
  body('exercises.*.order').isInt({ min: 0 })
];

// Create new workout (trainer only)
router.post('/', authorizeRole('TRAINER', 'ADMIN'), validateCreateWorkout, async (req: AuthRequest, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { name, description, categoryId, exercises, duration, difficulty, isPublic = false } = req.body;
    const creatorId = req.user?.id;

    // Create workout with exercises
    const workout = await prisma.workout.create({
      data: {
        name,
        description,
        categoryId,
        duration,
        difficulty,
        isPublic,
        creatorId,
        exercises: {
          create: exercises.map((ex: any) => ({
            name: ex.name,
            description: ex.description,
            instructions: ex.instructions || [],
            sets: ex.sets,
            reps: ex.reps,
            duration: ex.duration,
            restTime: ex.restTime,
            targetMuscles: ex.targetMuscles || [],
            equipment: ex.equipment || [],
            videoUrl: ex.videoUrl,
            order: ex.order
          }))
        }
      },
      include: {
        category: true,
        exercises: {
          orderBy: { order: 'asc' }
        },
        _count: {
          select: { exercises: true }
        }
      }
    });

    res.status(201).json({
      message: 'Workout created successfully',
      workout
    });
  } catch (error) {
    next(error);
  }
});

// Self-assign workout (clients can schedule workouts for themselves)
router.post('/:workoutId/schedule', async (req: AuthRequest, res, next) => {
  try {
    const { workoutId } = req.params;
    const { scheduledDate, notes } = req.body;
    const userId = req.user?.id;

    // Verify workout exists and is accessible
    const workout = await prisma.workout.findUnique({
      where: { id: workoutId }
    });

    if (!workout) {
      return res.status(404).json({ error: 'Workout not found' });
    }

    // Check if workout is public or user has access
    if (!workout.isPublic && workout.creatorId !== userId) {
      return res.status(403).json({ error: 'Access denied to this workout' });
    }

    // Create self-assignment (allow multiple schedules of the same workout)
    const assignment = await prisma.userWorkout.create({
      data: {
        userId,
        workoutId,
        scheduledDate: scheduledDate ? new Date(scheduledDate) : new Date(),
        notes
      },
      include: {
        workout: {
          include: {
            category: true
          }
        }
      }
    });

    res.json({
      message: 'Workout scheduled successfully',
      assignment
    });
  } catch (error) {
    console.error('Error scheduling workout:', error);
    next(error);
  }
});

// Assign workout to user (trainer only)
router.post('/:workoutId/assign', authorizeRole('TRAINER', 'ADMIN'), async (req: AuthRequest, res, next) => {
  try {
    const { workoutId } = req.params;
    const { userId, scheduledDate, notes } = req.body;
    const trainerId = req.user?.id;

    // Verify workout exists
    const workout = await prisma.workout.findUnique({
      where: { id: workoutId }
    });

    if (!workout) {
      return res.status(404).json({ error: 'Workout not found' });
    }

    // Verify user exists and is a client
    const client = await prisma.user.findUnique({
      where: { id: userId }
    });

    if (!client || client.role !== 'CLIENT') {
      return res.status(404).json({ error: 'Client not found' });
    }

    // Create trainer-client relationship if it doesn't exist
    const existingRelationship = await prisma.trainerClient.findFirst({
      where: {
        trainerId,
        clientId: userId
      }
    });

    if (!existingRelationship && req.user?.role === 'TRAINER') {
      await prisma.trainerClient.create({
        data: {
          trainerId,
          clientId: userId
        }
      });
    }

    // Create assignment
    const assignment = await prisma.userWorkout.create({
      data: {
        userId,
        workoutId,
        scheduledDate: scheduledDate ? new Date(scheduledDate) : new Date(),
        notes
      },
      include: {
        workout: {
          include: {
            category: true
          }
        },
        user: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true
          }
        }
      }
    });

    res.json({
      message: 'Workout assigned successfully',
      assignment
    });
  } catch (error) {
    console.error('Error assigning workout:', error);
    next(error);
  }
});

// Mark workout as completed
router.post('/:workoutId/complete', async (req: AuthRequest, res, next) => {
  try {
    const { workoutId } = req.params;
    const { userWorkoutId, duration, notes, exercises } = req.body;
    const userId = req.user?.id;

    // Verify workout exists
    const workout = await prisma.workout.findUnique({
      where: { id: workoutId }
    });

    if (!workout) {
      return res.status(404).json({
        error: 'Workout not found'
      });
    }

    // Check if already completed recently (within last 24 hours)
    const existingCompletion = await prisma.workoutCompletion.findFirst({
      where: {
        userId,
        workoutId,
        createdAt: { gte: new Date(Date.now() - 24 * 60 * 60 * 1000) }
      }
    });

    if (existingCompletion) {
      return res.status(400).json({
        error: 'Workout already completed recently. Try again later.'
      });
    }

    // Create or find user workout assignment
    let userWorkout = null;
    if (userWorkoutId) {
      userWorkout = await prisma.userWorkout.findFirst({
        where: {
          id: userWorkoutId,
          workoutId,
          userId
        }
      });
    } else {
      // Try to find any existing assignment
      userWorkout = await prisma.userWorkout.findFirst({
        where: {
          workoutId,
          userId
        }
      });

      // If no assignment exists, create one
      if (!userWorkout) {
        userWorkout = await prisma.userWorkout.create({
          data: {
            userId,
            workoutId,
            scheduledDate: new Date(),
            notes: 'Auto-created on completion'
          }
        });
      }
    }

    // Create progress record
    const progressRecord = await prisma.workoutCompletion.create({
      data: {
        userId,
        workoutId,
        userWorkoutId: userWorkout?.id, // Link to specific scheduled instance
        completedAt: new Date(),
        duration: duration || workout.duration || 0,
        notes,
        metrics: exercises || {}
      }
    });

    // Calculate streak
    const recentCompletions = await prisma.workoutCompletion.findMany({
      where: { userId },
      orderBy: { completedAt: 'desc' },
      take: 30
    });

    res.json({
      message: 'Workout marked as completed',
      progress: progressRecord,
      streak: calculateStreak(recentCompletions)
    });
  } catch (error) {
    console.error('Error completing workout:', error);
    next(error);
  }
});

// Helper function to calculate workout streak
function calculateStreak(completions: any[]) {
  if (completions.length === 0) return 0;

  let streak = 1;
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  for (let i = 1; i < completions.length; i++) {
    const current = new Date(completions[i - 1].completedAt);
    const previous = new Date(completions[i].completedAt);
    current.setHours(0, 0, 0, 0);
    previous.setHours(0, 0, 0, 0);

    const diffTime = Math.abs(current.getTime() - previous.getTime());
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    if (diffDays === 1) {
      streak++;
    } else {
      break;
    }
  }

  return streak;
}

// Update workout (trainer only, can only update own workouts)
router.put('/:id', authorizeRole('TRAINER', 'ADMIN'), async (req: AuthRequest, res, next) => {
  try {
    const { id } = req.params;
    const { name, description, categoryId, duration, difficulty, isPublic, exercises } = req.body;
    const userId = req.user?.id;

    // Check if workout exists and user owns it
    const workout = await prisma.workout.findUnique({
      where: { id },
      include: { exercises: true }
    });

    if (!workout) {
      return res.status(404).json({ error: 'Workout not found' });
    }

    if (workout.creatorId !== userId && req.user?.role !== 'ADMIN') {
      return res.status(403).json({ error: 'You can only update your own workouts' });
    }

    // Update workout and replace exercises
    const updatedWorkout = await prisma.$transaction(async (tx) => {
      // Delete existing exercises if new ones are provided
      if (exercises) {
        await tx.exercise.deleteMany({
          where: { workoutId: id }
        });
      }

      // Update workout with new exercises
      return await tx.workout.update({
        where: { id },
        data: {
          name: name || workout.name,
          description: description !== undefined ? description : workout.description,
          categoryId: categoryId || workout.categoryId,
          duration: duration || workout.duration,
          difficulty: difficulty || workout.difficulty,
          isPublic: isPublic !== undefined ? isPublic : workout.isPublic,
          exercises: exercises ? {
            create: exercises.map((ex: any) => ({
              name: ex.name,
              description: ex.description,
              instructions: ex.instructions || [],
              sets: ex.sets,
              reps: ex.reps,
              duration: ex.duration,
              restTime: ex.restTime,
              targetMuscles: ex.targetMuscles || [],
              equipment: ex.equipment || [],
              videoUrl: ex.videoUrl,
              order: ex.order
            }))
          } : undefined
        },
        include: {
          category: true,
          exercises: {
            orderBy: { order: 'asc' }
          }
        }
      });
    });

    res.json({
      message: 'Workout updated successfully',
      workout: updatedWorkout
    });
  } catch (error) {
    next(error);
  }
});

// Delete workout (trainer only, can only delete own workouts)
router.delete('/:id', authorizeRole('TRAINER', 'ADMIN'), async (req: AuthRequest, res, next) => {
  try {
    const { id } = req.params;
    const userId = req.user?.id;

    // Check if workout exists and user owns it
    const workout = await prisma.workout.findUnique({
      where: { id }
    });

    if (!workout) {
      return res.status(404).json({ error: 'Workout not found' });
    }

    if (workout.creatorId !== userId && req.user?.role !== 'ADMIN') {
      return res.status(403).json({ error: 'You can only delete your own workouts' });
    }

    // Delete workout (will cascade delete exercises)
    await prisma.workout.delete({
      where: { id }
    });

    res.json({
      message: 'Workout deleted successfully'
    });
  } catch (error) {
    next(error);
  }
});

// Toggle workout favorite
router.post('/:workoutId/favorite', async (req: AuthRequest, res, next) => {
  try {
    const { workoutId } = req.params;
    const userId = req.user?.id;

    // Check if workout exists
    const workout = await prisma.workout.findUnique({
      where: { id: workoutId }
    });

    if (!workout) {
      return res.status(404).json({ error: 'Workout not found' });
    }

    // Check if already favorited
    const existingFavorite = await prisma.favoriteWorkout.findFirst({
      where: {
        userId,
        workoutId
      }
    });

    if (existingFavorite) {
      // Remove favorite
      await prisma.favoriteWorkout.delete({
        where: { id: existingFavorite.id }
      });

      res.json({
        message: 'Workout removed from favorites',
        isFavorited: false
      });
    } else {
      // Add favorite
      await prisma.favoriteWorkout.create({
        data: {
          userId,
          workoutId
        }
      });

      res.json({
        message: 'Workout added to favorites',
        isFavorited: true
      });
    }
  } catch (error) {
    next(error);
  }
});

export default router;