'use client';

import { useState, useEffect, useMemo } from 'react';
import { Calendar as BigCalendar, dateFnsLocalizer, View } from 'react-big-calendar';
import withDragAndDrop from 'react-big-calendar/lib/addons/dragAndDrop';
import { format, parse, startOfWeek, getDay } from 'date-fns';
import { enUS } from 'date-fns/locale';
import { DashboardLayout } from '@/components/layout/dashboard-layout';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { authService } from '@/lib/auth-service';
import { toast } from 'sonner';
import Link from 'next/link';
import { Trash2, Eye, Plus, Filter } from 'lucide-react';
import 'react-big-calendar/lib/css/react-big-calendar.css';
import 'react-big-calendar/lib/addons/dragAndDrop/styles.css';
import '../../calendar-styles.css';

const locales = {
  'en-US': enUS,
};

const localizer = dateFnsLocalizer({
  format,
  parse,
  startOfWeek,
  getDay,
  locales,
});

const DnDCalendar = withDragAndDrop(BigCalendar);

interface ClassEvent {
  id: string;
  title: string;
  start: Date;
  end: Date;
  resource: {
    type: string;
    studio: {
      name: string;
      city: string;
    };
    bookedSpots?: number;
    maxCapacity?: number;
    isTeaching: boolean;
  };
}

const CLASS_TYPE_COLORS: Record<string, string> = {
  YOGA: 'bg-purple-500',
  PILATES: 'bg-pink-500',
  STRENGTH: 'bg-red-500',
  CARDIO: 'bg-blue-500',
  HIIT: 'bg-orange-500',
  CROSSFIT: 'bg-yellow-500',
  BOXING: 'bg-gray-500',
  DANCE: 'bg-green-500',
  PERSONAL: 'bg-teal-500',
  WORKOUT: 'bg-indigo-500',
  OTHER: 'bg-slate-500',
};

export default function CalendarPage() {
  const [events, setEvents] = useState<ClassEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState<View>('month');
  const [date, setDate] = useState(new Date());
  const [userRole, setUserRole] = useState<string | null>(null);
  const [selectedEvent, setSelectedEvent] = useState<ClassEvent | null>(null);
  const [eventDialogOpen, setEventDialogOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [selectedSlot, setSelectedSlot] = useState<{ start: Date; end: Date } | null>(null);
  const [eventTypeFilter, setEventTypeFilter] = useState<string>('ALL');

  useEffect(() => {
    setLoading(true);
    fetchClasses();
  }, []);

  const fetchClasses = async () => {
    try {
      const user = authService.getUser();
      setUserRole(user?.role || null);

      let classEvents: ClassEvent[] = [];
      let sessionEvents: ClassEvent[] = [];
      let workoutEvents: ClassEvent[] = [];

      if (user?.role === 'TRAINER') {
        // Fetch teaching classes
        const classesResponse = await authService.authenticatedFetch(
          `${process.env.NEXT_PUBLIC_API_URL}/api/classes/my/taught`
        );

        if (classesResponse.ok) {
          const data = await classesResponse.json();
          classEvents = data.map((classItem: any) => ({
            id: `class-${classItem.id}`,
            title: classItem.name,
            start: new Date(classItem.startTime),
            end: new Date(classItem.endTime),
            resource: {
              type: classItem.type,
              studio: classItem.studio,
              bookedSpots: classItem.bookedSpots,
              maxCapacity: classItem.maxCapacity,
              isTeaching: true,
              isSession: false,
            },
          }));
        }

        // Fetch personal training sessions
        const sessionsResponse = await authService.authenticatedFetch(
          `${process.env.NEXT_PUBLIC_API_URL}/api/sessions`
        );

        if (sessionsResponse.ok) {
          const sessions = await sessionsResponse.json();
          sessionEvents = sessions.map((session: any) => ({
            id: `session-${session.id}`,
            title: `Personal Session - ${session.client.firstName} ${session.client.lastName}`,
            start: new Date(session.startTime),
            end: new Date(session.endTime),
            resource: {
              type: 'PERSONAL',
              studio: { name: session.location || 'Location TBD', city: '' },
              isTeaching: true,
              isSession: true,
              client: session.client,
              status: session.status,
            },
          }));
        }
      } else {
        // Fetch bookings
        const classesResponse = await authService.authenticatedFetch(
          `${process.env.NEXT_PUBLIC_API_URL}/api/classes/my/bookings`
        );

        if (classesResponse.ok) {
          const data = await classesResponse.json();
          classEvents = (data.bookings || []).map((booking: any) => ({
            id: `class-${booking.class.id}`,
            title: booking.class.name,
            start: new Date(booking.class.startTime),
            end: new Date(booking.class.endTime),
            resource: {
              type: booking.class.type,
              studio: booking.class.studio,
              isTeaching: false,
              isSession: false,
            },
          }));
        }

        // Fetch personal training sessions
        const sessionsResponse = await authService.authenticatedFetch(
          `${process.env.NEXT_PUBLIC_API_URL}/api/sessions`
        );

        if (sessionsResponse.ok) {
          const sessions = await sessionsResponse.json();
          sessionEvents = sessions.map((session: any) => ({
            id: `session-${session.id}`,
            title: `Personal Session - ${session.trainer.firstName} ${session.trainer.lastName}`,
            start: new Date(session.startTime),
            end: new Date(session.endTime),
            resource: {
              type: 'PERSONAL',
              studio: { name: session.location || 'Location TBD', city: '' },
              isTeaching: false,
              isSession: true,
              trainer: session.trainer,
              status: session.status,
            },
          }));
        }
      }

      // Fetch scheduled workouts for both trainers and clients
      const workoutsResponse = await authService.authenticatedFetch(
        `${process.env.NEXT_PUBLIC_API_URL}/api/workouts/my-workouts?limit=100`
      );

      if (workoutsResponse.ok) {
        const workoutsData = await workoutsResponse.json();
        const filteredWorkouts = (workoutsData.workouts || [])
          .filter((workout: any) => {
            const hasScheduledDate = !!workout.scheduledDate;
            const isNotCompleted = !workout.completedAt;
            return isNotCompleted && hasScheduledDate;
          });
        workoutEvents = filteredWorkouts.map((workout: any) => {
            const scheduledDate = new Date(workout.scheduledDate);
            const endDate = new Date(scheduledDate.getTime() + workout.duration * 60000); // Add duration in milliseconds

            return {
              id: `workout-${workout.id}`,
              title: `Workout: ${workout.name}`,
              start: scheduledDate,
              end: endDate,
              resource: {
                type: 'WORKOUT',
                studio: {
                  name: workout.category?.name || 'Workout',
                  city: ''
                },
                isTeaching: false,
                isSession: false,
                isWorkout: true,
                workoutId: workout.id,
                userWorkoutId: workout.userWorkoutId,
              },
            };
          });
      }

      setEvents([...classEvents, ...sessionEvents, ...workoutEvents]);
    } catch (error) {
      console.error('Error fetching classes:', error);
      toast.error('Failed to load calendar');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteEvent = async () => {
    if (!selectedEvent) return;

    setDeleting(true);
    try {
      let endpoint = '';
      let itemType = '';

      if (selectedEvent.resource.isWorkout) {
        // Delete scheduled workout
        endpoint = `/api/workouts/scheduled/${selectedEvent.resource.userWorkoutId}`;
        itemType = 'workout';
      } else if (selectedEvent.resource.isSession) {
        // Delete session - we'll need to add this endpoint
        const sessionId = selectedEvent.id.replace('session-', '');
        endpoint = `/api/sessions/${sessionId}`;
        itemType = 'session';
      } else {
        // Delete class booking
        const classId = selectedEvent.id.replace('class-', '');
        endpoint = `/api/classes/${classId}/cancel`;
        itemType = 'class booking';
      }

      const response = await authService.authenticatedFetch(
        `${process.env.NEXT_PUBLIC_API_URL}${endpoint}`,
        { method: 'DELETE' }
      );

      if (!response.ok) throw new Error(`Failed to delete ${itemType}`);

      toast.success(`${itemType.charAt(0).toUpperCase() + itemType.slice(1)} deleted successfully`);
      setEventDialogOpen(false);
      setSelectedEvent(null);
      fetchClasses(); // Refresh the calendar
    } catch (error) {
      console.error('Error deleting event:', error);
      toast.error('Failed to delete event');
    } finally {
      setDeleting(false);
    }
  };

  const handleViewEvent = () => {
    if (!selectedEvent) return;

    setEventDialogOpen(false);

    if (selectedEvent.resource.isSession) {
      const sessionId = selectedEvent.id.replace('session-', '');
      window.location.href = `/sessions/${sessionId}`;
    } else if (selectedEvent.resource.isWorkout) {
      const workoutId = selectedEvent.id.replace('workout-', '');
      window.location.href = `/workouts/${workoutId}`;
    } else if (userRole === 'TRAINER') {
      const classId = selectedEvent.id.replace('class-', '');
      window.location.href = `/manage-classes/${classId}/edit`;
    } else {
      const classId = selectedEvent.id.replace('class-', '');
      window.location.href = `/classes/${classId}`;
    }
  };

  const handleSelectSlot = (slotInfo: { start: Date; end: Date }) => {
    setSelectedSlot(slotInfo);
    setCreateDialogOpen(true);
  };

  const handleEventDrop = async ({ event, start, end }: any) => {
    try {
      const eventData = event as ClassEvent;

      // Update the event date based on type
      if (eventData.resource.isWorkout) {
        // Update workout scheduled date
        const response = await authService.authenticatedFetch(
          `${process.env.NEXT_PUBLIC_API_URL}/api/workouts/scheduled/${eventData.resource.userWorkoutId}`,
          {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ scheduledDate: start.toISOString() })
          }
        );

        if (!response.ok) throw new Error('Failed to update workout');
        toast.success('Workout rescheduled successfully');
      } else if (eventData.resource.isSession) {
        // Check if user is the trainer (can reschedule) or client (cannot)
        if (eventData.resource.isTeaching) {
          // Trainer can reschedule their own sessions
          const sessionId = eventData.id.replace('session-', '');
          const response = await authService.authenticatedFetch(
            `${process.env.NEXT_PUBLIC_API_URL}/api/sessions/${sessionId}`,
            {
              method: 'PUT',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ startTime: start.toISOString(), endTime: end.toISOString() })
            }
          );

          if (!response.ok) throw new Error('Failed to update session');
          toast.success('Session rescheduled successfully');
        } else {
          // Client trying to reschedule - show helpful message
          toast.info('Please contact your personal trainer to reschedule this session');
          fetchClasses(); // Reload to revert
          return;
        }
      } else {
        // Class reschedule attempt
        if (eventData.resource.isTeaching) {
          // Trainer trying to reschedule their class
          toast.info('Please use the Manage Classes page to reschedule group classes');
        } else {
          // Client trying to reschedule a class booking
          toast.info('Please contact the studio to reschedule this class');
        }
        fetchClasses(); // Reload to revert
        return;
      }

      fetchClasses(); // Refresh calendar
    } catch (error) {
      console.error('Error updating event:', error);
      toast.error('Failed to reschedule event');
      fetchClasses(); // Reload to revert
    }
  };

  const handleCreateQuick = () => {
    if (!selectedSlot) return;

    // Navigate to appropriate create page based on user role
    if (userRole === 'TRAINER') {
      // Redirect to create class page with pre-filled date
      const dateStr = selectedSlot.start.toISOString().split('T')[0];
      window.location.href = `/manage-classes/new?date=${dateStr}`;
    } else {
      // Redirect to workout library to schedule a workout
      window.location.href = `/workouts`;
    }

    setCreateDialogOpen(false);
  };

  const eventStyleGetter = (event: ClassEvent) => {
    const colorClass = CLASS_TYPE_COLORS[event.resource.type] || CLASS_TYPE_COLORS.OTHER;
    const bgColor = colorClass.replace('bg-', '');

    // Map Tailwind colors to hex values
    const colorMap: Record<string, string> = {
      'purple-500': '#a855f7',
      'pink-500': '#ec4899',
      'red-500': '#ef4444',
      'blue-500': '#3b82f6',
      'orange-500': '#f97316',
      'yellow-500': '#eab308',
      'gray-500': '#6b7280',
      'green-500': '#22c55e',
      'teal-500': '#14b8a6',
      'indigo-500': '#6366f1',
      'slate-500': '#64748b',
    };

    return {
      style: {
        backgroundColor: colorMap[bgColor] || '#64748b',
        borderRadius: '4px',
        opacity: 0.9,
        color: 'white',
        border: '0px',
        display: 'block',
      },
    };
  };

  const EventComponent = ({ event }: { event: ClassEvent }) => (
    <div className="text-xs">
      <div className="font-semibold truncate">{event.title}</div>
      <div className="truncate">{event.resource.studio.name}</div>
      {event.resource.isTeaching && event.resource.bookedSpots !== undefined && (
        <div>{event.resource.bookedSpots}/{event.resource.maxCapacity}</div>
      )}
    </div>
  );

  // Filter events based on selected type
  const filteredEvents = useMemo(() => {
    if (eventTypeFilter === 'ALL') {
      return events;
    }
    return events.filter(event => event.resource.type === eventTypeFilter);
  }, [events, eventTypeFilter]);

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
            <h1 className="text-3xl font-bold tracking-tight text-gray-900 dark:text-white">Calendar</h1>
            <p className="text-gray-600 dark:text-gray-300">
              {userRole === 'TRAINER'
                ? 'View your teaching schedule'
                : 'View your class schedule'}
            </p>
          </div>
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2">
              <Filter className="h-4 w-4 text-gray-600 dark:text-gray-300" />
              <Select value={eventTypeFilter} onValueChange={setEventTypeFilter}>
                <SelectTrigger className="w-[180px]">
                  <SelectValue placeholder="Filter by type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">All Events</SelectItem>
                  <SelectItem value="YOGA">Yoga</SelectItem>
                  <SelectItem value="PILATES">Pilates</SelectItem>
                  <SelectItem value="STRENGTH">Strength</SelectItem>
                  <SelectItem value="CARDIO">Cardio</SelectItem>
                  <SelectItem value="HIIT">HIIT</SelectItem>
                  <SelectItem value="CROSSFIT">CrossFit</SelectItem>
                  <SelectItem value="BOXING">Boxing</SelectItem>
                  <SelectItem value="DANCE">Dance</SelectItem>
                  <SelectItem value="PERSONAL">Personal Training</SelectItem>
                  <SelectItem value="WORKOUT">Workouts</SelectItem>
                  <SelectItem value="OTHER">Other</SelectItem>
                </SelectContent>
              </Select>
            </div>
            {userRole === 'TRAINER' && (
              <Link href="/manage-classes/new">
                <Button>Create New Class</Button>
              </Link>
            )}
          </div>
        </div>

        {/* Calendar */}
        <Card className="border-gray-200 dark:border-gray-600 bg-white dark:bg-slate-700">
          <CardContent className="pt-6">
            <div style={{ height: '700px' }}>
              <DnDCalendar
                localizer={localizer}
                events={filteredEvents}
                startAccessor="start"
                endAccessor="end"
                style={{ height: '100%' }}
                view={view}
                onView={setView}
                date={date}
                onNavigate={setDate}
                eventPropGetter={eventStyleGetter}
                components={{
                  event: EventComponent,
                }}
                onSelectEvent={(event) => {
                  setSelectedEvent(event);
                  setEventDialogOpen(true);
                }}
                selectable
                onSelectSlot={handleSelectSlot}
                onEventDrop={handleEventDrop}
                draggableAccessor={() => true}
                resizable
                popup
              />
            </div>
          </CardContent>
        </Card>

        {/* Legend */}
        <div className="flex justify-center">
          <div className="flex flex-wrap gap-2 items-center px-4 py-2 bg-white dark:bg-slate-800 rounded-lg border border-gray-200 dark:border-gray-700">
            <span className="text-xs text-gray-500 dark:text-gray-400 mr-2">Legend:</span>
            {Object.entries(CLASS_TYPE_COLORS).map(([type, color]) => (
              <Badge key={type} className={`${color} text-white text-xs px-2 py-0.5`}>
                {type}
              </Badge>
            ))}
          </div>
        </div>

        {/* Event Details Dialog */}
        <Dialog open={eventDialogOpen} onOpenChange={setEventDialogOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{selectedEvent?.title}</DialogTitle>
              <DialogDescription>
                {selectedEvent?.resource.isWorkout && 'Scheduled Workout'}
                {selectedEvent?.resource.isSession && 'Personal Training Session'}
                {!selectedEvent?.resource.isWorkout && !selectedEvent?.resource.isSession && 'Class'}
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div>
                <p className="text-sm font-medium text-gray-500">Location</p>
                <p className="text-sm">{selectedEvent?.resource.studio.name}</p>
                {selectedEvent?.resource.studio.city && (
                  <p className="text-xs text-gray-500">{selectedEvent?.resource.studio.city}</p>
                )}
              </div>
              <div>
                <p className="text-sm font-medium text-gray-500">Time</p>
                <p className="text-sm">
                  {selectedEvent?.start && format(selectedEvent.start, 'PPp')}
                </p>
              </div>
              {selectedEvent?.resource.bookedSpots !== undefined && (
                <div>
                  <p className="text-sm font-medium text-gray-500">Capacity</p>
                  <p className="text-sm">
                    {selectedEvent.resource.bookedSpots} / {selectedEvent.resource.maxCapacity}
                  </p>
                </div>
              )}
            </div>
            <DialogFooter className="gap-2">
              <Button
                variant="outline"
                onClick={() => setEventDialogOpen(false)}
                disabled={deleting}
              >
                Cancel
              </Button>
              <Button
                variant="outline"
                onClick={handleViewEvent}
                disabled={deleting}
              >
                <Eye className="mr-2 h-4 w-4" />
                View Details
              </Button>
              <Button
                variant="destructive"
                onClick={handleDeleteEvent}
                disabled={deleting}
              >
                <Trash2 className="mr-2 h-4 w-4" />
                {deleting ? 'Deleting...' : 'Delete'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Create Event Dialog */}
        <Dialog open={createDialogOpen} onOpenChange={setCreateDialogOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Create New Event</DialogTitle>
              <DialogDescription>
                {selectedSlot && format(selectedSlot.start, 'PPP')}
              </DialogDescription>
            </DialogHeader>
            <div className="py-4">
              <p className="text-sm text-gray-600 dark:text-gray-300">
                {userRole === 'TRAINER'
                  ? 'You will be redirected to create a new class for this date.'
                  : 'You will be redirected to the workout library to schedule a workout.'}
              </p>
            </div>
            <DialogFooter>
              <Button
                variant="outline"
                onClick={() => setCreateDialogOpen(false)}
              >
                Cancel
              </Button>
              <Button onClick={handleCreateQuick}>
                <Plus className="mr-2 h-4 w-4" />
                Continue
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </DashboardLayout>
  );
}
