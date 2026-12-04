import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { db } from '../prisma/db.js';

const TOKEN_EXPIRES_IN = '7d';

function getJwtSecret(): string {
    const secret = process.env.JWT_SECRET;
    if (!secret) {
        throw new Error('JWT_SECRET is not configured');
    }
    return secret;
}

function signToken(userId: number): string {
    return jwt.sign({ userId }, getJwtSecret(), { expiresIn: TOKEN_EXPIRES_IN });
}

function createHttpError(status: number, message: string): Error & { status: number } {
    return Object.assign(new Error(message), { status });
}

function toPublicUser(user: {
    id: number;
    email: string;
    name: string | null;
    createdAt: Date;
}) {
    return {
        id: user.id,
        email: user.email,
        name: user.name,
        createdAt: user.createdAt,
    };
}

export async function registerUser(input: {
    email: string;
    password: string;
    name?: string | undefined;
}) {
    const normalizedEmail = input.email.trim().toLowerCase();

    const existing = await db.orm.public.User
        .where({ email: normalizedEmail })
        .first();

    if (existing) {
        throw createHttpError(409, 'Duplicate email address.');
    }

    const passwordHash = await bcrypt.hash(input.password, 10);

    const user = await db.orm.public.User.create({
        email: normalizedEmail,
        passwordHash,
        name: input.name?.trim() || null,
    });

    return {
        token: signToken(user.id),
        user: toPublicUser(user),
    };
}

export async function changePassword(input: {
    userId: number;
    currentPassword: string;
    newPassword: string;
}) {
    const user = await db.orm.public.User
        .where({ id: input.userId })
        .first();

    if (!user) {
        throw createHttpError(404, 'User not found');
    }

    const isValid = await bcrypt.compare(input.currentPassword, user.passwordHash);
    if (!isValid) {
        throw createHttpError(401, 'Incorrect current password');
    }

    const passwordHash = await bcrypt.hash(input.newPassword, 10);

    await db.orm.public.User
        .where({ id: input.userId })
        .update({ passwordHash });

    return { message: 'Password updated successfully' };
}

export async function loginUser(input: { email: string; password: string }) {
    const normalizedEmail = input.email.trim().toLowerCase();

    const user = await db.orm.public.User
        .where({ email: normalizedEmail })
        .first();

    if (!user) {
        throw createHttpError(401, 'Incorrect email or password');
    }

    const isValid = await bcrypt.compare(input.password, user.passwordHash);
    if (!isValid) {
        throw createHttpError(401, 'Incorrect email or password');
    }

    return {
        token: signToken(user.id),
        user: toPublicUser(user),
    };
}
