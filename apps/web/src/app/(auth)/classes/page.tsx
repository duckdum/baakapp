'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { format } from 'date-fns';
import { Calendar, Clock, MapPin, Users, Filter } from 'lucide-react';
import { DashboardLayout } from '@/components/layout/dashboard-layout';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { authService } from '@/lib/auth-service';
import { toast } from 'sonner';

interface Class {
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
  };
  studio: {
    id: string;
    name: string;
    address: string;
    city: string;
  };
}

const CLASS_TYPES = [
  'ALL',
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

export default function ClassesPage() {
  const [classes, setClasses] = useState<Class[]>([]);
  const [filteredClasses, setFilteredClasses] = useState<Class[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedType, setSelectedType] = useState('ALL');
  const [timeFilter, setTimeFilter] = useState<'upcoming' | 'past' | 'all'>('upcoming');

  useEffect(() => {
    fetchClasses();
  }, []);

  useEffect(() => {
    let filtered = classes;

    // Filter by type
    if (selectedType !== 'ALL') {
      filtered = filtered.filter((c) => c.type === selectedType);
    }

    // Filter by time
    const now = new Date();
    if (timeFilter === 'upcoming') {
      filtered = filtered.filter((c) => new Date(c.startTime) > now);
    } else if (timeFilter === 'past') {
      filtered = filtered.filter((c) => new Date(c.startTime) <= now);
    }

    // Sort by start time (upcoming first, then past)
    filtered = filtered.sort((a, b) => {
      const aTime = new Date(a.startTime).getTime();
      const bTime = new Date(b.startTime).getTime();
      if (timeFilter === 'past') {
        return bTime - aTime; // Most recent first for past classes
      }
      return aTime - bTime; // Earliest first for upcoming classes
    });

    setFilteredClasses(filtered);
  }, [selectedType, timeFilter, classes]);

  const fetchClasses = async () => {
    try {
      const response = await authService.authenticatedFetch(
        `${process.env.NEXT_PUBLIC_API_URL}/api/classes`
      );

      if (response.ok) {
        const data = await response.json();
        setClasses(data);
        setFilteredClasses(data);
      } else {
        toast.error('Failed to fetch classes');
      }
    } catch (error) {
      console.error('Error fetching classes:', error);
      toast.error('Failed to fetch classes');
    } finally {
      setLoading(false);
    }
  };

  const getAvailabilityColor = (availableSpots: number, maxCapacity: number) => {
    const percentage = (availableSpots / maxCapacity) * 100;
    if (percentage > 50) return 'text-green-600';
    if (percentage > 20) return 'text-yellow-600';
    return 'text-red-600';
  };

  const isClassPast = (startTime: string) => {
    return new Date(startTime) <= new Date();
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
      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-2 text-gray-900 dark:text-white">Class Schedule</h1>
        <p className="text-gray-600 dark:text-gray-300">
          Browse and book fitness classes at your studio
        </p>
      </div>

      {/* Filters */}
      <div className="mb-6 space-y-4">
        {/* Time Filter */}
        <div className="flex items-center gap-2">
          <Button
            variant={timeFilter === 'upcoming' ? 'default' : 'outline'}
            onClick={() => setTimeFilter('upcoming')}
            size="sm"
          >
            Upcoming
          </Button>
          <Button
            variant={timeFilter === 'past' ? 'default' : 'outline'}
            onClick={() => setTimeFilter('past')}
            size="sm"
          >
            Past
          </Button>
          <Button
            variant={timeFilter === 'all' ? 'default' : 'outline'}
            onClick={() => setTimeFilter('all')}
            size="sm"
          >
            All
          </Button>
        </div>

        {/* Type Filter */}
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2">
            <Filter className="h-5 w-5 text-muted-foreground" />
            <span className="text-sm font-medium">Filter by type:</span>
          </div>
          <Select value={selectedType} onValueChange={setSelectedType}>
            <SelectTrigger className="w-[180px]">
              <SelectValue placeholder="Select type" />
            </SelectTrigger>
            <SelectContent>
              {CLASS_TYPES.map((type) => (
                <SelectItem key={type} value={type}>
                  {type}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Classes Grid */}
      {filteredClasses.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <Calendar className="h-12 w-12 text-muted-foreground mb-4" />
            <h3 className="text-lg font-semibold mb-2">No classes found</h3>
            <p className="text-muted-foreground text-center">
              {selectedType === 'ALL'
                ? 'There are no upcoming classes scheduled.'
                : `No ${selectedType} classes found. Try a different filter.`}
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {filteredClasses.map((classItem) => {
            const isPast = isClassPast(classItem.startTime);
            return (
              <Card
                key={classItem.id}
                className={`hover:shadow-lg transition-shadow ${isPast ? 'opacity-60' : ''}`}
              >
                <CardHeader>
                  <div className="flex items-start justify-between mb-2">
                    <div className="flex-1">
                      <CardTitle className="text-xl">{classItem.name}</CardTitle>
                      {isPast && (
                        <Badge variant="outline" className="mt-1 text-gray-500 border-gray-400">
                          Past
                        </Badge>
                      )}
                    </div>
                    <Badge className={CLASS_TYPE_COLORS[classItem.type] || CLASS_TYPE_COLORS.OTHER}>
                      {classItem.type}
                    </Badge>
                  </div>
                {classItem.description && (
                  <CardDescription className="line-clamp-2">
                    {classItem.description}
                  </CardDescription>
                )}
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {/* Instructor */}
                  <div className="flex items-center text-sm">
                    <Users className="h-4 w-4 mr-2 text-muted-foreground" />
                    <span>
                      {classItem.instructor.firstName} {classItem.instructor.lastName}
                    </span>
                  </div>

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

                  {/* Availability */}
                  <div className="pt-3 border-t">
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-muted-foreground">Availability</span>
                      <span
                        className={`text-sm font-semibold ${getAvailabilityColor(
                          classItem.availableSpots,
                          classItem.maxCapacity
                        )}`}
                      >
                        {classItem.availableSpots} / {classItem.maxCapacity} spots
                      </span>
                    </div>
                    <div className="mt-2 h-2 bg-gray-200 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-primary transition-all"
                        style={{
                          width: `${
                            ((classItem.maxCapacity - classItem.availableSpots) /
                              classItem.maxCapacity) *
                            100
                          }%`,
                        }}
                      />
                    </div>
                  </div>

                  {/* Action Button */}
                  <Link href={`/classes/${classItem.id}`} className="block w-full mt-4">
                    <Button className="w-full" variant={isPast ? 'outline' : 'default'} disabled={isPast}>
                      {isPast
                        ? 'Class Ended'
                        : classItem.availableSpots > 0
                        ? 'View & Book'
                        : 'Join Waitlist'}
                    </Button>
                  </Link>
                </div>
              </CardContent>
            </Card>
            );
          })}
        </div>
      )}
      </div>
    </DashboardLayout>
  );
}
