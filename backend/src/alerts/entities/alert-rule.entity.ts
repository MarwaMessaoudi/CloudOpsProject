import { Column, CreateDateColumn, Entity, JoinColumn, ManyToOne, PrimaryGeneratedColumn, UpdateDateColumn } from 'typeorm';
import { Server } from '../../servers/entities/server.entity';

export enum AlertMetric {
  CPU = 'CPU',
  RAM = 'RAM',
  AVAILABILITY = 'AVAILABILITY',
}

export enum Severity {
  INFO = 'INFO',
  WARNING = 'WARNING',
  CRITICAL = 'CRITICAL',
}

@Entity('alert_rules')
export class AlertRule {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ unique: true })
  name: string;

  @Column({ type: 'enum', enum: AlertMetric })
  metric: AlertMetric;

  // % usage above which the rule fires (CPU / RAM). Not used for AVAILABILITY.
  @Column({ type: 'float', nullable: true })
  threshold: number | null;

  @Column({ type: 'enum', enum: Severity, default: Severity.WARNING })
  severity: Severity;

  // null = the rule applies to every server
  @Column({ type: 'uuid', nullable: true })
  serverId: string | null;

  @ManyToOne(() => Server, { nullable: true, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'serverId' })
  server: Server | null;

  @Column({ default: true })
  isActive: boolean;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}