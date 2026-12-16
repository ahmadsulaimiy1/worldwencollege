/**
 * The engineering council, against a scripted OpenAI.
 *
 * The test that matters most here is the outbound secret guard: a
 * credential this process holds must never leave for a third party, and
 * the correct response is to REFUSE rather than to redact and send —
 * redacting would hide the mistake that put it there.
 */

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { invokeTool } from '../../core/registry.js';
import { SecretRef } from '../../core/secret.js';
import { StromexError } from '../../core/errors.js';
import { __resetSecretRegistryForTests, registerSecretValue } from '../../core/redact.js';
import { harness, tool } from '../support/harness.js';
import { scriptedProvider } from '../support/scripted-fetch.js';
import { OpenAiClient, assertNothingSecretOutbound } from '../../providers/openai/client.js';
import { openaiTools } from '../../providers/openai/tools.js';

const key = () => new SecretRef('OPENAI_API_KEY', 'sk-test-value-0123456789', 'env');

/** A minimal, correctly-shaped Responses API reply. */
const PRICING = { inputPerMTok: 2.5, outputPerMTok: 10, currency: 'USD' };
const respond = () => ({
  method: 'POST' as const,
  path: '/v1/responses',
  body: reply('A finding.', { input_tokens: 1200, output_tokens: 400, total_tokens: 1600 }),
});

const reply = (text: string, usage?: Record<string, unknown>) => ({
  id: 'resp_abc123',
  model: 'gpt-5',
  status: 'completed',
  output: [{ type: 'message', content: [{ type: 'output_text', text }] }],
  usage: usage ?? { input_tokens: 1200, output_tokens: 800, total_tokens: 2000, output_tokens_details: { reasoning_tokens: 300 } },
});

describe('OpenAI connector', () => {
  it('posts to the Responses API with a shaped instruction and the house brief', async () => {
    const provider = scriptedProvider({
      requireHeader: 'authorization',
      requireHeaderPrefix: 'Bearer ',
      routes: [{ method: 'POST', path: '/v1/responses', body: reply('1. The write path has no idempotency key.') }],
    });
    const h = harness().withClient('openai', new OpenAiClient({ apiKey: key(), fetchImpl: provider.fetch }));

    const envelope = await invokeTool(
      tool(openaiTools(), 'openai.review.architecture'),
      { subject: 'A queue consumer that writes to Postgres.', question: 'What fails at scale?' },
      h.context(),
    );

    assert.equal(envelope.ok, true);
    const sent = provider.requests[0]!.body as { model: string; instructions: string; input: string; max_output_tokens: number };
    assert.equal(sent.model, 'gpt-5');
    assert.match(sent.instructions, /StromeX Technologies/, 'the house brief travels with every consultation');
    assert.match(sent.instructions, /never destroyed/, 'and it carries the standing constraint on institutional records');
    assert.match(sent.instructions, /principal architect/, 'plus this tool\'s own line of attack');
    assert.match(sent.input, /## Subject/);
    assert.match(sent.input, /## The question/);

    const data = envelope.data as { finding: string; usage: { totalTokens: number } };
    assert.match(data.finding, /idempotency key/);
    assert.equal(data.usage.totalTokens, 2000);
  });

  it('REFUSES to send material containing a credential this process holds', async () => {
    __resetSecretRegistryForTests();
    registerSecretValue('ghp_a_real_looking_token_value');
    const provider = scriptedProvider({ requireHeader: 'authorization', routes: [] });
    const h = harness().withClient('openai', new OpenAiClient({ apiKey: key(), fetchImpl: provider.fetch }));

    const envelope = await invokeTool(
      tool(openaiTools(), 'openai.review.code'),
      { subject: 'const token = "ghp_a_real_looking_token_value";\nfetch(url, { headers: { authorization: token } });' },
      h.context(),
    );

    assert.equal(envelope.ok, false);
    assert.equal(envelope.error?.code, 'POLICY_FORBIDDEN');
    assert.match(envelope.error!.message, /contains a credential this process holds/);
    assert.match(envelope.error!.remediation, /Send the shape, not the data/);
    assert.equal(provider.requests.length, 0, 'nothing left the process');
  });

  it('guards the payload directly, and refuses rather than redacting', () => {
    __resetSecretRegistryForTests();
    registerSecretValue('a-registered-secret-value');
    assert.throws(
      () => assertNothingSecretOutbound({ input: 'here is a-registered-secret-value' }, 'review.code'),
      (error: StromexError) => error.code === 'POLICY_FORBIDDEN',
    );
    assert.doesNotThrow(() => assertNothingSecretOutbound({ input: 'nothing sensitive here' }, 'review.code'));
  });

  it('shows the exact outbound payload under dryRun and sends nothing', async () => {
    const provider = scriptedProvider({ requireHeader: 'authorization', routes: [] });
    const h = harness().withClient('openai', new OpenAiClient({ apiKey: key(), fetchImpl: provider.fetch }));

    const envelope = await invokeTool(
      tool(openaiTools(), 'openai.content.vet'),
      { subject: 'It is not just a website — it is an experience.', dryRun: true },
      h.context(),
    );

    assert.equal(envelope.ok, true);
    assert.equal(envelope.dryRun, true);
    assert.equal(provider.requests.length, 0);
    const planned = (envelope.data as { wouldSend: { instructions: string; input: string } }).wouldSend;
    assert.match(planned.instructions, /machine-written/);
    assert.match(planned.input, /not just a website/);
  });

  it('reports tokens and says plainly that the cost is unpriced when no rates are configured', async () => {
    const provider = scriptedProvider({
      requireHeader: 'authorization',
      routes: [{ method: 'POST', path: '/v1/responses', body: reply('fine') }],
    });
    const h = harness().withClient('openai', new OpenAiClient({ apiKey: key(), fetchImpl: provider.fetch }));
    const envelope = await invokeTool(tool(openaiTools(), 'openai.validate.independent'), { subject: 'A claim.' }, h.context());

    assert.equal((envelope.data as { cost?: unknown }).cost, undefined);
    assert.match(envelope.warnings!.join(' '), /Cost is unpriced/);
  });

  it('prices the call when rates are configured — and is then bound by the spending policy', async () => {
    /*
     * SEB-D 29. A priced consultation is METERED SPEND: real money, on a
     * provider the estate named as approved. Sixteen of these tools spent
     * it for three releases with no spending gate at all.
     *
     * The cost is not knowable before the call, so the gate cannot bound
     * the individual consultation. What it can do — and now does — is
     * refuse the call while the policy is off, and refuse the NEXT one
     * once the rolling window is out of headroom.
     */
    const spendingOff = harness().withClient(
      'openai',
      new OpenAiClient({ apiKey: key(), fetchImpl: scriptedProvider({ requireHeader: 'authorization', routes: [respond()] }).fetch, pricing: PRICING }),
    );
    const refused = await invokeTool(
      tool(openaiTools(), 'openai.content.vet'),
      { subject: 'A subject to vet.' },
      spendingOff.context(),
    );
    assert.equal(refused.ok, false, 'a priced, metered call must not proceed while the spending policy is off');
    assert.equal(refused.error?.code, 'POLICY_SPEND_LIMIT');
    assert.match(refused.error!.message, /metered/);

    // With a policy in force, it proceeds — and the cost lands in the
    // audit record, which is what §26.6 means by "audited with its cost".
    const h = harness({ policy: { spending: { enabled: true, currency: 'USD', maxSinglePurchase: 25, monthlyCap: 500 } } }).withClient(
      'openai',
      new OpenAiClient({ apiKey: key(), fetchImpl: scriptedProvider({ requireHeader: 'authorization', routes: [respond()] }).fetch, pricing: PRICING }),
    );
    const envelope = await invokeTool(
      tool(openaiTools(), 'openai.content.vet'),
      { subject: 'A subject to vet.' },
      h.context(),
    );

    assert.equal(envelope.ok, true);
    const cost = (envelope.data as { cost?: { amount: number; currency: string } }).cost;
    assert.ok(cost, 'a priced call reports its cost');
    assert.equal(cost.currency, 'USD');

    const record = h.audit.query()[0]!;
    assert.equal(record.cost?.currency, 'USD');
    assert.equal(record.cost?.amount, cost.amount, 'the audited cost must be the cost actually charged');
  });

  it('always warns that a consultation is not a decision', async () => {
    const provider = scriptedProvider({
      requireHeader: 'authorization',
      routes: [{ method: 'POST', path: '/v1/responses', body: reply('do it this way') }],
    });
    const h = harness().withClient('openai', new OpenAiClient({ apiKey: key(), fetchImpl: provider.fetch }));
    const envelope = await invokeTool(tool(openaiTools(), 'openai.alternatives.generate'), { subject: 'How to store certificates.' }, h.context());
    assert.match(envelope.warnings!.join(' '), /consultation, not a decision/);
  });

  it('says why a response was empty rather than returning nothing', async () => {
    const provider = scriptedProvider({
      requireHeader: 'authorization',
      routes: [
        {
          method: 'POST',
          path: '/v1/responses',
          body: { id: 'resp_x', model: 'gpt-5', status: 'incomplete', incomplete_details: { reason: 'max_output_tokens' }, output: [] },
        },
      ],
    });
    const h = harness().withClient('openai', new OpenAiClient({ apiKey: key(), fetchImpl: provider.fetch }));
    const envelope = await invokeTool(tool(openaiTools(), 'openai.review.security'), { subject: 'A big system.' }, h.context());

    assert.equal(envelope.ok, false);
    assert.match(envelope.error!.message, /no text/);
    assert.match(envelope.error!.remediation, /Raise maxOutputTokens/);
  });

  it('surfaces OpenAI\'s own error type, code and message', async () => {
    const provider = scriptedProvider({
      requireHeader: 'authorization',
      routes: [
        {
          method: 'POST',
          path: '/v1/responses',
          status: 400,
          body: { error: { message: 'The model `gpt-nonexistent` does not exist.', type: 'invalid_request_error', code: 'model_not_found' } },
        },
      ],
    });
    const h = harness().withClient('openai', new OpenAiClient({ apiKey: key(), fetchImpl: provider.fetch }));
    const envelope = await invokeTool(tool(openaiTools(), 'openai.review.ux'), { subject: 'A form.', model: 'gpt-nonexistent' }, h.context());

    assert.equal(envelope.ok, false);
    assert.match(envelope.error!.message, /model_not_found/);
    assert.match(envelope.error!.message, /does not exist/);
  });

  it('exposes no parameter through which a data handle could be passed', () => {
    for (const definition of openaiTools()) {
      const keys = Object.keys(definition.inputSchema);
      for (const forbidden of ['connectionHandle', 'handle', 'databaseId', 'bucket', 'namespaceId', 'valueFromHandle', 'path']) {
        assert.ok(!keys.includes(forbidden), `${definition.name} exposes ${forbidden}, which would let restricted data reach a third-party model`);
      }
    }
  });

  it('classifies every consultation as write, not read', () => {
    for (const definition of openaiTools()) {
      if (definition.name === 'openai.models.list') {
        assert.equal(definition.operationClass, 'read');
        continue;
      }
      assert.equal(
        definition.operationClass,
        'write',
        `${definition.name} transmits material outside the estate and costs money; classifying it as observation would be convenient and wrong`,
      );
    }
  });

  it('offers the sixteen consultations the constitution names, plus the model list', () => {
    const names = openaiTools().map((definition) => definition.name).sort();
    assert.equal(names.length, 17);
    for (const expected of [
      'openai.review.architecture',
      'openai.review.code',
      'openai.review.security',
      'openai.review.ux',
      'openai.review.accessibility',
      'openai.review.performance',
      'openai.review.data-model',
      'openai.review.api',
      'openai.review.documentation',
      'openai.content.refine',
      'openai.content.vet',
      'openai.policy.draft',
      'openai.education.author',
      'openai.research.brief',
      'openai.alternatives.generate',
      'openai.validate.independent',
    ]) {
      assert.ok(names.includes(expected), `missing ${expected}`);
    }
  });
});

describe('OpenAI default model', () => {
  const models = (...ids: string[]) => ({ object: 'list', data: ids.map((id) => ({ id, object: 'model', owned_by: 'openai' })) });

  it('passes the health probe only when the default model is one the key can see', async () => {
    const provider = scriptedProvider({
      requireHeader: 'authorization',
      routes: [{ method: 'GET', path: '/v1/models', body: models('gpt-5', 'gpt-4.1') }],
    });
    const client = new OpenAiClient({ apiKey: key(), fetchImpl: provider.fetch });

    assert.deepEqual(await client.verifyDefaultModel(), { models: 2, defaultModel: 'gpt-5' });
  });

  it('FAILS the health probe when the default model has been retired, before any consultation is made', async () => {
    // The 2026-12-12 case: the key still lists 94 models, so a list-only
    // probe said "healthy", but the default was no longer one of them.
    const provider = scriptedProvider({
      requireHeader: 'authorization',
      routes: [{ method: 'GET', path: '/v1/models', body: models('gpt-4.1', 'o4-mini') }],
    });
    const client = new OpenAiClient({ apiKey: key(), fetchImpl: provider.fetch });

    await assert.rejects(client.verifyDefaultModel(), (thrown: unknown) => {
      assert.ok(thrown instanceof StromexError);
      assert.equal(thrown.code, 'PRECONDITION_FAILED');
      assert.match(thrown.message, /`gpt-5` is not among the 2 model\(s\)/);
      assert.match(thrown.remediation, /OPENAI_MODEL/);
      assert.match(thrown.remediation, /OPENAI_PRICE_INPUT_PER_MTOK/, 'a new model needs its own rates, or the spending cap counts it wrongly');
      return true;
    });
    assert.equal(provider.requests.length, 1, 'only the read was made');
    assert.equal(provider.for('/v1/responses').length, 0, 'no consultation was attempted');
  });

  it('checks the configured OPENAI_MODEL rather than the built-in default', async () => {
    const provider = scriptedProvider({
      requireHeader: 'authorization',
      routes: [{ method: 'GET', path: '/v1/models', body: models('gpt-4.1') }],
    });
    const client = new OpenAiClient({ apiKey: key(), model: 'gpt-4.1', fetchImpl: provider.fetch });

    assert.deepEqual(await client.verifyDefaultModel(), { models: 1, defaultModel: 'gpt-4.1' });
  });

  it('points a retired DEFAULT model at OPENAI_MODEL and the rates, not at the account', async () => {
    // The exact reply every scheduled run has received since 2026-12-12.
    const provider = scriptedProvider({
      requireHeader: 'authorization',
      routes: [
        {
          method: 'POST',
          path: '/v1/responses',
          status: 404,
          body: {
            error: {
              message: 'The model `gpt-5` has been deprecated, learn more here: https://platform.openai.com/docs/deprecations',
              type: 'invalid_request_error',
              param: null,
              code: 'model_not_found',
            },
          },
        },
      ],
    });
    const h = harness().withClient('openai', new OpenAiClient({ apiKey: key(), fetchImpl: provider.fetch }));
    const envelope = await invokeTool(tool(openaiTools(), 'openai.validate.independent'), { subject: 'A claim.' }, h.context());

    assert.equal(envelope.ok, false);
    assert.equal(envelope.error!.code, 'PROVIDER_NOT_FOUND', 'the code is unchanged; only the advice is corrected');
    assert.match(envelope.error!.message, /has been deprecated/, 'the provider\'s own words still reach the operator');
    assert.match(envelope.error!.remediation, /OPENAI_MODEL/);
    assert.match(envelope.error!.remediation, /OPENAI_PRICE_OUTPUT_PER_MTOK/);
    assert.doesNotMatch(envelope.error!.remediation, /scoped to the right account/);
    assert.equal(envelope.error!.retryable, false);
  });

  it('points a model named in the CALL at the model list, without touching the configured rates', async () => {
    const provider = scriptedProvider({
      requireHeader: 'authorization',
      routes: [
        {
          method: 'POST',
          path: '/v1/responses',
          status: 404,
          body: { error: { message: 'The model `gpt-nonexistent` does not exist.', type: 'invalid_request_error', code: 'model_not_found' } },
        },
      ],
    });
    const h = harness().withClient('openai', new OpenAiClient({ apiKey: key(), fetchImpl: provider.fetch }));
    const envelope = await invokeTool(tool(openaiTools(), 'openai.review.ux'), { subject: 'A form.', model: 'gpt-nonexistent' }, h.context());

    assert.equal(envelope.ok, false);
    assert.match(envelope.error!.remediation, /`gpt-nonexistent` is not available/);
    assert.match(envelope.error!.remediation, /openai\.models\.list/);
    assert.doesNotMatch(envelope.error!.remediation, /OPENAI_PRICE/);
  });

  it('leaves every other 404 with its usual advice', async () => {
    const provider = scriptedProvider({
      requireHeader: 'authorization',
      routes: [
        {
          method: 'POST',
          path: '/v1/responses',
          status: 404,
          body: { error: { message: 'Not found.', type: 'invalid_request_error', code: 'not_found' } },
        },
      ],
    });
    const h = harness().withClient('openai', new OpenAiClient({ apiKey: key(), fetchImpl: provider.fetch }));
    const envelope = await invokeTool(tool(openaiTools(), 'openai.validate.independent'), { subject: 'A claim.' }, h.context());

    assert.equal(envelope.ok, false);
    assert.doesNotMatch(envelope.error!.remediation, /OPENAI_MODEL/);
  });
});
