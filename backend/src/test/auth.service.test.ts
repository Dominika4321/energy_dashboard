import bcrypt from 'bcryptjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { loginUser, registerUser } from '../services/auth.service';

const mockUserFirst = vi.fn();
const mockUserCreate = vi.fn();

vi.mock('../prisma/db', () => ({
    db: {
        orm: {
            public: {
                User: {
                    where: () => ({ first: mockUserFirst }),
                    create: (...args: unknown[]) => mockUserCreate(...args),
                },
            },
        },
    },
}));

describe('auth.service', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        process.env.JWT_SECRET = 'test-secret-key';
    });

    it('registers a new user and returns a token without passwordHash', async () => {
        mockUserFirst.mockResolvedValue(null);
        mockUserCreate.mockResolvedValue({
            id: 1,
            email: 'john@example.com',
            name: 'John',
            passwordHash: 'hashed-password',
            createdAt: new Date('2026-12-03T10:00:00Z'),
        });

        const result = await registerUser({
            email: ' John@Example.com ',
            password: 'password123',
            name: 'John',
        });

        expect(result.token).toBeTypeOf('string');
        expect(result.user).toEqual({
            id: 1,
            email: 'john@example.com',
            name: 'John',
            createdAt: new Date('2026-12-03T10:00:00Z'),
        });
        expect('passwordHash' in result.user).toBe(false);
    });

    it('rejects registration when email already exists', async () => {
        mockUserFirst.mockResolvedValue({ id: 1, email: 'john@example.com' });

        await expect(
            registerUser({
                email: 'john@example.com',
                password: 'password123',
            })
        ).rejects.toThrow('Duplicate email address.');
    });

    it('logs in user with valid credentials', async () => {
        const passwordHash = await bcrypt.hash('password123', 4);
        mockUserFirst.mockResolvedValue({
            id: 2,
            email: 'john@example.com',
            name: 'John',
            passwordHash,
            createdAt: new Date('2026-12-03T10:00:00Z'),
        });

        const result = await loginUser({
            email: 'john@example.com',
            password: 'password123',
        });

        expect(result.token).toBeTypeOf('string');
        expect(result.user.id).toBe(2);
    });

    it('rejects login with incorrect password', async () => {
        const passwordHash = await bcrypt.hash('password123', 4);
        mockUserFirst.mockResolvedValue({
            id: 2,
            email: 'john@example.com',
            name: 'John',
            passwordHash,
            createdAt: new Date('2026-12-03T10:00:00Z'),
        });

        await expect(
            loginUser({
                email: 'john@example.com',
                password: 'wrong-password',
            })
        ).rejects.toThrow('Incorrect email or password');
    });
});
