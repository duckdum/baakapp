'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { format } from 'date-fns';
import { Calendar, Clock, MapPin, Users, ArrowLeft, CheckCircle, XCircle } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { authService } from '@/lib/auth-service';
import { toast } from 'sonner';

interface ClassDetails {
  id: string;
  name: string;
  description?: string;
  type: string;
  startTime: string;
  endTime: string;
  maxCapacity: number;
  bookedSpots: number;
  availableSpots: number;
  instructor: {
    id: string;
    firstName: string;
    lastName: string;
    profileImage?: string;
    email: string;
  };
  studio: {
    id: string;
    name: string;
    description?: string;
    address: string;
    city: string;
    state: string;
    zipCode: string;
    phoneNumber?: string;
    website?: string;
  };
  bookings: Array<{
    user: {
      id: string;
      firstName: string;
      lastName: string;
      profileImage?: string;
    };
  }>;
  userBooking?: {
    id: string;
    status: string;
    createdAt: string;
  };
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

export default function ClassDetailsPage() {
  const params = useParams();
  const router = useRouter();
  const [classDetails, setClassDetails] = useState<ClassDetails | null>(null);
  const [loading, setLoading] = useState(true);
  const [booking, setBooking] = useState(false);

  useEffect(() => {
    fetchClassDetails();
  }, [params.id]);

  const fetchClassDetails = async () => {
    try {
      const response = await authService.authenticatedFetch(
        `${process.env.NEXT_PUBLIC_API_URL}/api/classes/${params.id}`
      );

      if (response.ok) {
        const data = await response.json();
        setClassDetails(data);
      } else {
        toast.error('Failed to fetch class details');
        router.push('/classes');
      }
    } catch (error) {
      console.error('Error fetching class details:', error);
      toast.error('Failed to fetch class details');
    } finally {
      setLoading(false);
    }
  };

  const handleBookClass = async () => {
    if (!classDetails) return;

    setBooking(true);
    try {
      const response = await authService.authenticatedFetch(
        `${process.env.NEXT_PUBLIC_API_URL}/api/classes/${params.id}/book`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
        }
      );

      if (response.ok) {
        const data = await response.json();
        toast.success(data.message || 'Class booked successfully!');
        await fetchClassDetails(); // Refresh class details
      } else {
        const error = await response.json();
        toast.error(error.error || 'Failed to book class');
      }
    } catch (error) {
      console.error('Error booking class:', error);
      toast.error('Failed to book class');
    } finally {
      setBooking(false);
    }
  };

  const handleCancelBooking = async () => {
    if (!classDetails) return;

    setBooking(true);
    try {
      const response = await authService.authenticatedFetch(
        `${process.env.NEXT_PUBLIC_API_URL}/api/classes/${params.id}/book`,
        {
          method: 'DELETE',
        }
      );

      if (response.ok) {
        toast.success('Booking cancelled successfully');
        await fetchClassDetails(); // Refresh class details
      } else {
        const error = await response.json();
        toast.error(error.error || 'Failed to cancel booking');
      }
    } catch (error) {
      console.error('Error cancelling booking:', error);
      toast.error('Failed to cancel booking');
    } finally {
      setBooking(false);
    }
  };

  if (loading) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="flex items-center justify-center min-h-[400px]">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
        </div>
      </div>
    );
  }

  if (!classDetails) {
    return null;
  }

  const hasBooked = classDetails.userBooking && classDetails.userBooking.status !== 'CANCELLED';
  const isWaitlisted = classDetails.userBooking?.status === 'WAITLISTED';

  return (
    <div className="container mx-auto px-4 py-8">
      {/* Back Button */}
      <Button
        variant="ghost"
        onClick={() => router.back()}
        className="mb-6"
      >
        <ArrowLeft className="h-4 w-4 mr-2" />
        Back to Classes
      </Button>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Main Content */}
        <div className="lg:col-span-2 space-y-6">
          <Card>
            <CardHeader>
              <div className="flex items-start justify-between mb-2">
                <div>
                  <CardTitle className="text-3xl mb-2">{classDetails.name}</CardTitle>
                  {classDetails.description && (
                    <CardDescription className="text-base">
                      {classDetails.description}
                    </CardDescription>
                  )}
                </div>
                <Badge className={CLASS_TYPE_COLORS[classDetails.type] || CLASS_TYPE_COLORS.OTHER}>
                  {classDetails.type}
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Date & Time */}
              <div>
                <h3 className="font-semibold mb-3">Schedule</h3>
                <div className="space-y-2">
                  <div className="flex items-center">
                    <Calendar className="h-5 w-5 mr-3 text-muted-foreground" />
                    <span>{format(new Date(classDetails.startTime), 'EEEE, MMMM d, yyyy')}</span>
                  </div>
                  <div className="flex items-center">
                    <Clock className="h-5 w-5 mr-3 text-muted-foreground" />
                    <span>
                      {format(new Date(classDetails.startTime), 'h:mm a')} -{' '}
                      {format(new Date(classDetails.endTime), 'h:mm a')}
                    </span>
                  </div>
                </div>
              </div>

              {/* Location */}
              <div>
                <h3 className="font-semibold mb-3">Location</h3>
                <div className="flex items-start">
                  <MapPin className="h-5 w-5 mr-3 text-muted-foreground mt-0.5" />
                  <div>
                    <p className="font-medium">{classDetails.studio.name}</p>
                    <p className="text-sm text-muted-foreground">
                      {classDetails.studio.address}
                    </p>
                    <p className="text-sm text-muted-foreground">
                      {classDetails.studio.city}, {classDetails.studio.state} {classDetails.studio.zipCode}
                    </p>
                    {classDetails.studio.phoneNumber && (
                      <p className="text-sm text-muted-foreground mt-1">
                        {classDetails.studio.phoneNumber}
                      </p>
                    )}
                  </div>
                </div>
              </div>

              {/* Instructor */}
              <div>
                <h3 className="font-semibold mb-3">Instructor</h3>
                <div className="flex items-center">
                  <div className="h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center mr-3">
                    <Users className="h-6 w-6 text-primary" />
                  </div>
                  <div>
                    <p className="font-medium">
                      {classDetails.instructor.firstName} {classDetails.instructor.lastName}
                    </p>
                    <p className="text-sm text-muted-foreground">{classDetails.instructor.email}</p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Booking Status */}
          {hasBooked && (
            <Card className="border-green-200 bg-green-50">
              <CardContent className="pt-6">
                <div className="flex items-center gap-2 mb-4">
                  {isWaitlisted ? (
                    <>
                      <Clock className="h-5 w-5 text-orange-600" />
                      <span className="font-semibold text-orange-900">On Waitlist</span>
                    </>
                  ) : (
                    <>
                      <CheckCircle className="h-5 w-5 text-green-600" />
                      <span className="font-semibold text-green-900">Booked</span>
                    </>
                  )}
                </div>
                <p className="text-sm text-green-800 mb-4">
                  {isWaitlisted
                    ? "You're on the waitlist. We'll notify you if a spot opens up."
                    : 'Your spot is confirmed for this class!'}
                </p>
                <Button
                  onClick={handleCancelBooking}
                  disabled={booking}
                  variant="outline"
                  className="w-full"
                >
                  <XCircle className="h-4 w-4 mr-2" />
                  {booking ? 'Cancelling...' : 'Cancel Booking'}
                </Button>
              </CardContent>
            </Card>
          )}

          {/* Availability Card */}
          <Card>
            <CardHeader>
              <CardTitle>Availability</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm text-muted-foreground">Capacity</span>
                  <span className="font-semibold">
                    {classDetails.bookedSpots} / {classDetails.maxCapacity}
                  </span>
                </div>
                <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-primary transition-all"
                    style={{
                      width: `${(classDetails.bookedSpots / classDetails.maxCapacity) * 100}%`,
                    }}
                  />
                </div>
              </div>

              <div className="pt-2">
                <p className="text-sm text-muted-foreground">
                  {classDetails.availableSpots > 0 ? (
                    <>
                      <span className="font-semibold text-green-600">
                        {classDetails.availableSpots}
                      </span>{' '}
                      {classDetails.availableSpots === 1 ? 'spot' : 'spots'} available
                    </>
                  ) : (
                    <span className="font-semibold text-red-600">Class is full</span>
                  )}
                </p>
              </div>

              {!hasBooked && (
                <Button
                  onClick={handleBookClass}
                  disabled={booking}
                  className="w-full"
                  size="lg"
                >
                  {booking ? (
                    <>
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2" />
                      Booking...
                    </>
                  ) : classDetails.availableSpots > 0 ? (
                    'Book This Class'
                  ) : (
                    'Join Waitlist'
                  )}
                </Button>
              )}
            </CardContent>
          </Card>

          {/* Participants */}
          {classDetails.bookings.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle>Participants ({classDetails.bookings.length})</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  {classDetails.bookings.slice(0, 5).map((booking) => (
                    <div key={booking.user.id} className="flex items-center gap-3">
                      <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center">
                        <span className="text-xs font-medium text-primary">
                          {booking.user.firstName[0]}
                          {booking.user.lastName[0]}
                        </span>
                      </div>
                      <span className="text-sm">
                        {booking.user.firstName} {booking.user.lastName}
                      </span>
                    </div>
                  ))}
                  {classDetails.bookings.length > 5 && (
                    <p className="text-xs text-muted-foreground mt-2">
                      +{classDetails.bookings.length - 5} more
                    </p>
                  )}
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
