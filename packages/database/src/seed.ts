import { PrismaClient, Role, WorkoutDifficulty, ClassType } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Starting database seed...');

  // Create studio
  const studio = await prisma.studio.create({
    data: {
      name: 'BaakFit Studio',
      description: 'Premium fitness and wellness center',
      address: '123 Fitness Street',
      city: 'San Francisco',
      state: 'CA',
      zipCode: '94102',
      country: 'USA',
      phoneNumber: '+1 (555) 123-4567',
      email: 'info@baakfit.com',
      website: 'https://baakfit.com',
    },
  });

  console.log('✅ Studio created');

  // Create admin user
  const adminPassword = await bcrypt.hash('admin123456', 10);
  await prisma.user.create({
    data: {
      email: 'admin@baakapp.com',
      password: adminPassword,
      firstName: 'Admin',
      lastName: 'User',
      role: Role.ADMIN,
      studioId: studio.id,
    },
  });

  // Create trainers
  const trainerPassword = await bcrypt.hash('trainer123456', 10);
  const trainer1 = await prisma.user.create({
    data: {
      email: 'john.trainer@baakapp.com',
      password: trainerPassword,
      firstName: 'John',
      lastName: 'Smith',
      role: Role.TRAINER,
      studioId: studio.id,
      phoneNumber: '+1 (555) 234-5678',
    },
  });

  const trainer2 = await prisma.user.create({
    data: {
      email: 'sarah.trainer@baakapp.com',
      password: trainerPassword,
      firstName: 'Sarah',
      lastName: 'Johnson',
      role: Role.TRAINER,
      studioId: studio.id,
      phoneNumber: '+1 (555) 345-6789',
    },
  });

  console.log('✅ Trainers created');

  // Create clients
  const clientPassword = await bcrypt.hash('client123456', 10);
  const clients = await Promise.all([
    prisma.user.create({
      data: {
        email: 'eduardo.client@example.com',
        password: clientPassword,
        firstName: 'Eduardo',
        lastName: 'de Paula',
        role: Role.CLIENT,
        studioId: studio.id,
      },
    }),
    prisma.user.create({
      data: {
        email: 'emma.client@example.com',
        password: clientPassword,
        firstName: 'Emma',
        lastName: 'Davis',
        role: Role.CLIENT,
        studioId: studio.id,
      },
    }),
    prisma.user.create({
      data: {
        email: 'alex.client@example.com',
        password: clientPassword,
        firstName: 'Alex',
        lastName: 'Brown',
        role: Role.CLIENT,
        studioId: studio.id,
      },
    }),
  ]);

  console.log('✅ Clients created');

  // Create trainer-client relationships
  await prisma.trainerClient.createMany({
    data: [
      { trainerId: trainer1.id, clientId: clients[0].id },
      { trainerId: trainer1.id, clientId: clients[1].id },
      { trainerId: trainer2.id, clientId: clients[2].id },
    ],
  });

  console.log('✅ Trainer-client relationships created');

  // Create categories
  const categories = await Promise.all([
    prisma.category.create({
      data: {
        name: 'Strength Training',
        description: 'Build muscle and increase strength',
        color: '#FF6B6B',
      },
    }),
    prisma.category.create({
      data: {
        name: 'Cardio',
        description: 'Improve cardiovascular endurance',
        color: '#4ECDC4',
      },
    }),
    prisma.category.create({
      data: {
        name: 'Flexibility',
        description: 'Enhance flexibility and mobility',
        color: '#95E77E',
      },
    }),
    prisma.category.create({
      data: {
        name: 'Core',
        description: 'Strengthen core muscles',
        color: '#FFE66D',
      },
    }),
  ]);

  console.log('✅ Categories created');

  // Create sample workouts
  const workout1 = await prisma.workout.create({
    data: {
      name: 'Full Body Strength',
      description: 'Complete full body strength training workout',
      duration: 45,
      difficulty: WorkoutDifficulty.INTERMEDIATE,
      categoryId: categories[0].id,
      creatorId: trainer1.id,
      isPublic: true,
      exercises: {
        create: [
          {
            name: 'Squats',
            description: 'Basic bodyweight squats',
            instructions: [
              'Stand with feet shoulder-width apart',
              'Lower your body as if sitting back into a chair',
              'Keep chest up and core engaged',
              'Push through heels to return to start',
            ],
            sets: 3,
            reps: 12,
            restTime: 60,
            targetMuscles: ['Quadriceps', 'Glutes', 'Hamstrings'],
            equipment: ['None'],
            order: 1,
          },
          {
            name: 'Push-ups',
            description: 'Standard push-ups',
            instructions: [
              'Start in plank position',
              'Lower body until chest nearly touches floor',
              'Push back up to starting position',
            ],
            sets: 3,
            reps: 10,
            restTime: 45,
            targetMuscles: ['Chest', 'Shoulders', 'Triceps'],
            equipment: ['None'],
            order: 2,
          },
          {
            name: 'Plank',
            description: 'Core stabilization exercise',
            instructions: [
              'Start in forearm plank position',
              'Keep body in straight line',
              'Hold position for duration',
            ],
            duration: 30,
            restTime: 30,
            targetMuscles: ['Core', 'Shoulders'],
            equipment: ['None'],
            order: 3,
          },
        ],
      },
    },
  });

  const workout2 = await prisma.workout.create({
    data: {
      name: 'HIIT Cardio Blast',
      description: 'High intensity interval training',
      duration: 30,
      difficulty: WorkoutDifficulty.ADVANCED,
      categoryId: categories[1].id,
      creatorId: trainer2.id,
      isPublic: true,
      exercises: {
        create: [
          {
            name: 'Burpees',
            description: 'Full body explosive movement',
            instructions: [
              'Start standing',
              'Drop to push-up position',
              'Perform push-up',
              'Jump feet to hands',
              'Jump up with arms overhead',
            ],
            duration: 30,
            restTime: 15,
            targetMuscles: ['Full Body'],
            equipment: ['None'],
            order: 1,
          },
          {
            name: 'Mountain Climbers',
            description: 'Core and cardio exercise',
            instructions: [
              'Start in plank position',
              'Alternate bringing knees to chest rapidly',
              'Keep core engaged',
            ],
            duration: 30,
            restTime: 15,
            targetMuscles: ['Core', 'Legs'],
            equipment: ['None'],
            order: 2,
          },
        ],
      },
    },
  });

  console.log('✅ Workouts created');

  // Assign workouts to clients
  await prisma.userWorkout.createMany({
    data: [
      {
        userId: clients[0].id,
        workoutId: workout1.id,
        scheduledDate: new Date(Date.now() + 86400000), // Tomorrow
      },
      {
        userId: clients[1].id,
        workoutId: workout2.id,
        scheduledDate: new Date(Date.now() + 172800000), // Day after tomorrow
      },
    ],
  });

  console.log('✅ Workouts assigned to clients');

  // Create classes
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  tomorrow.setHours(9, 0, 0, 0);

  await prisma.class.createMany({
    data: [
      {
        name: 'Morning Yoga Flow',
        description: 'Gentle yoga to start your day',
        type: ClassType.YOGA,
        instructorId: trainer1.id,
        studioId: studio.id,
        startTime: tomorrow,
        endTime: new Date(tomorrow.getTime() + 3600000), // 1 hour later
        maxCapacity: 20,
      },
      {
        name: 'Power Pilates',
        description: 'Core strengthening pilates class',
        type: ClassType.PILATES,
        instructorId: trainer2.id,
        studioId: studio.id,
        startTime: new Date(tomorrow.getTime() + 7200000), // 2 hours later
        endTime: new Date(tomorrow.getTime() + 10800000), // 3 hours later
        maxCapacity: 15,
      },
    ],
  });

  console.log('✅ Classes created');

  console.log('🎉 Database seed completed successfully!');
  console.log('\n📝 Test credentials:');
  console.log('Admin: admin@baakapp.com / admin123456');
  console.log('Trainer: john.trainer@baakapp.com / trainer123456');
  console.log('Client: eduardo.client@example.com / client123456');
}

main()
  .catch((e) => {
    console.error('❌ Error seeding database:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
