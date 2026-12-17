import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
} from 'typeorm';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

@Entity('roles')
export class Role {
  @PrimaryGeneratedColumn('uuid')
  @ApiProperty({ description: 'Id' })
  id: string;

  @Column({ type: 'varchar', length: 80, unique: true })
  @ApiProperty({ description: 'Name' })
  name: string;

  @Column({ type: 'text', nullable: true })
  @ApiPropertyOptional({ description: 'Description' })
  description: string;

  @Column({ type: 'boolean', default: false })
  @ApiProperty({ description: 'Whether role is a protected system role' })
  is_system: boolean;

  @CreateDateColumn()
  @ApiProperty({ description: 'Created at' })
  created_at: Date;
}
