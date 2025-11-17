'use client';

import { useState, useEffect } from 'react';
import { DashboardLayout } from '@/components/layout/dashboard-layout';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { AlertTriangle, ArrowLeft, Trash2 } from 'lucide-react';
import Link from 'next/link';
import { useRouter, useParams } from 'next/navigation';
import { authService } from '@/lib/auth-service';
import { toast } from 'sonner';

interface Studio {
  id: string;
  name: string;
  city: string;
  address: string;
}

interface ClassData {
  id: string;
  name: string;
  description: string | null;
  type: string;
  studioId: string;
  startTime: string;
  endTime: string;
  maxCapacity: number;
}

const CLASS_TYPES = [
  'YOGA',
  'PILATES',
  'STRENGTH',
  'CARDIO',
  'HIIT',
  'CROSSFIT',
  'BOXING',
  'DANCE',
  'OTHER',
];

export default function EditClassPage() {
  const router = useRouter();
  const params = useParams();
  const classId = params.id as string;

  const [loading, setLoading] = useState(false);
  const [studios, setStudios] = useState<Studio[]>([]);
  const [loadingData, setLoadingData] = useState(true);
  const [bookedSpots, setBookedSpots] = useState(0);
  const [deleting, setDeleting] = useState(false);

  // Form state
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [type, setType] = useState('');
  const [studioId, setStudioId] = useState('');
  const [startTime, setStartTime] = useState('');
  const [endTime, setEndTime] = useState('');
  const [maxCapacity, setMaxCapacity] = useState('');

  useEffect(() => {
    fetchData();
  }, [classId]);

  const fetchData = async () => {
    try {
      // Fetch studios and class data in parallel
      const [studiosResponse, classResponse] = await Promise.all([
        authService.authenticatedFetch(
          `${process.env.NEXT_PUBLIC_API_URL}/api/studios`
        ),
        authService.authenticatedFetch(
          `${process.env.NEXT_PUBLIC_API_URL}/api/classes/${classId}`
        ),
      ]);

      if (studiosResponse.ok) {
        const studiosData = await studiosResponse.json();
        setStudios(studiosData);
      } else {
        toast.error('Failed to load studios');
      }

      if (classResponse.ok) {
        const classData: any = await classResponse.json();

        // Populate form with existing data
        setName(classData.name);
        setDescription(classData.description || '');
        setType(classData.type);
        setStudioId(classData.studioId);
        setBookedSpots(classData.bookedSpots || 0);

        // Convert ISO strings to datetime-local format
        setStartTime(new Date(classData.startTime).toISOString().slice(0, 16));
        setEndTime(new Date(classData.endTime).toISOString().slice(0, 16));
        setMaxCapacity(classData.maxCapacity.toString());
      } else {
        toast.error('Failed to load class data');
        router.push('/manage-classes');
      }
    } catch (error) {
      console.error('Error fetching data:', error);
      toast.error('Failed to load data');
      router.push('/manage-classes');
    } finally {
      setLoadingData(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // Validation
    if (!name || !type || !studioId || !startTime || !endTime || !maxCapacity) {
      toast.error('Please fill in all required fields');
      return;
    }

    if (new Date(endTime) <= new Date(startTime)) {
      toast.error('End time must be after start time');
      return;
    }

    if (parseInt(maxCapacity) <= 0) {
      toast.error('Max capacity must be greater than 0');
      return;
    }

    setLoading(true);
    try {
      const response = await authService.authenticatedFetch(
        `${process.env.NEXT_PUBLIC_API_URL}/api/classes/${classId}`,
        {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            name,
            description: description || null,
            type,
            studioId,
            startTime: new Date(startTime).toISOString(),
            endTime: new Date(endTime).toISOString(),
            maxCapacity: parseInt(maxCapacity),
          }),
        }
      );

      if (response.ok) {
        toast.success('Class updated successfully');
        router.push('/manage-classes');
      } else {
        const errorData = await response.json();
        const errorMessage = typeof errorData.error === 'string'
          ? errorData.error
          : (errorData.error?.message || 'Failed to update class');
        toast.error(errorMessage);
      }
    } catch (error) {
      console.error('Error updating class:', error);
      toast.error('Failed to update class');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async () => {
    setDeleting(true);
    try {
      const response = await authService.authenticatedFetch(
        `${process.env.NEXT_PUBLIC_API_URL}/api/classes/${classId}`,
        {
          method: 'DELETE',
        }
      );

      if (response.ok) {
        toast.success('Class deleted successfully');
        router.push('/manage-classes');
      } else {
        const errorData = await response.json();
        toast.error(errorData.error || 'Failed to delete class');
      }
    } catch (error) {
      console.error('Error deleting class:', error);
      toast.error('Failed to delete class');
    } finally {
      setDeleting(false);
    }
  };

  if (loadingData) {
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
        <div className="flex items-center gap-4">
          <Link href="/manage-classes">
            <Button variant="outline" size="icon">
              <ArrowLeft className="h-4 w-4" />
            </Button>
          </Link>
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Edit Class</h1>
            <p className="text-muted-foreground">
              Update your class information
            </p>
          </div>
        </div>

        {/* Form */}
        <Card>
          <CardHeader>
            <CardTitle>Class Details</CardTitle>
            <CardDescription>
              Modify the information below to update your class
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Name */}
              <div className="space-y-2">
                <Label htmlFor="name">
                  Class Name <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="name"
                  placeholder="e.g., Morning Yoga Flow"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                />
              </div>

              {/* Description */}
              <div className="space-y-2">
                <Label htmlFor="description">Description</Label>
                <Textarea
                  id="description"
                  placeholder="Describe what students can expect from this class..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  rows={4}
                />
              </div>

              {/* Type and Studio */}
              <div className="grid gap-6 md:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="type">
                    Class Type <span className="text-destructive">*</span>
                  </Label>
                  <Select value={type} onValueChange={setType} required>
                    <SelectTrigger id="type">
                      <SelectValue placeholder="Select class type" />
                    </SelectTrigger>
                    <SelectContent>
                      {CLASS_TYPES.map((classType) => (
                        <SelectItem key={classType} value={classType}>
                          {classType}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="studio">
                    Studio <span className="text-destructive">*</span>
                  </Label>
                  <Select value={studioId} onValueChange={setStudioId} required>
                    <SelectTrigger id="studio">
                      <SelectValue placeholder="Select studio" />
                    </SelectTrigger>
                    <SelectContent>
                      {studios.map((studio) => (
                        <SelectItem key={studio.id} value={studio.id}>
                          {studio.name} - {studio.city}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {/* Start and End Time */}
              <div className="grid gap-6 md:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="startTime">
                    Start Time <span className="text-destructive">*</span>
                  </Label>
                  <Input
                    id="startTime"
                    type="datetime-local"
                    value={startTime}
                    onChange={(e) => setStartTime(e.target.value)}
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="endTime">
                    End Time <span className="text-destructive">*</span>
                  </Label>
                  <Input
                    id="endTime"
                    type="datetime-local"
                    value={endTime}
                    onChange={(e) => setEndTime(e.target.value)}
                    required
                  />
                </div>
              </div>

              {/* Max Capacity */}
              <div className="space-y-2">
                <Label htmlFor="maxCapacity">
                  Max Capacity <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="maxCapacity"
                  type="number"
                  min="1"
                  placeholder="e.g., 20"
                  value={maxCapacity}
                  onChange={(e) => setMaxCapacity(e.target.value)}
                  required
                />
                <p className="text-sm text-muted-foreground">
                  Maximum number of participants for this class
                </p>
              </div>

              {/* Actions */}
              <div className="flex gap-4 justify-between pt-4 border-t border-gray-200 dark:border-gray-600">
                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <Button
                      type="button"
                      variant="destructive"
                      disabled={loading || deleting || bookedSpots > 0}
                    >
                      <Trash2 className="mr-2 h-4 w-4" />
                      Delete Class
                    </Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>Delete Class</AlertDialogTitle>
                      <AlertDialogDescription>
                        Are you sure you want to delete "{name}"? This action cannot be undone.
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel disabled={deleting}>Cancel</AlertDialogCancel>
                      <AlertDialogAction
                        onClick={handleDelete}
                        disabled={deleting}
                        className="bg-red-600 hover:bg-red-700"
                      >
                        {deleting ? 'Deleting...' : 'Delete'}
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>

                <div className="flex gap-4">
                  <Link href="/manage-classes">
                    <Button type="button" variant="outline" disabled={loading || deleting}>
                      Cancel
                    </Button>
                  </Link>
                  <Button type="submit" disabled={loading || deleting}>
                    {loading ? 'Updating...' : 'Update Class'}
                  </Button>
                </div>
              </div>

              {bookedSpots > 0 && (
                <p className="text-sm text-amber-600 dark:text-amber-400 flex items-center gap-2">
                  <AlertTriangle className="h-4 w-4" />
                  Cannot delete - {bookedSpots} participant{bookedSpots !== 1 ? 's' : ''} booked
                </p>
              )}
            </form>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}
