'use client';

import { useState, useEffect, useRef } from 'react';
import { useRouter, useParams, useSearchParams } from 'next/navigation';
import {
  ArrowLeft, Play, Pause, SkipForward, CheckCircle, Timer,
  Target, Dumbbell, RefreshCw, Volume2, VolumeX, ChevronLeft,
  ChevronRight, X, Award
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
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
  exercises: Exercise[];
}

interface ExerciseLog {
  exerciseId: string;
  sets: { reps: number; weight?: number }[];
  notes?: string;
  skipped?: boolean;
}

export default function WorkoutSessionPage() {
  const router = useRouter();
  const params = useParams();
  const searchParams = useSearchParams();
  const workoutId = params.id as string;
  const userWorkoutId = searchParams.get('assignment');

  const [workout, setWorkout] = useState<Workout | null>(null);
  const [currentExerciseIndex, setCurrentExerciseIndex] = useState(0);
  const [isResting, setIsResting] = useState(false);
  const [isPaused, setIsPaused] = useState(true);
  const [elapsedTime, setElapsedTime] = useState(0);
  const [exerciseTime, setExerciseTime] = useState(0);
  const [restTime, setRestTime] = useState(0);
  const [currentSet, setCurrentSet] = useState(1);
  const [exerciseLogs, setExerciseLogs] = useState<ExerciseLog[]>([]);
  const [completionNotes, setCompletionNotes] = useState('');
  const [showCompletionDialog, setShowCompletionDialog] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [loading, setLoading] = useState(true);

  const intervalRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    fetchWorkout();
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [workoutId]);

  useEffect(() => {
    if (!isPaused) {
      intervalRef.current = setInterval(() => {
        setElapsedTime(prev => prev + 1);
        if (isResting) {
          setRestTime(prev => {
            if (prev <= 0) {
              handleRestComplete();
              return 0;
            }
            if (prev === 3 && soundEnabled) {
              playSound('countdown');
            }
            return prev - 1;
          });
        } else {
          setExerciseTime(prev => prev + 1);
        }
      }, 1000);
    } else {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    }

    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [isPaused, isResting, soundEnabled]);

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

      // Initialize exercise logs
      const logs: ExerciseLog[] = data.workout.exercises.map((ex: Exercise) => ({
        exerciseId: ex.id,
        sets: Array(ex.sets || 1).fill(null).map(() => ({
          reps: ex.reps || 0,
          weight: 0,
        })),
        notes: '',
      }));
      setExerciseLogs(logs);
    } catch (error) {
      toast.error('Failed to load workout');
      router.push('/my-workouts');
    } finally {
      setLoading(false);
    }
  };

  const playSound = (type: 'start' | 'rest' | 'complete' | 'countdown') => {
    if (!soundEnabled) return;
    // In a real app, you would play actual sounds here
    const audio = new Audio();
    switch (type) {
      case 'start':
        audio.src = '/sounds/start.mp3';
        break;
      case 'rest':
        audio.src = '/sounds/rest.mp3';
        break;
      case 'complete':
        audio.src = '/sounds/complete.mp3';
        break;
      case 'countdown':
        audio.src = '/sounds/countdown.mp3';
        break;
    }
    audio.play().catch(() => {});
  };

  const handleRestComplete = () => {
    setIsResting(false);
    setRestTime(0);
    if (currentSet < (getCurrentExercise()?.sets || 1)) {
      setCurrentSet(prev => prev + 1);
    } else {
      handleNextExercise();
    }
  };

  const getCurrentExercise = () => {
    return workout?.exercises[currentExerciseIndex];
  };

  const handleStartPause = () => {
    if (isPaused) {
      playSound('start');
    }
    setIsPaused(!isPaused);
  };

  const handleNextExercise = () => {
    if (!workout) return;

    if (currentExerciseIndex < workout.exercises.length - 1) {
      setCurrentExerciseIndex(prev => prev + 1);
      setCurrentSet(1);
      setExerciseTime(0);
      setIsResting(false);
    } else {
      handleCompleteWorkout();
    }
  };

  const handlePreviousExercise = () => {
    if (currentExerciseIndex > 0) {
      setCurrentExerciseIndex(prev => prev - 1);
      setCurrentSet(1);
      setExerciseTime(0);
      setIsResting(false);
    }
  };

  const handleSetComplete = () => {
    const exercise = getCurrentExercise();
    if (!exercise) return;

    if (currentSet < (exercise.sets || 1)) {
      setIsResting(true);
      setRestTime(exercise.restTime || 60);
      playSound('rest');
    } else {
      handleNextExercise();
    }
  };

  const handleSkipRest = () => {
    setIsResting(false);
    setRestTime(0);
    if (currentSet < (getCurrentExercise()?.sets || 1)) {
      setCurrentSet(prev => prev + 1);
    } else {
      handleNextExercise();
    }
  };

  const updateExerciseLog = (exerciseIndex: number, setIndex: number, field: 'reps' | 'weight', value: number) => {
    const newLogs = [...exerciseLogs];
    newLogs[exerciseIndex].sets[setIndex][field] = value;
    setExerciseLogs(newLogs);
  };

  const handleCompleteWorkout = () => {
    setIsPaused(true);
    setShowCompletionDialog(true);
    playSound('complete');
  };

  const submitWorkoutCompletion = async () => {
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
            userWorkoutId,
            duration: Math.round(elapsedTime / 60),
            notes: completionNotes,
            exercises: exerciseLogs,
          }),
        }
      );

      if (!response.ok) throw new Error('Failed to mark workout as completed');

      const data = await response.json();
      toast.success(`Workout completed! Streak: ${data.streak} days 🔥`);
      router.push('/my-workouts');
    } catch (error) {
      toast.error('Failed to save workout completion');
    }
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const calculateProgress = () => {
    if (!workout) return 0;
    const totalExercises = workout.exercises.length;
    const completedExercises = currentExerciseIndex + (isResting ? 1 : currentSet / (getCurrentExercise()?.sets || 1));
    return (completedExercises / totalExercises) * 100;
  };

  if (loading || !workout) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    );
  }

  const currentExercise = getCurrentExercise();

  return (
    <div className="container mx-auto px-4 py-8 max-w-4xl">
      {/* Header */}
      <div className="flex justify-between items-center mb-6">
        <Button variant="ghost" onClick={() => router.push('/my-workouts')}>
          <ArrowLeft className="mr-2 h-4 w-4" />
          Exit Workout
        </Button>
        <div className="flex items-center space-x-4">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setSoundEnabled(!soundEnabled)}
          >
            {soundEnabled ? <Volume2 className="h-5 w-5" /> : <VolumeX className="h-5 w-5" />}
          </Button>
          <Badge variant="outline" className="text-lg px-3 py-1">
            <Timer className="mr-2 h-4 w-4" />
            {formatTime(elapsedTime)}
          </Badge>
        </div>
      </div>

      {/* Progress Bar */}
      <div className="mb-6">
        <div className="flex justify-between text-sm text-gray-600 mb-2">
          <span>Exercise {currentExerciseIndex + 1} of {workout.exercises.length}</span>
          <span>{Math.round(calculateProgress())}% Complete</span>
        </div>
        <Progress value={calculateProgress()} className="h-3" />
      </div>

      {/* Main Exercise Card */}
      <Card className="mb-6">
        <CardHeader>
          <div className="flex justify-between items-start">
            <div>
              <CardTitle className="text-2xl mb-2">
                {isResting ? 'Rest Time' : currentExercise?.name}
              </CardTitle>
              {!isResting && currentExercise?.description && (
                <p className="text-gray-600">{currentExercise.description}</p>
              )}
            </div>
            {!isResting && currentExercise?.sets && (
              <Badge variant="secondary" className="text-lg">
                Set {currentSet} / {currentExercise.sets}
              </Badge>
            )}
          </div>
        </CardHeader>
        <CardContent>
          {isResting ? (
            <div className="text-center py-8">
              <div className="text-6xl font-bold text-primary mb-4">
                {formatTime(restTime)}
              </div>
              <p className="text-gray-600 mb-6">Rest before next {
                currentSet < (currentExercise?.sets || 1) ? 'set' : 'exercise'
              }</p>
              <Button onClick={handleSkipRest} variant="outline">
                <SkipForward className="mr-2 h-4 w-4" />
                Skip Rest
              </Button>
            </div>
          ) : (
            <>
              {/* Video Player */}
              {currentExercise && (
                <ExerciseVideo
                  videoUrl={currentExercise.videoUrl}
                  exerciseName={currentExercise.name}
                  className="mb-6"
                />
              )}

              {/* Exercise Details */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
                {currentExercise?.sets && (
                  <div className="text-center">
                    <p className="text-sm text-gray-500">Sets</p>
                    <p className="text-2xl font-bold">{currentExercise.sets}</p>
                  </div>
                )}
                {currentExercise?.reps && (
                  <div className="text-center">
                    <p className="text-sm text-gray-500">Reps</p>
                    <p className="text-2xl font-bold">{currentExercise.reps}</p>
                  </div>
                )}
                {currentExercise?.duration && (
                  <div className="text-center">
                    <p className="text-sm text-gray-500">Duration</p>
                    <p className="text-2xl font-bold">{currentExercise.duration}s</p>
                  </div>
                )}
                {currentExercise?.restTime && (
                  <div className="text-center">
                    <p className="text-sm text-gray-500">Rest</p>
                    <p className="text-2xl font-bold">{currentExercise.restTime}s</p>
                  </div>
                )}
              </div>

              {/* Instructions */}
              {currentExercise?.instructions && currentExercise.instructions.length > 0 && (
                <div className="mb-6">
                  <h4 className="font-semibold mb-2">Instructions:</h4>
                  <ol className="list-decimal list-inside space-y-1">
                    {currentExercise.instructions.map((instruction, i) => (
                      <li key={i} className="text-gray-700">{instruction}</li>
                    ))}
                  </ol>
                </div>
              )}

              {/* Target Muscles & Equipment */}
              <div className="flex flex-wrap gap-2 mb-6">
                {currentExercise?.targetMuscles.map(muscle => (
                  <Badge key={muscle} variant="secondary">
                    <Target className="mr-1 h-3 w-3" />
                    {muscle}
                  </Badge>
                ))}
                {currentExercise?.equipment.map(item => (
                  <Badge key={item} variant="outline">
                    <Dumbbell className="mr-1 h-3 w-3" />
                    {item}
                  </Badge>
                ))}
              </div>

              {/* Log Current Set */}
              <div className="bg-gray-50 p-4 rounded-lg">
                <h4 className="font-semibold mb-3">Log This Set:</h4>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="reps">Reps Completed</Label>
                    <Input
                      id="reps"
                      type="number"
                      min="0"
                      value={exerciseLogs[currentExerciseIndex]?.sets[currentSet - 1]?.reps || 0}
                      onChange={(e) => updateExerciseLog(currentExerciseIndex, currentSet - 1, 'reps', parseInt(e.target.value))}
                    />
                  </div>
                  <div>
                    <Label htmlFor="weight">Weight (lbs)</Label>
                    <Input
                      id="weight"
                      type="number"
                      min="0"
                      value={exerciseLogs[currentExerciseIndex]?.sets[currentSet - 1]?.weight || 0}
                      onChange={(e) => updateExerciseLog(currentExerciseIndex, currentSet - 1, 'weight', parseInt(e.target.value))}
                    />
                  </div>
                </div>
              </div>
            </>
          )}
        </CardContent>
      </Card>

      {/* Control Buttons */}
      <div className="flex space-x-4">
        <Button
          variant="outline"
          onClick={handlePreviousExercise}
          disabled={currentExerciseIndex === 0}
          className="flex-1"
        >
          <ChevronLeft className="mr-2 h-4 w-4" />
          Previous
        </Button>

        <Button
          onClick={handleStartPause}
          className="flex-1"
          size="lg"
        >
          {isPaused ? (
            <>
              <Play className="mr-2 h-5 w-5" />
              {elapsedTime === 0 ? 'Start Workout' : 'Resume'}
            </>
          ) : (
            <>
              <Pause className="mr-2 h-5 w-5" />
              Pause
            </>
          )}
        </Button>

        {!isResting && (
          <Button
            onClick={handleSetComplete}
            variant="outline"
            className="flex-1"
          >
            <CheckCircle className="mr-2 h-4 w-4" />
            Complete Set
          </Button>
        )}

        <Button
          variant="outline"
          onClick={handleNextExercise}
          disabled={currentExerciseIndex === workout.exercises.length - 1}
          className="flex-1"
        >
          {currentExerciseIndex === workout.exercises.length - 1 ? 'Finish' : 'Next'}
          <ChevronRight className="ml-2 h-4 w-4" />
        </Button>
      </div>

      {/* Completion Dialog */}
      <Dialog open={showCompletionDialog} onOpenChange={setShowCompletionDialog}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="text-center text-2xl">
              🎉 Workout Complete!
            </DialogTitle>
          </DialogHeader>
          <div className="py-4">
            <div className="text-center mb-6">
              <Award className="mx-auto h-16 w-16 text-yellow-500 mb-4" />
              <p className="text-lg font-semibold mb-2">Great job!</p>
              <p className="text-gray-600">
                You completed {workout.exercises.length} exercises in {formatTime(elapsedTime)}
              </p>
            </div>

            <div className="space-y-4">
              <div>
                <Label htmlFor="notes">How was the workout? (optional)</Label>
                <Textarea
                  id="notes"
                  value={completionNotes}
                  onChange={(e) => setCompletionNotes(e.target.value)}
                  placeholder="Any notes about how you felt, modifications made, etc."
                  rows={3}
                />
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowCompletionDialog(false)}>
              Review Workout
            </Button>
            <Button onClick={submitWorkoutCompletion}>
              Save & Finish
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}