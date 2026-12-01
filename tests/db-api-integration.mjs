/**
 * ClinicFlow (Option A) — Executable Database & API Integration Test Suite
 *
 * Uses the Supabase publishable key and real synthetic user JWTs (never service_role)
 * to prove RLS isolation, RPC authorization, concurrency safety, and public privacy.
 *
 * Prerequisites (after migrations + seed + synthetic staff provisioning):
 *   Set in .env.local or shell environment (never commit passwords):
 *     VITE_SUPABASE_URL
 *     VITE_SUPABASE_PUBLISHABLE_KEY
 *     TEST_DESK1_EMAIL / TEST_DESK1_PASSWORD
 *     TEST_DESK2_EMAIL / TEST_DESK2_PASSWORD
 *     TEST_DOC1_EMAIL / TEST_DOC1_PASSWORD
 *     TEST_DOC2_EMAIL / TEST_DOC2_PASSWORD
 *     TEST_UNPROFILED_EMAIL / TEST_UNPROFILED_PASSWORD (optional)
 *
 * Run:
 *   node tests/db-api-integration.mjs
 */

import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import { createClient } from '@supabase/supabase-js';

function loadEnvLocal() {
  if (!fs.existsSync('.env.local')) return;
  for (const line of fs.readFileSync('.env.local', 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.+?)\s*$/);
    if (m && !process.env[m[1]]) {
      process.env[m[1]] = m[2];
    }
  }
}

loadEnvLocal();

const SUPABASE_URL = process.env.VITE_SUPABASE_URL;
const SUPABASE_KEY = process.env.VITE_SUPABASE_PUBLISHABLE_KEY;

if (!SUPABASE_URL || !SUPABASE_KEY) {
  console.error('Missing VITE_SUPABASE_URL or VITE_SUPABASE_PUBLISHABLE_KEY.');
  process.exit(1);
}

const requiredCreds = [
  'TEST_DESK1_EMAIL',
  'TEST_DESK1_PASSWORD',
  'TEST_DESK2_EMAIL',
  'TEST_DESK2_PASSWORD',
  'TEST_DOC1_EMAIL',
  'TEST_DOC1_PASSWORD',
  'TEST_DOC2_EMAIL',
  'TEST_DOC2_PASSWORD',
];

const missingCreds = requiredCreds.filter((k) => !process.env[k]);
if (missingCreds.length > 0) {
  console.error(
    `Missing synthetic test credentials in env: ${missingCreds.join(', ')}`,
  );
  console.error('See docs/DATABASE.md for provisioning instructions.');
  process.exit(1);
}

function makeClient() {
  return createClient(SUPABASE_URL, SUPABASE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

async function signIn(email, password) {
  const client = makeClient();
  const { data, error } = await client.auth.signInWithPassword({
    email,
    password,
  });
  assert.ifError(error);
  assert.ok(data.session, `Expected session for ${email}`);
  return { client, userId: data.user.id };
}

function assertPgOrPostgrestDenied(error, allowedCodes, context) {
  assert.ok(error, `Expected error for: ${context}`);
  if (error.code) {
    assert.ok(
      allowedCodes.includes(error.code),
      `${context}: expected code in [${allowedCodes.join(', ')}], got ${error.code} (${error.message})`,
    );
  }
}

async function run() {
  const anon = makeClient();
  const { client: desk1, userId: desk1Id } = await signIn(
    process.env.TEST_DESK1_EMAIL,
    process.env.TEST_DESK1_PASSWORD,
  );
  const { client: desk2, userId: desk2Id } = await signIn(
    process.env.TEST_DESK2_EMAIL,
    process.env.TEST_DESK2_PASSWORD,
  );
  const { client: doc1, userId: doc1Id } = await signIn(
    process.env.TEST_DOC1_EMAIL,
    process.env.TEST_DOC1_PASSWORD,
  );
  const { client: doc2, userId: doc2Id } = await signIn(
    process.env.TEST_DOC2_EMAIL,
    process.env.TEST_DOC2_PASSWORD,
  );

  // 1. Verify test accounts are distinct and mapped to expected roles/doctors
  assert.equal(
    new Set([desk1Id, desk2Id, doc1Id, doc2Id]).size,
    4,
    'All four synthetic staff accounts must be distinct users',
  );

  const [pDesk1, pDesk2, pDoc1, pDoc2] = await Promise.all([
    desk1.from('profiles').select('id, role, doctor_id').single(),
    desk2.from('profiles').select('id, role, doctor_id').single(),
    doc1.from('profiles').select('id, role, doctor_id').single(),
    doc2.from('profiles').select('id, role, doctor_id').single(),
  ]);
  for (const p of [pDesk1, pDesk2, pDoc1, pDoc2]) assert.ifError(p.error);
  assert.equal(pDesk1.data.role, 'desk');
  assert.equal(pDesk1.data.doctor_id, null);
  assert.equal(pDesk2.data.role, 'desk');
  assert.equal(pDesk2.data.doctor_id, null);
  assert.equal(pDoc1.data.role, 'doctor');
  assert.equal(pDoc2.data.role, 'doctor');
  assert.notEqual(pDoc1.data.doctor_id, pDoc2.data.doctor_id);

  // Fetch active doctors as desk1
  const docsRes = await desk1
    .from('doctors')
    .select('id, display_label, active')
    .order('display_label');
  assert.ifError(docsRes.error);
  assert.equal(docsRes.data.length, 2, 'Expected 2 active seeded doctors');
  const doctor1 = docsRes.data.find((d) => d.id === pDoc1.data.doctor_id);
  const doctor2 = docsRes.data.find((d) => d.id === pDoc2.data.doctor_id);
  assert.ok(doctor1 && doctor2, 'Doctor profiles must map to seeded doctors');

  // 2. Precondition check: require clean starting queue for deterministic assertions
  const existingTodayVisits = await desk1
    .from('visits')
    .select('id, status')
    .in('status', ['waiting', 'serving']);
  assert.ifError(existingTodayVisits.error);
  assert.equal(
    existingTodayVisits.data.length,
    0,
    'Precondition failed: active waiting/serving visits already exist today. Clean synthetic test rows before running.',
  );

  // 3. Empty public snapshot check
  const pubEmpty = await anon.rpc('get_public_queue');
  assert.ifError(pubEmpty.error);
  assert.equal(pubEmpty.data.length, 2, 'Empty snapshot must return both active doctors');
  for (const row of pubEmpty.data) {
    assert.deepEqual(
      Object.keys(row).sort(),
      ['current_token', 'doctor_label', 'next_tokens'],
      'Public snapshot must contain only approved keys',
    );
    assert.equal(row.current_token, null, 'Empty queue must have null current_token');
    assert.deepEqual(row.next_tokens, [], 'Empty queue must have empty next_tokens array');
  }

  // 4. Anonymous access denials (tables + privileged RPCs using valid IDs)
  for (const table of ['visits', 'profiles', 'doctors']) {
    const res = await anon.from(table).select('*');
    assertPgOrPostgrestDenied(res.error, ['42501'], `anon SELECT on ${table}`);
  }

  const anonWrite = await anon.from('visits').insert({
    doctor_id: doctor1.id,
    patient_name: 'Synthetic Anon Write',
    age: 30,
    mobile: '9000000000',
    request_id: crypto.randomUUID(),
  });
  assertPgOrPostgrestDenied(anonWrite.error, ['42501'], 'anon INSERT on visits');

  const anonReg = await anon.rpc('register_visit', {
    p_patient_name: 'Synthetic Anon RPC',
    p_age: 25,
    p_mobile: '9000000001',
    p_doctor_id: doctor1.id,
    p_request_id: crypto.randomUUID(),
  });
  assertPgOrPostgrestDenied(anonReg.error, ['42501'], 'anon register_visit');

  const anonCall = await anon.rpc('call_next');
  assertPgOrPostgrestDenied(anonCall.error, ['42501'], 'anon call_next');

  const anonComplete = await anon.rpc('complete_visit', {
    p_visit_id: crypto.randomUUID(),
  });
  assertPgOrPostgrestDenied(anonComplete.error, ['42501'], 'anon complete_visit');

  // 5. Direct authenticated INSERT / UPDATE / DELETE denial & self-promotion denial
  const directInsert = await desk1.from('visits').insert({
    doctor_id: doctor1.id,
    patient_name: 'Synthetic Direct Insert',
    age: 28,
    mobile: '9000000002',
    request_id: crypto.randomUUID(),
  });
  assertPgOrPostgrestDenied(directInsert.error, ['42501'], 'desk direct INSERT on visits');

  const selfPromote = await desk1
    .from('profiles')
    .update({ role: 'doctor', doctor_id: doctor1.id })
    .eq('id', desk1Id);
  assertPgOrPostgrestDenied(selfPromote.error, ['42501'], 'desk self-promotion on profiles');

  const directDeleteDoc = await doc1.from('doctors').delete().eq('id', doctor1.id);
  assertPgOrPostgrestDenied(directDeleteDoc.error, ['42501'], 'doctor direct DELETE on doctors');

  // 6. Invalid inputs (nulls, whitespace/tabs/newlines, out-of-range age, bad mobile)
  //    Must fail without consuming a token.
  const baselineVisit = await desk1.rpc('register_visit', {
    p_patient_name: 'Synthetic Baseline One',
    p_age: 35,
    p_mobile: '9100000001',
    p_doctor_id: doctor1.id,
    p_request_id: crypto.randomUUID(),
  });
  assert.ifError(baselineVisit.error);
  const firstToken = Number(baselineVisit.data[0].token_no);

  const invalidCases = [
    {
      label: 'null patient_name',
      args: { p_patient_name: null, p_age: 30, p_mobile: '9100000002', p_doctor_id: doctor1.id, p_request_id: crypto.randomUUID() },
    },
    {
      label: 'blank patient_name',
      args: { p_patient_name: '   ', p_age: 30, p_mobile: '9100000002', p_doctor_id: doctor1.id, p_request_id: crypto.randomUUID() },
    },
    {
      label: 'tabs and newlines patient_name',
      args: { p_patient_name: '\t\n\r ', p_age: 30, p_mobile: '9100000002', p_doctor_id: doctor1.id, p_request_id: crypto.randomUUID() },
    },
    {
      label: 'null age',
      args: { p_patient_name: 'Synthetic Null Age', p_age: null, p_mobile: '9100000002', p_doctor_id: doctor1.id, p_request_id: crypto.randomUUID() },
    },
    {
      label: 'age > 120',
      args: { p_patient_name: 'Synthetic Bad Age', p_age: 121, p_mobile: '9100000002', p_doctor_id: doctor1.id, p_request_id: crypto.randomUUID() },
    },
    {
      label: 'non-10-digit mobile',
      args: { p_patient_name: 'Synthetic Bad Mobile', p_age: 30, p_mobile: '12345', p_doctor_id: doctor1.id, p_request_id: crypto.randomUUID() },
    },
    {
      label: 'null request_id',
      args: { p_patient_name: 'Synthetic Null Req', p_age: 30, p_mobile: '9100000002', p_doctor_id: doctor1.id, p_request_id: null },
    },
    {
      label: 'null doctor_id',
      args: { p_patient_name: 'Synthetic Null Doc', p_age: 30, p_mobile: '9100000002', p_doctor_id: null, p_request_id: crypto.randomUUID() },
    },
  ];

  for (const tc of invalidCases) {
    const res = await desk1.rpc('register_visit', tc.args);
    assertPgOrPostgrestDenied(res.error, ['22023'], `invalid input: ${tc.label}`);
  }

  // Next valid registration must get firstToken + 1 (no token consumed by invalid inputs)
  const retryReqId = crypto.randomUUID();
  const secondVisit = await desk1.rpc('register_visit', {
    p_patient_name: '  Synthetic Retry Patient  ',
    p_age: 42,
    p_mobile: '9100000002',
    p_doctor_id: doctor1.id,
    p_request_id: retryReqId,
  });
  assert.ifError(secondVisit.error);
  assert.equal(
    Number(secondVisit.data[0].token_no),
    firstToken + 1,
    'Invalid registrations must not consume queue tokens',
  );

  // 7. Idempotent retry & conflicting request_id
  const retrySame = await desk1.rpc('register_visit', {
    p_patient_name: 'Synthetic Retry Patient',
    p_age: 42,
    p_mobile: '9100000002',
    p_doctor_id: doctor1.id,
    p_request_id: retryReqId,
  });
  assert.ifError(retrySame.error);
  assert.equal(retrySame.data[0].token_no, secondVisit.data[0].token_no);

  const retryConflict = await desk1.rpc('register_visit', {
    p_patient_name: 'Synthetic Conflicting Name',
    p_age: 42,
    p_mobile: '9100000002',
    p_doctor_id: doctor1.id,
    p_request_id: retryReqId,
  });
  assertPgOrPostgrestDenied(retryConflict.error, ['23505'], 'conflicting request_id');

  // 8. Concurrent registrations from desk1 and desk2 (10 pairs = 20 registrations)
  const pairs = Array.from({ length: 10 }, (_, idx) => [
    desk1.rpc('register_visit', {
      p_patient_name: `Synthetic D1-${idx}`,
      p_age: 20 + idx,
      p_mobile: `92000000${String(idx).padStart(2, '0')}`,
      p_doctor_id: doctor1.id,
      p_request_id: crypto.randomUUID(),
    }),
    desk2.rpc('register_visit', {
      p_patient_name: `Synthetic D2-${idx}`,
      p_age: 30 + idx,
      p_mobile: `93000000${String(idx).padStart(2, '0')}`,
      p_doctor_id: doctor2.id,
      p_request_id: crypto.randomUUID(),
    }),
  ]).flat();

  const concurrentResults = await Promise.all(pairs);
  for (const r of concurrentResults) assert.ifError(r.error);
  const issuedTokens = concurrentResults.map((r) => Number(r.data[0].token_no));
  assert.equal(new Set(issuedTokens).size, 20, '20 concurrent calls must yield 20 unique tokens');

  // Direct authenticated UPDATE/DELETE on existing valid visit denied
  const validDoc1VisitId = baselineVisit.data[0].visit_id;
  const directUpdateVisit = await doc1
    .from('visits')
    .update({ status: 'completed' })
    .eq('id', validDoc1VisitId);
  assertPgOrPostgrestDenied(directUpdateVisit.error, ['42501'], 'doctor direct UPDATE on visits');

  const directDeleteVisit = await desk1.from('visits').delete().eq('id', validDoc1VisitId);
  assertPgOrPostgrestDenied(directDeleteVisit.error, ['42501'], 'desk direct DELETE on visits');

  // 9. Role cross-denials with valid IDs
  const docRegister = await doc1.rpc('register_visit', {
    p_patient_name: 'Synthetic Doctor Registering',
    p_age: 22,
    p_mobile: '9400000000',
    p_doctor_id: doctor1.id,
    p_request_id: crypto.randomUUID(),
  });
  assertPgOrPostgrestDenied(docRegister.error, ['42501'], 'doctor attempting register_visit');

  const deskCall = await desk1.rpc('call_next');
  assertPgOrPostgrestDenied(deskCall.error, ['42501'], 'desk attempting call_next');

  const deskComplete = await desk1.rpc('complete_visit', {
    p_visit_id: validDoc1VisitId,
  });
  assertPgOrPostgrestDenied(deskComplete.error, ['42501'], 'desk attempting complete_visit');

  // 10. Both doctors' patient isolation with non-empty fixtures
  const [doc1Visible, doc2Visible] = await Promise.all([
    doc1.from('visits').select('id, doctor_id, token_no').order('token_no'),
    doc2.from('visits').select('id, doctor_id, token_no').order('token_no'),
  ]);
  assert.ifError(doc1Visible.error);
  assert.ifError(doc2Visible.error);
  assert.ok(doc1Visible.data.length >= 12, 'Doctor 1 should have >= 12 visits');
  assert.ok(doc2Visible.data.length >= 10, 'Doctor 2 should have >= 10 visits');
  assert.ok(doc1Visible.data.every((v) => v.doctor_id === doctor1.id), 'Doctor 1 sees only own visits');
  assert.ok(doc2Visible.data.every((v) => v.doctor_id === doctor2.id), 'Doctor 2 sees only own visits');

  // 11. Public snapshot before calling (max 3 ascending waiting tokens, null current)
  const pubWaiting = await anon.rpc('get_public_queue');
  assert.ifError(pubWaiting.error);
  const d1PubWait = pubWaiting.data.find((r) => r.doctor_label === doctor1.display_label);
  assert.equal(d1PubWait.current_token, null);
  assert.equal(d1PubWait.next_tokens.length, 3, 'At most 3 waiting tokens shown');
  assert.equal(Number(d1PubWait.next_tokens[0]), firstToken, 'Earliest waiting token first');
  assert.ok(
    Number(d1PubWait.next_tokens[0]) < Number(d1PubWait.next_tokens[1]) &&
      Number(d1PubWait.next_tokens[1]) < Number(d1PubWait.next_tokens[2]),
    'next_tokens must be strictly ascending',
  );

  // 12. Completing a waiting visit must be refused
  const completeWaiting = await doc1.rpc('complete_visit', {
    p_visit_id: validDoc1VisitId,
  });
  assertPgOrPostgrestDenied(completeWaiting.error, ['P0001'], 'completing a waiting visit');

  // 13. Concurrent call_next for Doctor 1 -> FIFO selects firstToken, second call gets already_serving
  const [c1, c2] = await Promise.all([doc1.rpc('call_next'), doc1.rpc('call_next')]);
  assert.ifError(c1.error);
  assert.ifError(c2.error);
  const outcomes = [c1.data[0].outcome, c2.data[0].outcome].sort();
  assert.deepEqual(outcomes, ['already_serving', 'called']);
  const calledRow = c1.data[0].outcome === 'called' ? c1.data[0] : c2.data[0];
  assert.equal(Number(calledRow.token_no), firstToken, 'FIFO must select earliest waiting token');
  assert.equal(calledRow.visit_id, validDoc1VisitId);

  // Doctor 2 cannot complete Doctor 1's serving visit
  const doc2CompleteDoc1 = await doc2.rpc('complete_visit', {
    p_visit_id: validDoc1VisitId,
  });
  assertPgOrPostgrestDenied(doc2CompleteDoc1.error, ['P0002'], 'Doctor 2 completing Doctor 1 visit');

  // Public snapshot while Doctor 1 is serving firstToken
  const pubServing = await anon.rpc('get_public_queue');
  assert.ifError(pubServing.error);
  const d1PubServe = pubServing.data.find((r) => r.doctor_label === doctor1.display_label);
  assert.equal(Number(d1PubServe.current_token), firstToken);
  assert.equal(Number(d1PubServe.next_tokens[0]), firstToken + 1);

  // 14. Complete Visit 1, call Visit 2, then repeat complete_visit(Visit 1) -> must not affect Visit 2
  const done1 = await doc1.rpc('complete_visit', { p_visit_id: validDoc1VisitId });
  assert.ifError(done1.error);
  assert.equal(done1.data[0].outcome, 'completed');

  const pubAfterDone = await anon.rpc('get_public_queue');
  assert.ifError(pubAfterDone.error);
  const d1PubDone = pubAfterDone.data.find((r) => r.doctor_label === doctor1.display_label);
  assert.equal(d1PubDone.current_token, null);

  const call2 = await doc1.rpc('call_next');
  assert.ifError(call2.error);
  assert.equal(call2.data[0].outcome, 'called');
  const visit2Id = call2.data[0].visit_id;
  assert.notEqual(visit2Id, validDoc1VisitId);

  const staleRepeatDone1 = await doc1.rpc('complete_visit', {
    p_visit_id: validDoc1VisitId,
  });
  assert.ifError(staleRepeatDone1.error);
  assert.equal(staleRepeatDone1.data[0].outcome, 'already_completed');

  // Confirm Visit 2 is still serving (unaffected by repeated Done on Visit 1)
  const v2Check = await doc1
    .from('visits')
    .select('id, status')
    .eq('id', visit2Id)
    .single();
  assert.ifError(v2Check.error);
  assert.equal(v2Check.data.status, 'serving');

  // 15. Timestamp lifecycle check on Visit 1
  const v1Final = await doc1
    .from('visits')
    .select('registered_at, called_at, completed_at, status')
    .eq('id', validDoc1VisitId)
    .single();
  assert.ifError(v1Final.error);
  assert.equal(v1Final.data.status, 'completed');
  const tReg = Date.parse(v1Final.data.registered_at);
  const tCall = Date.parse(v1Final.data.called_at);
  const tDone = Date.parse(v1Final.data.completed_at);
  assert.ok(tReg <= tCall && tCall <= tDone, 'registered_at <= called_at <= completed_at');

  // 16. Optional unprofiled user check
  if (process.env.TEST_UNPROFILED_EMAIL && process.env.TEST_UNPROFILED_PASSWORD) {
    const { client: unprofiled } = await signIn(
      process.env.TEST_UNPROFILED_EMAIL,
      process.env.TEST_UNPROFILED_PASSWORD,
    );
    const uVisits = await unprofiled.from('visits').select('id');
    assert.ifError(uVisits.error);
    assert.equal(uVisits.data.length, 0, 'Unprofiled user sees 0 visits');

    const uReg = await unprofiled.rpc('register_visit', {
      p_patient_name: 'Synthetic Unprofiled',
      p_age: 20,
      p_mobile: '9999999999',
      p_doctor_id: doctor1.id,
      p_request_id: crypto.randomUUID(),
    });
    assertPgOrPostgrestDenied(uReg.error, ['42501'], 'unprofiled register_visit');

    const uCall = await unprofiled.rpc('call_next');
    assertPgOrPostgrestDenied(uCall.error, ['42501'], 'unprofiled call_next');

    const uComp = await unprofiled.rpc('complete_visit', { p_visit_id: visit2Id });
    assertPgOrPostgrestDenied(uComp.error, ['42501'], 'unprofiled complete_visit');
  }

  console.log('ALL DB & API INTEGRATION CHECKS PASSED');
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
