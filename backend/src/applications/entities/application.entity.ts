import { Column, CreateDateColumn, Entity, JoinColumn, ManyToOne, PrimaryGeneratedColumn, UpdateDateColumn } from 'typeorm';
import { Environment } from '../../environments/entities/environment.entity';
import { Server } from '../../servers/entities/server.entity';

export enum AppStatus {
  RUNNING = 'RUNNING',
  STOPPED = 'STOPPED',
  DEPLOYING = 'DEPLOYING',
  FAILED = 'FAILED',
}

@Entity('applications')
export class Application {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  name: string;

  @Column()
  version: string;

  @Column({ type: 'enum', enum: AppStatus, default: AppStatus.STOPPED })
  status: AppStatus;

  @Column({ type: 'uuid' })
  serverId: string;

  @ManyToOne(() => Server, { nullable: false, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'serverId' })
  server: Server;

  @Column({ type: 'uuid' })
  environmentId: string;

  @ManyToOne(() => Environment, { nullable: false, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'environmentId' })
  environment: Environment;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}