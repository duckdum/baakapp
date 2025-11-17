'use client';

import { useState, useEffect } from 'react';
import { DashboardLayout } from '@/components/layout/dashboard-layout';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import {
  Search,
  UserPlus,
  Mail,
  Phone,
  Calendar,
  TrendingUp,
  Dumbbell,
  MoreVertical,
  CalendarDays,
  Copy,
  CheckCircle,
  Trash2,
  AlertTriangle,
} from 'lucide-react';
import { authService } from '@/lib/auth-service';
import { toast } from 'sonner';
import Link from 'next/link';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

interface Client {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  profileImage?: string;
  phoneNumber?: string;
  createdAt: string;
  _count: {
    assignedWorkouts: number;
    trainers: number;
    trainedClients: number;
  };
}

export default function ClientsPage() {
  const [clients, setClients] = useState<Client[]>([]);
  const [filteredClients, setFilteredClients] = useState<Client[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [isScheduleDialogOpen, setIsScheduleDialogOpen] = useState(false);
  const [isAddClientDialogOpen, setIsAddClientDialogOpen] = useState(false);
  const [selectedClient, setSelectedClient] = useState<Client | null>(null);
  const [sessionForm, setSessionForm] = useState({
    date: '',
    startTime: '',
    endTime: '',
    location: '',
    notes: '',
  });
  const [clientForm, setClientForm] = useState({
    email: '',
    firstName: '',
    lastName: '',
    phoneNumber: '',
  });
  const [addingClient, setAddingClient] = useState(false);
  const [tempPassword, setTempPassword] = useState<string | null>(null);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [clientToDelete, setClientToDelete] = useState<Client | null>(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    fetchClients();
  }, []);

  useEffect(() => {
    if (searchQuery.trim() === '') {
      setFilteredClients(clients);
    } else {
      const query = searchQuery.toLowerCase();
      const filtered = clients.filter(
        (client) =>
          client.firstName.toLowerCase().includes(query) ||
          client.lastName.toLowerCase().includes(query) ||
          client.email.toLowerCase().includes(query)
      );
      setFilteredClients(filtered);
    }
  }, [searchQuery, clients]);

  const fetchClients = async () => {
    try {
      const response = await authService.authenticatedFetch(
        `${process.env.NEXT_PUBLIC_API_URL}/api/users?role=CLIENT`
      );

      if (response.ok) {
        const data = await response.json();
        setClients(data.users || []);
        setFilteredClients(data.users || []);
      } else {
        toast.error('Failed to load clients');
      }
    } catch (error) {
      console.error('Error fetching clients:', error);
      toast.error('Failed to load clients');
    } finally {
      setLoading(false);
    }
  };

  const handleScheduleSession = (client: Client) => {
    setSelectedClient(client);
    setIsScheduleDialogOpen(true);
    // Reset form
    setSessionForm({
      date: '',
      startTime: '',
      endTime: '',
      location: '',
      notes: '',
    });
  };

  const handleAddClient = () => {
    setIsAddClientDialogOpen(true);
    setClientForm({
      email: '',
      firstName: '',
      lastName: '',
      phoneNumber: '',
    });
    setTempPassword(null);
  };

  const handleSubmitClient = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!clientForm.email || !clientForm.firstName || !clientForm.lastName) {
      toast.error('Please fill in all required fields');
      return;
    }

    setAddingClient(true);
    try {
      const response = await authService.authenticatedFetch(
        `${process.env.NEXT_PUBLIC_API_URL}/api/users/clients`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(clientForm),
        }
      );

      if (response.ok) {
        const data = await response.json();
        setTempPassword(data.tempPassword);
        toast.success('Client added successfully');
        fetchClients();

        // Keep dialog open to show temporary password
      } else {
        const errorData = await response.json();
        const errorMessage = errorData.error || 'Failed to add client';
        toast.error(errorMessage);
      }
    } catch (error) {
      console.error('Error adding client:', error);
      toast.error('Failed to add client');
    } finally {
      setAddingClient(false);
    }
  };

  const handleSubmitSession = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!selectedClient) return;

    try {
      // Combine date with times to create ISO datetime strings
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
            clientId: selectedClient.id,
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
        setSelectedClient(null);
        // Optionally refresh the client list to update session counts
        fetchClients();
      } else {
        const data = await response.json();
        toast.error(data.error || 'Failed to schedule session');
      }
    } catch (error) {
      console.error('Error scheduling session:', error);
      toast.error('Failed to schedule session');
    }
  };

  const handleDeleteClick = (client: Client) => {
    setClientToDelete(client);
    setIsDeleteDialogOpen(true);
  };

  const handleDeleteConfirm = async () => {
    if (!clientToDelete) return;

    setDeleting(true);
    try {
      const response = await authService.authenticatedFetch(
        `${process.env.NEXT_PUBLIC_API_URL}/api/users/${clientToDelete.id}`,
        {
          method: 'DELETE',
        }
      );

      if (response.ok) {
        toast.success('Client deleted successfully');
        setIsDeleteDialogOpen(false);
        setClientToDelete(null);
        // Refresh the client list
        fetchClients();
      } else {
        const data = await response.json();
        toast.error(data.error || 'Failed to delete client');
      }
    } catch (error) {
      console.error('Error deleting client:', error);
      toast.error('Failed to delete client');
    } finally {
      setDeleting(false);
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
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-gray-900 dark:text-white">Clients</h1>
            <p className="text-gray-600 dark:text-gray-300">
              Manage and track your clients' progress
            </p>
          </div>
          <Button onClick={handleAddClient}>
            <UserPlus className="mr-2 h-4 w-4" />
            Add Client
          </Button>
        </div>

        {/* Search and Filters */}
        <Card className="border-gray-200 dark:border-gray-600 bg-white dark:bg-slate-700">
          <CardContent className="pt-6">
            <div className="flex flex-col sm:flex-row gap-4">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search clients by name or email..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-9"
                />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Stats */}
        <div className="grid gap-6 md:grid-cols-3">
          <Card className="border-gray-200 dark:border-gray-600 bg-white dark:bg-slate-700 hover:shadow-xl hover:shadow-blue-500/20 transition-all">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-gray-900 dark:text-gray-100">Total Clients</CardTitle>
              <div className="p-2 bg-blue-50 dark:bg-blue-900/30 rounded-lg">
                <Dumbbell className="h-4 w-4 text-blue-600 dark:text-blue-400" />
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-gray-900 dark:text-white">{clients.length}</div>
              <p className="text-xs text-gray-600 dark:text-gray-400 mt-1">
                Active client relationships
              </p>
            </CardContent>
          </Card>

          <Card className="border-gray-200 dark:border-gray-600 bg-white dark:bg-slate-700 hover:shadow-xl hover:shadow-purple-500/20 transition-all">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-gray-900 dark:text-gray-100">Active Programs</CardTitle>
              <div className="p-2 bg-purple-50 dark:bg-purple-900/30 rounded-lg">
                <TrendingUp className="h-4 w-4 text-purple-600 dark:text-purple-400" />
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-gray-900 dark:text-white">
                {clients.reduce((sum, client) => sum + client._count.assignedWorkouts, 0)}
              </div>
              <p className="text-xs text-gray-600 dark:text-gray-400 mt-1">
                Total assigned workouts
              </p>
            </CardContent>
          </Card>

          <Card className="border-gray-200 dark:border-gray-600 bg-white dark:bg-slate-700 hover:shadow-xl hover:shadow-green-500/20 transition-all">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-gray-900 dark:text-gray-100">This Month</CardTitle>
              <div className="p-2 bg-green-50 dark:bg-green-900/30 rounded-lg">
                <Calendar className="h-4 w-4 text-green-600 dark:text-green-400" />
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-gray-900 dark:text-white">
                {clients.filter((c) => {
                  const createdDate = new Date(c.createdAt);
                  const now = new Date();
                  return (
                    createdDate.getMonth() === now.getMonth() &&
                    createdDate.getFullYear() === now.getFullYear()
                  );
                }).length}
              </div>
              <p className="text-xs text-gray-600 dark:text-gray-400 mt-1">
                New clients this month
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Clients List */}
        <Card className="border-gray-200 dark:border-gray-600 bg-white dark:bg-slate-700">
          <CardHeader>
            <CardTitle className="text-gray-900 dark:text-white">All Clients</CardTitle>
            <CardDescription className="text-gray-600 dark:text-gray-400">
              View and manage your client roster
            </CardDescription>
          </CardHeader>
          <CardContent>
            {filteredClients.length === 0 ? (
              <div className="text-center py-12">
                <p className="text-gray-600 dark:text-gray-300">
                  {searchQuery ? 'No clients found matching your search' : 'No clients yet'}
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {filteredClients.map((client) => (
                  <div
                    key={client.id}
                    className="flex items-center justify-between p-4 rounded-lg border hover:bg-accent/50 transition-colors"
                  >
                    <div className="flex items-center gap-4 flex-1">
                      <Avatar className="h-12 w-12">
                        <AvatarImage src={client.profileImage} />
                        <AvatarFallback className="bg-primary/10 text-primary font-semibold">
                          {client.firstName[0]}
                          {client.lastName[0]}
                        </AvatarFallback>
                      </Avatar>

                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <h3 className="font-semibold text-base truncate text-gray-900 dark:text-white">
                            {client.firstName} {client.lastName}
                          </h3>
                          <Badge variant="secondary" className="text-xs">
                            Client
                          </Badge>
                        </div>

                        <div className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-4 text-sm text-gray-600 dark:text-gray-300">
                          <div className="flex items-center gap-1">
                            <Mail className="h-3 w-3" />
                            <span className="truncate">{client.email}</span>
                          </div>
                          {client.phoneNumber && (
                            <div className="flex items-center gap-1">
                              <Phone className="h-3 w-3" />
                              <span>{client.phoneNumber}</span>
                            </div>
                          )}
                        </div>

                        <div className="flex items-center gap-4 mt-2 text-xs text-gray-500 dark:text-gray-400">
                          <div className="flex items-center gap-1">
                            <Dumbbell className="h-3 w-3" />
                            <span>{client._count.assignedWorkouts} workouts</span>
                          </div>
                          <div className="flex items-center gap-1">
                            <Calendar className="h-3 w-3" />
                            <span>
                              Joined {new Date(client.createdAt).toLocaleDateString()}
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <Link href={`/clients/${client.id}`}>
                        <Button variant="outline" size="sm">
                          View Details
                        </Button>
                      </Link>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon">
                            <MoreVertical className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onClick={() => handleScheduleSession(client)}>
                            Schedule Session
                          </DropdownMenuItem>
                          <DropdownMenuItem>
                            <Link href={`/workouts?assignTo=${client.id}`}>
                              Assign Workout
                            </Link>
                          </DropdownMenuItem>
                          <DropdownMenuItem>View Progress</DropdownMenuItem>
                          <DropdownMenuItem>Send Message</DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem
                            onClick={() => handleDeleteClick(client)}
                            className="text-red-600 dark:text-red-400 focus:text-red-600 dark:focus:text-red-400"
                          >
                            <Trash2 className="mr-2 h-4 w-4" />
                            Delete Client
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Schedule Session Dialog */}
        <Dialog open={isScheduleDialogOpen} onOpenChange={setIsScheduleDialogOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Schedule Personal Training Session</DialogTitle>
              <DialogDescription>
                Schedule a 1-on-1 session with{' '}
                {selectedClient && `${selectedClient.firstName} ${selectedClient.lastName}`}
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={handleSubmitSession} className="space-y-4">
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

        {/* Add Client Dialog */}
        <Dialog
          open={isAddClientDialogOpen}
          onOpenChange={(open) => {
            setIsAddClientDialogOpen(open);
            if (!open) {
              setTempPassword(null);
              setClientForm({
                email: '',
                firstName: '',
                lastName: '',
                phoneNumber: '',
              });
            }
          }}
        >
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Add New Client</DialogTitle>
              <DialogDescription>
                Create a new client account and establish trainer-client relationship
              </DialogDescription>
            </DialogHeader>

            {!tempPassword ? (
              <form onSubmit={handleSubmitClient} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="client-email">
                    Email <span className="text-destructive">*</span>
                  </Label>
                  <Input
                    id="client-email"
                    type="email"
                    placeholder="client@example.com"
                    required
                    value={clientForm.email}
                    onChange={(e) =>
                      setClientForm({ ...clientForm, email: e.target.value })
                    }
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="client-firstName">
                      First Name <span className="text-destructive">*</span>
                    </Label>
                    <Input
                      id="client-firstName"
                      type="text"
                      placeholder="John"
                      required
                      value={clientForm.firstName}
                      onChange={(e) =>
                        setClientForm({ ...clientForm, firstName: e.target.value })
                      }
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="client-lastName">
                      Last Name <span className="text-destructive">*</span>
                    </Label>
                    <Input
                      id="client-lastName"
                      type="text"
                      placeholder="Doe"
                      required
                      value={clientForm.lastName}
                      onChange={(e) =>
                        setClientForm({ ...clientForm, lastName: e.target.value })
                      }
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="client-phoneNumber">Phone Number (Optional)</Label>
                  <Input
                    id="client-phoneNumber"
                    type="tel"
                    placeholder="+1 (555) 123-4567"
                    value={clientForm.phoneNumber}
                    onChange={(e) =>
                      setClientForm({ ...clientForm, phoneNumber: e.target.value })
                    }
                  />
                </div>

                <div className="flex justify-end gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setIsAddClientDialogOpen(false)}
                    disabled={addingClient}
                  >
                    Cancel
                  </Button>
                  <Button type="submit" disabled={addingClient}>
                    {addingClient ? 'Adding...' : 'Add Client'}
                  </Button>
                </div>
              </form>
            ) : (
              <div className="space-y-4">
                <div className="flex items-center gap-2 p-4 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg">
                  <CheckCircle className="h-5 w-5 text-green-600 dark:text-green-400" />
                  <p className="text-sm text-green-800 dark:text-green-200">
                    Client account created successfully!
                  </p>
                </div>

                <div className="space-y-2">
                  <Label>Temporary Password</Label>
                  <div className="flex gap-2">
                    <Input
                      value={tempPassword}
                      readOnly
                      className="font-mono bg-gray-50 dark:bg-slate-800"
                    />
                    <Button
                      type="button"
                      variant="outline"
                      size="icon"
                      onClick={() => {
                        navigator.clipboard.writeText(tempPassword);
                        toast.success('Password copied to clipboard');
                      }}
                    >
                      <Copy className="h-4 w-4" />
                    </Button>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Share this temporary password with your client. They should change it upon first login.
                  </p>
                </div>

                <div className="flex justify-end">
                  <Button
                    onClick={() => {
                      setIsAddClientDialogOpen(false);
                      setTempPassword(null);
                      setClientForm({
                        email: '',
                        firstName: '',
                        lastName: '',
                        phoneNumber: '',
                      });
                    }}
                  >
                    Done
                  </Button>
                </div>
              </div>
            )}
          </DialogContent>
        </Dialog>

        {/* Delete Confirmation Dialog */}
        <Dialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2 text-red-600 dark:text-red-400">
                <AlertTriangle className="h-5 w-5" />
                Delete Client
              </DialogTitle>
              <DialogDescription>
                Are you sure you want to delete{' '}
                {clientToDelete && `${clientToDelete.firstName} ${clientToDelete.lastName}`}? This action cannot be undone.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-4">
                <p className="text-sm text-red-800 dark:text-red-200">
                  <strong>Warning:</strong> Deleting this client will permanently remove:
                </p>
                <ul className="mt-2 ml-4 text-sm text-red-700 dark:text-red-300 list-disc space-y-1">
                  <li>Client profile and personal information</li>
                  <li>All assigned workouts and progress data</li>
                  <li>Training session history</li>
                  <li>Any related bookings and records</li>
                </ul>
              </div>

              <div className="flex justify-end gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setIsDeleteDialogOpen(false);
                    setClientToDelete(null);
                  }}
                  disabled={deleting}
                >
                  Cancel
                </Button>
                <Button
                  type="button"
                  variant="destructive"
                  onClick={handleDeleteConfirm}
                  disabled={deleting}
                >
                  {deleting ? 'Deleting...' : 'Delete Client'}
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </DashboardLayout>
  );
}
