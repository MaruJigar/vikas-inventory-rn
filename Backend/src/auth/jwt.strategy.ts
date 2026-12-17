import { Injectable, UnauthorizedException, Inject } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { jwtConfig } from '../config/jwt.config';
import { User } from '../user/user.entity';
import { RolePermissionService } from '../role-permission/role-permission.service';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(
    @Inject(jwtConfig.KEY) private jwtCfg: any,
    @InjectRepository(User) private userRepo: Repository<User>,
    private rolePermissionService: RolePermissionService,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: jwtCfg.secret,
    });
  }

  async validate(payload: any) {
    const userId = payload.sub || payload.userId || payload.id;
    if (!userId) {
      throw new UnauthorizedException('Invalid token payload');
    }

    const user = await this.userRepo.findOne({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        role: true,
        approval_status: true,
        is_active: true,
        token_version: true,
      },
    });

    if (!user || !user.is_active) {
      throw new UnauthorizedException('Account deactivated or unavailable');
    }

    const tokenVersion = payload.tokenVersion ?? 0;
    if (tokenVersion !== (user.token_version ?? 0)) {
      throw new UnauthorizedException('Session invalidated. Please login again.');
    }

    const access = await this.rolePermissionService.resolveUserAccess(
      user.id,
      user.role,
    );

    let role = access.roles[0] || user.role;
    if (role === 'DISTRIBUTOR') role = 'DISTRIBUTOR_ADMIN';
    if (role === 'MANUFACTURER') role = 'MANUFACTURER_ADMIN';

    return {
      userId: user.id,
      email: user.email,
      role,
      roles: access.roles,
      permissions: access.permissions,
      approvalStatus: user.approval_status,
    };
  }
}
