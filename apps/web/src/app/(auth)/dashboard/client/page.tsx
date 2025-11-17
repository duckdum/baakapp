'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { DashboardLayout } from '@/components/layout/dashboard-layout';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import {
  Activity,
  Calendar,
  TrendingUp,
  Target,
  Clock,
  Flame,
  Award,
  ArrowRight,
  PlayCircle,
  ChevronRight
} from 'lucide-react';
import Link from 'next/link';
import { useAuth } from '@/contexts/auth-context';
import { authService } from '@/lib/auth-service';
import { toast } from 'sonner';
import { format } from 'date-fns';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

interface DashboardData {
  stats: {
    weeklyGoal: number;
    workoutsCompleted: number;
    currentStreak: number;
    totalMinutes: number;
  };
  upcomingWorkouts: Array<{
    id: string;
    name: string;
    duration: number;
    difficulty: 'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED';
    category: string;
    scheduled: Date;
    completed: boolean;
  }>;
  recentProgress: Array<{
    label: string;
    value: number;
    unit: string;
    change: number;
  }>;
  upcomingClasses: Array<{
    id: string;
    name: string;
    instructor: string;
    time: Date;
    spotsLeft: number;
  }>;
}

export default function ClientDashboard() {
  const { user } = useAuth();
  const [dashboardData, setDashboardData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [measurementsDialogOpen, setMeasurementsDialogOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Form state - Weight
  const [weight, setWeight] = useState('');
  const [weightUnit, setWeightUnit] = useState<'kg' | 'lbs'>('lbs');

  // Form state - Body Measurements (optional)
  const [chest, setChest] = useState('');
  const [waist, setWaist] = useState('');
  const [hips, setHips] = useState('');
  const [measurementUnit, setMeasurementUnit] = useState<'cm' | 'in'>('cm');

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      const response = await authService.authenticatedFetch(
        `${process.env.NEXT_PUBLIC_API_URL}/api/dashboard/client`
      );

      if (response.ok) {
        const data = await response.json();
        setDashboardData(data);
      } else {
        toast.error('Failed to load dashboard data');
      }
    } catch (error) {
      console.error('Error fetching dashboard:', error);
      toast.error('Failed to load dashboard data');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmitMeasurements = async () => {
    // Validate that at least weight or one body measurement is provided
    if (!weight && !chest && !waist && !hips) {
      toast.error('Please enter at least weight or one body measurement');
      return;
    }

    if (weight && isNaN(parseFloat(weight))) {
      toast.error('Please enter a valid weight');
      return;
    }

    setSubmitting(true);
    try {
      let weightSaved = false;
      let measurementsSaved = false;

      // Save weight if provided
      if (weight) {
        const weightResponse = await authService.authenticatedFetch(
          `${process.env.NEXT_PUBLIC_API_URL}/api/progress/weight`,
          {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              weight: parseFloat(weight),
              unit: weightUnit,
            }),
          }
        );

        if (weightResponse.ok) {
          weightSaved = true;
        } else {
          const errorData = await weightResponse.json();
          toast.error(errorData.error || 'Failed to record weight');
          setSubmitting(false);
          return;
        }
      }

      // Save body measurements if any are provided
      if (chest || waist || hips) {
        const measurementsResponse = await authService.authenticatedFetch(
          `${process.env.NEXT_PUBLIC_API_URL}/api/progress/measurements`,
          {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              chest: chest ? parseFloat(chest) : undefined,
              waist: waist ? parseFloat(waist) : undefined,
              hips: hips ? parseFloat(hips) : undefined,
              unit: measurementUnit,
            }),
          }
        );

        if (measurementsResponse.ok) {
          measurementsSaved = true;
        } else {
          const errorData = await measurementsResponse.json();
          toast.error(errorData.error || 'Failed to record body measurements');
          setSubmitting(false);
          return;
        }
      }

      // Success!
      if (weightSaved || measurementsSaved) {
        toast.success('Measurements recorded successfully!');
        setMeasurementsDialogOpen(false);
        // Reset form
        setWeight('');
        setWeightUnit('lbs');
        setChest('');
        setWaist('');
        setHips('');
        setMeasurementUnit('cm');
        // Refresh dashboard data
        await fetchDashboardData();
      }
    } catch (error) {
      console.error('Error recording measurements:', error);
      toast.error('Failed to record measurements');
    } finally {
      setSubmitting(false);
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

  const getIcon = (label: string) => {
    switch (label) {
      case 'Weight':
        return TrendingUp;
      case 'Waist':
      case 'Chest':
      case 'Hips':
        return Target;
      default:
        return Activity;
    }
  };

  const formatScheduledTime = (date: Date) => {
    const scheduledDate = new Date(date);
    const today = new Date();
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    if (scheduledDate.toDateString() === today.toDateString()) {
      return `Today, ${format(scheduledDate, 'h:mm a')}`;
    } else if (scheduledDate.toDateString() === tomorrow.toDateString()) {
      return `Tomorrow, ${format(scheduledDate, 'h:mm a')}`;
    } else {
      return format(scheduledDate, 'EEEE, h:mm a');
    }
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

  if (!dashboardData) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center min-h-[400px]">
          <p className="text-muted-foreground">Failed to load dashboard data</p>
        </div>
      </DashboardLayout>
    );
  }

  const { stats, upcomingWorkouts, recentProgress, upcomingClasses } = dashboardData;
  const weeklyProgress = (stats.workoutsCompleted / stats.weeklyGoal) * 100;

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-3xl font-bold tracking-tight">
            Welcome back, {user?.firstName}!
          </h1>
          <p className="text-muted-foreground">
            You're doing great! Keep up the momentum.
          </p>
        </div>

        {/* Quick Stats */}
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Weekly Progress</CardTitle>
              <Target className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {stats.workoutsCompleted}/{stats.weeklyGoal}
              </div>
              <Progress value={weeklyProgress} className="mt-2" />
              <p className="mt-2 text-xs text-muted-foreground">
                {stats.weeklyGoal - stats.workoutsCompleted} workouts remaining
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Current Streak</CardTitle>
              <Flame className="h-4 w-4 text-orange-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.currentStreak} days</div>
              <p className="text-xs text-muted-foreground">Keep it going!</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">This Week</CardTitle>
              <Clock className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.totalMinutes} min</div>
              <p className="text-xs text-muted-foreground">
                {Math.round(stats.totalMinutes * 8)} calories burned
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Achievement</CardTitle>
              <Award className="h-4 w-4 text-yellow-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">Level {Math.floor(stats.workoutsCompleted / 10) + 1}</div>
              <p className="text-xs text-muted-foreground">
                {10 - (stats.workoutsCompleted % 10)} workouts to next level
              </p>
            </CardContent>
          </Card>
        </div>

        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-7">
          {/* Upcoming Workouts */}
          <Card className="col-span-4">
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle>Upcoming Workouts</CardTitle>
                  <CardDescription>Your scheduled training sessions</CardDescription>
                </div>
                <Link href="/my-workouts">
                  <Button variant="ghost" size="sm">
                    View all
                    <ArrowRight className="ml-2 h-4 w-4" />
                  </Button>
                </Link>
              </div>
            </CardHeader>
            <CardContent>
              {upcomingWorkouts.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  <p>No upcoming workouts scheduled</p>
                  <Link href="/workouts">
                    <Button className="mt-4" variant="outline">Browse Workouts</Button>
                  </Link>
                </div>
              ) : (
                <div className="space-y-3">
                  {upcomingWorkouts.map((workout) => (
                    <div
                      key={workout.id}
                      className="flex items-center justify-between rounded-lg border p-3 hover:bg-accent/50 transition-colors"
                    >
                      <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
                          <Activity className="h-5 w-5 text-primary" />
                        </div>
                        <div>
                          <p className="font-medium">{workout.name}</p>
                          <div className="flex items-center gap-2 mt-1">
                            <span className="text-xs text-muted-foreground">
                              {workout.duration} min
                            </span>
                            <Badge className={getDifficultyColor(workout.difficulty)} variant="secondary">
                              {workout.difficulty}
                            </Badge>
                            <span className="text-xs text-muted-foreground">
                              {formatScheduledTime(workout.scheduled)}
                            </span>
                          </div>
                        </div>
                      </div>
                      <Link href={`/workout-session/${workout.id}`}>
                        <Button size="sm" variant="ghost">
                          <PlayCircle className="h-4 w-4" />
                        </Button>
                      </Link>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Recent Progress */}
          <Card className="col-span-3">
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle>Progress Tracking</CardTitle>
                  <CardDescription>Your latest measurements</CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              {recentProgress.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  <p className="text-sm">No progress data yet</p>
                  <Button
                    className="mt-4"
                    variant="outline"
                    size="sm"
                    onClick={() => setMeasurementsDialogOpen(true)}
                  >
                    Add Measurements
                  </Button>
                </div>
              ) : (
                <>
                  <div className="space-y-4">
                    {recentProgress.map((metric) => {
                      const Icon = getIcon(metric.label);
                      return (
                        <div key={metric.label} className="flex items-center justify-between">
                          <div className="flex items-center gap-3">
                            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/10">
                              <Icon className="h-4 w-4 text-primary" />
                            </div>
                            <div>
                              <p className="text-sm font-medium">{metric.label}</p>
                              <p className="text-xs text-muted-foreground">
                                {metric.value} {metric.unit}
                              </p>
                            </div>
                          </div>
                          <div
                            className={`text-xs font-medium ${
                              metric.change > 0 ? 'text-green-600' : metric.change < 0 ? 'text-red-600' : 'text-muted-foreground'
                            }`}
                          >
                            {metric.change !== 0 && (metric.change > 0 ? '+' : '')}
                            {metric.change !== 0 ? `${metric.change} ${metric.unit}` : 'No change'}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                  <Button
                    className="mt-4 w-full"
                    variant="outline"
                    size="sm"
                    onClick={() => setMeasurementsDialogOpen(true)}
                  >
                    Update Measurements
                  </Button>
                </>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Upcoming Classes */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle>Your Booked Classes</CardTitle>
                <CardDescription>Upcoming group training sessions</CardDescription>
              </div>
              <Link href="/classes">
                <Button variant="outline">
                  Browse All Classes
                </Button>
              </Link>
            </div>
          </CardHeader>
          <CardContent>
            {upcomingClasses.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                <Calendar className="h-12 w-12 mx-auto mb-4 opacity-50" />
                <p>No upcoming classes booked</p>
                <Link href="/classes">
                  <Button className="mt-4" variant="outline">Explore Classes</Button>
                </Link>
              </div>
            ) : (
              <div className="grid gap-3 md:grid-cols-2">
                {upcomingClasses.map((class_) => (
                  <div key={class_.id} className="flex items-center justify-between rounded-lg border p-4">
                    <div className="flex items-center gap-3">
                      <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
                        <Calendar className="h-5 w-5 text-primary" />
                      </div>
                      <div>
                        <p className="font-medium">{class_.name}</p>
                        <p className="text-sm text-muted-foreground">
                          with {class_.instructor}
                        </p>
                        <p className="text-xs text-muted-foreground mt-1">
                          {format(new Date(class_.time), 'EEE, MMM d, h:mm a')}
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <Badge variant="secondary">{class_.spotsLeft} spots</Badge>
                      <Link href={`/classes/${class_.id}`}>
                        <Button size="sm" className="mt-2">
                          View
                        </Button>
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Motivational Section */}
        {stats.currentStreak > 0 && (
          <Card className="bg-gradient-to-r from-primary/10 to-primary/5 border-primary/20">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Award className="h-5 w-5 text-yellow-500" />
                Keep Going!
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-muted-foreground">
                You're on a {stats.currentStreak} day streak! Complete today's workout to keep your momentum going.
                You've already burned {Math.round(stats.totalMinutes * 8)} calories this week!
              </p>
              <Link href="/my-workouts">
                <Button className="mt-4">
                  View My Workouts
                  <PlayCircle className="ml-2 h-4 w-4" />
                </Button>
              </Link>
            </CardContent>
          </Card>
        )}

        {/* Measurements Dialog */}
        <Dialog open={measurementsDialogOpen} onOpenChange={setMeasurementsDialogOpen}>
          <DialogContent className="sm:max-w-[500px] max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Record Measurements</DialogTitle>
              <DialogDescription>
                Track your progress by recording your weight and body measurements. All fields are optional.
              </DialogDescription>
            </DialogHeader>
            <div className="grid gap-4 py-4">
              {/* Weight Section */}
              <div className="grid gap-2">
                <Label htmlFor="weight" className="text-sm font-semibold">Weight</Label>
                <div className="flex gap-2">
                  <Input
                    id="weight"
                    type="number"
                    step="0.1"
                    placeholder="Enter weight"
                    value={weight}
                    onChange={(e) => setWeight(e.target.value)}
                    className="flex-1"
                  />
                  <Select value={weightUnit} onValueChange={(value: 'kg' | 'lbs') => setWeightUnit(value)}>
                    <SelectTrigger className="w-[100px]">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="lbs">LBS</SelectItem>
                      <SelectItem value="kg">KG</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {/* Body Measurements Section */}
              <div className="border-t pt-4">
                <div className="flex items-center justify-between mb-3">
                  <Label className="text-sm font-semibold">Body Measurements (Optional)</Label>
                  <Select value={measurementUnit} onValueChange={(value: 'cm' | 'in') => setMeasurementUnit(value)}>
                    <SelectTrigger className="w-[100px]">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="cm">CM</SelectItem>
                      <SelectItem value="in">IN</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="grid gap-3">
                  <div className="grid gap-2">
                    <Label htmlFor="chest" className="text-sm">Chest</Label>
                    <Input
                      id="chest"
                      type="number"
                      step="0.1"
                      placeholder="Chest circumference"
                      value={chest}
                      onChange={(e) => setChest(e.target.value)}
                    />
                  </div>

                  <div className="grid gap-2">
                    <Label htmlFor="waist" className="text-sm">Waist</Label>
                    <Input
                      id="waist"
                      type="number"
                      step="0.1"
                      placeholder="Waist circumference"
                      value={waist}
                      onChange={(e) => setWaist(e.target.value)}
                    />
                  </div>

                  <div className="grid gap-2">
                    <Label htmlFor="hips" className="text-sm">Hips</Label>
                    <Input
                      id="hips"
                      type="number"
                      step="0.1"
                      placeholder="Hip circumference"
                      value={hips}
                      onChange={(e) => setHips(e.target.value)}
                    />
                  </div>
                </div>
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <Button
                variant="outline"
                onClick={() => setMeasurementsDialogOpen(false)}
                disabled={submitting}
              >
                Cancel
              </Button>
              <Button onClick={handleSubmitMeasurements} disabled={submitting}>
                {submitting ? 'Saving...' : 'Save Measurements'}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </DashboardLayout>
  );
}
