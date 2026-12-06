/**
 * Member 4 verification script: runs 30 real citizen questions (English & Telugu)
 * against POST /api/chat and checks that every reply includes an answer and officialLink.
 * Usage: node scripts/testChat30.js [http://localhost:5000]
 */
const BASE_URL = process.argv[2] || 'http://localhost:5000';

const TEST_QUESTIONS = [
  // English questions (20)
  { message: 'What is Annadata Sukhibhava benefit for AP farmers?', lang: 'en' },
  { message: 'How much money do farmers get under PM-KISAN?', lang: 'en' },
  { message: 'What documents are needed for Talliki Vandanam?', lang: 'en' },
  { message: 'Tell me about AP Post-Matric Scholarship Jnanabhumi.', lang: 'en' },
  { message: 'What is the health insurance coverage in Dr. NTR Vaidya Seva?', lang: 'en' },
  { message: 'Does Ayushman Bharat PM-JAY cover senior citizens aged 70+?', lang: 'en' },
  { message: 'How much monthly pension is given under NTR Bharosa?', lang: 'en' },
  { message: 'How many free LPG cylinders are given under Deepam 2.0?', lang: 'en' },
  { message: 'How do women SHGs get interest-free loans under DWCRA?', lang: 'en' },
  { message: 'Who is eligible for PM Matru Vandana Yojana?', lang: 'en' },
  { message: 'How to apply for NTR Housing Pedalandariki Illu?', lang: 'en' },
  { message: 'What toolkit and loan benefits are under PM Vishwakarma?', lang: 'en' },
  { message: 'What is the age limit for APSSDC Skill Hub training?', lang: 'en' },
  { message: 'Explain Mudra loan Shishu Kishore Tarun categories.', lang: 'en' },
  { message: 'Are income tax payers eligible for Annadata Sukhibhava?', lang: 'en' },
  { message: 'What attendance percentage is required for Talliki Vandanam?', lang: 'en' },
  { message: 'Who delivers NTR Bharosa pension?', lang: 'en' },
  { message: 'Which documents do I need for Dr. NTR Vaidya Seva?', lang: 'en' },
  { message: 'Is there a scheme for free vocational training in AP?', lang: 'en' },
  { message: 'Can I get free space shuttle tickets from Andhra Pradesh govt?', lang: 'en' }, // out-of-scope test

  // Telugu questions (10)
  { message: 'అన్నదాత సుఖీభవ పథకం కింద రైతులకు ఎంత సహాయం లభిస్తుంది?', lang: 'te' },
  { message: 'తల్లికి వందనం పథకానికి కావలసిన పత్రాలు ఏమిటి?', lang: 'te' },
  { message: 'డాక్టర్ ఎన్టీఆర్ వైద్య సేవ ద్వారా ఎంత ఆరోగ్య బీమా లభిస్తుంది?', lang: 'te' },
  { message: 'ఎన్టీఆర్ భరోసా పెన్షన్ నెలకు ఎంత ఇస్తారు?', lang: 'te' },
  { message: 'దీపం 2.0 పథకం కింద సంవత్సరానికి ఎన్ని ఉచిత గ్యాస్ సిలిండర్లు వస్తాయి?', lang: 'te' },
  { message: 'విద్యార్థుల పోస్ట్ మెట్రిక్ స్కాలర్‌షిప్ జ్ఞానభూమి గురించి చెప్పండి.', lang: 'te' },
  { message: 'మహిళా డ్వాక్రా సంఘాలకు సున్నా వడ్డీ రుణాలు ఎలా పొందాలి?', lang: 'te' },
  { message: 'పేదలందరికీ ఇల్లు పథకానికి అర్హతలు ఏమిటి?', lang: 'te' },
  { message: 'పీఎం విశ్వకర్మ పథకం ద్వారా చేతివృత్తిదారులకు ఏ ప్రయోజనాలు ఉన్నాయి?', lang: 'te' },
  { message: 'ముద్ర రుణం కోసం ఎలా దరఖాస్తు చేయాలి?', lang: 'te' },
];

async function run() {
  console.log(`Running ${TEST_QUESTIONS.length} chat tests against ${BASE_URL}/api/chat\n`);
  let passed = 0;

  for (let i = 0; i < TEST_QUESTIONS.length; i++) {
    const q = TEST_QUESTIONS[i];
    try {
      const res = await fetch(`${BASE_URL}/api/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(q),
      });
      const data = await res.json();

      if (!res.ok) {
        console.log(`[FAIL #${i + 1}] (${q.lang}) HTTP ${res.status}: ${data.error}`);
        continue;
      }

      const hasAnswer = typeof data.answer === 'string' && data.answer.trim().length > 0;
      const hasLink = typeof data.officialLink === 'string' && data.officialLink.startsWith('http');

      if (hasAnswer && hasLink) {
        passed++;
        console.log(`[PASS #${i + 1}] (${q.lang}) Link: ${data.officialLink}`);
        console.log(`   Q: ${q.message}`);
        console.log(`   A: ${data.answer.replace(/\s+/g, ' ').slice(0, 140)}...\n`);
      } else {
        console.log(`[FAIL #${i + 1}] Missing answer or officialLink`, data);
      }
    } catch (err) {
      console.log(`[ERROR #${i + 1}] ${err.message}`);
    }
  }

  console.log(`\nCompleted: ${passed}/${TEST_QUESTIONS.length} passed.`);
  if (passed < TEST_QUESTIONS.length) process.exit(1);
}

run();
