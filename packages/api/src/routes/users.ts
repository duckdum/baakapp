import { Router } from 'express';
import { AuthRequest, authorizeRole } from '../middleware/auth';
import { prisma } from '@baakapp/database';
import bcrypt from 'bcryptjs';
import { body, validationResult } from 'express-validator';
import multer from 'multer';
import path from 'path';
import fs from 'fs';

const router = Router();

// Configure multer for profile picture uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = path.join(__dirname, '../../uploads/profiles');
    // Create directory if it doesn't exist
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const authReq = req as AuthRequest;
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    const ext = path.extname(file.originalname);
    cb(null, `profile-${authReq.user?.id}-${uniqueSuffix}${ext}`);
  }
});

const upload = multer({
  storage,
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB limit
  },
  fileFilter: (req, file, cb) => {
    const allowedTypes = /jpeg|jpg|png|gif|webp/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype);

    if (extname && mimetype) {
      cb(null, true);
    } else {
      cb(new Error('Only image files are allowed (jpeg, jpg, png, gif, webp)'));
    }
  }
});

// Get current user profile
router.get('/me', async (req: AuthRequest, res, next) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user?.id },
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        role: true,
        profileImage: true,
        phoneNumber: true,
        dateOfBirth: true,
        createdAt: true,
        _count: {
          select: {
            createdWorkouts: true,
            trainedClients: true,
            taughtClasses: true,
            completedWorkouts: true,
            bookings: true,
            assignedWorkouts: true,
          }
        }
      },
    });

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    res.json({ user });
  } catch (error) {
    next(error);
  }
});

// Update user profile
router.patch('/me', async (req: AuthRequest, res, next) => {
  try {
    const { firstName, lastName, phoneNumber, dateOfBirth } = req.body;

    const updatedUser = await prisma.user.update({
      where: { id: req.user?.id },
      data: {
        ...(firstName && { firstName: firstName.trim() }),
        ...(lastName && { lastName: lastName.trim() }),
        ...(phoneNumber !== undefined && { phoneNumber: phoneNumber ? phoneNumber.trim() : null }),
        ...(dateOfBirth !== undefined && { dateOfBirth: dateOfBirth ? new Date(dateOfBirth) : null }),
      },
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        role: true,
        profileImage: true,
        phoneNumber: true,
        dateOfBirth: true,
        createdAt: true,
        _count: {
          select: {
            createdWorkouts: true,
            trainedClients: true,
            taughtClasses: true,
            completedWorkouts: true,
            bookings: true,
            assignedWorkouts: true,
          }
        }
      },
    });

    res.json({
      message: 'Profile updated successfully',
      user: updatedUser,
    });
  } catch (error) {
    next(error);
  }
});

// Upload profile picture
router.post('/me/profile-picture', upload.single('profilePicture'), async (req: AuthRequest, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded' });
    }

    // Delete old profile picture if it exists
    const currentUser = await prisma.user.findUnique({
      where: { id: req.user?.id },
      select: { profileImage: true }
    });

    if (currentUser?.profileImage) {
      const oldImagePath = path.join(__dirname, '../../uploads/profiles', path.basename(currentUser.profileImage));
      if (fs.existsSync(oldImagePath)) {
        fs.unlinkSync(oldImagePath);
      }
    }

    // Generate URL for the uploaded file
    const imageUrl = `/uploads/profiles/${req.file.filename}`;

    // Update user with new profile image URL
    const updatedUser = await prisma.user.update({
      where: { id: req.user?.id },
      data: { profileImage: imageUrl },
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        role: true,
        profileImage: true,
        phoneNumber: true,
        dateOfBirth: true,
        createdAt: true,
        _count: {
          select: {
            createdWorkouts: true,
            trainedClients: true,
            taughtClasses: true,
            completedWorkouts: true,
            bookings: true,
            assignedWorkouts: true,
          }
        }
      },
    });

    res.json({
      message: 'Profile picture updated successfully',
      user: updatedUser,
    });
  } catch (error) {
    // Delete uploaded file if database update fails
    if (req.file) {
      const uploadedFilePath = path.join(__dirname, '../../uploads/profiles', req.file.filename);
      if (fs.existsSync(uploadedFilePath)) {
        fs.unlinkSync(uploadedFilePath);
      }
    }
    next(error);
  }
});

// Get all users (admin/trainer only)
router.get('/', authorizeRole('ADMIN', 'TRAINER'), async (req: AuthRequest, res, next) => {
  try {
    const { role, page = '1', limit = '20', search } = req.query;
    const trainerId = req.user?.id;
    const userRole = req.user?.role;

    const skip = (parseInt(page as string) - 1) * parseInt(limit as string);
    const take = parseInt(limit as string);

    const whereClause: any = {};

    // Filter by role if provided
    if (role) {
      whereClause.role = role as string;
    }

    // If trainer requesting clients, show their assigned clients
    // If no clients assigned yet, show all clients so they can assign workouts
    if (userRole === 'TRAINER' && role === 'CLIENT') {
      // Check if trainer has any clients
      const hasClients = await prisma.trainerClient.findFirst({
        where: { trainerId }
      });

      if (hasClients) {
        // Show only assigned clients
        whereClause.trainers = {
          some: {
            trainerId
          }
        };
      }
      // If no clients, whereClause will just filter by role='CLIENT', showing all clients
    }

    // Search by name or email
    if (search) {
      whereClause.OR = [
        { firstName: { contains: search as string, mode: 'insensitive' } },
        { lastName: { contains: search as string, mode: 'insensitive' } },
        { email: { contains: search as string, mode: 'insensitive' } }
      ];
    }

    const [users, total] = await Promise.all([
      prisma.user.findMany({
        where: whereClause,
        skip,
        take,
        select: {
          id: true,
          email: true,
          firstName: true,
          lastName: true,
          role: true,
          profileImage: true,
          phoneNumber: true,
          createdAt: true,
          _count: {
            select: {
              assignedWorkouts: true,
              trainers: true,
              trainedClients: true
            }
          }
        },
        orderBy: { createdAt: 'desc' }
      }),
      prisma.user.count({ where: whereClause })
    ]);

    res.json({
      users,
      total,
      page: parseInt(page as string),
      totalPages: Math.ceil(total / take)
    });
  } catch (error) {
    console.error('Error fetching users:', error);
    next(error);
  }
});

// Create client (trainer/admin only)
router.post(
  '/clients',
  authorizeRole('ADMIN', 'TRAINER'),
  [
    body('email').isEmail().normalizeEmail(),
    body('firstName').notEmpty().trim(),
    body('lastName').notEmpty().trim(),
    body('phoneNumber').optional().trim(),
  ],
  async (req: AuthRequest, res, next) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const { email, firstName, lastName, phoneNumber } = req.body;
      const trainerId = req.user?.id;

      // Check if user exists
      const existingUser = await prisma.user.findUnique({ where: { email } });
      if (existingUser) {
        return res.status(400).json({ error: 'A user with this email already exists' });
      }

      // Generate temporary password
      const tempPassword = Math.random().toString(36).slice(-8) + Math.random().toString(36).slice(-8);
      const hashedPassword = await bcrypt.hash(tempPassword, 10);

      // Create client and establish trainer-client relationship
      const client = await prisma.user.create({
        data: {
          email,
          password: hashedPassword,
          firstName,
          lastName,
          phoneNumber,
          role: 'CLIENT',
          trainers: {
            create: {
              trainerId: trainerId!,
            },
          },
        },
        select: {
          id: true,
          email: true,
          firstName: true,
          lastName: true,
          role: true,
          phoneNumber: true,
          profileImage: true,
          createdAt: true,
          _count: {
            select: {
              assignedWorkouts: true,
              trainers: true,
              trainedClients: true,
            },
          },
        },
      });

      res.status(201).json({
        client,
        tempPassword,
        message: 'Client created successfully',
      });
    } catch (error) {
      console.error('Error creating client:', error);
      next(error);
    }
  }
);

// Get user by ID (admin/trainer only)
router.get('/:id', authorizeRole('ADMIN', 'TRAINER'), async (req: AuthRequest, res, next) => {
  try {
    const { id } = req.params;

    const user = await prisma.user.findUnique({
      where: { id },
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        role: true,
        profileImage: true,
        phoneNumber: true,
        dateOfBirth: true,
        createdAt: true,
        _count: {
          select: {
            assignedWorkouts: true,
            trainers: true,
            trainedClients: true,
            clientSessions: true,
            trainingSessions: true,
          },
        },
      },
    });

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    res.json(user);
  } catch (error) {
    next(error);
  }
});

// Assign trainer to client
router.post('/:clientId/trainer', authorizeRole('ADMIN'), async (req: AuthRequest, res, next) => {
  try {
    const { clientId } = req.params;
    const { trainerId } = req.body;

    // TODO: Create trainer-client relationship

    res.json({
      message: 'Trainer assigned successfully',
    });
  } catch (error) {
    next(error);
  }
});

// Delete user (admin/trainer only)
router.delete('/:id', authorizeRole('ADMIN', 'TRAINER'), async (req: AuthRequest, res, next) => {
  try {
    const { id } = req.params;
    const userRole = req.user?.role;
    const userId = req.user?.id;

    // Check if user exists
    const userToDelete = await prisma.user.findUnique({
      where: { id },
      select: {
        role: true,
        profileImage: true,
        trainers: {
          where: { trainerId: userId },
          select: { trainerId: true }
        }
      }
    });

    if (!userToDelete) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Trainers can only delete their own clients
    if (userRole === 'TRAINER') {
      if (userToDelete.role !== 'CLIENT') {
        return res.status(403).json({ error: 'You can only delete client accounts' });
      }

      // Check if this client is assigned to the trainer
      if (userToDelete.trainers.length === 0) {
        return res.status(403).json({ error: 'You can only delete your own clients' });
      }
    }

    // Prevent deleting yourself
    if (id === userId) {
      return res.status(400).json({ error: 'You cannot delete your own account' });
    }

    // Delete profile image if it exists
    if (userToDelete.profileImage) {
      const imagePath = path.join(__dirname, '../../uploads/profiles', path.basename(userToDelete.profileImage));
      if (fs.existsSync(imagePath)) {
        fs.unlinkSync(imagePath);
      }
    }

    // Delete user (Prisma will cascade delete related records based on schema)
    await prisma.user.delete({
      where: { id }
    });

    res.json({
      message: 'User deleted successfully',
    });
  } catch (error) {
    console.error('Error deleting user:', error);
    next(error);
  }
});

export default router;