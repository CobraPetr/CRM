import type { FastifyPluginAsync } from "fastify";
import {
  v1AuthPreHandler,
  v1IdempotencyReadPreHandler,
  v1IdempotencyWriteOnSend,
  v1WorkspacePreHandler
} from "./hooks.js";
import {
  createAccount,
  getAccount,
  listAccounts,
  patchAccount,
  softDeleteAccount
} from "./handlers/accounts.js";
import {
  createContact,
  getContact,
  listContacts,
  patchContact,
  softDeleteContact
} from "./handlers/contacts.js";

export const v1Routes: FastifyPluginAsync = async (app) => {
  app.addHook("preHandler", v1AuthPreHandler);
  app.addHook("preHandler", v1WorkspacePreHandler);
  app.addHook("preHandler", v1IdempotencyReadPreHandler);
  app.addHook("onSend", v1IdempotencyWriteOnSend);

  app.get("/workspaces/:workspaceId/accounts", listAccounts);
  app.post("/workspaces/:workspaceId/accounts", createAccount);
  app.get("/workspaces/:workspaceId/accounts/:accountId", getAccount);
  app.patch("/workspaces/:workspaceId/accounts/:accountId", patchAccount);
  app.delete("/workspaces/:workspaceId/accounts/:accountId", softDeleteAccount);

  app.get("/workspaces/:workspaceId/contacts", listContacts);
  app.post("/workspaces/:workspaceId/contacts", createContact);
  app.get("/workspaces/:workspaceId/contacts/:contactId", getContact);
  app.patch("/workspaces/:workspaceId/contacts/:contactId", patchContact);
  app.delete("/workspaces/:workspaceId/contacts/:contactId", softDeleteContact);
};
