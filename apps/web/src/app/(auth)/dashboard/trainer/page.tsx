'use client';

import { useEffect, useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { DashboardLayout } from '@/components/layout/dashboard-layout';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import {
  Activity,
  Calendar,
  Users,
  Clock,
  Target,
  ArrowRight,
  Plus
} from 'lucide-react';
import Link from 'next/link';
import { useAuth } from '@/contexts/auth-context';
import { authService } from '@/lib/auth-service';
import { toast } from 'sonner';

interface DashboardData {
  stats: {
    totalClients: number;
    activeWorkouts: number;
    upcomingClasses: number;
    completionRate: number;
  };
  recentActivities: Array<{
    id: string;
    type: 'workout_completed' | 'class_booked' | 'client_added';
    client: string;
    description: string;
    timestamp: string;
  }>;
  topClients: Array<{
    name: string;
    workouts: number;
    progress: number;
  }>;
  upcomingClassesFormatted: Array<{
    name: string;
    time: string;
    participants: number;
  }>;
}

export default function TrainerDashboard() {
  const { user } = useAuth();
  const [dashboardData, setDashboardData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      const response = await authService.authenticatedFetch(
        `${process.env.NEXT_PUBLIC_API_URL}/api/dashboard/trainer`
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

  const { stats, recentActivities, topClients, upcomingClassesFormatted } = dashboardData;

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-gray-900 dark:text-white">
              Welcome back, {user?.firstName}!
            </h1>
            <p className="text-gray-600 dark:text-gray-300">
              Here's an overview of your training business
            </p>
          </div>
          <div className="flex gap-2">
            <Link href="/workouts/new">
              <Button>
                <Plus className="mr-2 h-4 w-4" />
                Create Workout
              </Button>
            </Link>
          </div>
        </div>

        {/* Stats Grid */}
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
          <Card className="border-gray-200 dark:border-gray-600 bg-white dark:bg-slate-700 hover:shadow-xl hover:shadow-blue-500/20 transition-all">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-gray-900 dark:text-gray-100">Total Clients</CardTitle>
              <div className="p-2 bg-blue-50 dark:bg-blue-900/30 rounded-lg">
                <Users className="h-4 w-4 text-blue-600 dark:text-blue-400" />
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-gray-900 dark:text-white">{stats.totalClients}</div>
              <p className="text-xs text-gray-600 dark:text-gray-400 mt-1">Active training clients</p>
            </CardContent>
          </Card>

          <Card className="border-gray-200 dark:border-gray-600 bg-white dark:bg-slate-700 hover:shadow-xl hover:shadow-purple-500/20 transition-all">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-gray-900 dark:text-gray-100">Active Workouts</CardTitle>
              <div className="p-2 bg-purple-50 dark:bg-purple-900/30 rounded-lg">
                <Activity className="h-4 w-4 text-purple-600 dark:text-purple-400" />
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-gray-900 dark:text-white">{stats.activeWorkouts}</div>
              <p className="text-xs text-gray-600 dark:text-gray-400 mt-1">Workouts created</p>
            </CardContent>
          </Card>

          <Card className="border-gray-200 dark:border-gray-600 bg-white dark:bg-slate-700 hover:shadow-xl hover:shadow-green-500/20 transition-all">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-gray-900 dark:text-gray-100">Upcoming Classes</CardTitle>
              <div className="p-2 bg-green-50 dark:bg-green-900/30 rounded-lg">
                <Calendar className="h-4 w-4 text-green-600 dark:text-green-400" />
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-gray-900 dark:text-white">{stats.upcomingClasses}</div>
              <p className="text-xs text-gray-600 dark:text-gray-400 mt-1">Next 7 days</p>
            </CardContent>
          </Card>

          <Card className="border-gray-200 dark:border-gray-600 bg-white dark:bg-slate-700 hover:shadow-xl hover:shadow-amber-500/20 transition-all">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-gray-900 dark:text-gray-100">Completion Rate</CardTitle>
              <div className="p-2 bg-amber-50 dark:bg-amber-900/30 rounded-lg">
                <Target className="h-4 w-4 text-amber-600 dark:text-amber-400" />
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-gray-900 dark:text-white">{stats.completionRate}%</div>
              <Progress value={stats.completionRate} className="mt-2" />
            </CardContent>
          </Card>
        </div>

        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-7">
          {/* Recent Activity */}
          <Card className="col-span-4 border-gray-200 dark:border-gray-600 bg-white dark:bg-slate-700">
            <CardHeader>
              <CardTitle className="text-gray-900 dark:text-white">Recent Activity</CardTitle>
              <CardDescription className="text-gray-600 dark:text-gray-400">Latest updates from your clients</CardDescription>
            </CardHeader>
            <CardContent>
              {recentActivities.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  <p>No recent activity</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {recentActivities.map((activity) => (
                    <div key={activity.id} className="flex items-center space-x-4">
                      <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10">
                        {activity.type === 'workout_completed' && (
                          <Activity className="h-5 w-5 text-primary" />
                        )}
                        {activity.type === 'class_booked' && (
                          <Calendar className="h-5 w-5 text-primary" />
                        )}
                        {activity.type === 'client_added' && (
                          <Users className="h-5 w-5 text-primary" />
                        )}
                      </div>
                      <div className="flex-1">
                        <p className="text-sm text-gray-900 dark:text-white">
                          <span className="font-medium">{activity.client}</span>{' '}
                          {activity.description}
                        </p>
                        <p className="text-xs text-gray-500 dark:text-gray-400">{activity.timestamp}</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Top Performing Clients */}
          <Card className="col-span-3 border-gray-200 dark:border-gray-600 bg-white dark:bg-slate-700">
            <CardHeader>
              <CardTitle className="text-gray-900 dark:text-white">Top Performing Clients</CardTitle>
              <CardDescription className="text-gray-600 dark:text-gray-400">Based on workout completion</CardDescription>
            </CardHeader>
            <CardContent>
              {topClients.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  <p className="text-sm">No client data yet</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {topClients.map((client, index) => (
                    <div key={client.name} className="flex items-center space-x-4">
                      <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/10">
                        <span className="text-sm font-bold">{index + 1}</span>
                      </div>
                      <div className="flex-1">
                        <p className="text-sm font-medium text-gray-900 dark:text-white">{client.name}</p>
                        <div className="flex items-center gap-2">
                          <Progress value={client.progress} className="h-2 flex-1" />
                          <span className="text-xs text-gray-500 dark:text-gray-400">
                            {client.workouts} workouts
                          </span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Today's Schedule */}
        <Card className="border-gray-200 dark:border-gray-600 bg-white dark:bg-slate-700">
          <CardHeader>
            <CardTitle className="text-gray-900 dark:text-white">Today's Schedule</CardTitle>
            <CardDescription className="text-gray-600 dark:text-gray-400">Your upcoming classes and sessions</CardDescription>
          </CardHeader>
          <CardContent>
            {upcomingClassesFormatted.length === 0 ? (
              <div className="text-center py-8 text-gray-600 dark:text-gray-300">
                <Calendar className="h-12 w-12 mx-auto mb-4 opacity-50" />
                <p>No classes scheduled for today</p>
                <Link href="/classes">
                  <Button className="mt-4" variant="outline">View All Classes</Button>
                </Link>
              </div>
            ) : (
              <div className="space-y-3">
                {upcomingClassesFormatted.map((class_, index) => (
                  <div
                    key={index}
                    className="flex items-center justify-between rounded-lg border p-3"
                  >
                    <div className="flex items-center gap-3">
                      <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
                        <Clock className="h-5 w-5 text-primary" />
                      </div>
                      <div>
                        <p className="font-medium text-gray-900 dark:text-white">{class_.name}</p>
                        <p className="text-sm text-gray-500 dark:text-gray-400">{class_.time}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm text-gray-500 dark:text-gray-400">
                        {class_.participants} participants
                      </span>
                      <Link href="/classes">
                        <Button size="sm">View</Button>
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            )}
            <Link href="/calendar">
              <Button className="mt-4 w-full" variant="outline">
                View Full Schedule
              </Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}
