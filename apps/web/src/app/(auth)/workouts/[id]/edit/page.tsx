'use client';

import { useState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { ArrowLeft, Plus, Trash2, GripVertical, Save } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { authService } from '@/lib/auth-service';
import { toast } from 'sonner';

interface Exercise {
  id?: string;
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

interface Category {
  id: string;
  name: string;
  color: string;
}

export default function EditWorkoutPage() {
  const router = useRouter();
  const params = useParams();
  const workoutId = params.id as string;

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [categories, setCategories] = useState<Category[]>([]);
  const [workout, setWorkout] = useState({
    name: '',
    description: '',
    categoryId: '',
    duration: 30,
    difficulty: 'INTERMEDIATE' as 'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED',
    isPublic: false,
  });
  const [exercises, setExercises] = useState<Exercise[]>([
    {
      name: '',
      description: '',
      instructions: [''],
      sets: 3,
      reps: 12,
      restTime: 60,
      targetMuscles: [],
      equipment: [],
      order: 0,
    },
  ]);

  useEffect(() => {
    fetchWorkout();
    fetchCategories();
  }, [workoutId]);

  const fetchWorkout = async () => {
    try {
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/workouts/${workoutId}`, {
        headers: {
          Authorization: `Bearer ${authService.getToken()}`,
        },
      });

      if (!response.ok) throw new Error('Failed to fetch workout');

      const data = await response.json();
      const w = data.workout;

      setWorkout({
        name: w.name,
        description: w.description || '',
        categoryId: w.categoryId,
        duration: w.duration,
        difficulty: w.difficulty,
        isPublic: w.isPublic,
      });

      if (w.exercises && w.exercises.length > 0) {
        setExercises(w.exercises.map((ex: any) => ({
          id: ex.id,
          name: ex.name,
          description: ex.description || '',
          instructions: ex.instructions.length > 0 ? ex.instructions : [''],
          sets: ex.sets,
          reps: ex.reps,
          duration: ex.duration,
          restTime: ex.restTime,
          targetMuscles: ex.targetMuscles || [],
          equipment: ex.equipment || [],
          videoUrl: ex.videoUrl || '',
          order: ex.order,
        })));
      }

      setLoading(false);
    } catch (error) {
      toast.error('Failed to load workout');
      router.push('/workouts');
    }
  };

  const fetchCategories = async () => {
    try {
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/workouts/library`, {
        headers: {
          Authorization: `Bearer ${authService.getToken()}`,
        },
      });

      if (!response.ok) throw new Error('Failed to fetch categories');

      const data = await response.json();
      setCategories(data.categories || []);
    } catch (error) {
      toast.error('Failed to load categories');
    }
  };

  const handleAddExercise = () => {
    setExercises([
      ...exercises,
      {
        name: '',
        description: '',
        instructions: [''],
        sets: 3,
        reps: 12,
        restTime: 60,
        targetMuscles: [],
        equipment: [],
        order: exercises.length,
      },
    ]);
  };

  const handleRemoveExercise = (index: number) => {
    const newExercises = exercises.filter((_, i) => i !== index);
    // Reorder exercises
    newExercises.forEach((ex, i) => {
      ex.order = i;
    });
    setExercises(newExercises);
  };

  const handleExerciseChange = (index: number, field: keyof Exercise, value: any) => {
    const newExercises = [...exercises];
    newExercises[index] = {
      ...newExercises[index],
      [field]: value,
    };
    setExercises(newExercises);
  };

  const handleAddInstruction = (exerciseIndex: number) => {
    const newExercises = [...exercises];
    newExercises[exerciseIndex].instructions.push('');
    setExercises(newExercises);
  };

  const handleInstructionChange = (exerciseIndex: number, instructionIndex: number, value: string) => {
    const newExercises = [...exercises];
    newExercises[exerciseIndex].instructions[instructionIndex] = value;
    setExercises(newExercises);
  };

  const handleRemoveInstruction = (exerciseIndex: number, instructionIndex: number) => {
    const newExercises = [...exercises];
    newExercises[exerciseIndex].instructions = newExercises[exerciseIndex].instructions.filter(
      (_, i) => i !== instructionIndex
    );
    setExercises(newExercises);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!workout.name || !workout.categoryId) {
      toast.error('Please fill in all required fields');
      return;
    }

    const validExercises = exercises.filter(ex => ex.name.trim());
    if (validExercises.length === 0) {
      toast.error('Please add at least one exercise');
      return;
    }

    setSaving(true);

    try {
      // Clean and validate exercise data
      const cleanedExercises = validExercises.map((ex, index) => ({
        name: ex.name.trim(),
        description: ex.description?.trim() || undefined,
        instructions: ex.instructions.filter(i => i.trim()),
        sets: Number.isInteger(ex.sets) && ex.sets! > 0 ? ex.sets : undefined,
        reps: Number.isInteger(ex.reps) && ex.reps! > 0 ? ex.reps : undefined,
        duration: Number.isInteger(ex.duration) && ex.duration! >= 0 ? ex.duration : undefined,
        restTime: Number.isInteger(ex.restTime) && ex.restTime! >= 0 ? ex.restTime : undefined,
        targetMuscles: ex.targetMuscles || [],
        equipment: ex.equipment || [],
        videoUrl: ex.videoUrl?.trim() || undefined,
        order: index,
      }));

      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/workouts/${workoutId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authService.getToken()}`,
        },
        body: JSON.stringify({
          ...workout,
          exercises: cleanedExercises,
        }),
      });

      if (!response.ok) {
        const error = await response.json();
        console.error('Validation error:', error);
        const errorMessage = error.message ||
          (error.errors && error.errors.length > 0
            ? error.errors.map((e: any) => e.msg).join(', ')
            : 'Failed to update workout');
        throw new Error(errorMessage);
      }

      const data = await response.json();
      toast.success('Workout updated successfully!');
      router.push(`/workouts/${workoutId}`);
    } catch (error: any) {
      toast.error(error.message || 'Failed to update workout');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8 max-w-4xl">
      <div className="mb-8">
        <Button
          variant="ghost"
          onClick={() => router.back()}
          className="mb-4"
        >
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back
        </Button>
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Edit Workout</h1>
        <p className="text-gray-600 dark:text-gray-300 mt-2">Update your workout details and exercises</p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Workout Details */}
        <Card className="border-gray-200 dark:border-gray-700 bg-white dark:bg-slate-900">
          <CardHeader>
            <CardTitle className="text-gray-900 dark:text-white">Workout Details</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label htmlFor="name">Workout Name *</Label>
              <Input
                id="name"
                value={workout.name}
                onChange={(e) => setWorkout({ ...workout, name: e.target.value })}
                placeholder="e.g., Full Body Strength Training"
                required
              />
            </div>

            <div>
              <Label htmlFor="description">Description</Label>
              <Textarea
                id="description"
                value={workout.description}
                onChange={(e) => setWorkout({ ...workout, description: e.target.value })}
                placeholder="Describe what this workout focuses on..."
                rows={3}
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="category">Category *</Label>
                <Select
                  value={workout.categoryId}
                  onValueChange={(value) => setWorkout({ ...workout, categoryId: value })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select category" />
                  </SelectTrigger>
                  <SelectContent>
                    {categories.map((category) => (
                      <SelectItem key={category.id} value={category.id}>
                        <div className="flex items-center">
                          <span
                            className="w-3 h-3 rounded-full mr-2"
                            style={{ backgroundColor: category.color }}
                          />
                          {category.name}
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label htmlFor="difficulty">Difficulty Level *</Label>
                <Select
                  value={workout.difficulty}
                  onValueChange={(value: 'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED') =>
                    setWorkout({ ...workout, difficulty: value })
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="BEGINNER">Beginner</SelectItem>
                    <SelectItem value="INTERMEDIATE">Intermediate</SelectItem>
                    <SelectItem value="ADVANCED">Advanced</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="duration">Duration (minutes) *</Label>
                <Input
                  id="duration"
                  type="number"
                  min="1"
                  max="300"
                  value={workout.duration}
                  onChange={(e) => {
                    const val = parseInt(e.target.value);
                    setWorkout({ ...workout, duration: isNaN(val) ? 30 : val });
                  }}
                  required
                />
              </div>

              <div className="flex items-center space-x-2 mt-6">
                <Switch
                  id="public"
                  checked={workout.isPublic}
                  onCheckedChange={(checked) => setWorkout({ ...workout, isPublic: checked })}
                />
                <Label htmlFor="public">Make this workout public</Label>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Exercises */}
        <Card className="border-gray-200 dark:border-gray-700 bg-white dark:bg-slate-900">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-gray-900 dark:text-white">Exercises</CardTitle>
            <Button type="button" onClick={handleAddExercise} size="sm">
              <Plus className="mr-2 h-4 w-4" />
              Add Exercise
            </Button>
          </CardHeader>
          <CardContent className="space-y-4">
            {exercises.map((exercise, exerciseIndex) => (
              <Card key={exerciseIndex} className="p-4 border-gray-200 dark:border-gray-700 bg-white dark:bg-slate-800">
                <div className="flex justify-between items-start mb-4">
                  <div className="flex items-center">
                    <GripVertical className="h-5 w-5 text-gray-400 dark:text-gray-500 mr-2" />
                    <h4 className="font-medium text-gray-900 dark:text-white">Exercise {exerciseIndex + 1}</h4>
                  </div>
                  {exercises.length > 1 && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => handleRemoveExercise(exerciseIndex)}
                    >
                      <Trash2 className="h-4 w-4 text-red-500" />
                    </Button>
                  )}
                </div>

                <div className="space-y-3">
                  <div>
                    <Label>Exercise Name *</Label>
                    <Input
                      value={exercise.name}
                      onChange={(e) => handleExerciseChange(exerciseIndex, 'name', e.target.value)}
                      placeholder="e.g., Push-ups"
                      required
                    />
                  </div>

                  <div>
                    <Label>Description</Label>
                    <Textarea
                      value={exercise.description}
                      onChange={(e) => handleExerciseChange(exerciseIndex, 'description', e.target.value)}
                      placeholder="Brief description of the exercise"
                      rows={2}
                    />
                  </div>

                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                    <div>
                      <Label>Sets</Label>
                      <Input
                        type="number"
                        min="1"
                        value={exercise.sets || ''}
                        onChange={(e) => {
                          const val = parseInt(e.target.value);
                          handleExerciseChange(exerciseIndex, 'sets', isNaN(val) ? undefined : val);
                        }}
                      />
                    </div>
                    <div>
                      <Label>Reps</Label>
                      <Input
                        type="number"
                        min="1"
                        value={exercise.reps || ''}
                        onChange={(e) => {
                          const val = parseInt(e.target.value);
                          handleExerciseChange(exerciseIndex, 'reps', isNaN(val) ? undefined : val);
                        }}
                      />
                    </div>
                    <div>
                      <Label>Duration (sec)</Label>
                      <Input
                        type="number"
                        min="0"
                        value={exercise.duration || ''}
                        onChange={(e) => {
                          const val = parseInt(e.target.value);
                          handleExerciseChange(exerciseIndex, 'duration', isNaN(val) ? undefined : val);
                        }}
                      />
                    </div>
                    <div>
                      <Label>Rest (sec)</Label>
                      <Input
                        type="number"
                        min="0"
                        value={exercise.restTime || ''}
                        onChange={(e) => {
                          const val = parseInt(e.target.value);
                          handleExerciseChange(exerciseIndex, 'restTime', isNaN(val) ? undefined : val);
                        }}
                      />
                    </div>
                  </div>

                  <div>
                    <div className="flex justify-between items-center mb-2">
                      <Label>Instructions</Label>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => handleAddInstruction(exerciseIndex)}
                      >
                        <Plus className="h-4 w-4" />
                      </Button>
                    </div>
                    {exercise.instructions.map((instruction, instructionIndex) => (
                      <div key={instructionIndex} className="flex gap-2 mb-2">
                        <Input
                          value={instruction}
                          onChange={(e) =>
                            handleInstructionChange(exerciseIndex, instructionIndex, e.target.value)
                          }
                          placeholder={`Step ${instructionIndex + 1}`}
                        />
                        {exercise.instructions.length > 1 && (
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => handleRemoveInstruction(exerciseIndex, instructionIndex)}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        )}
                      </div>
                    ))}
                  </div>

                  <div>
                    <Label>Video URL (optional)</Label>
                    <Input
                      value={exercise.videoUrl}
                      onChange={(e) => handleExerciseChange(exerciseIndex, 'videoUrl', e.target.value)}
                      placeholder="https://youtube.com/..."
                    />
                  </div>
                </div>
              </Card>
            ))}
          </CardContent>
        </Card>

        {/* Submit Button */}
        <div className="flex justify-end space-x-4">
          <Button type="button" variant="outline" onClick={() => router.back()}>
            Cancel
          </Button>
          <Button type="submit" disabled={saving}>
            {saving ? (
              <>
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2" />
                Saving...
              </>
            ) : (
              <>
                <Save className="mr-2 h-4 w-4" />
                Save Changes
              </>
            )}
          </Button>
        </div>
      </form>
    </div>
  );
}
