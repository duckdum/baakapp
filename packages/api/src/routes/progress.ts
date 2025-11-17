import { Router } from 'express';
import { AuthRequest } from '../middleware/auth';
import { prisma } from '@baakapp/database';
import { body, validationResult } from 'express-validator';

const router = Router();

// Get user progress stats
router.get('/stats', async (req: AuthRequest, res, next) => {
  try {
    const userId = req.user?.id;

    // Get total completed workouts (use WorkoutCompletion model)
    const totalCompleted = await prisma.workoutCompletion.count({
      where: { userId }
    });

    // Get total workout time
    const completedWorkouts = await prisma.workoutCompletion.findMany({
      where: { userId },
      select: {
        duration: true,
        completedAt: true
      },
      orderBy: { completedAt: 'desc' }
    });

    const totalTime = completedWorkouts.reduce((sum, workout) =>
      sum + (workout.duration || 0), 0
    );

    // Calculate current streak
    const currentStreak = calculateCurrentStreak(completedWorkouts);

    // Calculate completion rate (last 30 days)
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const [assigned30Days, completed30Days] = await Promise.all([
      prisma.userWorkout.count({
        where: {
          userId,
          scheduledDate: { gte: thirtyDaysAgo }
        }
      }),
      prisma.workoutCompletion.count({
        where: {
          userId,
          completedAt: { gte: thirtyDaysAgo }
        }
      })
    ]);

    const completionRate = assigned30Days > 0
      ? Math.round((completed30Days / assigned30Days) * 100)
      : 0;

    // Get weekly progress
    const weeklyProgress = await getWeeklyProgress(userId);

    // Calculate longest streak
    const longestStreak = calculateLongestStreak(completedWorkouts);

    // Get monthly progress (last 6 months)
    const monthlyProgress = await getMonthlyProgress(userId);

    res.json({
      totalCompleted,
      currentStreak,
      longestStreak,
      totalTime,
      completionRate,
      weeklyProgress,
      monthlyProgress
    });
  } catch (error) {
    next(error);
  }
});

// Helper function to calculate current streak
function calculateCurrentStreak(completedWorkouts: any[]) {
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

// Helper function to calculate longest streak
function calculateLongestStreak(completedWorkouts: any[]) {
  if (completedWorkouts.length === 0) return 0;

  let longestStreak = 0;
  let currentStreakCount = 1;
  let lastDate: Date | null = null;

  for (const workout of completedWorkouts) {
    const workoutDate = new Date(workout.completedAt);
    workoutDate.setHours(0, 0, 0, 0);

    if (lastDate) {
      const daysDiff = Math.floor((lastDate.getTime() - workoutDate.getTime()) / (1000 * 60 * 60 * 24));

      if (daysDiff === 1) {
        currentStreakCount++;
      } else if (daysDiff > 1) {
        longestStreak = Math.max(longestStreak, currentStreakCount);
        currentStreakCount = 1;
      }
    }

    lastDate = workoutDate;
  }

  longestStreak = Math.max(longestStreak, currentStreakCount);
  return longestStreak;
}

// Helper function to get weekly progress
async function getWeeklyProgress(userId: string) {
  const weekDays = [];
  const today = new Date();

  for (let i = 6; i >= 0; i--) {
    const date = new Date();
    date.setDate(today.getDate() - i);
    date.setHours(0, 0, 0, 0);

    const nextDate = new Date(date);
    nextDate.setDate(date.getDate() + 1);

    const count = await prisma.workoutCompletion.count({
      where: {
        userId,
        completedAt: {
          gte: date,
          lt: nextDate
        }
      }
    });

    weekDays.push(count);
  }

  return weekDays;
}

// Helper function to get monthly progress
async function getMonthlyProgress(userId: string) {
  const monthsData = [];
  const today = new Date();

  for (let i = 5; i >= 0; i--) {
    const date = new Date(today.getFullYear(), today.getMonth() - i, 1);
    const nextMonth = new Date(today.getFullYear(), today.getMonth() - i + 1, 1);

    const count = await prisma.workoutCompletion.count({
      where: {
        userId,
        completedAt: {
          gte: date,
          lt: nextMonth
        }
      }
    });

    monthsData.push({
      month: date.toLocaleDateString('en-US', { month: 'short' }),
      count
    });
  }

  return monthsData;
}

// Helper function to get daily activity for calendar heatmap
async function getDailyActivity(userId: string, days: number = 365) {
  const today = new Date();
  const startDate = new Date(today);
  startDate.setDate(today.getDate() - days);
  startDate.setHours(0, 0, 0, 0);

  // Fetch all activity types in parallel
  const [workoutCompletions, classBookings, trainingSessions] = await Promise.all([
    // Get completed workouts
    prisma.workoutCompletion.findMany({
      where: {
        userId,
        completedAt: {
          gte: startDate
        }
      },
      select: {
        completedAt: true
      }
    }),
    // Get class bookings (only confirmed or completed)
    prisma.booking.findMany({
      where: {
        userId,
        status: {
          in: ['CONFIRMED', 'COMPLETED']
        },
        class: {
          startTime: {
            gte: startDate
          }
        }
      },
      include: {
        class: {
          select: {
            startTime: true
          }
        }
      }
    }),
    // Get personal training sessions (only completed)
    prisma.personalTrainingSession.findMany({
      where: {
        clientId: userId,
        status: 'COMPLETED',
        startTime: {
          gte: startDate
        }
      },
      select: {
        startTime: true
      }
    })
  ]);

  // Create a map of dates to activities by type
  const activityMap: Record<string, { WORKOUT: number; CLASS: number; SESSION: number }> = {};

  // Process workout completions
  workoutCompletions.forEach(completion => {
    const date = new Date(completion.completedAt);
    date.setHours(0, 0, 0, 0);
    const dateStr = date.toISOString().split('T')[0];
    if (!activityMap[dateStr]) {
      activityMap[dateStr] = { WORKOUT: 0, CLASS: 0, SESSION: 0 };
    }
    activityMap[dateStr].WORKOUT++;
  });

  // Process class bookings
  classBookings.forEach(booking => {
    const date = new Date(booking.class.startTime);
    date.setHours(0, 0, 0, 0);
    const dateStr = date.toISOString().split('T')[0];
    if (!activityMap[dateStr]) {
      activityMap[dateStr] = { WORKOUT: 0, CLASS: 0, SESSION: 0 };
    }
    activityMap[dateStr].CLASS++;
  });

  // Process training sessions
  trainingSessions.forEach(session => {
    const date = new Date(session.startTime);
    date.setHours(0, 0, 0, 0);
    const dateStr = date.toISOString().split('T')[0];
    if (!activityMap[dateStr]) {
      activityMap[dateStr] = { WORKOUT: 0, CLASS: 0, SESSION: 0 };
    }
    activityMap[dateStr].SESSION++;
  });

  // Generate array of all days with activities
  const dailyActivity = [];
  for (let i = days - 1; i >= 0; i--) {
    const date = new Date(today);
    date.setDate(today.getDate() - i);
    date.setHours(0, 0, 0, 0);
    const dateStr = date.toISOString().split('T')[0];

    const activities = activityMap[dateStr];
    const activityArray = [];

    if (activities) {
      if (activities.WORKOUT > 0) {
        activityArray.push({ type: 'WORKOUT', count: activities.WORKOUT });
      }
      if (activities.CLASS > 0) {
        activityArray.push({ type: 'CLASS', count: activities.CLASS });
      }
      if (activities.SESSION > 0) {
        activityArray.push({ type: 'SESSION', count: activities.SESSION });
      }
    }

    dailyActivity.push({
      date: dateStr,
      activities: activityArray,
      totalCount: activityArray.reduce((sum, a) => sum + a.count, 0)
    });
  }

  return dailyActivity;
}

// Get daily activity for calendar heatmap
router.get('/activity', async (req: AuthRequest, res, next) => {
  try {
    const userId = req.user?.id;
    const { days = '365' } = req.query;

    const dailyActivity = await getDailyActivity(userId, parseInt(days as string));

    res.json(dailyActivity);
  } catch (error) {
    next(error);
  }
});

// Get user progress dashboard
router.get('/dashboard', async (req: AuthRequest, res, next) => {
  try {
    const userId = req.user?.id;
    const { startDate, endDate } = req.query;

    // Date range filters
    const dateFilter: any = {};
    if (startDate) dateFilter.gte = new Date(startDate as string);
    if (endDate) dateFilter.lte = new Date(endDate as string);

    // Fetch progress metrics
    const [workoutsCompleted, progress, recentWorkouts] = await Promise.all([
      // Count completed workouts (use WorkoutCompletion)
      prisma.workoutCompletion.count({
        where: {
          userId,
          ...(dateFilter.gte || dateFilter.lte ? { completedAt: dateFilter } : {})
        }
      }),
      // Get all progress records
      prisma.workoutCompletion.findMany({
        where: {
          userId,
          ...(dateFilter.gte || dateFilter.lte ? { completedAt: dateFilter } : {})
        },
        orderBy: { completedAt: 'desc' }
      }),
      // Get recent completed workouts with details
      prisma.workoutCompletion.findMany({
        where: {
          userId,
          ...(dateFilter.gte || dateFilter.lte ? { completedAt: dateFilter } : {})
        },
        include: {
          workout: {
            include: {
              category: true
            }
          }
        },
        orderBy: { completedAt: 'desc' },
        take: 10
      })
    ]);

    // Calculate total duration
    const totalDuration = progress.reduce((sum, p) => sum + (p.duration || 0), 0);

    // Calculate streaks
    const currentStreak = calculateCurrentStreak(progress);

    // Get weight progress
    const weightProgress = await prisma.measurement.findMany({
      where: {
        userId,
        type: 'WEIGHT',
        ...(dateFilter.gte || dateFilter.lte ? { date: dateFilter } : {})
      },
      orderBy: { date: 'asc' },
      take: 30
    });

    res.json({
      stats: {
        workoutsCompleted,
        totalDuration,
        currentStreak,
        favoriteCategory: getMostFrequentCategory(recentWorkouts),
      },
      recentWorkouts: recentWorkouts.map(w => ({
        id: w.id,
        workoutName: w.workout.name,
        category: w.workout.category.name,
        completedAt: w.completedAt,
        duration: w.duration
      })),
      weightProgress: weightProgress.map(w => ({
        date: w.date,
        value: w.value,
        unit: w.unit
      }))
    });
  } catch (error) {
    next(error);
  }
});

// Helper to find most frequent category
function getMostFrequentCategory(workouts: any[]) {
  if (workouts.length === 0) return null;

  const categoryCounts: Record<string, number> = {};

  workouts.forEach(w => {
    const category = w.workout.category.name;
    categoryCounts[category] = (categoryCounts[category] || 0) + 1;
  });

  return Object.entries(categoryCounts).reduce((a, b) =>
    categoryCounts[a[0]] > categoryCounts[b[0]] ? a : b
  )[0];
}

// Validation for recording weight
const validateWeight = [
  body('weight').isFloat({ min: 0, max: 1000 }),
  body('unit').isIn(['kg', 'lbs']),
  body('date').optional().isISO8601()
];

// Get weight entries
router.get('/weight', async (req: AuthRequest, res, next) => {
  try {
    const userId = req.user?.id;
    const { limit = '30' } = req.query;

    const weightEntries = await prisma.weightEntry.findMany({
      where: { userId },
      orderBy: { date: 'desc' },
      take: parseInt(limit as string)
    });

    res.json(weightEntries);
  } catch (error) {
    next(error);
  }
});

// Record weight
router.post('/weight', validateWeight, async (req: AuthRequest, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { weight, unit, date } = req.body;
    const userId = req.user?.id;

    const weightEntry = await prisma.weightEntry.create({
      data: {
        userId,
        weight,
        unit: unit || 'kg',
        date: date ? new Date(date) : new Date()
      }
    });

    res.json({
      message: 'Weight recorded successfully',
      data: weightEntry
    });
  } catch (error) {
    next(error);
  }
});

// Get body measurements
router.get('/measurements', async (req: AuthRequest, res, next) => {
  try {
    const userId = req.user?.id;
    const { limit = '30' } = req.query;

    const measurements = await prisma.measurement.findMany({
      where: { userId },
      orderBy: { date: 'desc' },
      take: parseInt(limit as string)
    });

    res.json(measurements);
  } catch (error) {
    next(error);
  }
});

// Record body measurements
router.post('/measurements', async (req: AuthRequest, res, next) => {
  try {
    const { chest, waist, hips, leftArm, rightArm, leftThigh, rightThigh, neck, shoulders, unit, date, notes } = req.body;
    const userId = req.user?.id;

    // Check if at least one measurement is provided
    if (!chest && !waist && !hips && !leftArm && !rightArm && !leftThigh && !rightThigh && !neck && !shoulders) {
      return res.status(400).json({ error: 'At least one body measurement must be provided' });
    }

    const measurementDate = date ? new Date(date) : new Date();

    const measurement = await prisma.measurement.create({
      data: {
        userId,
        chest: chest ? parseFloat(chest) : null,
        waist: waist ? parseFloat(waist) : null,
        hips: hips ? parseFloat(hips) : null,
        leftArm: leftArm ? parseFloat(leftArm) : null,
        rightArm: rightArm ? parseFloat(rightArm) : null,
        leftThigh: leftThigh ? parseFloat(leftThigh) : null,
        rightThigh: rightThigh ? parseFloat(rightThigh) : null,
        neck: neck ? parseFloat(neck) : null,
        shoulders: shoulders ? parseFloat(shoulders) : null,
        unit: unit || 'cm',
        date: measurementDate,
        notes: notes || null
      }
    });

    res.json({
      message: 'Body measurements recorded successfully',
      data: measurement
    });
  } catch (error) {
    next(error);
  }
});

// Get progress for specific exercise
router.get('/exercise/:exerciseId', async (req: AuthRequest, res, next) => {
  try {
    const { exerciseId } = req.params;
    const { period } = req.query;

    // TODO: Fetch exercise progress over time

    res.json({
      exercise: { id: exerciseId },
      progress: [],
    });
  } catch (error) {
    next(error);
  }
});

// Get streak information
router.get('/streaks', async (req: AuthRequest, res, next) => {
  try {
    // TODO: Calculate and return streak data

    res.json({
      currentStreak: 0,
      longestStreak: 0,
      weeklyGoal: 3,
      weeklyProgress: 0,
      calendar: {},
    });
  } catch (error) {
    next(error);
  }
});

export default router;