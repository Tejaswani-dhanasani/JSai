import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { PassThrough } from 'node:stream';
import mongoose from 'mongoose';
import fallbackSchemes from '../../client/src/data/schemes.json' with { type: 'json' };
import { schemesData } from '../data/schemesData.js';
import { evaluateEligibility } from '../utils/eligibilityEngine.js';
import { findMatchingSchemes, extractSearchTerms } from '../utils/schemeMatcher.js';
import { validateSchemeInput } from '../utils/schemeInput.js';
import { buildDatabaseAnswer, hasLocalizedScript } from '../utils/chatFallback.js';
import {
  publishSchemeUpdate,
  publishStatsUpdate,
  subscribeToSchemeUpdates,
} from '../utils/liveUpdates.js';
import { createApp } from '../app.js';
import User from '../models/User.js';
import { hashPassword, normalizeMobileNumber, verifyPassword } from '../routes/auth.js';

const sampleTranslations = {
  te: {
    name: 'పరీక్ష పథకం',
    description: 'పరీక్ష వివరణ',
    benefit: 'పరీక్ష ప్రయోజనం',
    deliveredBy: 'విద్యాశాఖ',
    eligibility: [{ criteria: 'వయస్సు', condition: '18 ఏళ్లు లేదా అంతకంటే ఎక్కువ' }],
    documents: ['గుర్తింపు పత్రం'],
    ineligibility: [],
    steps: ['అధికారిక పోర్టల్‌లో దరఖాస్తు చేయండి'],
  },
  hi: {
    name: 'परीक्षण योजना',
    description: 'परीक्षण विवरण',
    benefit: 'परीक्षण लाभ',
    deliveredBy: 'शिक्षा विभाग',
    eligibility: [{ criteria: 'आयु', condition: '18 वर्ष या उससे अधिक' }],
    documents: ['पहचान प्रमाण'],
    ineligibility: [],
    steps: ['आधिकारिक पोर्टल पर आवेदन करें'],
  },
};

async function invokeApp(app, { method = 'GET', url = '/', body = null, headers = {} } = {}) {
  const payload = body !== null ? JSON.stringify(body) : null;
  const socket = new PassThrough();
  socket.remoteAddress = '127.0.0.1';

  const req = new http.IncomingMessage(socket);
  req.url = url;
  req.method = method;
  req.headers = {
    ...(payload !== null
      ? {
          'content-type': 'application/json',
          'content-length': String(Buffer.byteLength(payload)),
        }
      : {}),
    ...headers,
  };

  if (payload !== null) {
    req.push(payload);
  }
  req.push(null);

  return new Promise((resolve, reject) => {
    const res = new http.ServerResponse(req);
    const chunks = [];
    res.write = (chunk) => {
      chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
      return true;
    };
    res.end = (chunk) => {
      if (chunk) chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
      const raw = Buffer.concat(chunks).toString('utf8');
      let json = null;
      try {
        json = raw ? JSON.parse(raw) : null;
      } catch {
        json = raw;
      }
      resolve({ status: res.statusCode, headers: res.getHeaders(), body: json });
    };
    app.handle(req, res, reject);
  });
}

test('schemesData contains valid Andhra Pradesh, Central, and tribal welfare schemes', () => {
  assert.ok(schemesData.length >= 35 && schemesData.length <= 80, `Expected 35-80 schemes, got ${schemesData.length}`);
  for (const s of schemesData) {
    assert.ok(s.name, 'Scheme must have a name');
    assert.ok(s.category, 'Scheme must have a category');
    assert.ok(s.description, 'Scheme must have a description');
    assert.ok(s.benefit, 'Scheme must have a benefit');
    assert.ok(s.deliveredBy, 'Scheme must have deliveredBy');
    assert.ok(Array.isArray(s.eligibility) && s.eligibility.length > 0, 'Scheme must have eligibility rows');
    assert.ok(Array.isArray(s.documents) && s.documents.length > 0, 'Scheme must have documents');
    assert.ok(Array.isArray(s.ineligibility), 'Scheme must list ineligibility criteria');
    assert.ok(Array.isArray(s.steps) && s.steps.length > 0, 'Scheme must have application steps');
    assert.ok(s.officialLink.startsWith('https://'), `Invalid officialLink: ${s.officialLink}`);
    assert.ok(s.lastUpdated, 'Scheme must have lastUpdated');
    assert.ok(Array.isArray(s.categories) && s.categories.length > 0, 'Scheme must have target categories');
  }
});

test('offline frontend catalog contains every backend scheme', () => {
  const fallbackNames = new Set(fallbackSchemes.map((scheme) => scheme.name));
  const missingSchemes = schemesData
    .filter((scheme) => !fallbackNames.has(scheme.name))
    .map((scheme) => scheme.name);

  assert.deepEqual(missingSchemes, []);
  assert.equal(fallbackSchemes.length, schemesData.length);
});

test('Ministry of Tribal Affairs scheme catalogue is present with complete Telugu and Hindi content', () => {
  const expectedNames = [
    'Eklavya Model Residential Schools (EMRS)',
    'Post Matric Scholarship for ST Students',
    'Pre Matric Scholarship for ST Students',
    'National Fellowship and Scholarship for Higher Education of ST Students',
    'Pradhan Mantri Janjati Adivasi Nyaya Maha Abhiyan (PM-JANMAN)',
    'Dharti Aaba Janjatiya Gram Utkarsh Abhiyan (DAJGUA)',
    'Pradhan Mantri Adi Adarsh Gram Yojana (PMAAGY)',
    'Pradhan Mantri Janjatiya Vikas Mission (PMJVM)',
    'Venture Capital Fund for Scheduled Tribes',
    'Grants under Article 275(1) of the Constitution',
    'Support to Tribal Research Institutes',
  ];
  const schemesByName = new Map(schemesData.map((scheme) => [scheme.name, scheme]));

  for (const name of expectedNames) {
    const scheme = schemesByName.get(name);
    assert.ok(scheme, `Missing Ministry of Tribal Affairs scheme: ${name}`);
    for (const language of ['te', 'hi']) {
      const translation = scheme.translations?.[language];
      assert.ok(translation?.name, `${name} is missing ${language} name`);
      assert.ok(translation?.description, `${name} is missing ${language} description`);
      assert.ok(Array.isArray(translation?.eligibility), `${name} is missing ${language} eligibility`);
      assert.ok(Array.isArray(translation?.documents), `${name} is missing ${language} documents`);
      assert.ok(Array.isArray(translation?.ineligibility), `${name} is missing ${language} ineligibility`);
      assert.ok(Array.isArray(translation?.steps), `${name} is missing ${language} steps`);
    }
  }
});

test('institution- and locality-targeted schemes are not marked individually eligible', () => {
  const schemes = schemesData.filter((scheme) => scheme.citizenFacing === false);
  assert.ok(schemes.length > 0);

  const results = evaluateEligibility(schemes, {
    income: 0,
    category: 'ST',
    age: 30,
    occupation: '',
    lang: 'en',
  });

  for (const result of results) {
    assert.equal(result.eligible, false, `${result.name} must not appear individually eligible`);
    assert.match(result.reasons.join(' '), /not a direct individual application/i);
  }
});

test('requested central schemes have official links and matching categories', () => {
  const requestedSchemes = [
    ['Pradhan Mantri Jan Dhan Yojana (PMJDY)', 'Financial Inclusion', 'https://pmjdy.gov.in/'],
    ['Pradhan Mantri Mudra Yojana (PMMY)', 'Financial Inclusion', 'https://www.mudra.org.in/'],
    ['PM Vishwakarma (Traditional Artisans & Craftspeople)', 'Employment & Skill', 'https://pmvishwakarma.gov.in/'],
    ['PM Surya Ghar: Muft Bijli Yojana', 'Housing', 'https://pmsuryaghar.gov.in/'],
    ['Pradhan Mantri Awas Yojana (PMAY)', 'Housing', 'https://pmaymis.gov.in/'],
    ['Pradhan Mantri Kisan Samman Nidhi (PM-KISAN)', 'Agriculture', 'https://pmkisan.gov.in/'],
    ['Pradhan Mantri Jeevan Jyoti Bima Yojana (PMJJBY)', 'Financial Inclusion', 'https://jansuraksha.gov.in/'],
    ['Pradhan Mantri Suraksha Bima Yojana (PMSBY)', 'Financial Inclusion', 'https://jansuraksha.gov.in/'],
    ['Atal Pension Yojana (APY)', 'Welfare & Pensions', 'https://www.npscra.nsdl.co.in/'],
    ['PM Viksit Bharat Rozgar Yojana', 'Employment & Skill', 'https://pmvbry.epfindia.gov.in/'],
  ];

  for (const [name, category, url] of requestedSchemes) {
    const scheme = schemesData.find((item) => item.name === name);
    assert.ok(scheme, `Missing ${name}`);
    assert.equal(scheme.category, category);
    const links = [scheme.officialLink, ...(scheme.officialLinks || []).map((link) => link.url)];
    assert.ok(links.includes(url), `Missing official URL for ${name}`);
  }

  const talliki = schemesData.find((item) => item.name.includes('Talliki Vandanam'));
  assert.equal(talliki.officialLink, 'https://jnanabhumi.ap.gov.in/');

  const pmmvy = schemesData.find((item) => item.name.includes('Matru Vandana'));
  assert.equal(
    pmmvy.officialLink,
    'https://web.umang.gov.in/landing/scheme/detail/pradhan-mantri-matru-vandana-yojana_pmmvy.html'
  );
  assert.match(pmmvy.benefit, /₹5,000/);
  assert.match(pmmvy.benefit, /₹6,000/);

  const majorNames = [
    'PM Street Vendor’s AtmaNirbhar Nidhi (PM SVANidhi)',
    'Jal Jeevan Mission (JJM)',
    'PM-KUSUM',
    'PM Shram Yogi Maandhan (PM-SYM)',
    'PM Ujjwala Yojana',
    'PM Fasal Bima Yojana (PMFBY)',
    'Sukanya Samriddhi Yojana',
    'Prime Minister’s Employment Generation Programme (PMEGP)',
    'PM Kaushal Vikas Yojana (PMKVY)',
    'Swachh Bharat Mission',
    'Janani Suraksha Yojana (JSY)',
    'National Social Assistance Programme (NSAP)',
  ];
  for (const name of majorNames) {
    const scheme = schemesData.find((item) => item.name === name);
    assert.ok(scheme, `Missing major scheme: ${name}`);
    assert.ok(scheme.eligibility.length > 0, `Missing eligibility: ${name}`);
    assert.ok(scheme.documents.length > 0, `Missing documents: ${name}`);
    assert.ok(scheme.steps.length > 0, `Missing steps: ${name}`);
  }

  const apNames = [
    'Deepam 2.0',
    'Stree Shakti Scheme',
    'Zero Poverty – P4 Initiative',
    'JnanaBhumi Scholarships',
    'Vidya Mitra Kit',
    'NTR Vidya Lakshmi',
    'Videshi Vidya Deevena',
    'Bharati Scheme for Education',
    'Veda Vyasa Scheme',
    'NTR Jala Siri',
    'Matsyakara Sevalo – Matsyakara Bharosa',
    'D-Krishi',
    'Rural Employment – VB-G RAM G',
    'Stree Nidhi',
    'Pravasandhra Bheema',
    'Garuda Scheme',
    '108 Emergency Ambulance Services',
  ];
  for (const name of apNames) {
    const scheme = schemesData.find((item) => item.name === name);
    assert.ok(scheme, `Missing Andhra Pradesh scheme: ${name}`);
    assert.ok(scheme.eligibility.length > 0, `Missing eligibility: ${name}`);
  }

  const missionShakti = schemesData.find((item) => item.name.includes('Mission Shakti'));
  assert.equal(missionShakti.category, 'Women & Child');
  assert.equal(missionShakti.officialLink, 'https://wcd.gov.in/schemes/mission-shakti/');

  const missionVatsalya = schemesData.find((item) => item.name === 'Mission Vatsalya');
  assert.equal(missionVatsalya.category, 'Women & Child');
  assert.equal(missionVatsalya.officialLink, 'https://wcd.gov.in/schemes/mission-vatsalya/');

  const standUp = schemesData.find((item) => item.name.includes('Stand-Up India'));
  assert.equal(standUp.category, 'Financial Inclusion');
  assert.match(standUp.benefit, /March 31, 2031/);
  assert.equal(standUp.officialLink, 'https://www.standupmitra.in/');

  const igodNames = [
    'AI Assistant, Andhra Pradesh',
    'Andhra Pradesh Agentspace Portal',
    'Andhra Pradesh Farmer Registry',
    'Andhra Pradesh State Energy Conservation Mission',
    'Beneficiary Management, Andhra Pradesh',
    'BhuNaksha, Andhra Pradesh',
    'Citizen Services Online Portal, Andhra Pradesh',
    'D-Krishi – Aadhaar Enabled Seed Distribution',
    'eCabinet, Andhra Pradesh',
    'Integrated AYUSH Web Portal, Andhra Pradesh',
    'Paddy Procurement System, Andhra Pradesh',
    'Public Grievance Redressal System (PGRS), Andhra Pradesh',
    'Tirumala Tirupati Devasthanams',
    'Zero Poverty – P4 Initiative',
  ];
  for (const name of igodNames) {
    const scheme = schemesData.find((item) => item.name === name);
    assert.ok(scheme, `Missing IGOD Andhra Pradesh entry: ${name}`);
    assert.ok(scheme.officialLink.startsWith('https://'), `Missing official link: ${name}`);
  }

  const pmay = schemesData.find((item) => item.name.includes('PMAY'));
  assert.ok(pmay.officialLinks.some((link) => link.url === 'https://pmayg.nic.in/'));
  const viksitRozgar = schemesData.find((item) => item.name === 'PM Viksit Bharat Rozgar Yojana');
  assert.ok(viksitRozgar.officialLinks.some((link) => link.url === 'https://pmvbry.labour.gov.in/'));
});

test('evaluateEligibility marks low-income Farmer eligible for Annadata Sukhibhava and ineligible for high income', () => {
  const withIds = schemesData.map((s, idx) => ({ ...s, _id: `id-${idx}` }));

  const lowIncomeFarmer = evaluateEligibility(withIds, { income: 180000, category: 'Farmer' });
  const annadataPass = lowIncomeFarmer.find((r) => r.name.includes('Annadata'));
  assert.equal(annadataPass.eligible, true);
  assert.ok(annadataPass.reasons.some((r) => r.includes('within')));

  const highIncomeFarmer = evaluateEligibility(withIds, { income: 600000, category: 'Farmer' });
  const annadataFail = highIncomeFarmer.find((r) => r.name.includes('Annadata'));
  assert.equal(annadataFail.eligible, false);
  assert.ok(annadataFail.reasons.some((r) => r.includes('exceeds')));
});

test('evaluateEligibility rejects mismatched category with clear reason', () => {
  const withIds = schemesData.map((s, idx) => ({ ...s, _id: `id-${idx}` }));
  const results = evaluateEligibility(withIds, { income: 100000, category: 'Student' });
  const pension = results.find((r) => r.name.includes('NTR Bharosa'));
  assert.equal(pension.eligible, false);
  assert.ok(pension.reasons.some((r) => r.includes('does not include "Student"')));
});

test('localized eligibility results use stored Hindi content and reasons', () => {
  const [result] = evaluateEligibility(
    [{
      ...schemesData[0],
      name: 'Test Scheme',
      categories: ['Farmer'],
      maxIncome: 100000,
      translations: sampleTranslations,
      translationStatus: 'reviewed',
    }],
    { income: 50000, category: 'Farmer', lang: 'hi' }
  );
  assert.equal(result.name, sampleTranslations.hi.name);
  assert.equal(result.benefit, sampleTranslations.hi.benefit);
  assert.equal(result.translationState, 'reviewed');
  assert.match(result.reasons[0], /वार्षिक आय/);
});

test('findMatchingSchemes matches both English and Telugu citizen queries', () => {
  const enMatches = findMatchingSchemes(schemesData, 'farmer income support annadata');
  assert.ok(enMatches.length > 0);
  assert.ok(enMatches[0].name.includes('Annadata'));

  const teTerms = extractSearchTerms('రైతు పథకం వివరాలు');
  assert.ok(teTerms.includes('farmer'));
  const teMatches = findMatchingSchemes(schemesData, 'తల్లికి వందనం విద్యార్థి పథకం');
  assert.ok(teMatches.length > 0);
  assert.ok(teMatches.some((s) => s.name.includes('Talliki Vandanam')));
});

test('scheme matcher searches stored language-specific text', () => {
  const scheme = {
    ...schemesData[0],
    translations: {
      hi: { name: 'परीक्षण योजना', description: 'कृषि सहायता', benefit: 'किसान लाभ' },
    },
  };
  assert.deepEqual(findMatchingSchemes([scheme], 'कृषि सहायता', 4, 'hi'), [scheme]);
});

test('Express app health endpoint and 404/validation handlers work', async () => {
  const app = createApp();

  const healthRes = await invokeApp(app, { method: 'GET', url: '/api/health' });
  const databaseConnected = mongoose.connection.readyState === 1;
  assert.equal(healthRes.status, databaseConnected ? 200 : 503);
  assert.equal(healthRes.body.status, databaseConnected ? 'ok' : 'degraded');
  assert.equal(healthRes.body.database, databaseConnected ? 'connected' : 'disconnected');

  const notFoundRes = await invokeApp(app, { method: 'GET', url: '/api/unknown-route' });
  assert.equal(notFoundRes.status, 404);
  assert.ok(notFoundRes.body.error);

  const badIdRes = await invokeApp(app, { method: 'GET', url: '/api/schemes/not-a-valid-id' });
  assert.equal(badIdRes.status, 400);
  assert.ok(badIdRes.body.error);

  const badEligRes = await invokeApp(app, {
    method: 'POST',
    url: '/api/eligibility',
    body: { income: -100, category: 'Farmer' },
  });
  const allCategoryEligRes = await invokeApp(app, {
    method: 'POST',
    url: '/api/eligibility',
    body: { income: 100000, category: 'All' },
  });
  const badAgeEligRes = await invokeApp(app, {
    method: 'POST',
    url: '/api/eligibility',
    body: { income: 100000, category: 'Farmer', age: 121 },
  });

  test('scheme creation requires a configured admin secret and validates source-backed data', async () => {
    const previousSecret = process.env.ADMIN_SCHEME_SECRET;
    const app = createApp();
    try {
      delete process.env.ADMIN_SCHEME_SECRET;
      const disabledStatus = await invokeApp(app, {
        method: 'GET',
        url: '/api/schemes/admin/status',
      });
      assert.equal(disabledStatus.status, 200);
      assert.equal(disabledStatus.body.enabled, false);
      const disabled = await invokeApp(app, {
        method: 'POST',
        url: '/api/schemes',
        body: {},
      });
      assert.equal(disabled.status, 503);
      const disabledReview = await invokeApp(app, {
        method: 'GET',
        url: '/api/schemes/admin/translations',
      });
      assert.equal(disabledReview.status, 503);

      process.env.ADMIN_SCHEME_SECRET = 'test-secret-with-at-least-32-characters';
      const enabledStatus = await invokeApp(app, {
        method: 'GET',
        url: '/api/schemes/admin/status',
      });
      assert.equal(enabledStatus.body.enabled, true);
      const unauthorized = await invokeApp(app, {
        method: 'POST',
        url: '/api/schemes',
        headers: { 'x-admin-key': 'wrong-secret' },
        body: {},
      });
      assert.equal(unauthorized.status, 401);
      const unauthorizedReview = await invokeApp(app, {
        method: 'PATCH',
        url: '/api/schemes/admin/translations/not-an-id',
        headers: { 'x-admin-key': 'wrong-secret' },
        body: {},
      });
      assert.equal(unauthorizedReview.status, 401);

      const invalid = await invokeApp(app, {
        method: 'POST',
        url: '/api/schemes',
        headers: { 'x-admin-key': process.env.ADMIN_SCHEME_SECRET },
        body: {},
      });
      assert.equal(invalid.status, 400);
      assert.match(invalid.body.error, /Scheme name is required/);

      const validInput = {
        name: 'Test Public Scheme',
        category: 'Education',
        description: 'A source-backed description.',
        benefit: 'A source-backed benefit.',
        deliveredBy: 'Department of Education',
        eligibility: [{ criteria: 'Age', condition: 'As stated on the official page.' }],
        documents: ['Identity proof'],
        ineligibility: [],
        steps: ['Apply through the official portal.'],
        officialLinks: ['https://education.gov.in/scheme'],
        sources: ['https://education.gov.in/guidelines'],
        categories: ['Student'],
        confirmedOfficialSources: true,
        translations: sampleTranslations,
        confirmedTranslations: true,
      };
      const validData = validateSchemeInput(validInput);
      assert.equal(validData.officialLink, 'https://education.gov.in/scheme');
      assert.equal(validData.sources[0].url, 'https://education.gov.in/guidelines');
      assert.equal(validData.translationStatus, 'reviewed');
      assert.throws(
        () =>
          validateSchemeInput({
            ...validInput,
            translations: {
              ...sampleTranslations,
              te: { ...sampleTranslations.te, documents: ['పత్రం ఒకటి', 'పత్రం రెండు'] },
            },
          }),
        /same number of entries/
      );

      assert.throws(
        () =>
          validateSchemeInput({
            name: 'Unsafe Scheme',
            category: 'Education',
            description: 'A source-backed description.',
            benefit: 'A source-backed benefit.',
            deliveredBy: 'Department of Education',
            eligibility: [{ criteria: 'Age', condition: 'As stated on the official page.' }],
            documents: ['Identity proof'],
            ineligibility: [],
            steps: ['Apply through the official portal.'],
            officialLinks: ['https://example.com/scheme'],
            sources: ['https://example.com/guidelines'],
            categories: ['Student'],
            confirmedOfficialSources: true,
            translations: sampleTranslations,
            confirmedTranslations: true,
          }),
        /official government host/
      );
    } finally {
      if (previousSecret === undefined) delete process.env.ADMIN_SCHEME_SECRET;
      else process.env.ADMIN_SCHEME_SECRET = previousSecret;
    }
  });
  assert.equal(badEligRes.status, 400);
  assert.equal(allCategoryEligRes.status, 400);
  assert.equal(badAgeEligRes.status, 400);

  const emptyChatRes = await invokeApp(app, {
    method: 'POST',
    url: '/api/chat',
    body: { message: '   ', lang: 'en' },
  });
  assert.equal(emptyChatRes.status, 400);
});

test('database chat fallback answers from available scheme fields without inventing facts', () => {
  const scheme = schemesData.find((item) => item.name.includes('Talliki Vandanam'));
  const answer = buildDatabaseAnswer(scheme, 'en');

  assert.match(answer, /matching scheme details/);
  assert.match(answer, /Benefit:/);
  assert.match(answer, /Eligibility:/);
  assert.match(answer, /Documents:/);
  assert.match(answer, /Application:/);
  assert.ok(answer.includes(scheme.benefit));
});

test('localized database chat uses reviewed translations and avoids English fallback', () => {
  const scheme = {
    ...schemesData[0],
    name: 'Test Scheme',
    translations: sampleTranslations,
  };
  const hindiAnswer = buildDatabaseAnswer(scheme, 'hi');
  assert.ok(hindiAnswer.includes(sampleTranslations.hi.name));
  assert.ok(hindiAnswer.includes(sampleTranslations.hi.benefit));

  const unavailable = buildDatabaseAnswer({ ...scheme, translations: undefined }, 'te');
  assert.match(unavailable, /తెలుగు అనువాదం/);
  assert.equal(unavailable.includes('Test Scheme'), false);
});

test('chat response language check detects Telugu and Hindi and rejects English-only output', () => {
  assert.equal(hasLocalizedScript('మీ ప్రశ్నకు సరిపోయే పథకం వివరాలు', 'te'), true);
  assert.equal(hasLocalizedScript('आपके प्रश्न से मेल खाती योजना की जानकारी', 'hi'), true);
  assert.equal(hasLocalizedScript('Here are the matching scheme details.', 'te'), false);
  assert.equal(hasLocalizedScript('Here are the matching scheme details.', 'hi'), false);
  assert.equal(hasLocalizedScript('English remains the main answer, किसानों के लिए लाभ', 'hi'), false);
});

test('scheme update publisher sends an event only to connected subscribers', () => {
  const events = [];
  const response = {
    destroyed: false,
    writableEnded: false,
    write: (event) => events.push(event),
  };
  const unsubscribe = subscribeToSchemeUpdates(response);

  publishSchemeUpdate({ name: 'Live scheme test' });
  assert.match(events[0], /event: schemes-updated/);
  assert.match(events[0], /Live scheme test/);

  unsubscribe();
  publishSchemeUpdate({ name: 'Unsubscribed scheme test' });
  assert.equal(events.length, 1);
});

test('scheme updates endpoint streams events to connected browsers', async (t) => {
  const server = http.createServer(createApp());
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  t.after(() => new Promise((resolve) => server.close(resolve)));

  const address = server.address();
  const response = await fetch(`http://127.0.0.1:${address.port}/api/schemes/updates`);
  assert.equal(response.status, 200);
  assert.match(response.headers.get('content-type'), /text\/event-stream/);

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  const connected = await reader.read();
  assert.match(decoder.decode(connected.value), /retry: 5000/);

  publishSchemeUpdate({ name: 'SSE integration test' });
  const update = await reader.read();
  const updateText = decoder.decode(update.value);
  assert.match(updateText, /event: schemes-updated/);
  assert.match(updateText, /SSE integration test/);

  publishStatsUpdate();
  const statsUpdate = await reader.read();
  assert.match(decoder.decode(statsUpdate.value), /event: stats-updated/);
  await reader.cancel();
});

test('account APIs reject unauthenticated access and validate registration fields', async () => {
  const app = createApp();
  const currentUser = await invokeApp(app, { url: '/api/auth/me' });
  assert.equal(currentUser.status, 200);
  assert.deepEqual(currentUser.body, { user: null });

  const dashboard = await invokeApp(app, { url: '/api/account/dashboard' });
  assert.equal(dashboard.status, 401);

  const missingProfile = await invokeApp(app, {
    method: 'POST',
    url: '/api/auth/register',
    body: { password: 'a-secure-test-password', confirmPassword: 'a-secure-test-password' },
  });
  assert.equal(missingProfile.status, 400);
  assert.match(missingProfile.body.error, /name, state, district, mandal, and village/i);

  const registration = await invokeApp(app, {
    method: 'POST',
    url: '/api/auth/register',
    body: {
      name: 'Test User',
      state: 'Andhra Pradesh',
      district: 'Krishna',
      mandal: 'Vijayawada',
      village: 'Test Village',
      mobileNumber: '9876543210',
      gender: 'female',
      age: 30,
      email: 'not-an-email',
      password: 'a-secure-test-password',
      confirmPassword: 'a-secure-test-password',
    },
  });
  assert.equal(registration.status, 400);
  assert.match(registration.body.error, /valid email/i);

  const mismatchedPassword = await invokeApp(app, {
    method: 'POST',
    url: '/api/auth/register',
    body: {
      name: 'Test User',
      state: 'Andhra Pradesh',
      district: 'Krishna',
      mandal: 'Vijayawada',
      village: 'Test Village',
      mobileNumber: '9876543210',
      gender: 'female',
      age: 30,
      password: 'a-secure-test-password',
      confirmPassword: 'a-different-test-password',
    },
  });
  assert.equal(mismatchedPassword.status, 400);
  assert.match(mismatchedPassword.body.error, /passwords do not match/i);

  const invalidMobileLogin = await invokeApp(app, {
    method: 'POST',
    url: '/api/auth/login',
    body: { identifier: 'not-a-mobile-or-email', password: 'any-password' },
  });
  assert.equal(invalidMobileLogin.status, 401);
});

test('mobile number normalization accepts Indian country and trunk prefixes', () => {
  assert.equal(normalizeMobileNumber('98765 43210'), '9876543210');
  assert.equal(normalizeMobileNumber('+91 (98765) 43210'), '9876543210');
  assert.equal(normalizeMobileNumber('09876543210'), '9876543210');
  assert.equal(normalizeMobileNumber('1234567890'), '');
});

test('user profile supports registration without email and keeps mobile/email unique', () => {
  const user = new User({
    name: 'Test User',
    state: 'Andhra Pradesh',
    district: 'Krishna',
    mandal: 'Vijayawada',
    village: 'Test Village',
    mobileNumber: '9876543210',
    gender: 'female',
    age: 30,
    passwordHash: 'stored-hash',
  });
  assert.equal(user.validateSync(), undefined);
  assert.equal(Boolean(User.schema.path('email').isRequired), false);

  const indexes = User.schema.indexes();
  assert.ok(indexes.some(([keys, options]) => keys.email === 1 && options.unique && options.sparse));
  assert.ok(indexes.some(([keys, options]) => keys.mobileNumber === 1 && options.unique && options.sparse));

  const legacyUser = new User({ email: 'legacy@example.org', passwordHash: 'stored-hash' });
  legacyUser.$isNew = false;
  legacyUser.applications.push({
    scheme: '507f1f77bcf86cd799439011',
    status: 'applied',
  });
  assert.equal(legacyUser.validateSync(), undefined);
});

test('account passwords are salted and verified using the stored hash', async () => {
  const firstHash = await hashPassword('a-secure-test-password');
  const secondHash = await hashPassword('a-secure-test-password');

  assert.notEqual(firstHash, secondHash);
  assert.equal(await verifyPassword('a-secure-test-password', firstHash), true);
  assert.equal(await verifyPassword('a-different-password', firstHash), false);
  assert.equal(await verifyPassword('a-secure-test-password', 'invalid'), false);
});
