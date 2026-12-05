import { Request, Response, NextFunction } from 'express';
import { DesignerProfile, User, VerificationStatus } from '../models';
import { AppError } from '../utils/AppError';

const DEFAULT_LOCATION = {
  type: 'Point' as const,
  coordinates: [77.5946, 12.9716] as [number, number],
};

export const upsertMyDesignerProfile = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    if (!req.user) {
      throw new AppError('Authentication required', 401, 'UNAUTHORIZED');
    }

    const {
      kycDocumentUrl,
      portfolioUrls,
      experienceYears,
      specialties,
      city,
      serviceRadiusKm,
      isAvailable,
      currentLocation,
    } = req.body;

    const existing = await DesignerProfile.findOne({ userId: req.user.userId });

    if (
      isAvailable === true &&
      existing &&
      (existing.verificationStatus === 'SUSPENDED' || existing.verificationStatus === 'REJECTED')
    ) {
      throw new AppError(
        `Cannot go online while verification status is ${existing.verificationStatus}`,
        403,
        'DESIGNER_NOT_ELIGIBLE'
      );
    }

    const updatePayload: Record<string, unknown> = {
      kycDocumentUrl,
      portfolioUrls,
      experienceYears,
      specialties,
      city,
      serviceRadiusKm,
      currentLocation: currentLocation ?? existing?.currentLocation ?? DEFAULT_LOCATION,
    };

    if (typeof isAvailable === 'boolean') {
      updatePayload.isAvailable =
        existing?.verificationStatus === 'APPROVED' ? isAvailable : false;
    }

    const profile = await DesignerProfile.findOneAndUpdate(
      { userId: req.user.userId },
      {
        $set: updatePayload,
        $setOnInsert: {
          userId: req.user.userId,
          verificationStatus: 'PENDING',
        },
      },
      { new: true, upsert: true, runValidators: true }
    ).populate('userId', 'fullName email phone role isActive');

    res.status(existing ? 200 : 201).json({
      success: true,
      data: { profile },
    });
  } catch (error) {
    next(error);
  }
};

export const getMyDesignerProfile = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    if (!req.user) {
      throw new AppError('Authentication required', 401, 'UNAUTHORIZED');
    }

    const profile = await DesignerProfile.findOne({ userId: req.user.userId }).populate(
      'userId',
      'fullName email phone role isActive'
    );

    if (!profile) {
      throw new AppError('Designer profile not found', 404, 'PROFILE_NOT_FOUND');
    }

    res.status(200).json({
      success: true,
      data: { profile },
    });
  } catch (error) {
    next(error);
  }
};

export const searchDesigners = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { city, verified, available, specialty } = req.query as {
      city?: string;
      verified?: 'true' | 'false';
      available?: 'true' | 'false';
      specialty?: string;
    };

    const filter: Record<string, unknown> = {};

    if (city) {
      filter.city = new RegExp(`^${city.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i');
    }

    if (verified === 'true') {
      filter.verificationStatus = 'APPROVED';
    } else if (verified === 'false') {
      filter.verificationStatus = { $ne: 'APPROVED' };
    } else {
      filter.verificationStatus = 'APPROVED';
    }

    if (available === 'true') {
      filter.isAvailable = true;
    } else if (available === 'false') {
      filter.isAvailable = false;
    }

    if (specialty) {
      filter.specialties = {
        $elemMatch: { $regex: specialty.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), $options: 'i' },
      };
    }

    const profiles = await DesignerProfile.find(filter)
      .populate('userId', 'fullName email phone isActive')
      .sort({ ratingAvg: -1, experienceYears: -1 })
      .lean();

    const activeDesigners = profiles.filter((p) => {
      const user = p.userId as unknown as { isActive?: boolean } | null;
      return user?.isActive !== false;
    });

    res.status(200).json({
      success: true,
      count: activeDesigners.length,
      data: { designers: activeDesigners },
    });
  } catch (error) {
    next(error);
  }
};

export const adminListDesigners = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { status, city } = req.query as {
      status?: VerificationStatus;
      city?: string;
    };

    const filter: Record<string, unknown> = {};
    if (status) {
      filter.verificationStatus = status;
    }
    if (city) {
      filter.city = new RegExp(`^${city.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i');
    }

    const designers = await DesignerProfile.find(filter)
      .populate('userId', 'fullName email phone role isActive')
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: designers.length,
      data: { designers },
    });
  } catch (error) {
    next(error);
  }
};

export const adminUpdateDesignerStatus = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { id } = req.params;
    const { verificationStatus, isVerified, isActive } = req.body as {
      verificationStatus?: VerificationStatus;
      isVerified?: boolean;
      isActive?: boolean;
    };

    const profile = await DesignerProfile.findById(id);
    if (!profile) {
      throw new AppError('Designer profile not found', 404, 'PROFILE_NOT_FOUND');
    }

    let nextVerificationStatus = verificationStatus;
    if (!nextVerificationStatus && typeof isVerified === 'boolean') {
      nextVerificationStatus = isVerified ? 'APPROVED' : 'REJECTED';
    }

    if (nextVerificationStatus) {
      profile.verificationStatus = nextVerificationStatus;
      if (nextVerificationStatus !== 'APPROVED') {
        profile.isAvailable = false;
      }
    }

    if (typeof isActive === 'boolean') {
      await User.findByIdAndUpdate(profile.userId, { isActive });
      if (!isActive) {
        profile.isAvailable = false;
        if (!nextVerificationStatus) {
          profile.verificationStatus = 'SUSPENDED';
        }
      } else if (!nextVerificationStatus && profile.verificationStatus === 'SUSPENDED') {
        profile.verificationStatus = 'APPROVED';
      }
    }

    await profile.save();
    await profile.populate('userId', 'fullName email phone role isActive');

    res.status(200).json({
      success: true,
      data: {
        designer: profile,
        isVerified: profile.verificationStatus === 'APPROVED',
      },
    });
  } catch (error) {
    next(error);
  }
};

