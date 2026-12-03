import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { login, register } from '../../api/auth';

const mockAuthResponse = {
    token: 'jwt-token',
    user: { id: 1, email: 'jan@example.com', name: 'Jan' },
};

describe('auth API', () => {
    const fetchMock = vi.fn();

    beforeEach(() => {
        vi.stubGlobal('fetch', fetchMock);
    });

    afterEach(() => {
        vi.unstubAllGlobals();
        vi.clearAllMocks();
    });

    describe('login', () => {
        it('calls POST /api/auth/login with credentials and returns response', async () => {
            fetchMock.mockResolvedValue({
                ok: true,
                json: vi.fn().mockResolvedValue(mockAuthResponse),
            });

            const result = await login('jan@example.com', 'secret123');

            expect(fetchMock).toHaveBeenCalledWith('/api/auth/login', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email: 'jan@example.com', password: 'secret123' }),
            });
            expect(result).toEqual(mockAuthResponse);
        });

        it('throws backend error message when response is not ok', async () => {
            fetchMock.mockResolvedValue({
                ok: false,
                json: vi.fn().mockResolvedValue({ error: 'Invalid credentials' }),
            });

            await expect(login('jan@example.com', 'wrong')).rejects.toThrow('Invalid credentials');
        });

        it('throws fallback error when response is not ok and JSON parsing fails', async () => {
            fetchMock.mockResolvedValue({
                ok: false,
                json: vi.fn().mockRejectedValue(new Error('Invalid JSON')),
            });

            await expect(login('jan@example.com', 'x')).rejects.toThrow('Authentication failed');
        });

        it('throws fallback error when response is not ok and body has no error field', async () => {
            fetchMock.mockResolvedValue({
                ok: false,
                json: vi.fn().mockResolvedValue({}),
            });

            await expect(login('jan@example.com', 'x')).rejects.toThrow('Authentication failed');
        });
    });

    describe('register', () => {
        it('calls POST /api/auth/register with email, password and name', async () => {
            fetchMock.mockResolvedValue({
                ok: true,
                json: vi.fn().mockResolvedValue(mockAuthResponse),
            });

            const result = await register('jan@example.com', 'secret123', 'Jan');

            expect(fetchMock).toHaveBeenCalledWith('/api/auth/register', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    email: 'jan@example.com',
                    password: 'secret123',
                    name: 'Jan',
                }),
            });
            expect(result).toEqual(mockAuthResponse);
        });

        it('trims whitespace around the name', async () => {
            fetchMock.mockResolvedValue({
                ok: true,
                json: vi.fn().mockResolvedValue(mockAuthResponse),
            });

            await register('jan@example.com', 'secret123', '  Jan  ');

            const body = JSON.parse(fetchMock.mock.calls[0][1].body);
            expect(body.name).toBe('Jan');
        });

        it.each([
            ['undefined', undefined],
            ['empty string', ''],
            ['whitespace only', '   '],
        ])('omits name from the payload when it is %s', async (_label, name) => {
            fetchMock.mockResolvedValue({
                ok: true,
                json: vi.fn().mockResolvedValue(mockAuthResponse),
            });

            await register('jan@example.com', 'secret123', name);

            const body = JSON.parse(fetchMock.mock.calls[0][1].body);
            expect(body).toEqual({ email: 'jan@example.com', password: 'secret123' });
            expect(body).not.toHaveProperty('name');
        });

        it('throws backend error message when response is not ok', async () => {
            fetchMock.mockResolvedValue({
                ok: false,
                json: vi.fn().mockResolvedValue({ error: 'Email already in use' }),
            });

            await expect(register('jan@example.com', 'secret123')).rejects.toThrow(
                'Email already in use',
            );
        });

        it('throws fallback error when response is not ok and JSON parsing fails', async () => {
            fetchMock.mockResolvedValue({
                ok: false,
                json: vi.fn().mockRejectedValue(new Error('Invalid JSON')),
            });

            await expect(register('jan@example.com', 'secret123')).rejects.toThrow(
                'Authentication failed',
            );
        });
    });
});