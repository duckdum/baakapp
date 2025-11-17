'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { format } from 'date-fns';
import { Calendar, Clock, MapPin, Users, CheckCircle, XCircle, Dumbbell } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { authService } from '@/lib/auth-service';
import { toast } from 'sonner';

interface Booking {
  id: string;
  status: string;
  createdAt: string;
  class: {
    id: string;
    name: string;
    description?: string;
    type: string;
    startTime: string;
    endTime: string;
    maxCapacity: number;
    instructor: {
      id: string;
      firstName: string;
      lastName: string;
      profileImage?: string;
    };
    studio: {
      id: string;
      name: string;
      address: string;
      city: string;
    };
  };
}

interface TeachingClass {
  id: string;
  name: string;
  description?: string;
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
    status: string;
    user: {
      id: string;
      firstName: string;
      lastName: string;
      email: string;
      profileImage?: string;
    };
  }>;
}

const CLASS_TYPE_COLORS: Record<string, string> = {
  YOGA: 'bg-purple-100 text-purple-800',
  PILATES: 'bg-pink-100 text-pink-800',
  STRENGTH: 'bg-red-100 text-red-800',
  CARDIO: 'bg-blue-100 text-blue-800',
  HIIT: 'bg-orange-100 text-orange-800',
  CROSSFIT: 'bg-yellow-100 text-yellow-800',
  BOXING: 'bg-gray-100 text-gray-800',
  DANCE: 'bg-green-100 text-green-800',
  OTHER: 'bg-slate-100 text-slate-800',
};

const STATUS_COLORS: Record<string, string> = {
  CONFIRMED: 'bg-green-100 text-green-800',
  WAITLISTED: 'bg-orange-100 text-orange-800',
  CANCELLED: 'bg-gray-100 text-gray-800',
};

export default function MyBookingsPage() {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [upcoming, setUpcoming] = useState<Booking[]>([]);
  const [past, setPast] = useState<Booking[]>([]);
  const [teachingClasses, setTeachingClasses] = useState<TeachingClass[]>([]);
  const [upcomingTeaching, setUpcomingTeaching] = useState<TeachingClass[]>([]);
  const [pastTeaching, setPastTeaching] = useState<TeachingClass[]>([]);
  const [loading, setLoading] = useState(true);
  const [cancelling, setCancelling] = useState<string | null>(null);
  const [userRole, setUserRole] = useState<string | null>(null);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      // Get user info to determine role
      const user = authService.getUser();
      setUserRole(user?.role || null);

      if (user?.role === 'TRAINER') {
        // Fetch teaching classes for trainers
        const response = await authService.authenticatedFetch(
          `${process.env.NEXT_PUBLIC_API_URL}/api/classes/my/taught`
        );

        if (response.ok) {
          const data = await response.json();
          const now = new Date();
          const classes = data || [];

          setTeachingClasses(classes);
          setUpcomingTeaching(classes.filter((c: TeachingClass) => new Date(c.startTime) >= now));
          setPastTeaching(classes.filter((c: TeachingClass) => new Date(c.startTime) < now));
        } else {
          toast.error('Failed to fetch your classes');
        }
      } else {
        // Fetch bookings for clients
        const response = await authService.authenticatedFetch(
          `${process.env.NEXT_PUBLIC_API_URL}/api/classes/my/bookings`
        );

        if (response.ok) {
          const data = await response.json();
          setBookings(data.bookings || []);
          setUpcoming(data.upcoming || []);
          setPast(data.past || []);
        } else {
          toast.error('Failed to fetch bookings');
        }
      }
    } catch (error) {
      console.error('Error fetching data:', error);
      toast.error('Failed to fetch data');
    } finally {
      setLoading(false);
    }
  };

  const handleCancelBooking = async (classId: string) => {
    setCancelling(classId);
    try {
      const response = await authService.authenticatedFetch(
        `${process.env.NEXT_PUBLIC_API_URL}/api/classes/${classId}/book`,
        {
          method: 'DELETE',
        }
      );

      if (response.ok) {
        toast.success('Booking cancelled successfully');
        await fetchData();
      } else {
        const error = await response.json();
        toast.error(error.error || 'Failed to cancel booking');
      }
    } catch (error) {
      console.error('Error cancelling booking:', error);
      toast.error('Failed to cancel booking');
    } finally {
      setCancelling(null);
    }
  };

  const TeachingClassCard = ({ classItem }: { classItem: TeachingClass }) => (
    <Card className="hover:shadow-md transition-shadow">
      <CardHeader>
        <div className="flex items-start justify-between mb-2">
          <div className="flex-1">
            <CardTitle className="text-xl mb-1">{classItem.name}</CardTitle>
            {classItem.description && (
              <CardDescription className="line-clamp-1">
                {classItem.description}
              </CardDescription>
            )}
          </div>
          <Badge className={CLASS_TYPE_COLORS[classItem.type] || CLASS_TYPE_COLORS.OTHER}>
            {classItem.type}
          </Badge>
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          {/* Date & Time */}
          <div className="flex items-center text-sm">
            <Calendar className="h-4 w-4 mr-2 text-muted-foreground" />
            <span>{format(new Date(classItem.startTime), 'EEE, MMM d, yyyy')}</span>
          </div>

          <div className="flex items-center text-sm">
            <Clock className="h-4 w-4 mr-2 text-muted-foreground" />
            <span>
              {format(new Date(classItem.startTime), 'h:mm a')} -{' '}
              {format(new Date(classItem.endTime), 'h:mm a')}
            </span>
          </div>

          {/* Location */}
          <div className="flex items-center text-sm">
            <MapPin className="h-4 w-4 mr-2 text-muted-foreground" />
            <span className="truncate">
              {classItem.studio.name}, {classItem.studio.city}
            </span>
          </div>

          {/* Participants */}
          <div className="flex items-center text-sm">
            <Users className="h-4 w-4 mr-2 text-muted-foreground" />
            <span>
              {classItem.bookedSpots} / {classItem.maxCapacity} participants
            </span>
          </div>

          {/* Participant List */}
          {classItem.bookings.length > 0 && (
            <div className="pt-2 border-t">
              <p className="text-sm font-medium mb-2">Participants:</p>
              <div className="space-y-1">
                {classItem.bookings.slice(0, 3).map((booking) => (
                  <div key={booking.id} className="text-sm text-muted-foreground">
                    {booking.user.firstName} {booking.user.lastName}
                  </div>
                ))}
                {classItem.bookings.length > 3 && (
                  <p className="text-sm text-muted-foreground">
                    +{classItem.bookings.length - 3} more
                  </p>
                )}
              </div>
            </div>
          )}

          {/* Actions */}
          <div className="pt-4">
            <Link href={`/manage-classes/${classItem.id}/edit`} className="w-full">
              <Button variant="outline" className="w-full">
                <Dumbbell className="h-4 w-4 mr-2" />
                Manage Class
              </Button>
            </Link>
          </div>
        </div>
      </CardContent>
    </Card>
  );

  const BookingCard = ({ booking }: { booking: Booking }) => (
    <Card className="hover:shadow-md transition-shadow">
      <CardHeader>
        <div className="flex items-start justify-between mb-2">
          <div className="flex-1">
            <CardTitle className="text-xl mb-1">{booking.class.name}</CardTitle>
            {booking.class.description && (
              <CardDescription className="line-clamp-1">
                {booking.class.description}
              </CardDescription>
            )}
          </div>
          <div className="flex gap-2 ml-4">
            <Badge className={CLASS_TYPE_COLORS[booking.class.type] || CLASS_TYPE_COLORS.OTHER}>
              {booking.class.type}
            </Badge>
            <Badge className={STATUS_COLORS[booking.status]}>
              {booking.status}
            </Badge>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          {/* Instructor */}
          <div className="flex items-center text-sm">
            <Users className="h-4 w-4 mr-2 text-muted-foreground" />
            <span>
              Instructor: {booking.class.instructor.firstName} {booking.class.instructor.lastName}
            </span>
          </div>

          {/* Date & Time */}
          <div className="flex items-center text-sm">
            <Calendar className="h-4 w-4 mr-2 text-muted-foreground" />
            <span>{format(new Date(booking.class.startTime), 'EEE, MMM d, yyyy')}</span>
          </div>

          <div className="flex items-center text-sm">
            <Clock className="h-4 w-4 mr-2 text-muted-foreground" />
            <span>
              {format(new Date(booking.class.startTime), 'h:mm a')} -{' '}
              {format(new Date(booking.class.endTime), 'h:mm a')}
            </span>
          </div>

          {/* Location */}
          <div className="flex items-center text-sm">
            <MapPin className="h-4 w-4 mr-2 text-muted-foreground" />
            <span className="truncate">
              {booking.class.studio.name}, {booking.class.studio.city}
            </span>
          </div>

          {/* Actions */}
          <div className="pt-4 flex gap-2">
            <Link href={`/classes/${booking.class.id}`} className="flex-1">
              <Button variant="outline" className="w-full">
                View Details
              </Button>
            </Link>
            {booking.status !== 'CANCELLED' && (
              <Button
                variant="destructive"
                onClick={() => handleCancelBooking(booking.class.id)}
                disabled={cancelling === booking.class.id}
                className="flex-1"
              >
                {cancelling === booking.class.id ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2" />
                    Cancelling...
                  </>
                ) : (
                  <>
                    <XCircle className="h-4 w-4 mr-2" />
                    Cancel
                  </>
                )}
              </Button>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );

  if (loading) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="flex items-center justify-center min-h-[400px]">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-2">
          {userRole === 'TRAINER' ? 'My Classes' : 'My Bookings'}
        </h1>
        <p className="text-muted-foreground">
          {userRole === 'TRAINER'
            ? 'View and manage the classes you teach'
            : 'View and manage your class bookings'}
        </p>
      </div>

      <Tabs defaultValue="upcoming" className="space-y-6">
        <TabsList>
          <TabsTrigger value="upcoming">
            Upcoming ({userRole === 'TRAINER' ? upcomingTeaching.length : upcoming.length})
          </TabsTrigger>
          <TabsTrigger value="past">
            Past ({userRole === 'TRAINER' ? pastTeaching.length : past.length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="upcoming" className="space-y-4">
          {userRole === 'TRAINER' ? (
            upcomingTeaching.length === 0 ? (
              <Card>
                <CardContent className="flex flex-col items-center justify-center py-12">
                  <Calendar className="h-12 w-12 text-muted-foreground mb-4" />
                  <h3 className="text-lg font-semibold mb-2">No upcoming classes</h3>
                  <p className="text-muted-foreground text-center mb-4">
                    You don't have any upcoming classes scheduled.
                  </p>
                  <Link href="/manage-classes/new">
                    <Button>
                      Create New Class
                    </Button>
                  </Link>
                </CardContent>
              </Card>
            ) : (
              <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                {upcomingTeaching.map((classItem) => (
                  <TeachingClassCard key={classItem.id} classItem={classItem} />
                ))}
              </div>
            )
          ) : (
            upcoming.length === 0 ? (
              <Card>
                <CardContent className="flex flex-col items-center justify-center py-12">
                  <Calendar className="h-12 w-12 text-muted-foreground mb-4" />
                  <h3 className="text-lg font-semibold mb-2">No upcoming bookings</h3>
                  <p className="text-muted-foreground text-center mb-4">
                    You don't have any upcoming class bookings.
                  </p>
                  <Link href="/classes">
                    <Button>
                      Browse Classes
                    </Button>
                  </Link>
                </CardContent>
              </Card>
            ) : (
              <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                {upcoming.map((booking) => (
                  <BookingCard key={booking.id} booking={booking} />
                ))}
              </div>
            )
          )}
        </TabsContent>

        <TabsContent value="past" className="space-y-4">
          {userRole === 'TRAINER' ? (
            pastTeaching.length === 0 ? (
              <Card>
                <CardContent className="flex flex-col items-center justify-center py-12">
                  <CheckCircle className="h-12 w-12 text-muted-foreground mb-4" />
                  <h3 className="text-lg font-semibold mb-2">No past classes</h3>
                  <p className="text-muted-foreground text-center">
                    Your past classes will appear here.
                  </p>
                </CardContent>
              </Card>
            ) : (
              <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                {pastTeaching.map((classItem) => (
                  <TeachingClassCard key={classItem.id} classItem={classItem} />
                ))}
              </div>
            )
          ) : (
            past.length === 0 ? (
              <Card>
                <CardContent className="flex flex-col items-center justify-center py-12">
                  <CheckCircle className="h-12 w-12 text-muted-foreground mb-4" />
                  <h3 className="text-lg font-semibold mb-2">No past bookings</h3>
                  <p className="text-muted-foreground text-center">
                    Your past class bookings will appear here.
                  </p>
                </CardContent>
              </Card>
            ) : (
              <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                {past.map((booking) => (
                  <BookingCard key={booking.id} booking={booking} />
                ))}
              </div>
            )
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
