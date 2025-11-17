'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Plus, Search, Filter, Clock, Users, Dumbbell, Edit, Trash2, Eye, Calendar } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { DashboardLayout } from '@/components/layout/dashboard-layout';
import { authService } from '@/lib/auth-service';
import { toast } from 'sonner';

interface Workout {
  id: string;
  name: string;
  description: string;
  duration: number;
  difficulty: 'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED';
  isPublic: boolean;
  category: {
    id: string;
    name: string;
    color: string;
  };
  creator: {
    id: string;
    firstName: string;
    lastName: string;
  };
  _count: {
    exercises: number;
    assignedUsers: number;
  };
  createdAt: string;
}

export default function WorkoutsPage() {
  const router = useRouter();
  const [workouts, setWorkouts] = useState<Workout[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const user = authService.getUser();
  // For clients, default to library view; for trainers, default to their created workouts
  const [viewMode, setViewMode] = useState<'my' | 'library'>(user?.role === 'CLIENT' ? 'library' : 'my');

  // Schedule dialog state
  const [scheduleDialogOpen, setScheduleDialogOpen] = useState(false);
  const [selectedWorkout, setSelectedWorkout] = useState<Workout | null>(null);
  const [scheduledDate, setScheduledDate] = useState('');
  const [notes, setNotes] = useState('');
  const [scheduling, setScheduling] = useState(false);

  useEffect(() => {
    fetchWorkouts();
  }, [viewMode, selectedCategory, searchTerm]);

  const fetchWorkouts = async () => {
    try {
      const endpoint = viewMode === 'my'
        ? '/api/workouts/my-workouts'
        : '/api/workouts/library';

      const params = new URLSearchParams();
      if (searchTerm) params.append('search', searchTerm);
      if (selectedCategory !== 'all') params.append('category', selectedCategory);

      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}${endpoint}?${params}`, {
        headers: {
          Authorization: `Bearer ${authService.getToken()}`,
        },
      });

      if (!response.ok) throw new Error('Failed to fetch workouts');

      const data = await response.json();
      setWorkouts(data.workouts);
      if (data.categories) setCategories(data.categories);
    } catch (error) {
      toast.error('Failed to load workouts');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this workout?')) return;

    try {
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/workouts/${id}`, {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${authService.getToken()}`,
        },
      });

      if (!response.ok) throw new Error('Failed to delete workout');

      toast.success('Workout deleted successfully');
      fetchWorkouts();
    } catch (error) {
      toast.error('Failed to delete workout');
    }
  };

  const openScheduleDialog = (workout: Workout) => {
    setSelectedWorkout(workout);
    setScheduledDate(new Date().toISOString().split('T')[0]); // Default to today
    setNotes('');
    setScheduleDialogOpen(true);
  };

  const scheduleWorkout = async () => {
    if (!selectedWorkout) return;
    if (!scheduledDate) {
      toast.error('Please select a date');
      return;
    }

    setScheduling(true);
    try {
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/api/workouts/${selectedWorkout.id}/schedule`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${authService.getToken()}`,
          },
          body: JSON.stringify({ scheduledDate, notes }),
        }
      );

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to schedule workout');
      }

      toast.success('Workout scheduled successfully!');
      setScheduleDialogOpen(false);
      setSelectedWorkout(null);
      setNotes('');
    } catch (error: any) {
      toast.error(error.message || 'Failed to schedule workout');
    } finally {
      setScheduling(false);
    }
  };

  const getDifficultyColor = (difficulty: string) => {
    switch (difficulty) {
      case 'BEGINNER':
        return 'bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-950/30 dark:text-emerald-400 dark:border-emerald-800';
      case 'INTERMEDIATE':
        return 'bg-amber-50 text-amber-700 border border-amber-200 dark:bg-amber-950/30 dark:text-amber-400 dark:border-amber-800';
      case 'ADVANCED':
        return 'bg-rose-50 text-rose-700 border border-rose-200 dark:bg-rose-950/30 dark:text-rose-400 dark:border-rose-800';
      default:
        return 'bg-gray-50 text-gray-700 border border-gray-200 dark:bg-gray-950/30 dark:text-gray-400 dark:border-gray-800';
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

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-gray-900 dark:text-white">
              {user?.role === 'CLIENT' ? 'Workout Library' : 'Workouts'}
            </h1>
            <p className="text-gray-600 dark:text-gray-300">
              {user?.role === 'CLIENT'
                ? 'Browse and schedule workouts from our library'
                : viewMode === 'my'
                  ? 'Manage your custom workouts'
                  : 'Browse workout library'}
            </p>
          </div>
          {user?.role === 'TRAINER' && (
            <Link href="/workouts/new">
              <Button>
                <Plus className="mr-2 h-4 w-4" />
                Create Workout
              </Button>
            </Link>
          )}
        </div>

        {/* View Mode Tabs - Only show for trainers */}
        {user?.role === 'TRAINER' && (
          <div className="inline-flex space-x-1 p-1 bg-muted rounded-xl">
            <Button
              variant={viewMode === 'my' ? 'default' : 'ghost'}
              size="sm"
              onClick={() => setViewMode('my')}
              className={viewMode === 'my' ? 'bg-gradient-to-r from-blue-500 to-purple-600 text-white shadow-md' : ''}
            >
              My Workouts
            </Button>
            <Button
              variant={viewMode === 'library' ? 'default' : 'ghost'}
              size="sm"
              onClick={() => setViewMode('library')}
              className={viewMode === 'library' ? 'bg-gradient-to-r from-blue-500 to-purple-600 text-white shadow-md' : ''}
            >
              Workout Library
            </Button>
          </div>
        )}

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-4 mb-6">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-500 dark:text-gray-400 h-4 w-4" />
          <Input
            placeholder="Search workouts..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10"
          />
        </div>
        <Select value={selectedCategory} onValueChange={setSelectedCategory}>
          <SelectTrigger className="w-full sm:w-[200px]">
            <Filter className="mr-2 h-4 w-4" />
            <SelectValue placeholder="All Categories" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Categories</SelectItem>
            {categories.map((category) => (
              <SelectItem key={category.id} value={category.name}>
                <div className="flex items-center">
                  <span
                    className="w-3 h-3 rounded-full mr-2"
                    style={{ backgroundColor: category.color || '#6B7280' }}
                  />
                  {category.name} ({category._count.workouts})
                </div>
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Workouts Grid */}
      {workouts.length === 0 ? (
        <div className="text-center py-12">
          <Dumbbell className="mx-auto h-12 w-12 text-gray-400 dark:text-gray-500 mb-4" />
          <p className="text-gray-600 dark:text-gray-300 text-lg">No workouts found</p>
          {user?.role === 'TRAINER' && viewMode === 'my' && (
            <p className="text-gray-500 dark:text-gray-400 mt-2">Create your first workout to get started</p>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {workouts.map((workout) => (
            <Card key={workout.id} className="group hover:shadow-xl hover:shadow-blue-500/20 transition-all duration-300 border-gray-200 dark:border-gray-600 bg-white dark:bg-slate-700 relative overflow-hidden">
              <Link href={`/workouts/${workout.id}`} className="block">
                <CardHeader>
                  <div className="flex justify-between items-start mb-2">
                    <Badge
                      variant="secondary"
                      style={{
                        backgroundColor: `${workout.category?.color || '#6B7280'}20`,
                        color: workout.category?.color || '#6B7280'
                      }}
                    >
                      {workout.category?.name || 'Uncategorized'}
                    </Badge>
                    <Badge className={getDifficultyColor(workout.difficulty)}>
                      {workout.difficulty}
                    </Badge>
                  </div>
                  <CardTitle className="line-clamp-1 text-gray-900 dark:text-white">{workout.name}</CardTitle>
                  <p className="text-sm text-gray-600 dark:text-gray-300 line-clamp-2 mt-2">
                    {workout.description || 'No description available'}
                  </p>
                </CardHeader>
                <CardContent>
                  <div className="flex items-center justify-between text-sm text-gray-600 dark:text-gray-300 mb-4">
                    <div className="flex items-center">
                      <Clock className="mr-1 h-4 w-4" />
                      {workout.duration} min
                    </div>
                    <div className="flex items-center">
                      <Dumbbell className="mr-1 h-4 w-4" />
                      {workout._count.exercises} exercises
                    </div>
                    <div className="flex items-center">
                      <Users className="mr-1 h-4 w-4" />
                      {workout._count.assignedUsers}
                    </div>
                  </div>

                  <div className="flex items-center justify-between mb-2">
                    <p className="text-xs text-gray-500 dark:text-gray-400">
                      By {workout.creator.firstName} {workout.creator.lastName}
                    </p>
                  </div>

                  {workout.isPublic && (
                    <Badge variant="outline" className="w-full justify-center">
                      Public Workout
                    </Badge>
                  )}
                </CardContent>
              </Link>

              {/* Action buttons positioned at the bottom */}
              <div className="px-6 pb-4">
                {user?.role === 'CLIENT' ? (
                  <Button
                    size="sm"
                    className="w-full"
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      openScheduleDialog(workout);
                    }}
                  >
                    <Calendar className="mr-1 h-3 w-3" />
                    Schedule
                  </Button>
                ) : (
                  <div className="flex space-x-2">
                    {user?.id === workout.creator.id && (
                      <>
                        <Link href={`/workouts/${workout.id}/edit`} className="flex-1">
                          <Button size="sm" variant="outline" className="w-full">
                            <Edit className="mr-1 h-4 w-4" />
                            Edit
                          </Button>
                        </Link>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            handleDelete(workout.id);
                          }}
                        >
                          <Trash2 className="h-4 w-4 text-red-500" />
                        </Button>
                      </>
                    )}
                  </div>
                )}
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Schedule Workout Dialog */}
      <Dialog open={scheduleDialogOpen} onOpenChange={setScheduleDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Schedule Workout</DialogTitle>
            <DialogDescription>
              Schedule "{selectedWorkout?.name}" for a specific date
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div>
              <Label htmlFor="schedule-date">Scheduled Date</Label>
              <input
                id="schedule-date"
                type="date"
                value={scheduledDate}
                onChange={(e) => setScheduledDate(e.target.value)}
                min={new Date().toISOString().split('T')[0]}
                className="w-full px-3 py-2 border rounded-md dark:bg-slate-800 dark:border-gray-700 dark:text-white mt-1"
              />
            </div>
            <div>
              <Label htmlFor="schedule-notes">Notes (optional)</Label>
              <Textarea
                id="schedule-notes"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Any personal notes or goals for this workout..."
                rows={3}
                className="mt-1"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setScheduleDialogOpen(false)} disabled={scheduling}>
              Cancel
            </Button>
            <Button onClick={scheduleWorkout} disabled={scheduling}>
              {scheduling ? 'Scheduling...' : 'Schedule Workout'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      </div>
    </DashboardLayout>
  );
}