import { Column, CreateDateColumn, Entity, Index, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import { Server } from '../../servers/entities/server.entity';
import { User } from '../../users/entities/user.entity';
import { AlertMetric, AlertRule, Severity } from './alert-rule.entity';

export enum AlertStatus {
  OPEN = 'OPEN',
  ACKNOWLEDGED = 'ACKNOWLEDGED',
  RESOLVED = 'RESOLVED',
}

@Entity('alerts')
@Index(['status', 'triggeredAt'])
export class Alert {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  // The rule can be deleted later: the incident stays in the history
  @Column({ type: 'uuid', nullable: true })
  ruleId: string | null;

  @ManyToOne(() => AlertRule, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'ruleId' })
  rule: AlertRule | null;

  @Column({ type: 'uuid' })
  serverId: string;

  @ManyToOne(() => Server, { nullable: false, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'serverId' })
  server: Server;

  @Column({ type: 'enum', enum: AlertMetric })
  metric: AlertMetric;

  @Column({ type: 'enum', enum: Severity })
  severity: Severity;

  @Column({ type: 'float', nullable: true })
  value: number | null;

  @Column({ type: 'float', nullable: true })
  threshold: number | null;

  @Column({ type: 'text' })
  message: string;

  @Column({ type: 'enum', enum: AlertStatus, default: AlertStatus.OPEN })
  status: AlertStatus;

  @CreateDateColumn({ type: 'timestamp' })
  triggeredAt: Date;

  @Column({ type: 'timestamp', nullable: true })
  acknowledgedAt: Date | null;

  @Column({ type: 'uuid', nullable: true })
  acknowledgedById: string | null;

  @ManyToOne(() => User, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'acknowledgedById' })
  acknowledgedBy: User | null;

  @Column({ type: 'timestamp', nullable: true })
  resolvedAt: Date | null;
}