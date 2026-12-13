import { Test, TestingModule } from '@nestjs/testing';
import { AuthService } from './auth.service';
import { getRepositoryToken } from '@nestjs/typeorm';
import { User } from '../user/user.entity';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { UnauthorizedException, BadRequestException } from '@nestjs/common';
import { EmailService } from '../email/email.service';
import { PasswordResetToken } from './password-reset-token.entity';
import * as crypto from 'crypto';

jest.mock('bcrypt');

describe('AuthService', () => {
  let service: AuthService;

  const mockResetTokenRepo = {
    find: jest.fn().mockResolvedValue([]),
    findOne: jest.fn(),
    create: jest.fn((v) => v),
    save: jest.fn(async (v) => ({ id: 'tok-1', ...v })),
    update: jest.fn(),
    delete: jest.fn(),
  };

  const mockTxTokenRepo = {
    findOne: jest.fn(),
    update: jest.fn(),
  };

  const mockTxUserRepo = {
    findOne: jest.fn(),
    update: jest.fn(),
  };

  const mockUserRepo = {
    findOne: jest.fn(),
    create: jest.fn(),
    save: jest.fn(),
    update: jest.fn(),
    manager: {
      transaction: jest.fn(async (cb: (m: any) => Promise<any>) =>
        cb({
          getRepository: (entity: any) =>
            entity === PasswordResetToken ? mockTxTokenRepo : mockTxUserRepo,
        }),
      ),
      connection: {
        createQueryRunner: jest.fn().mockReturnValue({
          connect: jest.fn(),
          startTransaction: jest.fn(),
          commitTransaction: jest.fn(),
          rollbackTransaction: jest.fn(),
          release: jest.fn(),
          manager: {
            create: jest.fn().mockReturnValue({ id: 'user123' }),
            save: jest.fn(),
            insert: jest.fn().mockResolvedValue({ identifiers: [{ id: 'dist123' }] }),
          },
        }),
      },
    },
  };

  const mockJwtService = {
    sign: jest.fn().mockReturnValue('mock_token'),
    verify: jest.fn(),
  };

  const mockEmailService = {
    sendPasswordResetEmail: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        {
          provide: getRepositoryToken(User),
          useValue: mockUserRepo,
        },
        {
          provide: getRepositoryToken(PasswordResetToken),
          useValue: mockResetTokenRepo,
        },
        {
          provide: JwtService,
          useValue: mockJwtService,
        },
        {
          provide: EmailService,
          useValue: mockEmailService,
        },
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('validateUser', () => {
    it('should validate and return user if credentials match', async () => {
      const mockUser = { id: '1', password_hash: 'hashed', is_active: true, approval_status: 'APPROVED' };
      mockUserRepo.findOne.mockResolvedValue(mockUser);
      (bcrypt.compare as jest.Mock).mockResolvedValue(true);

      const result = await service.validateUser('test@test.com', 'password');
      expect(result).toEqual(mockUser);
    });

    it('should trim email and support case-insensitive email matching', async () => {
      const mockUser = { id: '1', password_hash: 'hashed', is_active: true, approval_status: 'APPROVED' };
      mockUserRepo.findOne.mockResolvedValue(mockUser);
      (bcrypt.compare as jest.Mock).mockResolvedValue(true);

      const result = await service.validateUser('  Test@Test.COM  ', 'password');
      expect(result).toEqual(mockUser);
      expect(mockUserRepo.findOne).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.arrayContaining([
            expect.objectContaining({ phone: 'Test@Test.COM' }),
          ]),
        }),
      );
    });

    it('should throw UnauthorizedException if empty or whitespace only', async () => {
      await expect(service.validateUser('   ', 'password')).rejects.toThrow(
        UnauthorizedException,
      );
    });

    it('should throw UnauthorizedException if wrong password', async () => {
      const mockUser = { id: '1', password_hash: 'hashed', is_active: true };
      mockUserRepo.findOne.mockResolvedValue(mockUser);
      (bcrypt.compare as jest.Mock).mockResolvedValue(false);

      await expect(service.validateUser('test', 'wrong')).rejects.toThrow(
        UnauthorizedException,
      );
    });
  });

  describe('login', () => {
    it('should return access and refresh tokens', async () => {
      const mockUser = {
        id: '1',
        email: 'test@test.com',
        role: 'SALESMAN',
        approval_status: 'APPROVED',
      } as User;
      (bcrypt.hash as jest.Mock).mockResolvedValue('hashed_refresh');

      const result = await service.login(mockUser);
      expect(result.access_token).toBe('mock_token');
      expect(result.refresh_token).toBe('mock_token');
      expect(mockUserRepo.update).toHaveBeenCalledWith(
        '1',
        expect.objectContaining({ hashed_refresh_token: 'hashed_refresh' }),
      );
    });
  });

  describe('registerDistributor', () => {
    it('should execute transaction to create User and Distributor', async () => {
      mockUserRepo.findOne.mockResolvedValue(null); // No existing user
      const dto = {
        full_name: 'John',
        email: 'j@j.com',
        phone: '123',
        password: 'pass',
        business_name: 'Biz',
        manufacturer_ids: ['manufacturer-id'],
      };

      const result = await service.registerDistributor(dto);
      expect(result.message).toContain('Distributor registered successfully');

      // Check query runner was used
      const qr = mockUserRepo.manager.connection.createQueryRunner();
      expect(qr.connect).toHaveBeenCalled();
      expect(qr.startTransaction).toHaveBeenCalled();
      expect(qr.manager.save).toHaveBeenCalled();
      expect(qr.manager.insert).toHaveBeenCalledWith(
        'distributors',
        expect.any(Object),
      );
      expect(qr.commitTransaction).toHaveBeenCalled();
      expect(qr.release).toHaveBeenCalled();
    });
  });

  describe('forgotPassword', () => {
    it('should generate hashed token, send reset email, and invalidate prior tokens', async () => {
      process.env.FRONTEND_URL = 'https://app.avchousehold.com';
      mockUserRepo.findOne.mockResolvedValue({
        id: 'user-1',
        email: 'user@example.com',
        is_active: true,
        approval_status: 'APPROVED',
      });
      mockResetTokenRepo.find.mockResolvedValue([]);
      mockEmailService.sendPasswordResetEmail.mockResolvedValue(undefined);

      const res = await service.forgotPassword('  USER@Example.com  ');

      expect(res.message).toBe(
        'If an account exists for this email address, a password reset link has been sent.',
      );
      expect(mockResetTokenRepo.save).toHaveBeenCalledWith(
        expect.objectContaining({
          user_id: 'user-1',
          token_hash: expect.stringMatching(/^[a-f0-9]{64}$/),
          consumed_at: null,
        }),
      );
      expect(mockEmailService.sendPasswordResetEmail).toHaveBeenCalledWith(
        'user@example.com',
        expect.stringMatching(
          /^https:\/\/app\.avchousehold\.com\/reset-password\?token=[A-Za-z0-9_-]+$/,
        ),
        20,
      );
      expect(mockResetTokenRepo.update).toHaveBeenCalled();
    });

    it('should return identical generic response for unknown email', async () => {
      mockUserRepo.findOne.mockResolvedValue(null);

      const res = await service.forgotPassword('unknown@example.com');

      expect(res.message).toBe(
        'If an account exists for this email address, a password reset link has been sent.',
      );
      expect(mockEmailService.sendPasswordResetEmail).not.toHaveBeenCalled();
      expect(mockResetTokenRepo.save).not.toHaveBeenCalled();
    });

    it('should throttle repeated requests within 60s without revealing status', async () => {
      mockUserRepo.findOne.mockResolvedValue({
        id: 'user-1',
        email: 'user@example.com',
        is_active: true,
        approval_status: 'APPROVED',
      });
      mockResetTokenRepo.find.mockResolvedValue([
        { id: 'prev', created_at: new Date() },
      ]);

      const res = await service.forgotPassword('user@example.com');

      expect(res.message).toBe(
        'If an account exists for this email address, a password reset link has been sent.',
      );
      expect(mockEmailService.sendPasswordResetEmail).not.toHaveBeenCalled();
    });

    it('should delete unsent token and return generic response if SMTP fails', async () => {
      mockUserRepo.findOne.mockResolvedValue({
        id: 'user-1',
        email: 'user@example.com',
        is_active: true,
        approval_status: 'APPROVED',
      });
      mockResetTokenRepo.find.mockResolvedValue([]);
      mockEmailService.sendPasswordResetEmail.mockRejectedValue(
        new Error('SMTP timeout'),
      );

      const res = await service.forgotPassword('user@example.com');

      expect(res.message).toBe(
        'If an account exists for this email address, a password reset link has been sent.',
      );
      expect(mockResetTokenRepo.delete).toHaveBeenCalledWith('tok-1');
      expect(mockResetTokenRepo.update).not.toHaveBeenCalled();
    });
  });

  describe('validateResetToken', () => {
    it('should return valid: true for unconsumed non-expired token', async () => {
      mockResetTokenRepo.findOne.mockResolvedValue({
        id: 'tok-1',
        expires_at: new Date(Date.now() + 60000),
        consumed_at: null,
        user: { id: 'user-1', is_active: true },
      });

      const res = await service.validateResetToken('raw-token');
      expect(res).toEqual({ valid: true });
    });

    it('should return valid: false for expired token', async () => {
      mockResetTokenRepo.findOne.mockResolvedValue({
        id: 'tok-1',
        expires_at: new Date(Date.now() - 1000),
        consumed_at: null,
        user: { id: 'user-1', is_active: true },
      });

      const res = await service.validateResetToken('raw-token');
      expect(res).toEqual({ valid: false });
    });
  });

  describe('resetPassword', () => {
    it('should reset password, consume tokens, revoke refresh session, and not return JWTs', async () => {
      const rawToken = 'sample-secure-token';
      const expectedHash = crypto
        .createHash('sha256')
        .update(rawToken)
        .digest('hex');

      mockTxTokenRepo.findOne.mockResolvedValue({
        id: 'tok-1',
        user_id: 'user-1',
        token_hash: expectedHash,
        expires_at: new Date(Date.now() + 600000),
        consumed_at: null,
      });
      mockTxUserRepo.findOne.mockResolvedValue({
        id: 'user-1',
        is_active: true,
      });
      (bcrypt.hash as jest.Mock).mockResolvedValue('new_bcrypt_hash');

      const res = await service.resetPassword({
        token: rawToken,
        password: 'NewPassword123',
        confirmPassword: 'NewPassword123',
      });

      expect(res).toEqual({ message: 'Password reset successful.' });
      expect((res as any).access_token).toBeUndefined();
      expect(mockTxUserRepo.update).toHaveBeenCalledWith(
        'user-1',
        expect.objectContaining({
          password_hash: 'new_bcrypt_hash',
          hashed_refresh_token: null,
        }),
      );
      expect(mockTxTokenRepo.update).toHaveBeenCalled();
    });

    it('should reject consumed token', async () => {
      mockTxTokenRepo.findOne.mockResolvedValue({
        id: 'tok-1',
        user_id: 'user-1',
        expires_at: new Date(Date.now() + 600000),
        consumed_at: new Date(),
      });

      await expect(
        service.resetPassword({
          token: 'used-token',
          password: 'NewPassword123',
          confirmPassword: 'NewPassword123',
        }),
      ).rejects.toThrow(BadRequestException);
    });

    it('should reject mismatched confirmation password', async () => {
      await expect(
        service.resetPassword({
          token: 'token',
          password: 'NewPassword123',
          confirmPassword: 'DifferentPassword123',
        }),
      ).rejects.toThrow(BadRequestException);
    });
  });
});
