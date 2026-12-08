import { afterEach, describe, expect, it, vi } from "vitest";
import { decrypt, encrypt, hash, jiraConfigured } from "@/lib/jira.server";

afterEach(() => vi.unstubAllEnvs());

describe("personal Jira credential protection", () => {
  it("encrypts tokens before storage and decrypts only with the same server key", async () => {
    vi.stubEnv("JIRA_TOKEN_ENCRYPTION_SECRET", "test-only-encryption-key-not-a-real-credential");
    const tokens = { access_token: "fake-test-access-token", refresh_token: "fake-test-refresh-token" };
    const encrypted = await encrypt(tokens);
    expect(encrypted).not.toContain(tokens.access_token);
    expect(await decrypt(encrypted)).toEqual(tokens);
    vi.stubEnv("JIRA_TOKEN_ENCRYPTION_SECRET", "different-test-only-key");
    await expect(decrypt(encrypted)).rejects.toThrow();
  });
  it("stores only a hash of each unique authorization state", async () => {
    const state = "test-only-authorization-state";
    expect(await hash(state)).toHaveLength(64);
    expect(await hash(state)).not.toBe(state);
    expect(await hash(state)).not.toBe(await hash("another-state"));
  });
  it("does not offer account connection without both Atlassian app credentials", () => {
    vi.stubEnv("JIRA_CLIENT_ID", "");
    vi.stubEnv("JIRA_CLIENT_SECRET", "");
    expect(jiraConfigured()).toBe(false);
    vi.stubEnv("JIRA_CLIENT_ID", "test-only-client-id");
    vi.stubEnv("JIRA_CLIENT_SECRET", "test-only-secret");
    vi.stubEnv("JIRA_TOKEN_ENCRYPTION_SECRET", "test-only-key");
    expect(jiraConfigured()).toBe(true);
  });
});