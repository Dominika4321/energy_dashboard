import type { NextFunction, Response } from 'express';
import jwt from 'jsonwebtoken';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { authMiddleware, type AuthRequest } from '../middleware/authMiddleware';

function createMockResponse() {
    const res = {
        status: vi.fn().mockReturnThis(),
        json: vi.fn().mockReturnThis(),
    };
    return res as unknown as Response & {
        status: ReturnType<typeof vi.fn>;
        json: ReturnType<typeof vi.fn>;
    };
}

describe('authMiddleware', () => {
    beforeEach(() => {
        process.env.JWT_SECRET = 'test-secret-key';
    });

    it('returns 401 when authorization header is missing', () => {
        const req = { headers: {} } as AuthRequest;
        const res = createMockResponse();
        const next = vi.fn() as NextFunction;

        authMiddleware(req, res, next);

        expect(res.status).toHaveBeenCalledWith(401);
        expect(next).not.toHaveBeenCalled();
    });

    it('returns 401 when token is invalid', () => {
        const req = {
            headers: { authorization: 'Bearer invalid.token.here' },
        } as AuthRequest;
        const res = createMockResponse();
        const next = vi.fn() as NextFunction;

        authMiddleware(req, res, next);

        expect(res.status).toHaveBeenCalledWith(401);
        expect(next).not.toHaveBeenCalled();
    });

    it('sets req.userId and calls next for valid token', () => {
        const token = jwt.sign({ userId: 7 }, process.env.JWT_SECRET!);
        const req = {
            headers: { authorization: `Bearer ${token}` },
        } as AuthRequest;
        const res = createMockResponse();
        const next = vi.fn() as NextFunction;

        authMiddleware(req, res, next);

        expect(req.userId).toBe(7);
        expect(next).toHaveBeenCalledTimes(1);
    });
});
