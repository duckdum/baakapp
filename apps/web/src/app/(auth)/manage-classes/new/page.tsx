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
import { ArrowLeft } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { authService } from '@/lib/auth-service';
import { toast } from 'sonner';

interface Studio {
  id: string;
  name: string;
  city: string;
  address: string;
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

export default function NewClassPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [studios, setStudios] = useState<Studio[]>([]);
  const [loadingStudios, setLoadingStudios] = useState(true);

  // Form state
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [type, setType] = useState('');
  const [studioId, setStudioId] = useState('');
  const [startTime, setStartTime] = useState('');
  const [endTime, setEndTime] = useState('');
  const [maxCapacity, setMaxCapacity] = useState('');

  useEffect(() => {
    fetchStudios();
  }, []);

  const fetchStudios = async () => {
    try {
      const response = await authService.authenticatedFetch(
        `${process.env.NEXT_PUBLIC_API_URL}/api/studios`
      );

      if (response.ok) {
        const data = await response.json();
        setStudios(data);
      } else {
        toast.error('Failed to load studios');
      }
    } catch (error) {
      console.error('Error fetching studios:', error);
      toast.error('Failed to load studios');
    } finally {
      setLoadingStudios(false);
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
      const payload = {
        name,
        description: description || undefined,
        type,
        studioId,
        startTime: new Date(startTime).toISOString(),
        endTime: new Date(endTime).toISOString(),
        maxCapacity: parseInt(maxCapacity),
      };

      console.log('Creating class with payload:', payload);

      const response = await authService.authenticatedFetch(
        `${process.env.NEXT_PUBLIC_API_URL}/api/classes`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(payload),
        }
      );

      if (response.ok) {
        toast.success('Class created successfully');
        router.push('/manage-classes');
      } else {
        const errorData = await response.json();
        console.error('Class creation error:', errorData);

        // Handle Zod validation errors (array format)
        if (Array.isArray(errorData.error)) {
          const errorMessages = errorData.error.map((err: any) =>
            `${err.path?.join('.')}: ${err.message}`
          ).join(', ');
          toast.error(`Validation error: ${errorMessages}`);
        } else if (typeof errorData.error === 'string') {
          toast.error(errorData.error);
        } else {
          toast.error(errorData.error?.message || 'Failed to create class');
        }
      }
    } catch (error) {
      console.error('Error creating class:', error);
      toast.error('Failed to create class');
    } finally {
      setLoading(false);
    }
  };

  if (loadingStudios) {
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
            <h1 className="text-3xl font-bold tracking-tight">Create New Class</h1>
            <p className="text-muted-foreground">
              Schedule a new fitness class for your students
            </p>
          </div>
        </div>

        {/* Form */}
        <Card>
          <CardHeader>
            <CardTitle>Class Details</CardTitle>
            <CardDescription>
              Fill in the information below to create a new class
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
              <div className="flex gap-4 justify-end pt-4">
                <Link href="/manage-classes">
                  <Button type="button" variant="outline" disabled={loading}>
                    Cancel
                  </Button>
                </Link>
                <Button type="submit" disabled={loading}>
                  {loading ? 'Creating...' : 'Create Class'}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}
