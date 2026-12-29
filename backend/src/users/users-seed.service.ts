import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { UserRole } from './user-role';
import { UsersService } from './users.service';

type SeedUser = {
  email: string;
  password: string;
  displayName: string;
  role: UserRole;
};

@Injectable()
export class UsersSeedService implements OnModuleInit {
  private readonly logger = new Logger(UsersSeedService.name);

  constructor(
    private readonly users: UsersService,
    private readonly config: ConfigService,
  ) {}

  async onModuleInit(): Promise<void> {
    await this.users.ensureRoleDefaults();

    const seeds: SeedUser[] = [
      {
        email: this.config.get<string>('SEED_ADMIN_EMAIL') ?? '',
        password: this.config.get<string>('SEED_ADMIN_PASSWORD') ?? '',
        displayName: 'مدیر اصلی',
        role: 'main_manager',
      },
      {
        email: 'warehouse@azarboon.local',
        password: this.config.get<string>('SEED_WAREHOUSE_PASSWORD') ?? 'warehouse123',
        displayName: 'انباردار',
        role: 'warehouse',
      },
      {
        email: 'sales@azarboon.local',
        password: this.config.get<string>('SEED_SALES_PASSWORD') ?? 'sales123',
        displayName: 'فروش',
        role: 'sales',
      },
      {
        email: 'accounting@azarboon.local',
        password:
          this.config.get<string>('SEED_ACCOUNTING_PASSWORD') ?? 'accounting123',
        displayName: 'حسابداری',
        role: 'accounting',
      },
    ];

    for (const seed of seeds) {
      if (!seed.email || !seed.password) continue;
      const existing = await this.users.findByEmail(seed.email);
      if (existing) {
        if (!existing.role) {
          existing.role = seed.role;
          await existing.save();
        }
        const adminEmail = (
          this.config.get<string>('SEED_ADMIN_EMAIL') ?? ''
        ).toLowerCase();
        if (
          adminEmail &&
          existing.email === adminEmail &&
          seed.password &&
          !(await this.users.validatePassword(existing, seed.password))
        ) {
          await this.users.setPassword(existing, seed.password);
          this.logger.log(`Seed admin password synced from SEED_ADMIN_PASSWORD`);
        }
        continue;
      }
      await this.users.createUser({
        email: seed.email,
        password: seed.password,
        displayName: seed.displayName,
        role: seed.role,
      });
      this.logger.log(`Seed user created: ${seed.email} (${seed.role})`);
    }
  }
}