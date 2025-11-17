import { Router } from 'express';
import { AuthRequest, authorizeRole } from '../middleware/auth';
import { prisma } from '@baakapp/database';

const router = Router();

// GET /api/dashboard/client - Client dashboard stats
router.get('/client', async (req: AuthRequest, res, next) => {
  try {
    const userId = req.user!.id;
    const now = new Date();
    const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

    // Get weekly goal (default to 4, can be customized per user later)
    const weeklyGoal = 4;

    // Get workouts completed this week
    const workoutsCompleted = await prisma.workoutCompletion.count({
      where: {
        userId,
        completedAt: { gte: weekAgo }
      }
    });

    // Get all completed workouts for streak calculation
    const allCompletedWorkouts = await prisma.workoutCompletion.findMany({
      where: { userId },
      select: { completedAt: true },
      orderBy: { completedAt: 'desc' }
    });

    const currentStreak = calculateCurrentStreak(allCompletedWorkouts);

    // Get total minutes this week
    const weeklyWorkouts = await prisma.workoutCompletion.findMany({
      where: {
        userId,
        completedAt: { gte: weekAgo }
      },
      select: { duration: true }
    });

    const totalMinutes = weeklyWorkouts.reduce((sum, w) => sum + (w.duration || 0), 0);

    // Get upcoming workouts
    const upcomingWorkouts = await prisma.userWorkout.findMany({
      where: {
        userId,
        scheduledDate: { gte: now }
      },
      include: {
        workout: {
          include: {
            category: true
          }
        }
      },
      orderBy: { scheduledDate: 'asc' },
      take: 3
    });

    // Check which workouts are completed
    const upcomingWorkoutsWithStatus = await Promise.all(
      upcomingWorkouts.map(async (uw) => {
        const completed = await prisma.workoutCompletion.findFirst({
          where: {
            userId,
            workoutId: uw.workoutId,
            completedAt: {
              gte: uw.scheduledDate || new Date(0)
            }
          }
        });

        return {
          id: uw.workout.id,
          name: uw.workout.name,
          duration: uw.workout.duration,
          difficulty: uw.workout.difficulty,
          category: uw.workout.category.name,
          scheduled: uw.scheduledDate,
          completed: !!completed
        };
      })
    );

    // Get recent progress metrics (latest weight and measurements)
    const latestWeight = await prisma.weightEntry.findFirst({
      where: { userId },
      orderBy: { date: 'desc' }
    });

    const previousWeight = await prisma.weightEntry.findFirst({
      where: {
        userId,
        date: { lt: latestWeight?.date || now }
      },
      orderBy: { date: 'desc' }
    });

    const latestMeasurement = await prisma.measurement.findFirst({
      where: { userId },
      orderBy: { date: 'desc' }
    });

    const previousMeasurement = await prisma.measurement.findFirst({
      where: {
        userId,
        date: { lt: latestMeasurement?.date || now }
      },
      orderBy: { date: 'desc' }
    });

    const recentProgress = [];

    if (latestWeight) {
      recentProgress.push({
        label: 'Weight',
        value: latestWeight.weight,
        unit: latestWeight.unit,
        change: previousWeight
          ? Number((latestWeight.weight - previousWeight.weight).toFixed(1))
          : 0
      });
    }

    // Add body measurements if available
    if (latestMeasurement) {
      if (latestMeasurement.waist) {
        recentProgress.push({
          label: 'Waist',
          value: latestMeasurement.waist,
          unit: latestMeasurement.unit,
          change: previousMeasurement?.waist
            ? Number((latestMeasurement.waist - previousMeasurement.waist).toFixed(1))
            : 0
        });
      }
      if (latestMeasurement.chest) {
        recentProgress.push({
          label: 'Chest',
          value: latestMeasurement.chest,
          unit: latestMeasurement.unit,
          change: previousMeasurement?.chest
            ? Number((latestMeasurement.chest - previousMeasurement.chest).toFixed(1))
            : 0
        });
      }
    }

    // Get upcoming classes
    const upcomingClasses = await prisma.booking.findMany({
      where: {
        userId,
        status: 'CONFIRMED',
        class: {
          startTime: { gte: now }
        }
      },
      include: {
        class: {
          include: {
            instructor: {
              select: {
                firstName: true,
                lastName: true
              }
            }
          }
        }
      },
      orderBy: {
        class: {
          startTime: 'asc'
        }
      },
      take: 2
    });

    const classesFormatted = upcomingClasses.map(booking => ({
      id: booking.class.id,
      name: booking.class.name,
      instructor: `${booking.class.instructor.firstName} ${booking.class.instructor.lastName}`,
      time: booking.class.startTime,
      spotsLeft: booking.class.maxCapacity - (booking.class.bookings?.length || 0)
    }));

    res.json({
      stats: {
        weeklyGoal,
        workoutsCompleted,
        currentStreak,
        totalMinutes
      },
      upcomingWorkouts: upcomingWorkoutsWithStatus,
      recentProgress,
      upcomingClasses: classesFormatted
    });
  } catch (error) {
    next(error);
  }
});

// GET /api/dashboard/trainer - Trainer dashboard stats
router.get('/trainer', authorizeRole('TRAINER', 'ADMIN'), async (req: AuthRequest, res, next) => {
  try {
    const trainerId = req.user!.id;
    const now = new Date();
    const sevenDaysFromNow = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
    const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

    // Get total clients
    const totalClients = await prisma.trainerClient.count({
      where: {
        trainerId,
        isActive: true
      }
    });

    // Get active workouts (created by this trainer)
    const activeWorkouts = await prisma.workout.count({
      where: {
        creatorId: trainerId
      }
    });

    // Get upcoming classes taught by this trainer
    const upcomingClasses = await prisma.class.count({
      where: {
        instructorId: trainerId,
        startTime: {
          gte: now,
          lte: sevenDaysFromNow
        }
      }
    });

    // Calculate completion rate for trainer's clients
    const trainerClients = await prisma.trainerClient.findMany({
      where: {
        trainerId,
        isActive: true
      },
      select: { clientId: true }
    });

    const clientIds = trainerClients.map(tc => tc.clientId);

    const [assignedWorkouts, completedWorkouts] = await Promise.all([
      prisma.userWorkout.count({
        where: {
          userId: { in: clientIds },
          scheduledDate: { gte: thirtyDaysAgo }
        }
      }),
      prisma.workoutCompletion.count({
        where: {
          userId: { in: clientIds },
          completedAt: { gte: thirtyDaysAgo }
        }
      })
    ]);

    const completionRate = assignedWorkouts > 0
      ? Math.min(Math.round((completedWorkouts / assignedWorkouts) * 100), 100)
      : 0;

    // Get recent activity
    const recentCompletions = await prisma.workoutCompletion.findMany({
      where: {
        userId: { in: clientIds }
      },
      include: {
        user: {
          select: {
            firstName: true,
            lastName: true
          }
        },
        workout: {
          select: {
            name: true
          }
        }
      },
      orderBy: { completedAt: 'desc' },
      take: 10
    });

    const recentActivities = recentCompletions.map(completion => ({
      id: completion.id,
      type: 'workout_completed' as const,
      client: `${completion.user.firstName} ${completion.user.lastName}`,
      description: `completed ${completion.workout.name}`,
      timestamp: formatTimestamp(completion.completedAt)
    }));

    // Get top performing clients
    const clientStats = await Promise.all(
      trainerClients.slice(0, 10).map(async (tc) => {
        const workoutCount = await prisma.workoutCompletion.count({
          where: {
            userId: tc.clientId,
            completedAt: { gte: thirtyDaysAgo }
          }
        });

        const assigned = await prisma.userWorkout.count({
          where: {
            userId: tc.clientId,
            scheduledDate: { gte: thirtyDaysAgo }
          }
        });

        const client = await prisma.user.findUnique({
          where: { id: tc.clientId },
          select: {
            firstName: true,
            lastName: true
          }
        });

        return {
          name: `${client?.firstName} ${client?.lastName}`,
          workouts: workoutCount,
          progress: assigned > 0 ? Math.min(Math.round((workoutCount / assigned) * 100), 100) : 0
        };
      })
    );

    const topClients = clientStats
      .sort((a, b) => b.progress - a.progress)
      .slice(0, 3);

    // Get today's classes
    const todayStart = new Date(now.setHours(0, 0, 0, 0));
    const todayEnd = new Date(now.setHours(23, 59, 59, 999));

    const todaysClasses = await prisma.class.findMany({
      where: {
        instructorId: trainerId,
        startTime: {
          gte: todayStart,
          lte: todayEnd
        }
      },
      include: {
        bookings: {
          where: {
            status: 'CONFIRMED'
          }
        }
      },
      orderBy: { startTime: 'asc' }
    });

    const upcomingClassesFormatted = todaysClasses.map(c => ({
      name: c.name,
      time: c.startTime.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true }),
      participants: c.bookings.length
    }));

    res.json({
      stats: {
        totalClients,
        activeWorkouts,
        upcomingClasses,
        completionRate
      },
      recentActivities: recentActivities.slice(0, 3),
      topClients,
      upcomingClassesFormatted
    });
  } catch (error) {
    next(error);
  }
});

// Helper function to calculate current streak
function calculateCurrentStreak(completedWorkouts: { completedAt: Date }[]): number {
  if (completedWorkouts.length === 0) return 0;

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  let streak = 0;
  let lastDate = today;

  for (const workout of completedWorkouts) {
    const workoutDate = new Date(workout.completedAt);
    workoutDate.setHours(0, 0, 0, 0);

    const daysDiff = Math.floor((lastDate.getTime() - workoutDate.getTime()) / (1000 * 60 * 60 * 24));

    if (daysDiff <= 1) {
      streak++;
      lastDate = workoutDate;
    } else {
      break;
    }
  }

  return streak;
}

// Helper function to format timestamp
function formatTimestamp(date: Date): string {
  const now = new Date();
  const diff = now.getTime() - new Date(date).getTime();
  const hours = Math.floor(diff / (1000 * 60 * 60));

  if (hours < 1) return 'Just now';
  if (hours === 1) return '1 hour ago';
  if (hours < 24) return `${hours} hours ago`;

  const days = Math.floor(hours / 24);
  if (days === 1) return '1 day ago';
  return `${days} days ago`;
}

export default router;
