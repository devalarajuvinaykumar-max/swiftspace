import { Request, Response, NextFunction } from 'express';
import { RateCard } from '../models';
import { AppError } from '../utils/AppError';

export const createRateCard = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const rateCard = await RateCard.create(req.body);

    res.status(201).json({
      success: true,
      data: { rateCard },
    });
  } catch (error) {
    next(error);
  }
};

export const updateRateCard = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { id } = req.params;

    const rateCard = await RateCard.findByIdAndUpdate(
      id,
      { $set: req.body },
      { new: true, runValidators: true }
    );

    if (!rateCard) {
      throw new AppError('Rate card not found', 404, 'RATE_CARD_NOT_FOUND');
    }

    res.status(200).json({
      success: true,
      data: { rateCard },
    });
  } catch (error) {
    next(error);
  }
};

export const getRateCards = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { city, category, includeInactive } = req.query as {
      city?: string;
      category?: string;
      includeInactive?: 'true' | 'false';
    };

    const filter: Record<string, unknown> = {};

    if (city) {
      filter.city = new RegExp(`^${city.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i');
    }

    if (category) {
      filter.category = new RegExp(`^${category.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i');
    }

    if (includeInactive !== 'true') {
      filter.isActive = true;
    }

    const rateCards = await RateCard.find(filter).sort({ city: 1, category: 1 });

    res.status(200).json({
      success: true,
      count: rateCards.length,
      data: { rateCards },
    });
  } catch (error) {
    next(error);
  }
};

