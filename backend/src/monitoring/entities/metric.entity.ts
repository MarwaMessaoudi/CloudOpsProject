export class Monitoring {}
import { Column, CreateDateColumn, Entity, Index, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import { Server } from '../../servers/entities/server.entity';

@Entity('metrics')
@Index(['serverId', 'recordedAt'])
export class Metric {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid' })
  serverId: string;

  @ManyToOne(() => Server, { nullable: false, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'serverId' })
  server: Server;

  @Column({ type: 'float', comment: 'CPU usage in %' })
  cpuUsage: number;

  @Column({ type: 'float', comment: 'RAM usage in %' })
  ramUsage: number;

  @Column({ default: true })
  isAvailable: boolean;

  @CreateDateColumn({ type: 'timestamp' })
  recordedAt: Date;
}