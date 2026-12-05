import { Request, Response, NextFunction } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { User, IUser } from '../models';
import { env } from '../config/env';
import { AppError } from '../utils/AppError';
import { AuthUserPayload } from '../middlewares/authMiddleware';

const REFRESH_COOKIE_NAME = 'swiftspace_refresh_token';

const signAccessToken = (user: IUser): string => {
  const payload: AuthUserPayload = {
    userId: user._id.toString(),
    role: user.role,
    email: user.email,
  };
  return jwt.sign(payload, env.JWT_ACCESS_SECRET, {
    expiresIn: env.JWT_ACCESS_EXPIRES_IN as jwt.SignOptions['expiresIn'],
  });
};

const signRefreshToken = (user: IUser): string => {
  const payload: AuthUserPayload = {
    userId: user._id.toString(),
    role: user.role,
    email: user.email,
  };
  return jwt.sign(payload, env.JWT_REFRESH_SECRET, {
    expiresIn: env.JWT_REFRESH_EXPIRES_IN as jwt.SignOptions['expiresIn'],
  });
};

const setRefreshCookie = (res: Response, token: string): void => {
  res.cookie(REFRESH_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: env.NODE_ENV === 'production' ? 'none' : 'lax',
    secure: env.NODE_ENV === 'production',
    maxAge: 7 * 24 * 60 * 60 * 1000,
    path: '/api/v1/auth',
  });
};

export const register = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { fullName, email, phone, password, role } = req.body;
    const normalizedEmail = email.toLowerCase().trim();

    const existing = await User.findOne({ email: normalizedEmail });
    if (existing) {
      throw new AppError('Email is already registered', 409, 'EMAIL_EXISTS');
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const user = await User.create({
      fullName,
      email: normalizedEmail,
      phone,
      passwordHash,
      role,
    });

    const accessToken = signAccessToken(user);
    const refreshToken = signRefreshToken(user);
    user.refreshTokenHash = await bcrypt.hash(refreshToken, 10);
    await user.save();

    setRefreshCookie(res, refreshToken);

    res.status(201).json({
      success: true,
      data: {
        accessToken,
        user: {
          id: user._id,
          fullName: user.fullName,
          email: user.email,
          phone: user.phone,
          role: user.role,
        },
      },
    });
  } catch (error) {
    next(error);
  }
};

export const login = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { email, password } = req.body;
    const normalizedEmail = email.toLowerCase().trim();

    const user = await User.findOne({ email: normalizedEmail }).select('+passwordHash +refreshTokenHash');
    if (!user || !user.isActive) {
      throw new AppError('Invalid email or password', 401, 'INVALID_CREDENTIALS');
    }

    const isMatch = await bcrypt.compare(password, user.passwordHash);
    if (!isMatch) {
      throw new AppError('Invalid email or password', 401, 'INVALID_CREDENTIALS');
    }

    const accessToken = signAccessToken(user);
    const refreshToken = signRefreshToken(user);
    user.refreshTokenHash = await bcrypt.hash(refreshToken, 10);
    await user.save();

    setRefreshCookie(res, refreshToken);

    res.status(200).json({
      success: true,
      data: {
        accessToken,
        user: {
          id: user._id,
          fullName: user.fullName,
          email: user.email,
          phone: user.phone,
          role: user.role,
        },
      },
    });
  } catch (error) {
    next(error);
  }
};

export const refresh = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const tokenFromCookie: string | undefined = req.cookies?.[REFRESH_COOKIE_NAME];
    if (!tokenFromCookie) {
      throw new AppError('Refresh token missing', 401, 'MISSING_REFRESH_TOKEN');
    }

    let decoded: AuthUserPayload;
    try {
      decoded = jwt.verify(tokenFromCookie, env.JWT_REFRESH_SECRET) as AuthUserPayload;
    } catch {
      throw new AppError('Invalid or expired refresh token', 401, 'INVALID_REFRESH_TOKEN');
    }

    const user = await User.findById(decoded.userId).select('+refreshTokenHash');
    if (!user || !user.isActive || !user.refreshTokenHash) {
      throw new AppError('Session no longer valid', 401, 'SESSION_INVALID');
    }

    const isValidStoredToken = await bcrypt.compare(tokenFromCookie, user.refreshTokenHash);
    if (!isValidStoredToken) {
      throw new AppError('Refresh token mismatch', 401, 'REFRESH_TOKEN_MISMATCH');
    }

    const nextAccessToken = signAccessToken(user);
    const nextRefreshToken = signRefreshToken(user);
    user.refreshTokenHash = await bcrypt.hash(nextRefreshToken, 10);
    await user.save();

    setRefreshCookie(res, nextRefreshToken);

    res.status(200).json({
      success: true,
      data: {
        accessToken: nextAccessToken,
      },
    });
  } catch (error) {
    next(error);
  }
};

export const logout = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const tokenFromCookie: string | undefined = req.cookies?.[REFRESH_COOKIE_NAME];
    if (tokenFromCookie) {
      try {
        const decoded = jwt.verify(tokenFromCookie, env.JWT_REFRESH_SECRET) as AuthUserPayload;
        await User.findByIdAndUpdate(decoded.userId, { refreshTokenHash: null });
      } catch {
        // Ignore expired token on logout
      }
    }

    res.clearCookie(REFRESH_COOKIE_NAME, {
      httpOnly: true,
      sameSite: env.NODE_ENV === 'production' ? 'none' : 'lax',
      secure: env.NODE_ENV === 'production',
      path: '/api/v1/auth',
    });

    res.status(200).json({
      success: true,
      message: 'Logged out successfully',
    });
  } catch (error) {
    next(error);
  }
};

export const getMe = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    if (!req.user) {
      throw new AppError('Authentication required', 401, 'UNAUTHORIZED');
    }

    const user = await User.findById(req.user.userId);
    if (!user) {
      throw new AppError('User not found', 404, 'USER_NOT_FOUND');
    }

    res.status(200).json({
      success: true,
      data: {
        user: {
          id: user._id,
          fullName: user.fullName,
          email: user.email,
          phone: user.phone,
          role: user.role,
          isActive: user.isActive,
        },
      },
    });
  } catch (error) {
    next(error);
  }
};