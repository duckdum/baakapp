'use client';

import { useState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import Link from 'next/link';
import {
  ArrowLeft, Clock, Dumbbell, User, Heart, Share2, Calendar, PlayCircle,
  CheckCircle, Edit, Users, Target, Timer, Plus
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { authService } from '@/lib/auth-service';
import { toast } from 'sonner';
import { ExerciseVideo } from '@/components/exercise-video';

interface Exercise {
  id: string;
  name: string;
  description?: string;
  instructions: string[];
  sets?: number;
  reps?: number;
  duration?: number;
  restTime?: number;
  targetMuscles: string[];
  equipment: string[];
  videoUrl?: string;
  order: number;
}

interface Workout {
  id: string;
  name: string;
  description?: string;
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
    profileImage?: string;
  };
  exercises: Exercise[];
  isFavorited: boolean;
  _count: {
    assignedUsers: number;
    favorites: number;
  };
  createdAt: string;
}

interface Client {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
}

export default function WorkoutDetailPage() {
  const router = useRouter();
  const params = useParams();
  const workoutId = params.id as string;
  const [workout, setWorkout] = useState<Workout | null>(null);
  const [loading, setLoading] = useState(true);
  const [assignDialogOpen, setAssignDialogOpen] = useState(false);
  const [scheduleDialogOpen, setScheduleDialogOpen] = useState(false);
  const [clients, setClients] = useState<Client[]>([]);
  const [selectedClient, setSelectedClient] = useState('');
  const [scheduledDate, setScheduledDate] = useState(
    new Date().toISOString().split('T')[0]
  );
  const [notes, setNotes] = useState('');
  const [scheduling, setScheduling] = useState(false);
  const user = authService.getUser();

  useEffect(() => {
    fetchWorkout();
    if (user?.role === 'TRAINER') {
      fetchClients();
    }
  }, [workoutId]);

  const fetchWorkout = async () => {
    try {
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/api/workouts/${workoutId}`,
        {
          headers: {
            Authorization: `Bearer ${authService.getToken()}`,
          },
        }
      );

      if (!response.ok) throw new Error('Failed to fetch workout');

      const data = await response.json();
      setWorkout(data.workout);
    } catch (error) {
      toast.error('Failed to load workout');
      router.push('/workouts');
    } finally {
      setLoading(false);
    }
  };

  const fetchClients = async () => {
    try {
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/api/users?role=CLIENT`,
        {
          headers: {
            Authorization: `Bearer ${authService.getToken()}`,
          },
        }
      );

      if (response.ok) {
        const data = await response.json();
        console.log('Clients fetched:', data);
        setClients(data.users || []);
      } else {
        const errorData = await response.json();
        console.error('Failed to fetch clients:', response.status, errorData);
        toast.error('Failed to load clients');
      }
    } catch (error) {
      console.error('Error fetching clients:', error);
      toast.error('Failed to load clients');
    }
  };

  const toggleFavorite = async () => {
    try {
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/api/workouts/${workoutId}/favorite`,
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${authService.getToken()}`,
          },
        }
      );

      if (!response.ok) throw new Error('Failed to toggle favorite');

      const data = await response.json();
      setWorkout(prev =>
        prev ? { ...prev, isFavorited: data.isFavorited } : null
      );
      toast.success(
        data.isFavorited ? 'Added to favorites' : 'Removed from favorites'
      );
    } catch (error) {
      toast.error('Failed to update favorite status');
    }
  };

  const assignWorkout = async () => {
    if (!selectedClient) {
      toast.error('Please select a client');
      return;
    }

    try {
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/api/workouts/${workoutId}/assign`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${authService.getToken()}`,
          },
          body: JSON.stringify({
            userId: selectedClient,
            scheduledDate,
            notes,
          }),
        }
      );

      if (!response.ok) throw new Error('Failed to assign workout');

      toast.success('Workout assigned successfully');
      setAssignDialogOpen(false);
      setSelectedClient('');
      setNotes('');
    } catch (error) {
      toast.error('Failed to assign workout');
    }
  };

  const scheduleWorkout = async () => {
    if (!scheduledDate) {
      toast.error('Please select a date');
      return;
    }

    setScheduling(true);
    try {
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/api/workouts/${workoutId}/schedule`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${authService.getToken()}`,
          },
          body: JSON.stringify({
            scheduledDate,
            notes,
          }),
        }
      );

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to schedule workout');
      }

      toast.success('Workout scheduled successfully');
      setScheduleDialogOpen(false);
      setNotes('');
    } catch (error: any) {
      toast.error(error.message || 'Failed to schedule workout');
    } finally {
      setScheduling(false);
    }
  };

  const markAsCompleted = async () => {
    try {
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/api/workouts/${workoutId}/complete`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${authService.getToken()}`,
          },
          body: JSON.stringify({
            duration: workout?.duration,
            notes: 'Completed via web app',
          }),
        }
      );

      if (!response.ok) throw new Error('Failed to mark as completed');

      const data = await response.json();
      toast.success(`Workout completed! Current streak: ${data.streak} days`);
      router.push('/my-workouts');
    } catch (error) {
      toast.error('Failed to mark workout as completed');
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

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (!workout) {
    return (
      <div className="container mx-auto px-4 py-8">
        <p>Workout not found</p>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8 max-w-4xl">
      {/* Header */}
      <div className="mb-8">
        <Button variant="ghost" onClick={() => router.back()} className="mb-4">
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back
        </Button>

        <div className="flex justify-between items-start">
          <div>
            <div className="flex items-center gap-3 mb-3">
              <Badge
                variant="secondary"
                style={{
                  backgroundColor: `${workout.category.color}20`,
                  color: workout.category.color,
                }}
              >
                {workout.category.name}
              </Badge>
              <Badge className={getDifficultyColor(workout.difficulty)}>
                {workout.difficulty}
              </Badge>
              {workout.isPublic && <Badge variant="outline">Public</Badge>}
            </div>
            <h1 className="text-3xl font-bold text-gray-900 mb-2">
              {workout.name}
            </h1>
            <p className="text-gray-600 mb-4">{workout.description}</p>
            <div className="flex items-center text-sm text-gray-500 space-x-4">
              <div className="flex items-center">
                <User className="mr-1 h-4 w-4" />
                {workout.creator.firstName} {workout.creator.lastName}
              </div>
              <div className="flex items-center">
                <Clock className="mr-1 h-4 w-4" />
                {workout.duration} minutes
              </div>
              <div className="flex items-center">
                <Dumbbell className="mr-1 h-4 w-4" />
                {workout.exercises.length} exercises
              </div>
            </div>
          </div>

          <div className="flex flex-col space-y-2">
            <Button
              variant="outline"
              onClick={toggleFavorite}
              className={workout.isFavorited ? 'text-red-500' : ''}
            >
              <Heart
                className={`mr-2 h-4 w-4 ${
                  workout.isFavorited ? 'fill-current' : ''
                }`}
              />
              {workout.isFavorited ? 'Favorited' : 'Favorite'}
            </Button>

            {user?.role === 'TRAINER' && (
              <Button onClick={() => setAssignDialogOpen(true)}>
                <Users className="mr-2 h-4 w-4" />
                Assign to Client
              </Button>
            )}

            {user?.role === 'CLIENT' && (
              <>
                <Button onClick={() => setScheduleDialogOpen(true)} variant="outline">
                  <Plus className="mr-2 h-4 w-4" />
                  Schedule Workout
                </Button>
                <Button onClick={markAsCompleted}>
                  <CheckCircle className="mr-2 h-4 w-4" />
                  Mark Complete
                </Button>
              </>
            )}

            {user?.id === workout.creator.id && (
              <Link href={`/workouts/${workoutId}/edit`}>
                <Button variant="outline" className="w-full">
                  <Edit className="mr-2 h-4 w-4" />
                  Edit Workout
                </Button>
              </Link>
            )}
          </div>
        </div>
      </div>

      <Separator className="mb-8" />

      {/* Exercises */}
      <div className="space-y-4">
        <h2 className="text-2xl font-bold mb-4">Exercises</h2>
        {workout.exercises.map((exercise, index) => (
          <Card key={exercise.id}>
            <CardHeader>
              <CardTitle className="text-lg flex items-center">
                <span className="mr-3 text-gray-400">#{index + 1}</span>
                {exercise.name}
              </CardTitle>
              {exercise.description && (
                <p className="text-sm text-gray-600 mt-2">
                  {exercise.description}
                </p>
              )}
            </CardHeader>
            <CardContent>
              {/* Video Player */}
              <ExerciseVideo
                videoUrl={exercise.videoUrl}
                exerciseName={exercise.name}
                className="mb-4"
              />
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
                {exercise.sets && (
                  <div className="flex flex-col">
                    <span className="text-sm text-gray-500">Sets</span>
                    <span className="font-semibold">{exercise.sets}</span>
                  </div>
                )}
                {exercise.reps && (
                  <div className="flex flex-col">
                    <span className="text-sm text-gray-500">Reps</span>
                    <span className="font-semibold">{exercise.reps}</span>
                  </div>
                )}
                {exercise.duration && (
                  <div className="flex flex-col">
                    <span className="text-sm text-gray-500">Duration</span>
                    <span className="font-semibold">{exercise.duration}s</span>
                  </div>
                )}
                {exercise.restTime && (
                  <div className="flex flex-col">
                    <span className="text-sm text-gray-500">Rest</span>
                    <span className="font-semibold">{exercise.restTime}s</span>
                  </div>
                )}
              </div>

              {exercise.instructions.length > 0 && (
                <div className="mb-4">
                  <h4 className="text-sm font-semibold text-gray-700 mb-2">
                    Instructions:
                  </h4>
                  <ol className="list-decimal list-inside space-y-1">
                    {exercise.instructions.map((instruction, i) => (
                      <li key={i} className="text-sm text-gray-600">
                        {instruction}
                      </li>
                    ))}
                  </ol>
                </div>
              )}

              <div className="flex flex-wrap gap-2">
                {exercise.targetMuscles.length > 0 && (
                  <div className="flex items-center">
                    <Target className="h-4 w-4 mr-1 text-gray-400" />
                    {exercise.targetMuscles.map((muscle) => (
                      <Badge key={muscle} variant="secondary" className="mr-1">
                        {muscle}
                      </Badge>
                    ))}
                  </div>
                )}
                {exercise.equipment.length > 0 && (
                  <div className="flex items-center">
                    <Dumbbell className="h-4 w-4 mr-1 text-gray-400" />
                    {exercise.equipment.map((item) => (
                      <Badge key={item} variant="outline" className="mr-1">
                        {item}
                      </Badge>
                    ))}
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Stats */}
      <Card className="mt-8">
        <CardHeader>
          <CardTitle>Workout Stats</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="text-center">
              <p className="text-2xl font-bold">{workout._count.assignedUsers}</p>
              <p className="text-sm text-gray-500">Assigned Users</p>
            </div>
            <div className="text-center">
              <p className="text-2xl font-bold">{workout._count.favorites}</p>
              <p className="text-sm text-gray-500">Favorites</p>
            </div>
            <div className="text-center">
              <p className="text-2xl font-bold">{workout.exercises.length}</p>
              <p className="text-sm text-gray-500">Exercises</p>
            </div>
            <div className="text-center">
              <p className="text-2xl font-bold">{workout.duration}</p>
              <p className="text-sm text-gray-500">Minutes</p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Assign Workout Dialog */}
      <Dialog open={assignDialogOpen} onOpenChange={setAssignDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Assign Workout to Client</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div>
              <Label htmlFor="client">Select Client</Label>
              <Select value={selectedClient} onValueChange={setSelectedClient}>
                <SelectTrigger>
                  <SelectValue placeholder="Choose a client" />
                </SelectTrigger>
                <SelectContent>
                  {clients.length === 0 ? (
                    <div className="px-2 py-6 text-center text-sm text-gray-500">
                      No clients available. Please add clients first.
                    </div>
                  ) : (
                    clients.map((client) => (
                      <SelectItem key={client.id} value={client.id}>
                        {client.firstName} {client.lastName} ({client.email})
                      </SelectItem>
                    ))
                  )}
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label htmlFor="date">Scheduled Date</Label>
              <input
                id="date"
                type="date"
                value={scheduledDate}
                onChange={(e) => setScheduledDate(e.target.value)}
                className="w-full px-3 py-2 border rounded-md"
              />
            </div>

            <div>
              <Label htmlFor="notes">Notes (optional)</Label>
              <Textarea
                id="notes"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Any special instructions or modifications..."
                rows={3}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAssignDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={assignWorkout}>Assign Workout</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Schedule Workout Dialog */}
      <Dialog open={scheduleDialogOpen} onOpenChange={setScheduleDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Schedule Workout</DialogTitle>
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
                className="w-full px-3 py-2 border rounded-md"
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
              />
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setScheduleDialogOpen(false)}
              disabled={scheduling}
            >
              Cancel
            </Button>
            <Button onClick={scheduleWorkout} disabled={scheduling}>
              {scheduling ? 'Scheduling...' : 'Schedule Workout'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}