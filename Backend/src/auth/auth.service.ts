import {
  Injectable,
  UnauthorizedException,
  BadRequestException,
  NotFoundException,
  Logger,
  Optional,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import {
  Repository,
  ILike,
  IsNull,
  LessThan,
  MoreThan,
  Not,
} from 'typeorm';
import { Cron, CronExpression } from '@nestjs/schedule';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { User } from '../user/user.entity';
import { PasswordResetToken } from './password-reset-token.entity';
import { RegisterDistributorDto } from './dto/register-distributor.dto';
import { RegisterSalesmanDto } from './dto/register-salesman.dto';
import { EmailService } from '../email/email.service';
import * as crypto from 'crypto';
import { ResetPasswordDto } from './dto/reset-password.dto';
import { RolePermissionService } from '../role-permission/role-permission.service';

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    @InjectRepository(User) private userRepo: Repository<User>,
    @InjectRepository(PasswordResetToken)
    private resetTokenRepo: Repository<PasswordResetToken>,
    private jwtService: JwtService,
    private emailService: EmailService,
    @Optional() private rolePermissionService?: RolePermissionService,
  ) {}

  async validateUser(emailOrPhone: string, pass: string): Promise<User> {
    const trimmed = typeof emailOrPhone === 'string' ? emailOrPhone.trim() : '';
    if (!trimmed) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const user = await this.userRepo.findOne({
      where: [{ email: ILike(trimmed) }, { phone: trimmed }],
    });
    if (!user) throw new UnauthorizedException('Invalid credentials');

    const isMatch = await bcrypt.compare(pass, user.password_hash);
    if (!isMatch) throw new UnauthorizedException('Invalid credentials');

    if (!user.is_active) {
      throw new UnauthorizedException('Account deactivated');
    }

    if (user.approval_status !== 'APPROVED') {
      throw new UnauthorizedException('Account not approved');
    }

    return user;
  }

  async login(user: User) {
    let role = user.role;
    if (role === 'DISTRIBUTOR') role = 'DISTRIBUTOR_ADMIN';
    if (role === 'MANUFACTURER') role = 'MANUFACTURER_ADMIN';

    const access = this.rolePermissionService
      ? await this.rolePermissionService.resolveUserAccess(user.id, role)
      : { roles: role ? [role] : [], roleIds: [], permissions: [] };

    const primaryRole = access.roles[0] || role;
    const tokenVersion = user.token_version ?? 0;

    const payload = {
      email: user.email,
      sub: user.id,
      role: primaryRole,
      roles: access.roles,
      permissions: access.permissions,
      tokenVersion,
      approvalStatus: user.approval_status,
    };
    const accessToken = this.jwtService.sign(payload);

    // Generate refresh token (e.g. 7 days expiration)
    const refreshTokenPayload = { sub: user.id, tokenVersion };
    const refreshToken = this.jwtService.sign(refreshTokenPayload, {
      expiresIn: '7d',
    });

    const hashedRefreshToken = await bcrypt.hash(refreshToken, 10);
    await this.userRepo.update(user.id, {
      hashed_refresh_token: hashedRefreshToken,
      last_login_at: new Date(),
    });

    return {
      access_token: accessToken,
      refresh_token: refreshToken,
      user: {
        id: user.id,
        email: user.email,
        full_name: user.full_name,
        role: primaryRole,
        roles: access.roles,
        permissions: access.permissions,
      },
    };
  }

  async registerDistributor(dto: RegisterDistributorDto) {
    const exists = await this.userRepo.findOne({
      where: [{ email: dto.email }, { phone: dto.phone }],
    });
    if (exists)
      throw new BadRequestException('User with email or phone already exists');

    const hashedPassword = await bcrypt.hash(dto.password, 10);

    // Auto-create distributor record inside transaction
    const queryRunner = this.userRepo.manager.connection.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      const user = queryRunner.manager.create(User, {
        full_name: dto.full_name,
        email: dto.email,
        phone: dto.phone,
        password_hash: hashedPassword,
        role: 'DISTRIBUTOR_ADMIN',
        approval_status: 'PENDING_APPROVAL',
      });
      await queryRunner.manager.save(user);

      // We need to import Distributor from its entity, but we can also use queryRunner manager directly if we pass string table name or we import it.
      // Let's assume we import Distributor at the top.
      const distributorData = {
        user_id: user.id,
        business_name: dto.business_name,
        owner_name: dto.full_name,
        phone: dto.phone,
        email: dto.email,
        gst_number: dto.gst_number || null,
        approval_status: 'PENDING_APPROVAL',
      };

      // using table name string if we don't import Distributor
      const insertResult = await queryRunner.manager.insert('distributors', distributorData);
      const distId = insertResult.identifiers[0].id;

      // Link to manufacturers
      if (dto.manufacturer_ids && dto.manufacturer_ids.length > 0) {
        const mfrDistLinks = dto.manufacturer_ids.map(id => ({
          manufacturer_id: id,
          distributor_id: distId,
          status: 'PENDING_APPROVAL',
        }));
        await queryRunner.manager.insert('manufacturer_distributors', mfrDistLinks);

        // Create Approval Requests
        const approvalRequests = dto.manufacturer_ids.map(id => ({
          request_type: 'DISTRIBUTOR_APPROVAL',
          requester_user_id: user.id,
          distributor_id: distId,
          manufacturer_id: id,
          status: 'PENDING_APPROVAL',
        }));
        await queryRunner.manager.insert('approval_requests', approvalRequests);
      }

      await queryRunner.commitTransaction();

      return {
        message: 'Distributor registered successfully. Pending approval.',
        userId: user.id,
      };
    } catch (err) {
      await queryRunner.rollbackTransaction();
      throw err;
    } finally {
      await queryRunner.release();
    }
  }

  async registerSalesman(dto: RegisterSalesmanDto) {
    const exists = await this.userRepo.findOne({
      where: [{ email: dto.email }, { phone: dto.phone }],
    });
    if (exists)
      throw new BadRequestException('User with email or phone already exists');

    const hashedPassword = await bcrypt.hash(dto.password, 10);

    const queryRunner = this.userRepo.manager.connection.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      const user = queryRunner.manager.create(User, {
        full_name: dto.full_name,
        email: dto.email,
        phone: dto.phone,
        password_hash: hashedPassword,
        role: 'SALESMAN',
        approval_status: 'PENDING_APPROVAL',
      });
      await queryRunner.manager.save(user);

      const salesmanData = {
        user_id: user.id,
        distributor_id: dto.distributor_id,
        full_name: dto.full_name,
        phone: dto.phone,
        email: dto.email,
        approval_status: 'PENDING_APPROVAL',
        is_active: false,
      };
      const insertResult = await queryRunner.manager.insert('salesmen', salesmanData);
      const salesmanId = insertResult.identifiers[0].id;

      await queryRunner.manager.insert('approval_requests', {
        request_type: 'SALESMAN_APPROVAL',
        requester_user_id: user.id,
        distributor_id: dto.distributor_id,
        salesman_id: salesmanId,
        status: 'PENDING_APPROVAL',
      });

      await queryRunner.commitTransaction();

      return {
        message: 'Salesman registered successfully. Pending approval.',
        userId: user.id,
      };
    } catch (err) {
      await queryRunner.rollbackTransaction();
      throw err;
    } finally {
      await queryRunner.release();
    }
  }

  async refreshTokens(refreshToken: string) {
    try {
      const payload = this.jwtService.verify(refreshToken);
      const user = await this.userRepo.findOne({ where: { id: payload.sub } });

      if (
        !user ||
        !user.is_active ||
        !user.hashed_refresh_token ||
        (payload.tokenVersion ?? 0) !== (user.token_version ?? 0)
      ) {
        throw new UnauthorizedException('Access Denied');
      }

      const refreshTokenMatches = await bcrypt.compare(
        refreshToken,
        user.hashed_refresh_token,
      );
      if (!refreshTokenMatches)
        throw new UnauthorizedException('Access Denied');

      return this.login(user); // generates new pair
    } catch (e) {
      throw new UnauthorizedException('Invalid refresh token');
    }
  }

  async logout(userId: string) {
    await this.userRepo.update(userId, { hashed_refresh_token: null });
    return { message: 'Logged out successfully' };
  }

  async getProfile(userId: string) {
    const user = await this.userRepo.findOne({ where: { id: userId } });
    if (!user) throw new NotFoundException('User not found');
    const access = this.rolePermissionService
      ? await this.rolePermissionService.resolveUserAccess(user.id, user.role)
      : { roles: user.role ? [user.role] : [], roleIds: [], permissions: [] };
    const { password_hash, hashed_refresh_token, ...result } = user;
    return {
      ...result,
      roles: access.roles,
      permissions: access.permissions,
    };
  }

  private hashResetToken(token: string): string {
    return crypto.createHash('sha256').update(token).digest('hex');
  }

  private buildResetUrl(rawToken: string): string {
    const rawFrontendUrl =
      process.env.FRONTEND_URL?.trim() || 'https://app.avchousehold.com';
    let parsed: URL;
    try {
      parsed = new URL(rawFrontendUrl);
    } catch {
      throw new Error('Invalid FRONTEND_URL configuration');
    }
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      throw new Error('Invalid FRONTEND_URL protocol');
    }
    return `${parsed.origin}/reset-password?token=${encodeURIComponent(rawToken)}`;
  }

  private async ensureConsistentRecoveryTiming(startedAt: number) {
    if (process.env.NODE_ENV === 'test') return;
    const minDurationMs = 250;
    const elapsed = Date.now() - startedAt;
    if (elapsed < minDurationMs) {
      await new Promise((resolve) =>
        setTimeout(resolve, minDurationMs - elapsed),
      );
    }
  }

  async forgotPassword(email: string) {
    const startedAt = Date.now();
    const successMessage = {
      message:
        'If an account exists for this email address, a password reset link has been sent.',
    };

    const normalizedEmail =
      typeof email === 'string' ? email.trim().toLowerCase() : '';
    if (!normalizedEmail) {
      await this.ensureConsistentRecoveryTiming(startedAt);
      return successMessage;
    }

    const user = await this.userRepo.findOne({
      where: { email: ILike(normalizedEmail) },
    });

    if (!user || !user.is_active || user.approval_status === 'REJECTED') {
      await this.ensureConsistentRecoveryTiming(startedAt);
      return successMessage;
    }

    // Per-account recovery throttling (cooldown + 15-min window)
    const fifteenMinutesAgo = new Date(Date.now() - 15 * 60 * 1000);
    const recentTokens = await this.resetTokenRepo.find({
      where: {
        user_id: user.id,
        created_at: MoreThan(fifteenMinutesAgo),
      },
      order: { created_at: 'DESC' },
    });

    const latestToken = recentTokens[0];
    const withinCooldown =
      latestToken && Date.now() - latestToken.created_at.getTime() < 60 * 1000;

    if (recentTokens.length >= 3 || withinCooldown) {
      this.logger.warn(
        `Password reset request throttled for userId=${user.id}`,
      );
      await this.ensureConsistentRecoveryTiming(startedAt);
      return successMessage;
    }

    const token = crypto.randomBytes(32).toString('base64url');
    const hashedToken = this.hashResetToken(token);
    const expiryMinutes =
      parseInt(process.env.RESET_PASSWORD_TOKEN_EXPIRY_MINUTES || '20', 10) ||
      20;
    const expiresAt = new Date(Date.now() + expiryMinutes * 60 * 1000);

    const savedToken = await this.resetTokenRepo.save(
      this.resetTokenRepo.create({
        user_id: user.id,
        token_hash: hashedToken,
        expires_at: expiresAt,
        consumed_at: null,
      }),
    );

    try {
      const resetLink = this.buildResetUrl(token);
      await this.emailService.sendPasswordResetEmail(
        user.email,
        resetLink,
        expiryMinutes,
      );

      // Invalidate previous unconsumed tokens only after email succeeds
      await this.resetTokenRepo.update(
        {
          user_id: user.id,
          id: Not(savedToken.id),
          consumed_at: IsNull(),
        },
        { consumed_at: new Date() },
      );

      if (user.reset_password_token_hash || user.reset_password_expires_at) {
        await this.userRepo.update(user.id, {
          reset_password_token_hash: null,
          reset_password_expires_at: null,
        });
      }
    } catch {
      // Remove unsent token so failed SMTP delivery leaves no unusable recovery state
      await this.resetTokenRepo.delete(savedToken.id);
      this.logger.error(
        `Password reset email failed for userId=${user.id}; rolled back recovery token.`,
      );
    }

    await this.ensureConsistentRecoveryTiming(startedAt);
    return successMessage;
  }

  async validateResetToken(token: string) {
    const trimmed = typeof token === 'string' ? token.trim() : '';
    if (!trimmed) return { valid: false };

    const hashedToken = this.hashResetToken(trimmed);
    const tokenRecord = await this.resetTokenRepo.findOne({
      where: {
        token_hash: hashedToken,
        consumed_at: IsNull(),
      },
      relations: { user: true },
    });

    if (
      !tokenRecord ||
      tokenRecord.expires_at <= new Date() ||
      !tokenRecord.user?.is_active
    ) {
      return { valid: false };
    }

    return { valid: true };
  }

  async resetPassword(dto: ResetPasswordDto) {
    if (!dto.password || !dto.password.trim() || dto.password.length < 8) {
      throw new BadRequestException(
        'Password must be at least 8 non-whitespace characters',
      );
    }

    if (dto.password !== dto.confirmPassword) {
      throw new BadRequestException('Passwords do not match');
    }

    const rawToken = typeof dto.token === 'string' ? dto.token.trim() : '';
    if (!rawToken) {
      throw new BadRequestException('Invalid or expired reset token');
    }

    const hashedToken = this.hashResetToken(rawToken);
    const newPasswordHash = await bcrypt.hash(dto.password, 10);

    await this.userRepo.manager.transaction(async (manager) => {
      const tokenRepo = manager.getRepository(PasswordResetToken);
      const userRepo = manager.getRepository(User);

      const tokenRecord = await tokenRepo.findOne({
        where: { token_hash: hashedToken },
        lock: { mode: 'pessimistic_write' },
      });

      const now = new Date();
      if (
        !tokenRecord ||
        tokenRecord.consumed_at !== null ||
        tokenRecord.expires_at <= now
      ) {
        throw new BadRequestException('Invalid or expired reset token');
      }

      const user = await userRepo.findOne({
        where: { id: tokenRecord.user_id },
      });

      if (!user || !user.is_active) {
        throw new BadRequestException('Invalid or expired reset token');
      }

      await userRepo.update(user.id, {
        password_hash: newPasswordHash,
        reset_password_token_hash: null,
        reset_password_expires_at: null,
        hashed_refresh_token: null, // revoke active refresh sessions
      });

      await tokenRepo.update(
        { user_id: user.id, consumed_at: IsNull() },
        { consumed_at: now },
      );
    });

    return { message: 'Password reset successful.' };
  }

  @Cron(CronExpression.EVERY_DAY_AT_3AM)
  async cleanupExpiredResetTokens(): Promise<void> {
    const cutoff = new Date(Date.now() - 24 * 60 * 60 * 1000);
    await this.resetTokenRepo.delete([
      { expires_at: LessThan(cutoff) },
      { consumed_at: LessThan(cutoff) },
    ]);
  }
}
