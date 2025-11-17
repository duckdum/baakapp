'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import {
  Calendar, Clock, CheckCircle, PlayCircle, Target, TrendingUp,
  Award, Filter, ChevronRight, Dumbbell, Timer, RefreshCw, Trash2, Users, MapPin
} from 'lucide-react';
import { DashboardLayout } from '@/components/layout/dashboard-layout';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { authService } from '@/lib/auth-service';
import { toast } from 'sonner';

interface UserWorkout {
  id: string;
  name: string;
  description?: string;
  duration: number;
  difficulty: 'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED';
  scheduledDate: string;
  completedAt?: string;
  actualDuration?: number;
  completionNotes?: string;
  notes?: string;
  userWorkoutId: string;
  category?: {
    id: string;
    name: string;
    color: string;
  };
  _count: {
    exercises: number;
  };
}

interface WorkoutStats {
  totalCompleted: number;
  currentStreak: number;
  totalTime: number;
  completionRate: number;
  weeklyProgress: number[];
}

interface TrainingSession {
  id: string;
  trainerId: string;
  clientId: string;
  startTime: string;
  endTime: string;
  status: 'SCHEDULED' | 'COMPLETED' | 'CANCELLED' | 'NO_SHOW';
  location?: string;
  notes?: string;
  feedback?: string;
  trainer: {
    id: string;
    firstName: string;
    lastName: string;
    email: string;
    profileImage?: string;
  };
  createdAt: string;
  updatedAt: string;
}

export default function MyWorkoutsPage() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<'scheduled' | 'completed' | 'all'>('scheduled');
  const [workouts, setWorkouts] = useState<UserWorkout[]>([]);
  const [sessions, setSessions] = useState<TrainingSession[]>([]);
  const [stats, setStats] = useState<WorkoutStats>({
    totalCompleted: 0,
    currentStreak: 0,
    totalTime: 0,
    completionRate: 0,
    weeklyProgress: [0, 0, 0, 0, 0, 0, 0],
  });
  const [loading, setLoading] = useState(true);
  const [filterPeriod, setFilterPeriod] = useState('week');

  useEffect(() => {
    setLoading(true);
    fetchWorkouts();
    fetchSessions();
    fetchStats();
  }, [activeTab, filterPeriod]);

  // Refetch workouts when component mounts (e.g., when navigating from another page)
  useEffect(() => {
    fetchWorkouts();
    fetchSessions();
    fetchStats();
  }, []);

  const fetchWorkouts = async () => {
    try {
      const status = activeTab === 'scheduled' ? 'pending' :
                    activeTab === 'completed' ? 'completed' : undefined;

      const params = new URLSearchParams();
      if (status) params.append('status', status);
      params.append('limit', '100'); // Show up to 100 workouts

      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/api/workouts/my-workouts?${params}`,
        {
          headers: {
            Authorization: `Bearer ${authService.getToken()}`,
          },
        }
      );

      if (!response.ok) throw new Error('Failed to fetch workouts');

      const data = await response.json();
      setWorkouts(data.workouts || []);
    } catch (error) {
      toast.error('Failed to load workouts');
    } finally {
      setLoading(false);
    }
  };

  const fetchSessions = async () => {
    try {
      const status = activeTab === 'scheduled' ? 'SCHEDULED' :
                    activeTab === 'completed' ? 'COMPLETED' : undefined;

      const params = new URLSearchParams();
      if (status) params.append('status', status);

      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/api/sessions?${params}`,
        {
          headers: {
            Authorization: `Bearer ${authService.getToken()}`,
          },
        }
      );

      if (!response.ok) throw new Error('Failed to fetch sessions');

      const data = await response.json();
      setSessions(data || []);
    } catch (error) {
      console.error('Failed to load sessions:', error);
      // Don't show error toast as sessions are optional
    }
  };

  const fetchStats = async () => {
    try {
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/api/progress/stats`,
        {
          headers: {
            Authorization: `Bearer ${authService.getToken()}`,
          },
        }
      );

      if (response.ok) {
        const data = await response.json();
        setStats(data);
      }
    } catch (error) {
      console.error('Failed to fetch stats');
    }
  };

  const startWorkout = (workoutId: string, userWorkoutId: string) => {
    router.push(`/workout-session/${workoutId}?assignment=${userWorkoutId}`);
  };

  const deleteScheduledWorkout = async (userWorkoutId: string) => {
    if (!confirm('Are you sure you want to delete this scheduled workout?')) return;

    try {
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/api/workouts/scheduled/${userWorkoutId}`,
        {
          method: 'DELETE',
          headers: {
            Authorization: `Bearer ${authService.getToken()}`,
          },
        }
      );

      if (!response.ok) throw new Error('Failed to delete workout');

      toast.success('Scheduled workout deleted successfully');
      fetchWorkouts(); // Refresh the list
    } catch (error) {
      toast.error('Failed to delete scheduled workout');
    }
  };

  const getDifficultyColor = (difficulty: string) => {
    switch (difficulty) {
      case 'BEGINNER':
        return 'bg-green-100 text-green-800';
      case 'INTERMEDIATE':
        return 'bg-yellow-100 text-yellow-800';
      case 'ADVANCED':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const today = new Date();
    const diffTime = Math.abs(today.getTime() - date.getTime());
    const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));

    if (diffDays === 0) return 'Today';
    if (diffDays === 1) return date > today ? 'Tomorrow' : 'Yesterday';
    if (diffDays < 7) return date.toLocaleDateString('en-US', { weekday: 'long' });
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  };

  const getWorkoutStatus = (workout: UserWorkout) => {
    if (workout.completedAt) return 'completed';
    const scheduledDate = new Date(workout.scheduledDate);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    scheduledDate.setHours(0, 0, 0, 0);

    if (scheduledDate < today) return 'overdue';
    if (scheduledDate.getTime() === today.getTime()) return 'today';
    return 'upcoming';
  };

  const formatSessionTime = (startTime: string, endTime: string) => {
    const start = new Date(startTime);
    const end = new Date(endTime);

    return `${start.toLocaleTimeString('en-US', {
      hour: 'numeric',
      minute: '2-digit'
    })} - ${end.toLocaleTimeString('en-US', {
      hour: 'numeric',
      minute: '2-digit'
    })}`;
  };

  const getSessionStatus = (session: TrainingSession) => {
    if (session.status === 'COMPLETED') return 'completed';
    if (session.status === 'CANCELLED' || session.status === 'NO_SHOW') return 'cancelled';

    const startTime = new Date(session.startTime);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const sessionDate = new Date(startTime);
    sessionDate.setHours(0, 0, 0, 0);

    if (sessionDate.getTime() === today.getTime()) return 'today';
    if (sessionDate < today) return 'overdue';
    return 'upcoming';
  };

  if (loading) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center min-h-[400px]">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="space-y-6">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white">My Workouts</h1>
        <p className="text-gray-600 dark:text-gray-300 mt-2">Track your fitness journey and complete assigned workouts</p>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-gray-600">Total Completed</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center justify-between">
              <span className="text-2xl font-bold">{stats.totalCompleted}</span>
              <CheckCircle className="h-5 w-5 text-green-500" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-gray-600">Current Streak</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center justify-between">
              <span className="text-2xl font-bold">{stats.currentStreak} days</span>
              <Award className="h-5 w-5 text-orange-500" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-gray-600">Total Time</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center justify-between">
              <span className="text-2xl font-bold">{Math.round(stats.totalTime / 60)}h</span>
              <Timer className="h-5 w-5 text-blue-500" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-gray-600">Completion Rate</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center justify-between">
              <span className="text-2xl font-bold">{stats.completionRate}%</span>
              <TrendingUp className="h-5 w-5 text-purple-500" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Weekly Progress */}
      <Card className="mb-8">
        <CardHeader>
          <div className="flex justify-between items-center">
            <CardTitle>Weekly Activity</CardTitle>
            <Select value={filterPeriod} onValueChange={setFilterPeriod}>
              <SelectTrigger className="w-32">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="week">This Week</SelectItem>
                <SelectItem value="month">This Month</SelectItem>
                <SelectItem value="all">All Time</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardHeader>
        <CardContent>
          <div className="flex space-x-2">
            {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((day, index) => (
              <div key={day} className="flex-1">
                <div className="text-center mb-2">
                  <span className="text-xs text-gray-500">{day}</span>
                </div>
                <div className="relative">
                  <div className="h-20 bg-gray-100 rounded"></div>
                  <div
                    className="absolute bottom-0 w-full bg-primary rounded transition-all"
                    style={{ height: `${(stats.weeklyProgress[index] / 5) * 100}%` }}
                  />
                </div>
                <div className="text-center mt-1">
                  <span className="text-xs font-medium">{stats.weeklyProgress[index]}</span>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Workouts Tabs */}
      <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as any)}>
        <TabsList className="mb-4">
          <TabsTrigger value="scheduled">Scheduled</TabsTrigger>
          <TabsTrigger value="completed">Completed</TabsTrigger>
          <TabsTrigger value="all">All Workouts</TabsTrigger>
        </TabsList>

        <TabsContent value={activeTab} className="space-y-4">
          {workouts.length === 0 && sessions.length === 0 ? (
            <Card>
              <CardContent className="text-center py-8">
                <Dumbbell className="mx-auto h-12 w-12 text-gray-400 mb-4" />
                <p className="text-gray-500 mb-4">
                  {activeTab === 'scheduled'
                    ? 'No scheduled workouts.'
                    : activeTab === 'completed'
                    ? 'No completed workouts yet. Start your fitness journey!'
                    : 'No workouts assigned yet.'}
                </p>
                {activeTab === 'scheduled' && (
                  <Button onClick={() => router.push('/workouts')}>
                    Browse Workout Library
                  </Button>
                )}
              </CardContent>
            </Card>
          ) : (
            <>
              {/* Personal Training Sessions */}
              {sessions.map((session) => {
                const status = getSessionStatus(session);
                return (
                  <Card key={session.id} className={`${
                    status === 'overdue' ? 'border-red-200 bg-red-50 dark:border-red-800 dark:bg-red-950/30' :
                    status === 'today' ? 'border-blue-200 bg-blue-50 dark:border-blue-800 dark:bg-blue-950/30' :
                    status === 'completed' ? 'opacity-75' :
                    status === 'cancelled' ? 'opacity-60' : ''
                  }`}>
                    <CardHeader>
                      <div className="flex justify-between items-start">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-2">
                            <Badge className="bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200">
                              <Users className="mr-1 h-3 w-3" />
                              1:1 with Trainer
                            </Badge>
                            {status === 'overdue' && session.status === 'SCHEDULED' && (
                              <Badge variant="destructive">Overdue</Badge>
                            )}
                            {status === 'today' && (
                              <Badge className="bg-blue-500">Today</Badge>
                            )}
                            {session.status === 'COMPLETED' && (
                              <Badge className="bg-green-500">
                                <CheckCircle className="mr-1 h-3 w-3" />
                                Completed
                              </Badge>
                            )}
                            {session.status === 'CANCELLED' && (
                              <Badge variant="destructive">Cancelled</Badge>
                            )}
                            {session.status === 'NO_SHOW' && (
                              <Badge variant="destructive">No Show</Badge>
                            )}
                          </div>
                          <CardTitle className="text-xl">
                            Personal Training Session
                          </CardTitle>
                          <CardDescription className="mt-2">
                            with {session.trainer.firstName} {session.trainer.lastName}
                          </CardDescription>
                        </div>
                        <div className="text-right">
                          <p className="text-sm font-medium text-gray-600">
                            {formatDate(session.startTime)}
                          </p>
                          <p className="text-xs text-gray-500 mt-1">
                            {formatSessionTime(session.startTime, session.endTime)}
                          </p>
                        </div>
                      </div>
                    </CardHeader>
                    <CardContent>
                      <div className="flex items-center justify-between mb-4">
                        <div className="flex items-center space-x-4 text-sm text-gray-600">
                          <div className="flex items-center">
                            <Clock className="mr-1 h-4 w-4" />
                            {Math.round((new Date(session.endTime).getTime() - new Date(session.startTime).getTime()) / (1000 * 60))} min
                          </div>
                          {session.location && (
                            <div className="flex items-center">
                              <MapPin className="mr-1 h-4 w-4" />
                              {session.location}
                            </div>
                          )}
                        </div>
                      </div>

                      {session.notes && (
                        <div className="mb-4 p-3 bg-yellow-50 border border-yellow-200 rounded dark:bg-yellow-900/20 dark:border-yellow-800">
                          <p className="text-sm text-gray-700 dark:text-gray-300">
                            <span className="font-medium">Trainer notes:</span> {session.notes}
                          </p>
                        </div>
                      )}

                      {session.feedback && (
                        <div className="mb-4 p-3 bg-green-50 border border-green-200 rounded dark:bg-green-900/20 dark:border-green-800">
                          <p className="text-sm text-gray-700 dark:text-gray-300">
                            <span className="font-medium">Your feedback:</span> {session.feedback}
                          </p>
                        </div>
                      )}

                      <div className="flex space-x-2">
                        {session.status === 'SCHEDULED' && (
                          <Button variant="outline" className="flex-1" disabled>
                            View Details
                          </Button>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                );
              })}

              {/* Workout Cards */}
              {workouts.map((userWorkout) => {
              const status = getWorkoutStatus(userWorkout);
              return (
                <Card key={userWorkout.id} className={`${
                  status === 'overdue' ? 'border-red-200 bg-red-50 dark:border-red-800 dark:bg-red-950/30' :
                  status === 'today' ? 'border-blue-200 bg-blue-50 dark:border-blue-800 dark:bg-blue-950/30' :
                  status === 'completed' ? 'opacity-75' : ''
                }`}>
                  <CardHeader>
                    <div className="flex justify-between items-start">
                      <div>
                        <div className="flex items-center gap-2 mb-2">
                          <Badge
                            variant="secondary"
                            style={{
                              backgroundColor: `${userWorkout.category?.color || '#6B7280'}20`,
                              color: userWorkout.category?.color || '#6B7280',
                            }}
                          >
                            {userWorkout.category?.name || 'Uncategorized'}
                          </Badge>
                          <Badge className={getDifficultyColor(userWorkout.difficulty)}>
                            {userWorkout.difficulty}
                          </Badge>
                          {status === 'overdue' && (
                            <Badge variant="destructive">Overdue</Badge>
                          )}
                          {status === 'today' && (
                            <Badge className="bg-blue-500">Today</Badge>
                          )}
                          {status === 'completed' && (
                            <Badge className="bg-green-500">
                              <CheckCircle className="mr-1 h-3 w-3" />
                              Completed
                            </Badge>
                          )}
                        </div>
                        <CardTitle className="text-xl">{userWorkout.name}</CardTitle>
                        {userWorkout.description && (
                          <CardDescription className="mt-2">
                            {userWorkout.description}
                          </CardDescription>
                        )}
                      </div>
                      <div className="text-right">
                        <p className="text-sm font-medium text-gray-600">
                          {formatDate(userWorkout.scheduledDate)}
                        </p>
                        {userWorkout.completedAt && (
                          <p className="text-xs text-gray-500 mt-1">
                            Completed {formatDate(userWorkout.completedAt)}
                          </p>
                        )}
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="flex items-center justify-between mb-4">
                      <div className="flex items-center space-x-4 text-sm text-gray-600">
                        <div className="flex items-center">
                          <Clock className="mr-1 h-4 w-4" />
                          {userWorkout.actualDuration || userWorkout.duration} min
                        </div>
                        <div className="flex items-center">
                          <Target className="mr-1 h-4 w-4" />
                          {userWorkout._count.exercises} exercises
                        </div>
                      </div>
                    </div>

                    {userWorkout.notes && (
                      <div className="mb-4 p-3 bg-yellow-50 border border-yellow-200 rounded">
                        <p className="text-sm text-gray-700">
                          <span className="font-medium">Trainer notes:</span> {userWorkout.notes}
                        </p>
                      </div>
                    )}

                    {userWorkout.completionNotes && (
                      <div className="mb-4 p-3 bg-green-50 border border-green-200 rounded">
                        <p className="text-sm text-gray-700">
                          <span className="font-medium">Your notes:</span> {userWorkout.completionNotes}
                        </p>
                      </div>
                    )}

                    <div className="flex space-x-2">
                      {!userWorkout.completedAt ? (
                        <>
                          <Button
                            onClick={() => startWorkout(userWorkout.id, userWorkout.userWorkoutId)}
                            className="flex-1"
                          >
                            <PlayCircle className="mr-2 h-4 w-4" />
                            Start Workout
                          </Button>
                          <Button
                            variant="outline"
                            onClick={() => router.push(`/workouts/${userWorkout.id}`)}
                          >
                            View Details
                            <ChevronRight className="ml-2 h-4 w-4" />
                          </Button>
                          <Button
                            variant="outline"
                            size="icon"
                            onClick={() => deleteScheduledWorkout(userWorkout.userWorkoutId)}
                            className="text-red-500 hover:text-red-700 hover:bg-red-50"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </>
                      ) : (
                        <>
                          <Button
                            variant="outline"
                            onClick={() => router.push(`/workouts/${userWorkout.id}`)}
                            className="flex-1"
                          >
                            View Workout
                          </Button>
                          <Button
                            variant="outline"
                            onClick={() => startWorkout(userWorkout.id, userWorkout.userWorkoutId)}
                          >
                            <RefreshCw className="mr-2 h-4 w-4" />
                            Do Again
                          </Button>
                          <Button
                            variant="outline"
                            size="icon"
                            onClick={() => deleteScheduledWorkout(userWorkout.userWorkoutId)}
                            className="text-red-500 hover:text-red-700 hover:bg-red-50"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </>
                      )}
                    </div>
                  </CardContent>
                </Card>
              );
            })}
            </>
          )}
        </TabsContent>
      </Tabs>
      </div>
    </DashboardLayout>
  );
}