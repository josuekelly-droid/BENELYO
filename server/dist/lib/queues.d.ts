import { Queue, Worker } from 'bullmq';
export declare const payoutQueue: Queue<any, any, string, any, any, string, import("bullmq").RedisQueueBackend, import("bullmq").ConnectionOptions>;
export declare const payoutWorker: Worker<any, void, string, import("bullmq").RedisQueueBackend, import("bullmq").JobProgress, import("bullmq").ConnectionOptions>;
//# sourceMappingURL=queues.d.ts.map