'use client';

import { useState, useEffect } from 'react';
import { DashboardLayout } from '@/components/layout/dashboard-layout';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Calendar,
  Clock,
  Users,
  MapPin,
  Plus,
  Edit,
  Trash2,
  AlertCircle
} from 'lucide-react';
import Link from 'next/link';
import { authService } from '@/lib/auth-service';
import { toast } from 'sonner';
import { format } from 'date-fns';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';

interface ClassItem {
  id: string;
  name: string;
  description: string | null;
  type: string;
  startTime: string;
  endTime: string;
  maxCapacity: number;
  bookedSpots: number;
  availableSpots: number;
  studio: {
    id: string;
    name: string;
    address: string;
    city: string;
  };
  bookings: Array<{
    id: string;
    user: {
      id: string;
      firstName: string;
      lastName: string;
      email: string;
      profileImage: string | null;
    };
  }>;
}

export default function ManageClasses() {
  const [classes, setClasses] = useState<ClassItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [classToDelete, setClassToDelete] = useState<ClassItem | null>(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    fetchClasses();
  }, []);

  const fetchClasses = async () => {
    try {
      const response = await authService.authenticatedFetch(
        `${process.env.NEXT_PUBLIC_API_URL}/api/classes/my/taught`
      );

      if (response.ok) {
        const data = await response.json();
        setClasses(data);
      } else {
        toast.error('Failed to load your classes');
      }
    } catch (error) {
      console.error('Error fetching classes:', error);
      toast.error('Failed to load your classes');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteClick = (classItem: ClassItem) => {
    setClassToDelete(classItem);
    setDeleteDialogOpen(true);
  };

  const handleDeleteConfirm = async () => {
    if (!classToDelete) return;

    setDeleting(true);
    try {
      const response = await authService.authenticatedFetch(
        `${process.env.NEXT_PUBLIC_API_URL}/api/classes/${classToDelete.id}`,
        {
          method: 'DELETE',
        }
      );

      if (response.ok) {
        toast.success('Class deleted successfully');
        setDeleteDialogOpen(false);
        setClassToDelete(null);
        // Refresh classes list
        await fetchClasses();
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

  const getTypeColor = (type: string) => {
    const colors: Record<string, string> = {
      YOGA: 'bg-purple-100 text-purple-800',
      PILATES: 'bg-pink-100 text-pink-800',
      STRENGTH: 'bg-blue-100 text-blue-800',
      CARDIO: 'bg-red-100 text-red-800',
      HIIT: 'bg-orange-100 text-orange-800',
      CROSSFIT: 'bg-green-100 text-green-800',
      BOXING: 'bg-gray-100 text-gray-800',
      DANCE: 'bg-yellow-100 text-yellow-800',
      OTHER: 'bg-gray-100 text-gray-800',
    };
    return colors[type] || colors.OTHER;
  };

  const getStatusBadge = (classItem: ClassItem) => {
    const now = new Date();
    const startTime = new Date(classItem.startTime);

    if (startTime < now) {
      return <Badge variant="secondary">Past</Badge>;
    } else if (classItem.availableSpots === 0) {
      return <Badge className="bg-orange-100 text-orange-800">Full</Badge>;
    } else {
      return <Badge className="bg-green-100 text-green-800">Open</Badge>;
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
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-gray-900 dark:text-white">Manage Classes</h1>
            <p className="text-gray-600 dark:text-gray-300">
              Create and manage your fitness classes
            </p>
          </div>
          <Link href="/manage-classes/new">
            <Button>
              <Plus className="mr-2 h-4 w-4" />
              Create Class
            </Button>
          </Link>
        </div>

        {/* Classes List */}
        {classes.length === 0 ? (
          <Card className="border-gray-200 dark:border-gray-600 bg-white dark:bg-slate-700">
            <CardContent className="flex flex-col items-center justify-center py-12">
              <Calendar className="h-12 w-12 text-gray-400 dark:text-gray-500 mb-4" />
              <h3 className="text-lg font-semibold mb-2 text-gray-900 dark:text-white">No classes yet</h3>
              <p className="text-sm text-gray-600 dark:text-gray-300 mb-4">
                Get started by creating your first class
              </p>
              <Link href="/manage-classes/new">
                <Button>
                  <Plus className="mr-2 h-4 w-4" />
                  Create Your First Class
                </Button>
              </Link>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-4">
            {classes.map((classItem) => (
              <Card key={classItem.id} className="border-gray-200 dark:border-gray-600 bg-white dark:bg-slate-700">
                <CardHeader>
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-2">
                        <CardTitle className="text-gray-900 dark:text-white">{classItem.name}</CardTitle>
                        <Badge className={getTypeColor(classItem.type)}>
                          {classItem.type}
                        </Badge>
                        {getStatusBadge(classItem)}
                      </div>
                      {classItem.description && (
                        <CardDescription className="text-gray-600 dark:text-gray-300">{classItem.description}</CardDescription>
                      )}
                    </div>
                    <div className="flex gap-2">
                      <Link href={`/manage-classes/${classItem.id}/edit`}>
                        <Button variant="outline" size="sm">
                          <Edit className="h-4 w-4" />
                        </Button>
                      </Link>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleDeleteClick(classItem)}
                        disabled={classItem.bookedSpots > 0}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="grid gap-4 md:grid-cols-2">
                    <div className="space-y-2">
                      <div className="flex items-center gap-2 text-sm text-gray-700 dark:text-gray-300">
                        <Calendar className="h-4 w-4 text-gray-500 dark:text-gray-400" />
                        <span>{format(new Date(classItem.startTime), 'EEEE, MMMM d, yyyy')}</span>
                      </div>
                      <div className="flex items-center gap-2 text-sm text-gray-700 dark:text-gray-300">
                        <Clock className="h-4 w-4 text-gray-500 dark:text-gray-400" />
                        <span>
                          {format(new Date(classItem.startTime), 'h:mm a')} -{' '}
                          {format(new Date(classItem.endTime), 'h:mm a')}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 text-sm text-gray-700 dark:text-gray-300">
                        <MapPin className="h-4 w-4 text-gray-500 dark:text-gray-400" />
                        <span>{classItem.studio.name} - {classItem.studio.city}</span>
                      </div>
                    </div>
                    <div className="space-y-2">
                      <div className="flex items-center gap-2 text-sm text-gray-700 dark:text-gray-300">
                        <Users className="h-4 w-4 text-gray-500 dark:text-gray-400" />
                        <span>
                          {classItem.bookedSpots} / {classItem.maxCapacity} participants
                        </span>
                      </div>
                      {classItem.bookedSpots > 0 && (
                        <div className="text-sm text-gray-600 dark:text-gray-400">
                          {classItem.availableSpots} spots remaining
                        </div>
                      )}
                      {classItem.bookedSpots > 0 && (
                        <div className="flex items-center gap-2 text-sm text-amber-600">
                          <AlertCircle className="h-4 w-4" />
                          <span>Cannot delete - has bookings</span>
                        </div>
                      )}
                    </div>
                  </div>

                  {classItem.bookings.length > 0 && (
                    <div className="mt-4 pt-4 border-t border-gray-200 dark:border-gray-600">
                      <h4 className="text-sm font-semibold mb-2 text-gray-900 dark:text-white">Participants:</h4>
                      <div className="flex flex-wrap gap-2">
                        {classItem.bookings.slice(0, 5).map((booking) => (
                          <Badge key={booking.id} variant="secondary">
                            {booking.user.firstName} {booking.user.lastName}
                          </Badge>
                        ))}
                        {classItem.bookings.length > 5 && (
                          <Badge variant="secondary">
                            +{classItem.bookings.length - 5} more
                          </Badge>
                        )}
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        {/* Delete Confirmation Dialog */}
        <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Delete Class</AlertDialogTitle>
              <AlertDialogDescription>
                Are you sure you want to delete "{classToDelete?.name}"? This action cannot be undone.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel disabled={deleting}>Cancel</AlertDialogCancel>
              <AlertDialogAction
                onClick={handleDeleteConfirm}
                disabled={deleting}
                className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              >
                {deleting ? 'Deleting...' : 'Delete'}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </DashboardLayout>
  );
}
