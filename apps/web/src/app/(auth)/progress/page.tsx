'use client';

import { useState, useEffect } from 'react';
import { DashboardLayout } from '@/components/layout/dashboard-layout';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import {
  TrendingUp, TrendingDown, Target, Activity, Calendar,
  Award, Plus, Weight, Ruler, Timer, Flame, ChevronLeft, ChevronRight,
  Dumbbell, Users, UserCheck
} from 'lucide-react';
import { authService } from '@/lib/auth-service';
import { toast } from 'sonner';
import { LineChart, Line, AreaChart, Area, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';

interface WeightEntry {
  id: string;
  weight: number;
  unit: string;
  date: string;
}

interface Measurement {
  id: string;
  chest?: number;
  waist?: number;
  hips?: number;
  leftArm?: number;
  rightArm?: number;
  leftThigh?: number;
  rightThigh?: number;
  unit: string;
  date: string;
}

interface WorkoutStats {
  totalCompleted: number;
  currentStreak: number;
  longestStreak: number;
  totalTime: number;
  completionRate: number;
  weeklyProgress: number[];
  monthlyProgress: { month: string; count: number }[];
}

interface ActivityType {
  type: 'WORKOUT' | 'CLASS' | 'SESSION';
  count: number;
}

interface DailyActivity {
  date: string;
  activities: ActivityType[];
  totalCount: number;
}

export default function ProgressPage() {
  const [activeTab, setActiveTab] = useState('overview');
  const [weightEntries, setWeightEntries] = useState<WeightEntry[]>([]);
  const [measurements, setMeasurements] = useState<Measurement[]>([]);
  const [dailyActivity, setDailyActivity] = useState<DailyActivity[]>([]);
  const [stats, setStats] = useState<WorkoutStats>({
    totalCompleted: 0,
    currentStreak: 0,
    longestStreak: 0,
    totalTime: 0,
    completionRate: 0,
    weeklyProgress: [0, 0, 0, 0, 0, 0, 0],
    monthlyProgress: [],
  });
  const [loading, setLoading] = useState(true);
  const [weightDialogOpen, setWeightDialogOpen] = useState(false);
  const [measurementDialogOpen, setMeasurementDialogOpen] = useState(false);
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [newWeight, setNewWeight] = useState({ weight: '', date: new Date().toISOString().split('T')[0] });
  const [newMeasurement, setNewMeasurement] = useState({
    chest: '',
    waist: '',
    hips: '',
    leftArm: '',
    rightArm: '',
    leftThigh: '',
    rightThigh: '',
    date: new Date().toISOString().split('T')[0],
  });

  useEffect(() => {
    fetchAllData();
  }, []);

  const fetchAllData = async () => {
    setLoading(true);
    await Promise.all([
      fetchWeightEntries(),
      fetchMeasurements(),
      fetchStats(),
      fetchDailyActivity(),
    ]);
    setLoading(false);
  };

  const fetchWeightEntries = async () => {
    try {
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/api/progress/weight`,
        {
          headers: {
            Authorization: `Bearer ${authService.getToken()}`,
          },
        }
      );

      if (response.ok) {
        const data = await response.json();
        setWeightEntries(data);
      }
    } catch (error) {
      console.error('Failed to fetch weight entries');
    }
  };

  const fetchMeasurements = async () => {
    try {
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/api/progress/measurements`,
        {
          headers: {
            Authorization: `Bearer ${authService.getToken()}`,
          },
        }
      );

      if (response.ok) {
        const data = await response.json();
        setMeasurements(data);
      }
    } catch (error) {
      console.error('Failed to fetch measurements');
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

  const fetchDailyActivity = async () => {
    try {
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/api/progress/activity?days=365`,
        {
          headers: {
            Authorization: `Bearer ${authService.getToken()}`,
          },
        }
      );

      if (response.ok) {
        const data = await response.json();
        setDailyActivity(data);
      }
    } catch (error) {
      console.error('Failed to fetch daily activity');
    }
  };

  const handleAddWeight = async () => {
    if (!newWeight.weight) {
      toast.error('Please enter a weight');
      return;
    }

    try {
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/api/progress/weight`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${authService.getToken()}`,
          },
          body: JSON.stringify({
            weight: parseFloat(newWeight.weight),
            date: newWeight.date,
            unit: 'kg',
          }),
        }
      );

      if (!response.ok) throw new Error('Failed to add weight entry');

      toast.success('Weight entry added successfully');
      setWeightDialogOpen(false);
      setNewWeight({ weight: '', date: new Date().toISOString().split('T')[0] });
      fetchWeightEntries();
    } catch (error) {
      toast.error('Failed to add weight entry');
    }
  };

  const handleAddMeasurement = async () => {
    try {
      const measurementData = {
        chest: newMeasurement.chest ? parseFloat(newMeasurement.chest) : undefined,
        waist: newMeasurement.waist ? parseFloat(newMeasurement.waist) : undefined,
        hips: newMeasurement.hips ? parseFloat(newMeasurement.hips) : undefined,
        leftArm: newMeasurement.leftArm ? parseFloat(newMeasurement.leftArm) : undefined,
        rightArm: newMeasurement.rightArm ? parseFloat(newMeasurement.rightArm) : undefined,
        leftThigh: newMeasurement.leftThigh ? parseFloat(newMeasurement.leftThigh) : undefined,
        rightThigh: newMeasurement.rightThigh ? parseFloat(newMeasurement.rightThigh) : undefined,
        date: newMeasurement.date,
        unit: 'cm',
      };

      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/api/progress/measurements`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${authService.getToken()}`,
          },
          body: JSON.stringify(measurementData),
        }
      );

      if (!response.ok) throw new Error('Failed to add measurement');

      toast.success('Measurement added successfully');
      setMeasurementDialogOpen(false);
      setNewMeasurement({
        chest: '',
        waist: '',
        hips: '',
        leftArm: '',
        rightArm: '',
        leftThigh: '',
        rightThigh: '',
        date: new Date().toISOString().split('T')[0],
      });
      fetchMeasurements();
    } catch (error) {
      toast.error('Failed to add measurement');
    }
  };

  const getWeightChange = () => {
    if (weightEntries.length < 2) return null;
    const latest = weightEntries[0].weight;
    const previous = weightEntries[1].weight;
    const change = latest - previous;
    return {
      value: Math.abs(change).toFixed(1),
      isPositive: change > 0,
      percentage: ((Math.abs(change) / previous) * 100).toFixed(1),
    };
  };

  const weightChange = getWeightChange();

  // Calendar heatmap helper functions
  const getActivityColor = (count: number) => {
    if (count === 0) return 'bg-gray-100 dark:bg-gray-800';
    if (count === 1) return 'bg-blue-200 dark:bg-blue-900';
    if (count === 2) return 'bg-blue-400 dark:bg-blue-700';
    if (count >= 3) return 'bg-blue-600 dark:bg-blue-500';
    return 'bg-gray-100 dark:bg-gray-800';
  };

  const getMonthLabel = (dateStr: string, index: number) => {
    const date = new Date(dateStr);
    const dayOfMonth = date.getDate();

    // Show month label on first occurrence or start of month
    if (dayOfMonth === 1 || index === 0) {
      return date.toLocaleDateString('en-US', { month: 'short' });
    }
    return '';
  };

  // Get calendar days for the current month
  const getMonthCalendarDays = () => {
    const year = currentMonth.getFullYear();
    const month = currentMonth.getMonth();

    // First day of the month
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);

    // Get day of week for first day (0 = Sunday)
    const startingDayOfWeek = firstDay.getDay();

    // Calculate days to show
    const daysInMonth = lastDay.getDate();
    const days = [];

    // Add empty days for alignment
    for (let i = 0; i < startingDayOfWeek; i++) {
      days.push(null);
    }

    // Add actual days of the month
    for (let day = 1; day <= daysInMonth; day++) {
      const dateStr = new Date(year, month, day).toISOString().split('T')[0];
      const dayActivities = dailyActivity.find(a => a.date === dateStr);
      days.push({
        date: dateStr,
        day: day,
        activities: dayActivities?.activities || [],
        totalCount: dayActivities?.totalCount || 0,
        isToday: dateStr === new Date().toISOString().split('T')[0]
      });
    }

    return days;
  };

  const monthDays = getMonthCalendarDays();

  // Navigation functions
  const previousMonth = () => {
    setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() - 1, 1));
  };

  const nextMonth = () => {
    setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 1));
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
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Your Progress</h1>
          <p className="text-gray-600 dark:text-gray-300 mt-2">Track your fitness journey and celebrate your achievements</p>
        </div>

        {/* Quick Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <Card className="border-gray-200 dark:border-gray-700 bg-gradient-to-br from-blue-50 to-blue-100 dark:from-blue-950 dark:to-blue-900">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-blue-600 dark:text-blue-300">Current Streak</p>
                  <p className="text-3xl font-bold text-blue-900 dark:text-white mt-1">{stats.currentStreak}</p>
                  <p className="text-xs text-blue-600 dark:text-blue-300 mt-1">days</p>
                </div>
                <Flame className="h-12 w-12 text-blue-500 dark:text-blue-400" />
              </div>
            </CardContent>
          </Card>

          <Card className="border-gray-200 dark:border-gray-700 bg-gradient-to-br from-green-50 to-green-100 dark:from-green-950 dark:to-green-900">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-green-600 dark:text-green-300">Total Workouts</p>
                  <p className="text-3xl font-bold text-green-900 dark:text-white mt-1">{stats.totalCompleted}</p>
                  <p className="text-xs text-green-600 dark:text-green-300 mt-1">completed</p>
                </div>
                <Activity className="h-12 w-12 text-green-500 dark:text-green-400" />
              </div>
            </CardContent>
          </Card>

          <Card className="border-gray-200 dark:border-gray-700 bg-gradient-to-br from-purple-50 to-purple-100 dark:from-purple-950 dark:to-purple-900">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-purple-600 dark:text-purple-300">Total Time</p>
                  <p className="text-3xl font-bold text-purple-900 dark:text-white mt-1">{Math.round(stats.totalTime / 60)}</p>
                  <p className="text-xs text-purple-600 dark:text-purple-300 mt-1">hours</p>
                </div>
                <Timer className="h-12 w-12 text-purple-500 dark:text-purple-400" />
              </div>
            </CardContent>
          </Card>

          <Card className="border-gray-200 dark:border-gray-700 bg-gradient-to-br from-orange-50 to-orange-100 dark:from-orange-950 dark:to-orange-900">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-orange-600 dark:text-orange-300">Best Streak</p>
                  <p className="text-3xl font-bold text-orange-900 dark:text-white mt-1">{stats.longestStreak}</p>
                  <p className="text-xs text-orange-600 dark:text-orange-300 mt-1">days</p>
                </div>
                <Award className="h-12 w-12 text-orange-500 dark:text-orange-400" />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList>
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="weight">Weight</TabsTrigger>
            <TabsTrigger value="measurements">Measurements</TabsTrigger>
            <TabsTrigger value="workouts">Workouts</TabsTrigger>
          </TabsList>

          {/* Overview Tab */}
          <TabsContent value="overview" className="space-y-4">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Weight Progress */}
              <Card className="border-gray-200 dark:border-gray-700">
                <CardHeader>
                  <div className="flex justify-between items-center">
                    <CardTitle className="text-gray-900 dark:text-white">Weight Progress</CardTitle>
                    {weightChange && (
                      <div className={`flex items-center text-sm font-medium ${
                        weightChange.isPositive ? 'text-red-600 dark:text-red-400' : 'text-green-600 dark:text-green-400'
                      }`}>
                        {weightChange.isPositive ? <TrendingUp className="h-4 w-4 mr-1" /> : <TrendingDown className="h-4 w-4 mr-1" />}
                        {weightChange.value} kg ({weightChange.percentage}%)
                      </div>
                    )}
                  </div>
                </CardHeader>
                <CardContent>
                  {weightEntries.length > 0 ? (
                    <ResponsiveContainer width="100%" height={250}>
                      <LineChart data={[...weightEntries].reverse()}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                        <XAxis
                          dataKey="date"
                          stroke="#9CA3AF"
                          tickFormatter={(date) => new Date(date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                        />
                        <YAxis stroke="#9CA3AF" />
                        <Tooltip
                          contentStyle={{ backgroundColor: '#1F2937', border: 'none', borderRadius: '8px', color: '#fff' }}
                          labelFormatter={(date) => new Date(date).toLocaleDateString()}
                        />
                        <Line type="monotone" dataKey="weight" stroke="#3B82F6" strokeWidth={2} dot={{ fill: '#3B82F6' }} />
                      </LineChart>
                    </ResponsiveContainer>
                  ) : (
                    <div className="flex flex-col items-center justify-center h-64 text-gray-500 dark:text-gray-400">
                      <Weight className="h-12 w-12 mb-2" />
                      <p>No weight entries yet</p>
                      <Button onClick={() => setWeightDialogOpen(true)} size="sm" className="mt-4">
                        Add Weight Entry
                      </Button>
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Monthly Workout Activity */}
              <Card className="border-gray-200 dark:border-gray-700">
                <CardHeader>
                  <CardTitle className="text-gray-900 dark:text-white">Monthly Activity</CardTitle>
                </CardHeader>
                <CardContent>
                  {stats.monthlyProgress.length > 0 ? (
                    <ResponsiveContainer width="100%" height={250}>
                      <BarChart data={stats.monthlyProgress}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                        <XAxis dataKey="month" stroke="#9CA3AF" />
                        <YAxis stroke="#9CA3AF" />
                        <Tooltip
                          contentStyle={{ backgroundColor: '#1F2937', border: 'none', borderRadius: '8px', color: '#fff' }}
                        />
                        <Bar dataKey="count" fill="#8B5CF6" radius={[8, 8, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  ) : (
                    <div className="flex flex-col items-center justify-center h-64 text-gray-500 dark:text-gray-400">
                      <Activity className="h-12 w-12 mb-2" />
                      <p>No workout data yet</p>
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>

            {/* Activity Calendar - Monthly View */}
            <Card className="border-gray-200 dark:border-gray-700">
              <CardHeader>
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
                      {currentMonth.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
                    </h2>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Button onClick={previousMonth} variant="outline" size="icon">
                      <ChevronLeft className="h-4 w-4" />
                    </Button>
                    <Button onClick={nextMonth} variant="outline" size="icon">
                      <ChevronRight className="h-4 w-4" />
                    </Button>
                    <Button onClick={() => setMeasurementDialogOpen(true)} size="sm" variant="outline" className="ml-4">
                      <Plus className="mr-2 h-4 w-4" />
                      Add Measurements
                    </Button>
                  </div>
                </div>

                {/* Streak Info */}
                <div className="grid grid-cols-2 gap-4 mt-4">
                  <div>
                    <p className="text-sm text-gray-600 dark:text-gray-400">Your Streak</p>
                    <p className="text-3xl font-bold text-gray-900 dark:text-white">{stats.currentStreak} Days</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600 dark:text-gray-400">Activities This Month</p>
                    <p className="text-3xl font-bold text-gray-900 dark:text-white">
                      {monthDays.reduce((sum, day) => sum + (day?.totalCount || 0), 0)}
                    </p>
                  </div>
                </div>
              </CardHeader>

              <CardContent>
                {/* Calendar Grid */}
                <div className="max-w-4xl mx-auto">
                  {/* Day of week headers */}
                  <div className="grid grid-cols-7 gap-2 mb-3">
                    {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((day, index) => (
                      <div key={index} className="text-center text-sm font-semibold text-gray-600 dark:text-gray-400">
                        {day}
                      </div>
                    ))}
                  </div>

                  {/* Calendar days */}
                  <div className="grid grid-cols-7 gap-2">
                    {monthDays.map((day, index) => {
                      if (!day) {
                        return <div key={`empty-${index}`} className="aspect-square" />;
                      }

                      return (
                        <div
                          key={day.date}
                          className={`aspect-square rounded-lg border-2 p-2 relative transition-all ${
                            day.isToday
                              ? 'border-blue-500 bg-blue-50 dark:bg-blue-950'
                              : day.totalCount > 0
                              ? 'border-gray-300 dark:border-gray-600 hover:border-blue-400 dark:hover:border-blue-500'
                              : 'border-gray-200 dark:border-gray-700 opacity-50'
                          }`}
                        >
                          {/* Day number */}
                          <div className="text-sm font-semibold text-gray-900 dark:text-white text-center">
                            {day.day}
                          </div>

                          {/* Activity icons */}
                          {day.activities.length > 0 && (
                            <div className="absolute inset-0 flex items-center justify-center pt-5">
                              {day.activities.length === 1 && day.activities[0].count === 1 ? (
                                // Single activity, single count - show icon
                                <>
                                  {day.activities[0].type === 'WORKOUT' && <Dumbbell className="h-5 w-5 text-blue-500" />}
                                  {day.activities[0].type === 'CLASS' && <Users className="h-5 w-5 text-amber-500" />}
                                  {day.activities[0].type === 'SESSION' && <UserCheck className="h-5 w-5 text-green-500" />}
                                </>
                              ) : day.activities.length === 1 && day.activities[0].count > 1 ? (
                                // Single activity type, multiple counts
                                <div className="flex flex-col items-center">
                                  {day.activities[0].type === 'WORKOUT' && <Dumbbell className="h-4 w-4 text-blue-500" />}
                                  {day.activities[0].type === 'CLASS' && <Users className="h-4 w-4 text-amber-500" />}
                                  {day.activities[0].type === 'SESSION' && <UserCheck className="h-4 w-4 text-green-500" />}
                                  <span className="text-[10px] font-bold text-gray-600 dark:text-gray-400 mt-0.5">
                                    {day.activities[0].count}
                                  </span>
                                </div>
                              ) : (
                                // Multiple activity types - show all icons in a row
                                <div className="flex items-center gap-0.5">
                                  {day.activities.map((activity, idx) => {
                                    const IconComponent =
                                      activity.type === 'WORKOUT' ? Dumbbell :
                                      activity.type === 'CLASS' ? Users : UserCheck;
                                    const iconColor =
                                      activity.type === 'WORKOUT' ? 'text-blue-500' :
                                      activity.type === 'CLASS' ? 'text-amber-500' : 'text-green-500';

                                    return (
                                      <div key={idx} className="relative">
                                        <IconComponent className={`h-3.5 w-3.5 ${iconColor}`} />
                                        {activity.count > 1 && (
                                          <span className="absolute -bottom-0.5 -right-0.5 text-[8px] font-bold bg-white dark:bg-slate-900 rounded-full px-0.5">
                                            {activity.count}
                                          </span>
                                        )}
                                      </div>
                                    );
                                  })}
                                </div>
                              )}
                            </div>
                          )}

                          {/* Checkmark for completed days */}
                          {day.totalCount > 0 && (
                            <div className="absolute top-1 right-1">
                              <div className="w-3.5 h-3.5 rounded-full bg-green-500 flex items-center justify-center">
                                <svg className="w-2.5 h-2.5 text-white" fill="none" strokeWidth="2" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                                </svg>
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Weight Tab */}
          <TabsContent value="weight" className="space-y-4">
            <Card className="border-gray-200 dark:border-gray-700">
              <CardHeader>
                <div className="flex justify-between items-center">
                  <CardTitle className="text-gray-900 dark:text-white">Weight Tracking</CardTitle>
                  <Button onClick={() => setWeightDialogOpen(true)} size="sm">
                    <Plus className="mr-2 h-4 w-4" />
                    Add Entry
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                {weightEntries.length > 0 ? (
                  <>
                    <ResponsiveContainer width="100%" height={300}>
                      <AreaChart data={[...weightEntries].reverse()}>
                        <defs>
                          <linearGradient id="weightGradient" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#3B82F6" stopOpacity={0.8}/>
                            <stop offset="95%" stopColor="#3B82F6" stopOpacity={0}/>
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                        <XAxis
                          dataKey="date"
                          stroke="#9CA3AF"
                          tickFormatter={(date) => new Date(date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                        />
                        <YAxis stroke="#9CA3AF" />
                        <Tooltip
                          contentStyle={{ backgroundColor: '#1F2937', border: 'none', borderRadius: '8px', color: '#fff' }}
                          labelFormatter={(date) => new Date(date).toLocaleDateString()}
                        />
                        <Area type="monotone" dataKey="weight" stroke="#3B82F6" fillOpacity={1} fill="url(#weightGradient)" />
                      </AreaChart>
                    </ResponsiveContainer>

                    <div className="mt-6 space-y-2">
                      <h4 className="font-medium text-gray-900 dark:text-white mb-3">Recent Entries</h4>
                      {weightEntries.slice(0, 5).map((entry) => (
                        <div key={entry.id} className="flex justify-between items-center p-3 bg-gray-50 dark:bg-slate-800 rounded-lg">
                          <span className="text-sm text-gray-600 dark:text-gray-300">
                            {new Date(entry.date).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}
                          </span>
                          <span className="font-medium text-gray-900 dark:text-white">{entry.weight} {entry.unit}</span>
                        </div>
                      ))}
                    </div>
                  </>
                ) : (
                  <div className="flex flex-col items-center justify-center h-64 text-gray-500 dark:text-gray-400">
                    <Weight className="h-12 w-12 mb-2" />
                    <p>No weight entries yet</p>
                    <Button onClick={() => setWeightDialogOpen(true)} size="sm" className="mt-4">
                      Add Your First Entry
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Measurements Tab */}
          <TabsContent value="measurements" className="space-y-4">
            <Card className="border-gray-200 dark:border-gray-700">
              <CardHeader>
                <div className="flex justify-between items-center">
                  <CardTitle className="text-gray-900 dark:text-white">Body Measurements</CardTitle>
                  <Button onClick={() => setMeasurementDialogOpen(true)} size="sm">
                    <Plus className="mr-2 h-4 w-4" />
                    Add Measurement
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                {measurements.length > 0 ? (
                  <>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
                      {measurements[0].chest && (
                        <div className="p-4 bg-blue-50 dark:bg-blue-950 rounded-lg">
                          <p className="text-sm text-blue-600 dark:text-blue-300">Chest</p>
                          <p className="text-2xl font-bold text-blue-900 dark:text-white">{measurements[0].chest}</p>
                          <p className="text-xs text-blue-600 dark:text-blue-300">cm</p>
                        </div>
                      )}
                      {measurements[0].waist && (
                        <div className="p-4 bg-green-50 dark:bg-green-950 rounded-lg">
                          <p className="text-sm text-green-600 dark:text-green-300">Waist</p>
                          <p className="text-2xl font-bold text-green-900 dark:text-white">{measurements[0].waist}</p>
                          <p className="text-xs text-green-600 dark:text-green-300">cm</p>
                        </div>
                      )}
                      {measurements[0].hips && (
                        <div className="p-4 bg-purple-50 dark:bg-purple-950 rounded-lg">
                          <p className="text-sm text-purple-600 dark:text-purple-300">Hips</p>
                          <p className="text-2xl font-bold text-purple-900 dark:text-white">{measurements[0].hips}</p>
                          <p className="text-xs text-purple-600 dark:text-purple-300">cm</p>
                        </div>
                      )}
                      {measurements[0].leftArm && (
                        <div className="p-4 bg-orange-50 dark:bg-orange-950 rounded-lg">
                          <p className="text-sm text-orange-600 dark:text-orange-300">Arms</p>
                          <p className="text-2xl font-bold text-orange-900 dark:text-white">{measurements[0].leftArm}</p>
                          <p className="text-xs text-orange-600 dark:text-orange-300">cm</p>
                        </div>
                      )}
                    </div>

                    <div className="space-y-2">
                      <h4 className="font-medium text-gray-900 dark:text-white mb-3">Measurement History</h4>
                      {measurements.slice(0, 5).map((measurement) => (
                        <div key={measurement.id} className="p-4 bg-gray-50 dark:bg-slate-800 rounded-lg">
                          <div className="flex justify-between items-center mb-2">
                            <span className="text-sm font-medium text-gray-900 dark:text-white">
                              {new Date(measurement.date).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}
                            </span>
                          </div>
                          <div className="grid grid-cols-2 md:grid-cols-4 gap-2 text-sm">
                            {measurement.chest && <span className="text-gray-600 dark:text-gray-300">Chest: {measurement.chest} cm</span>}
                            {measurement.waist && <span className="text-gray-600 dark:text-gray-300">Waist: {measurement.waist} cm</span>}
                            {measurement.hips && <span className="text-gray-600 dark:text-gray-300">Hips: {measurement.hips} cm</span>}
                            {measurement.leftArm && <span className="text-gray-600 dark:text-gray-300">Arms: {measurement.leftArm} cm</span>}
                          </div>
                        </div>
                      ))}
                    </div>
                  </>
                ) : (
                  <div className="flex flex-col items-center justify-center h-64 text-gray-500 dark:text-gray-400">
                    <Ruler className="h-12 w-12 mb-2" />
                    <p>No measurements yet</p>
                    <Button onClick={() => setMeasurementDialogOpen(true)} size="sm" className="mt-4">
                      Add Your First Measurement
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Workouts Tab */}
          <TabsContent value="workouts" className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <Card className="border-gray-200 dark:border-gray-700">
                <CardHeader>
                  <CardTitle className="text-sm font-medium text-gray-600 dark:text-gray-300">Completion Rate</CardTitle>
                  <CardDescription className="text-xs">Last 30 days</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="text-center">
                    <div className="text-4xl font-bold text-gray-900 dark:text-white mb-2">{Math.min(stats.completionRate, 100)}%</div>
                    <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
                      <div
                        className="bg-gradient-to-r from-blue-500 to-purple-500 h-2 rounded-full transition-all"
                        style={{ width: `${Math.min(stats.completionRate, 100)}%` }}
                      />
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card className="border-gray-200 dark:border-gray-700">
                <CardHeader>
                  <CardTitle className="text-sm font-medium text-gray-600 dark:text-gray-300">Total Completed</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-4xl font-bold text-gray-900 dark:text-white">{stats.totalCompleted}</div>
                  <p className="text-sm text-gray-600 dark:text-gray-300 mt-1">workouts finished</p>
                </CardContent>
              </Card>

              <Card className="border-gray-200 dark:border-gray-700">
                <CardHeader>
                  <CardTitle className="text-sm font-medium text-gray-600 dark:text-gray-300">Total Time</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-4xl font-bold text-gray-900 dark:text-white">{Math.round(stats.totalTime / 60)}</div>
                  <p className="text-sm text-gray-600 dark:text-gray-300 mt-1">hours trained</p>
                </CardContent>
              </Card>
            </div>

            {/* Weekly Activity Bar Chart */}
            <Card className="border-gray-200 dark:border-gray-700">
              <CardHeader>
                <CardTitle className="text-gray-900 dark:text-white">Weekly Activity</CardTitle>
                <CardDescription>Your workout activity this week</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="flex justify-center items-end space-x-2 h-48">
                  {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((day, index) => (
                    <div key={day} className="flex flex-col items-center flex-1 max-w-[80px]">
                      <div className="relative w-full h-36 mb-2">
                        <div className="absolute bottom-0 w-full flex flex-col justify-end items-center h-full">
                          <div
                            className="w-full bg-gradient-to-t from-blue-500 to-purple-500 rounded-t transition-all"
                            style={{ height: `${Math.min((stats.weeklyProgress[index] / Math.max(...stats.weeklyProgress, 1)) * 100, 100)}%` }}
                          />
                        </div>
                        <div className="absolute -top-6 left-0 right-0 text-center">
                          <span className="text-sm font-medium text-gray-700 dark:text-gray-300">{stats.weeklyProgress[index]}</span>
                        </div>
                      </div>
                      <span className="text-xs text-gray-500 dark:text-gray-400">{day}</span>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* Monthly Progress */}
            <Card className="border-gray-200 dark:border-gray-700">
              <CardHeader>
                <CardTitle className="text-gray-900 dark:text-white">Monthly Progress</CardTitle>
                <CardDescription>Last 6 months</CardDescription>
              </CardHeader>
              <CardContent>
                {stats.monthlyProgress.length > 0 ? (
                  <ResponsiveContainer width="100%" height={300}>
                    <BarChart data={stats.monthlyProgress}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                      <XAxis dataKey="month" stroke="#9CA3AF" />
                      <YAxis stroke="#9CA3AF" />
                      <Tooltip
                        contentStyle={{ backgroundColor: '#1F2937', border: 'none', borderRadius: '8px', color: '#fff' }}
                      />
                      <Bar dataKey="count" fill="#8B5CF6" radius={[8, 8, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="flex flex-col items-center justify-center h-64 text-gray-500 dark:text-gray-400">
                    <Activity className="h-12 w-12 mb-2" />
                    <p>No workout data yet</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        {/* Add Weight Dialog */}
        <Dialog open={weightDialogOpen} onOpenChange={setWeightDialogOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Add Weight Entry</DialogTitle>
              <DialogDescription>
                Track your weight progress over time
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div>
                <Label htmlFor="weight">Weight (kg)</Label>
                <Input
                  id="weight"
                  type="number"
                  step="0.1"
                  value={newWeight.weight}
                  onChange={(e) => setNewWeight({ ...newWeight, weight: e.target.value })}
                  placeholder="75.5"
                />
              </div>
              <div>
                <Label htmlFor="weight-date">Date</Label>
                <Input
                  id="weight-date"
                  type="date"
                  value={newWeight.date}
                  onChange={(e) => setNewWeight({ ...newWeight, date: e.target.value })}
                />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setWeightDialogOpen(false)}>
                Cancel
              </Button>
              <Button onClick={handleAddWeight}>Add Entry</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Add Measurement Dialog */}
        <Dialog open={measurementDialogOpen} onOpenChange={setMeasurementDialogOpen}>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>Add Body Measurements</DialogTitle>
              <DialogDescription>
                Track your body measurements (in centimeters)
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="chest">Chest</Label>
                  <Input
                    id="chest"
                    type="number"
                    step="0.1"
                    value={newMeasurement.chest}
                    onChange={(e) => setNewMeasurement({ ...newMeasurement, chest: e.target.value })}
                    placeholder="95"
                  />
                </div>
                <div>
                  <Label htmlFor="waist">Waist</Label>
                  <Input
                    id="waist"
                    type="number"
                    step="0.1"
                    value={newMeasurement.waist}
                    onChange={(e) => setNewMeasurement({ ...newMeasurement, waist: e.target.value })}
                    placeholder="80"
                  />
                </div>
                <div>
                  <Label htmlFor="hips">Hips</Label>
                  <Input
                    id="hips"
                    type="number"
                    step="0.1"
                    value={newMeasurement.hips}
                    onChange={(e) => setNewMeasurement({ ...newMeasurement, hips: e.target.value })}
                    placeholder="95"
                  />
                </div>
                <div>
                  <Label htmlFor="leftArm">Left Arm</Label>
                  <Input
                    id="leftArm"
                    type="number"
                    step="0.1"
                    value={newMeasurement.leftArm}
                    onChange={(e) => setNewMeasurement({ ...newMeasurement, leftArm: e.target.value })}
                    placeholder="35"
                  />
                </div>
                <div>
                  <Label htmlFor="rightArm">Right Arm</Label>
                  <Input
                    id="rightArm"
                    type="number"
                    step="0.1"
                    value={newMeasurement.rightArm}
                    onChange={(e) => setNewMeasurement({ ...newMeasurement, rightArm: e.target.value })}
                    placeholder="35"
                  />
                </div>
                <div>
                  <Label htmlFor="leftThigh">Left Thigh</Label>
                  <Input
                    id="leftThigh"
                    type="number"
                    step="0.1"
                    value={newMeasurement.leftThigh}
                    onChange={(e) => setNewMeasurement({ ...newMeasurement, leftThigh: e.target.value })}
                    placeholder="55"
                  />
                </div>
                <div>
                  <Label htmlFor="rightThigh">Right Thigh</Label>
                  <Input
                    id="rightThigh"
                    type="number"
                    step="0.1"
                    value={newMeasurement.rightThigh}
                    onChange={(e) => setNewMeasurement({ ...newMeasurement, rightThigh: e.target.value })}
                    placeholder="55"
                  />
                </div>
                <div>
                  <Label htmlFor="measurement-date">Date</Label>
                  <Input
                    id="measurement-date"
                    type="date"
                    value={newMeasurement.date}
                    onChange={(e) => setNewMeasurement({ ...newMeasurement, date: e.target.value })}
                  />
                </div>
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setMeasurementDialogOpen(false)}>
                Cancel
              </Button>
              <Button onClick={handleAddMeasurement}>Add Measurement</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </DashboardLayout>
  );
}
