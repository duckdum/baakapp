'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { DashboardLayout } from '@/components/layout/dashboard-layout';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import {
  ArrowLeft,
  Mail,
  Phone,
  Calendar,
  Dumbbell,
  TrendingUp,
  Clock,
  MapPin,
  Plus,
} from 'lucide-react';
import { authService } from '@/lib/auth-service';
import { toast } from 'sonner';
import Link from 'next/link';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

interface Client {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  phoneNumber?: string;
  profileImage?: string;
  createdAt: string;
  _count: {
    assignedWorkouts: number;
    clientSessions: number;
  };
}

interface Session {
  id: string;
  startTime: string;
  endTime: string;
  status: string;
  location?: string;
}

interface Workout {
  id: string;
  workout: {
    id: string;
    name: string;
    difficulty: string;
    duration: number;
  };
  scheduledDate?: string;
}

export default function ClientDetailPage() {
  const params = useParams();
  const router = useRouter();
  const clientId = params.id as string;

  const [client, setClient] = useState<Client | null>(null);
  const [sessions, setSessions] = useState<Session[]>([]);
  const [workouts, setWorkouts] = useState<Workout[]>([]);
  const [loading, setLoading] = useState(true);
  const [isScheduleDialogOpen, setIsScheduleDialogOpen] = useState(false);

  const [sessionForm, setSessionForm] = useState({
    date: '',
    startTime: '',
    endTime: '',
    location: '',
    notes: '',
  });

  useEffect(() => {
    fetchClientData();
  }, [clientId]);

  const fetchClientData = async () => {
    try {
      // Fetch client details
      const clientResponse = await authService.authenticatedFetch(
        `${process.env.NEXT_PUBLIC_API_URL}/api/users/${clientId}`
      );

      if (clientResponse.ok) {
        const clientData = await clientResponse.json();
        setClient(clientData);
      } else if (clientResponse.status === 404) {
        toast.error('Client not found');
        router.push('/clients');
        return;
      }

      // Fetch sessions for this client
      const sessionsResponse = await authService.authenticatedFetch(
        `${process.env.NEXT_PUBLIC_API_URL}/api/sessions?clientId=${clientId}`
      );

      if (sessionsResponse.ok) {
        const sessionsData = await sessionsResponse.json();
        // Filter upcoming sessions
        const upcoming = sessionsData.filter(
          (s: Session) =>
            new Date(s.startTime) > new Date() && s.status === 'SCHEDULED'
        );
        setSessions(upcoming);
      }

      // Fetch assigned workouts
      const workoutsResponse = await authService.authenticatedFetch(
        `${process.env.NEXT_PUBLIC_API_URL}/api/workouts/assigned/${clientId}`
      );

      if (workoutsResponse.ok) {
        const workoutsData = await workoutsResponse.json();
        setWorkouts(workoutsData.slice(0, 5)); // Show last 5
      }
    } catch (error) {
      console.error('Error fetching client data:', error);
      toast.error('Failed to load client data');
    } finally {
      setLoading(false);
    }
  };

  const handleScheduleSession = async (e: React.FormEvent) => {
    e.preventDefault();

    try {
      const startDateTime = new Date(`${sessionForm.date}T${sessionForm.startTime}`);
      const endDateTime = new Date(`${sessionForm.date}T${sessionForm.endTime}`);

      const response = await authService.authenticatedFetch(
        `${process.env.NEXT_PUBLIC_API_URL}/api/sessions`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            clientId: clientId,
            startTime: startDateTime.toISOString(),
            endTime: endDateTime.toISOString(),
            location: sessionForm.location || undefined,
            notes: sessionForm.notes || undefined,
          }),
        }
      );

      if (response.ok) {
        toast.success('Session scheduled successfully');
        setIsScheduleDialogOpen(false);
        setSessionForm({
          date: '',
          startTime: '',
          endTime: '',
          location: '',
          notes: '',
        });
        fetchClientData(); // Refresh data
      } else {
        const data = await response.json();
        toast.error(data.error || 'Failed to schedule session');
      }
    } catch (error) {
      console.error('Error scheduling session:', error);
      toast.error('Failed to schedule session');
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

  if (!client) {
    return (
      <DashboardLayout>
        <div className="text-center py-12">
          <p className="text-muted-foreground">Client not found</p>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div className="flex items-center gap-4">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => router.push('/clients')}
            >
              <ArrowLeft className="h-4 w-4" />
            </Button>
            <div>
              <h1 className="text-3xl font-bold tracking-tight">
                {client.firstName} {client.lastName}
              </h1>
              <p className="text-muted-foreground">Client profile and activity</p>
            </div>
          </div>
          <div className="flex gap-2">
            <Button onClick={() => setIsScheduleDialogOpen(true)}>
              <Calendar className="mr-2 h-4 w-4" />
              Schedule Session
            </Button>
            <Link href={`/workouts?assignTo=${clientId}`}>
              <Button variant="outline">
                <Dumbbell className="mr-2 h-4 w-4" />
                Assign Workout
              </Button>
            </Link>
          </div>
        </div>

        {/* Client Profile Card */}
        <Card>
          <CardHeader>
            <CardTitle>Client Information</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-start gap-6">
              <Avatar className="h-24 w-24">
                <AvatarImage src={client.profileImage} />
                <AvatarFallback className="bg-primary/10 text-primary font-semibold text-2xl">
                  {client.firstName[0]}
                  {client.lastName[0]}
                </AvatarFallback>
              </Avatar>
              <div className="flex-1 space-y-3">
                <div>
                  <h2 className="text-2xl font-semibold">
                    {client.firstName} {client.lastName}
                  </h2>
                  <Badge variant="secondary" className="mt-1">
                    Client
                  </Badge>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="flex items-center gap-2 text-sm">
                    <Mail className="h-4 w-4 text-muted-foreground" />
                    <span>{client.email}</span>
                  </div>

                  {client.phoneNumber && (
                    <div className="flex items-center gap-2 text-sm">
                      <Phone className="h-4 w-4 text-muted-foreground" />
                      <span>{client.phoneNumber}</span>
                    </div>
                  )}

                  <div className="flex items-center gap-2 text-sm">
                    <Calendar className="h-4 w-4 text-muted-foreground" />
                    <span>
                      Joined {new Date(client.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Stats */}
        <div className="grid gap-4 md:grid-cols-3">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                Assigned Workouts
              </CardTitle>
              <Dumbbell className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {client._count.assignedWorkouts}
              </div>
              <p className="text-xs text-muted-foreground">Active workout plans</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                Upcoming Sessions
              </CardTitle>
              <Calendar className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{sessions.length}</div>
              <p className="text-xs text-muted-foreground">
                Scheduled training sessions
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Sessions</CardTitle>
              <TrendingUp className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {client._count.clientSessions}
              </div>
              <p className="text-xs text-muted-foreground">
                All training sessions
              </p>
            </CardContent>
          </Card>
        </div>

        <div className="grid gap-6 md:grid-cols-2">
          {/* Upcoming Sessions */}
          <Card>
            <CardHeader>
              <CardTitle>Upcoming Sessions</CardTitle>
              <CardDescription>Scheduled personal training sessions</CardDescription>
            </CardHeader>
            <CardContent>
              {sessions.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  No upcoming sessions
                </div>
              ) : (
                <div className="space-y-4">
                  {sessions.map((session) => (
                    <Link
                      key={session.id}
                      href={`/sessions/${session.id}`}
                      className="block"
                    >
                      <div className="flex items-center justify-between p-4 rounded-lg border hover:bg-accent/50 transition-colors">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-2">
                            <Calendar className="h-4 w-4 text-muted-foreground" />
                            <span className="font-medium">
                              {new Date(session.startTime).toLocaleDateString()}
                            </span>
                          </div>
                          <div className="flex items-center gap-2 text-sm text-muted-foreground">
                            <Clock className="h-3 w-3" />
                            <span>
                              {new Date(session.startTime).toLocaleTimeString(
                                'en-US',
                                {
                                  hour: '2-digit',
                                  minute: '2-digit',
                                }
                              )}{' '}
                              -{' '}
                              {new Date(session.endTime).toLocaleTimeString(
                                'en-US',
                                {
                                  hour: '2-digit',
                                  minute: '2-digit',
                                }
                              )}
                            </span>
                          </div>
                          {session.location && (
                            <div className="flex items-center gap-2 text-sm text-muted-foreground mt-1">
                              <MapPin className="h-3 w-3" />
                              <span>{session.location}</span>
                            </div>
                          )}
                        </div>
                        <Badge variant="secondary">Scheduled</Badge>
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Assigned Workouts */}
          <Card>
            <CardHeader>
              <CardTitle>Assigned Workouts</CardTitle>
              <CardDescription>Active workout programs</CardDescription>
            </CardHeader>
            <CardContent>
              {workouts.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  No workouts assigned
                </div>
              ) : (
                <div className="space-y-4">
                  {workouts.map((assignment) => (
                    <div
                      key={assignment.id}
                      className="p-4 rounded-lg border hover:bg-accent/50 transition-colors"
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex-1">
                          <h3 className="font-medium mb-1">
                            {assignment.workout.name}
                          </h3>
                          <div className="flex items-center gap-4 text-sm text-muted-foreground">
                            <div className="flex items-center gap-1">
                              <Clock className="h-3 w-3" />
                              <span>{assignment.workout.duration} min</span>
                            </div>
                            <Badge
                              variant="outline"
                              className="text-xs"
                            >
                              {assignment.workout.difficulty}
                            </Badge>
                          </div>
                          {assignment.scheduledDate && (
                            <div className="flex items-center gap-1 text-xs text-muted-foreground mt-2">
                              <Calendar className="h-3 w-3" />
                              <span>
                                Scheduled:{' '}
                                {new Date(
                                  assignment.scheduledDate
                                ).toLocaleDateString()}
                              </span>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Schedule Session Dialog */}
        <Dialog open={isScheduleDialogOpen} onOpenChange={setIsScheduleDialogOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Schedule Personal Training Session</DialogTitle>
              <DialogDescription>
                Schedule a 1-on-1 session with {client.firstName}{' '}
                {client.lastName}
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={handleScheduleSession} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="date">Date</Label>
                <Input
                  id="date"
                  type="date"
                  required
                  value={sessionForm.date}
                  onChange={(e) =>
                    setSessionForm({ ...sessionForm, date: e.target.value })
                  }
                  min={new Date().toISOString().split('T')[0]}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="startTime">Start Time</Label>
                  <Input
                    id="startTime"
                    type="time"
                    required
                    value={sessionForm.startTime}
                    onChange={(e) =>
                      setSessionForm({ ...sessionForm, startTime: e.target.value })
                    }
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="endTime">End Time</Label>
                  <Input
                    id="endTime"
                    type="time"
                    required
                    value={sessionForm.endTime}
                    onChange={(e) =>
                      setSessionForm({ ...sessionForm, endTime: e.target.value })
                    }
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="location">Location (Optional)</Label>
                <Input
                  id="location"
                  type="text"
                  placeholder="e.g., Main Gym, Studio A"
                  value={sessionForm.location}
                  onChange={(e) =>
                    setSessionForm({ ...sessionForm, location: e.target.value })
                  }
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="notes">Notes (Optional)</Label>
                <Input
                  id="notes"
                  type="text"
                  placeholder="Session focus or special instructions"
                  value={sessionForm.notes}
                  onChange={(e) =>
                    setSessionForm({ ...sessionForm, notes: e.target.value })
                  }
                />
              </div>

              <div className="flex justify-end gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setIsScheduleDialogOpen(false)}
                >
                  Cancel
                </Button>
                <Button type="submit">Schedule Session</Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>
    </DashboardLayout>
  );
}
