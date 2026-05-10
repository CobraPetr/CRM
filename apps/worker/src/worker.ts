import "dotenv/config";
import { Queue, Worker } from "bullmq";
import IORedis from "ioredis";
import { z } from "zod";

const env = z
  .object({
    REDIS_URL: z.string().min(1)
  })
  .parse(process.env);

const connection = new IORedis(env.REDIS_URL, { maxRetriesPerRequest: null });

type CrmJob =
  | { kind: "send-followup-email"; recordId: string }
  | { kind: "run-ai-summary"; recordId: string };

export const crmQueue = new Queue<CrmJob>("crm-jobs", { connection });

const worker = new Worker<CrmJob>(
  "crm-jobs",
  async (job) => {
    if (job.data.kind === "send-followup-email") {
      console.log(`Processing follow-up email for ${job.data.recordId}`);
      return;
    }

    if (job.data.kind === "run-ai-summary") {
      console.log(`Processing AI summary for ${job.data.recordId}`);
      return;
    }
  },
  { connection }
);

worker.on("completed", (job) => console.log(`Job ${job.id} completed`));
worker.on("failed", (job, err) => console.error(`Job ${job?.id} failed`, err));

console.log("Worker ready");
