import mysql from 'mysql2/promise';

const categories = {
  JAVA:'Java', PYTHON:'Python', SQL:'SQL', DSA:'Data Structures & Algorithms', OOP:'OOP',
  SPRING_BOOT:'Spring Boot', REACT:'React', HTML_CSS:'HTML & CSS', JAVASCRIPT:'JavaScript',
  HR:'HR Interview', MIXED:'Mixed Technical Interview', RESUME:'Resume Interview',
};
let pool;
let schemaReady;

async function db() {
  const databaseUrl=process.env.DATABASE_URL||process.env.MYSQL_PUBLIC_URL;
  if (!databaseUrl) throw Object.assign(new Error('Set MYSQL_PUBLIC_URL in Vercel to your hosted MySQL connection URL.'),{status:503});
  const connectionUrl = new URL(databaseUrl);
  // Railway's MySQL 8 uses caching_sha2_password, which requires TLS or an
  // explicitly trusted RSA key. Use TLS; trust Railway's CA via MYSQL_SSL_CA
  // when its self-signed certificate is not in the runtime's default trust store.
  const sslCa = process.env.MYSQL_SSL_CA?.replace(/\\n/g, '\n');
  connectionUrl.searchParams.set('ssl', JSON.stringify(sslCa ? { ca: sslCa } : {}));
  pool ||= mysql.createPool(connectionUrl.toString());
  if (!schemaReady) schemaReady = initializeSchema();
  await schemaReady;
  return pool;
}

async function initializeSchema() {
  const conn = await pool.getConnection();
  try {
    await conn.query(`CREATE TABLE IF NOT EXISTS interview_sessions (
      id BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY, client_id VARCHAR(64) NOT NULL,
      category VARCHAR(30) NOT NULL, difficulty VARCHAR(20) NOT NULL, interview_mode VARCHAR(10) NOT NULL,
      status VARCHAR(20) NOT NULL, total_questions INT NOT NULL, started_at DATETIME(6) NOT NULL,
      completed_at DATETIME(6) NULL, duration_seconds INT NULL, overall_score INT NULL, resume_text LONGTEXT NULL,
      INDEX idx_session_client(client_id)) ENGINE=InnoDB`);
    await conn.query(`CREATE TABLE IF NOT EXISTS interview_questions (
      id BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY, session_id BIGINT NOT NULL, order_index INT NOT NULL,
      question_text TEXT NOT NULL, topic VARCHAR(120) NOT NULL, created_at DATETIME(6) NOT NULL,
      UNIQUE KEY uk_question_order(session_id,order_index),
      CONSTRAINT fk_question_session FOREIGN KEY(session_id) REFERENCES interview_sessions(id) ON DELETE CASCADE) ENGINE=InnoDB`);
    await conn.query(`CREATE TABLE IF NOT EXISTS interview_answers (
      id BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY, question_id BIGINT NOT NULL UNIQUE, answer_text TEXT NOT NULL,
      score INT NOT NULL, technical_score INT NOT NULL, clarity_score INT NOT NULL, concept_score INT NOT NULL,
      correct_points TEXT NULL, missing_points TEXT NULL, suggestions TEXT NULL, ideal_answer TEXT NULL,
      follow_up_question TEXT NULL, verdict VARCHAR(600) NULL, submitted_at DATETIME(6) NOT NULL,
      CONSTRAINT fk_answer_question FOREIGN KEY(question_id) REFERENCES interview_questions(id) ON DELETE CASCADE) ENGINE=InnoDB`);
    await conn.query(`CREATE TABLE IF NOT EXISTS interview_reports (
      id BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY, session_id BIGINT NOT NULL UNIQUE, overall_score INT NOT NULL,
      average_score DOUBLE NOT NULL, level VARCHAR(40) NOT NULL, technical_score INT NOT NULL, clarity_score INT NOT NULL,
      concept_score INT NOT NULL, questions_answered INT NOT NULL, summary TEXT NULL, strong_topics TEXT NULL,
      weak_topics TEXT NULL, study_topics TEXT NULL, improvement_plan TEXT NULL, created_at DATETIME(6) NOT NULL,
      CONSTRAINT fk_report_session FOREIGN KEY(session_id) REFERENCES interview_sessions(id) ON DELETE CASCADE) ENGINE=InnoDB`);
  } finally { conn.release(); }
}

const jsonList = (value) => { try { return value ? JSON.parse(value) : []; } catch { return []; } };
const list = (value) => Array.isArray(value) ? value : typeof value === 'string' && value.trim() ? [value.trim()] : [];
const clamp = (value, min, max) => Math.max(min, Math.min(max, Math.round(Number(value) || 0)));
const round1 = (value) => Math.round((Number(value) || 0) * 10) / 10;
const dateIso = (value) => value ? new Date(value).toISOString() : null;

function parseJson(text) {
  const raw = String(text || '').replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '').trim();
  return JSON.parse(raw);
}

async function ai(system, prompt, temperature = 0.7) {
  const key = process.env.GEMINI_API_KEY;
  if (!key) throw Object.assign(new Error('Set GEMINI_API_KEY in Vercel project environment variables.'), { status: 503 });
  const model = process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite';
  const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
    method: 'POST', headers: { 'content-type': 'application/json', 'x-goog-api-key': key },
    body: JSON.stringify({ systemInstruction: { parts: [{ text: system }] }, contents: [{ role: 'user', parts: [{ text: prompt }] },], generationConfig: { temperature, responseMimeType: 'application/json', maxOutputTokens: 512, thinkingConfig: { thinkingLevel: 'minimal' } } }),
    // Keep serverless requests bounded. The interview still works with the
    // local fallback below if the model is slow or temporarily unavailable.
    signal: AbortSignal.timeout(8000),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw Object.assign(new Error(data?.error?.message || `Gemini returned HTTP ${response.status}`), { status: response.status === 429 ? 429 : 502 });
  const text = (data.candidates?.[0]?.content?.parts || []).map(p => p.text || '').join('');
  try { return parseJson(text); } catch { throw Object.assign(new Error('Gemini returned invalid JSON. Try again.'), { status: 502 }); }
}

async function session(clientId, id) {
  const p = await db();
  const [[s]] = await p.query('SELECT * FROM interview_sessions WHERE id=? AND client_id=?', [id, clientId]);
  if (!s) throw Object.assign(new Error('Interview session not found.'), { status: 404 });
  const [questions] = await p.query(`SELECT q.*, a.answer_text,a.score,a.technical_score,a.clarity_score,a.concept_score,
    a.correct_points,a.missing_points,a.suggestions,a.ideal_answer,a.follow_up_question,a.verdict
    FROM interview_questions q LEFT JOIN interview_answers a ON a.question_id=q.id WHERE q.session_id=? ORDER BY q.order_index`, [id]);
  return { ...s, questions };
}

function evaluation(q) {
  if (!q.answer_text) return null;
  return { questionId:q.id, score:q.score, technicalScore:q.technical_score, clarityScore:q.clarity_score,
    conceptScore:q.concept_score, correctPoints:jsonList(q.correct_points), missingPoints:jsonList(q.missing_points),
    suggestions:jsonList(q.suggestions), idealAnswer:q.ideal_answer, followUpQuestion:q.follow_up_question, verdict:q.verdict };
}
function questionDto(q) { return { id:q.id, index:q.order_index, text:q.question_text, topic:q.topic, answered:!!q.answer_text, answerText:q.answer_text || null, evaluation:evaluation(q) }; }
function interviewDto(s) {
  const ended = s.completed_at ? new Date(s.completed_at) : new Date();
  return { id:s.id, category:s.category, categoryLabel:categories[s.category] || s.category, difficulty:s.difficulty, mode:s.interview_mode,
    totalQuestions:s.total_questions, answeredCount:s.questions.filter(q=>q.answer_text).length, status:s.status,
    startedAt:dateIso(s.started_at), elapsedSeconds:Math.max(0,Math.floor((ended-new Date(s.started_at))/1000)),
    timeLimitSeconds:s.total_questions*180, overallScore:s.overall_score, currentQuestion:s.questions.length?questionDto(s.questions.at(-1)):null };
}
function historyDto(s) { return { id:s.id,category:s.category,categoryLabel:categories[s.category],difficulty:s.difficulty,mode:s.interview_mode,
  status:s.status,date:dateIso(s.completed_at||s.started_at),score:s.overall_score,totalQuestions:s.total_questions,answeredCount:Number(s.answered_count||0) }; }

const system = 'You are a concise, fair mock interview coach. Return only valid JSON matching the requested fields.';
function questionPrompt(s, number) {
  const past = s.questions.map(q=>`${q.order_index}. ${q.question_text}${q.answer_text?` [score ${q.score}/10; ${q.answer_text.slice(0,180)}]`:''}`).join('\n') || 'None';
  const difficulty = { BEGINNER:'fundamentals and simple examples', INTERMEDIATE:'practical scenarios and trade-offs', ADVANCED:'deep internals, design, performance and edge cases' }[s.difficulty];
  const topic = s.category==='RESUME' ? `Candidate resume:\n${(s.resume_text||'').slice(0,4000)}` : `Interview category: ${categories[s.category]}. Stay on topic.`;
  return `${topic}\nDifficulty: ${difficulty}. This is question ${number} of ${s.total_questions}.\nAlready asked (do not repeat):\n${past}\nAsk exactly one concise question. Return JSON: {"question":"...","topic":"short topic"}`;
}
async function newQuestion(s, number) {
  try {
    const out = await ai(system, questionPrompt(s, number), 0.7);
    if (!out.question) throw new Error('AI did not return a question.');
    return { question:String(out.question).slice(0,4000), topic:String(out.topic||categories[s.category]).slice(0,120) };
  } catch (error) {
    console.warn('Gemini question generation unavailable; using built-in question:', error.message);
    return builtInQuestion(s, number);
  }
}

const builtInQuestions = {
  JAVA: [
    ['What is the difference between an interface and an abstract class in Java?', 'OOP'],
    ['How do HashMap and ConcurrentHashMap differ, and when would you choose each?', 'Collections'],
    ['Explain checked and unchecked exceptions and how you handle them.', 'Exceptions'],
    ['What happens during garbage collection in the JVM?', 'JVM'],
    ['How do equals() and hashCode() work together in Java collections?', 'Collections'],
  ],
  PYTHON: [
    ['What is the difference between a list and a tuple in Python?', 'Data types'],
    ['Explain how Python decorators work and give a practical use.', 'Functions'],
    ['How do generators differ from regular functions that return lists?', 'Generators'],
    ['What is the purpose of the GIL, and how does it affect concurrency?', 'Concurrency'],
    ['How would you manage dependencies and virtual environments in Python?', 'Tooling'],
  ],
  SQL: [
    ['Explain the difference between INNER JOIN and LEFT JOIN.', 'Joins'],
    ['What is an index, and what trade-offs does it introduce?', 'Indexes'],
    ['How would you find and remove duplicate rows from a table?', 'Queries'],
    ['What are database transactions and the ACID properties?', 'Transactions'],
    ['How do normalization and denormalization differ?', 'Data modeling'],
  ],
  DSA: [
    ['How would you detect a cycle in a linked list?', 'Linked lists'],
    ['When would you use a hash map instead of a sorted tree?', 'Data structures'],
    ['Explain the time complexity of binary search and its requirements.', 'Algorithms'],
    ['How would you find the shortest path in an unweighted graph?', 'Graphs'],
    ['What is the difference between breadth-first and depth-first search?', 'Graphs'],
  ],
  OOP: [
    ['Explain encapsulation and how it improves maintainability.', 'Encapsulation'],
    ['What is polymorphism? Give an example from an application you know.', 'Polymorphism'],
    ['How would you apply composition over inheritance?', 'Design'],
    ['What does the single-responsibility principle mean in practice?', 'SOLID'],
    ['How do abstraction and encapsulation differ?', 'OOP fundamentals'],
  ],
  SPRING_BOOT: [
    ['How does dependency injection work in Spring?', 'Dependency injection'],
    ['How would you validate request data in a Spring Boot REST API?', 'Validation'],
    ['How do @Controller and @RestController differ?', 'REST'],
    ['How would you manage transactions in a Spring service?', 'Transactions'],
    ['How do application profiles help configure Spring Boot deployments?', 'Configuration'],
  ],
  REACT: [
    ['When would you use useEffect, and how do you avoid unnecessary effects?', 'Hooks'],
    ['How does React state update and trigger rendering?', 'State'],
    ['Why are stable keys important when rendering a list?', 'Rendering'],
    ['How would you share state between distant components?', 'State management'],
    ['What is the difference between controlled and uncontrolled inputs?', 'Forms'],
  ],
  HTML_CSS: [
    ['What makes HTML semantic, and why does it matter for accessibility?', 'HTML'],
    ['How do Flexbox and CSS Grid differ, and when do you use each?', 'Layout'],
    ['How would you make a page layout responsive across screen sizes?', 'Responsive design'],
    ['How do specificity and the cascade determine which CSS rule applies?', 'CSS'],
    ['How would you make a form usable with a keyboard and screen reader?', 'Accessibility'],
  ],
  JAVASCRIPT: [
    ['Explain closures and give an example of when they are useful.', 'Closures'],
    ['How do promises and async/await help manage asynchronous work?', 'Async JavaScript'],
    ['What is the difference between let, const, and var?', 'Language fundamentals'],
    ['How does event bubbling work in the DOM?', 'DOM'],
    ['What is the event loop, and how are microtasks scheduled?', 'Runtime'],
  ],
  HR: [
    ['Tell me about a challenging goal you achieved and how you approached it.', 'Achievement'],
    ['Describe a time you received difficult feedback. What did you do next?', 'Growth'],
    ['Tell me about a disagreement with a teammate and how you resolved it.', 'Teamwork'],
    ['What kind of work environment helps you do your best work?', 'Work style'],
    ['Why are you interested in this role, and what would you bring to it?', 'Motivation'],
  ],
  MIXED: [
    ['Describe a technical problem you solved and how you verified the result.', 'Problem solving'],
    ['How would you design an API endpoint that safely updates a user profile?', 'Backend design'],
    ['What trade-offs would you consider when choosing a data structure?', 'Data structures'],
    ['How do you debug a performance issue in a web application?', 'Debugging'],
    ['How would you test a feature that depends on an external service?', 'Testing'],
  ],
  RESUME: [
    ['Which project on your resume best shows your skills, and what was your contribution?', 'Project experience'],
    ['What was the hardest technical decision in one of your listed projects?', 'Technical decisions'],
    ['How did you measure the impact of a project or achievement on your resume?', 'Impact'],
    ['Tell me about a challenge you faced in a project and how you handled it.', 'Problem solving'],
    ['If you revisited one project, what would you improve and why?', 'Reflection'],
  ],
};

function builtInQuestion(s, number) {
  const bank = builtInQuestions[s.category] || builtInQuestions.MIXED;
  const index = (number - 1) % bank.length;
  const round = Math.floor((number - 1) / bank.length);
  const perspectives = ['', 'In a real project, ', 'As a follow-up, consider trade-offs: '];
  const [question, topic] = bank[index];
  return { question: `${perspectives[round % perspectives.length]}${question}`.slice(0,4000), topic };
}

function builtInEvaluation(answer) {
  const words = answer.trim().split(/\s+/).filter(Boolean).length;
  const score = clamp(words < 8 ? 3 : words < 25 ? 5 : words < 55 ? 7 : 8, 0, 10);
  return {
    score, technicalScore:score, clarityScore:score, conceptScore:score,
    correctPoints: words >= 25 ? ['You explained your reasoning.'] : [],
    missingPoints: words < 25 ? ['Add more detail and a concrete example.'] : [],
    suggestions:['Support your explanation with a specific example.'],
    idealAnswer:'AI feedback was unavailable for this answer. Review the key concept and compare your response with a trusted reference.',
    followUpQuestion:'Can you give a concrete example?',
    verdict:'Estimated using a basic length-based rubric because AI feedback was unavailable.',
  };
}
async function history(clientId) {
  const [rows] = await (await db()).query(`SELECT s.*, (SELECT COUNT(*) FROM interview_answers a JOIN interview_questions q ON q.id=a.question_id WHERE q.session_id=s.id) answered_count FROM interview_sessions s WHERE client_id=? ORDER BY started_at DESC`, [clientId]);
  return rows.map(historyDto);
}
async function dashboard(clientId) {
  const p=await db();
  const [[stats]]=await p.query(`SELECT COUNT(*) total,COALESCE(AVG(overall_score),0) average,COALESCE(MAX(overall_score),0) best FROM interview_sessions WHERE client_id=? AND status='COMPLETED'`,[clientId]);
  const [[count]]=await p.query(`SELECT COUNT(*) n FROM interview_answers a JOIN interview_questions q ON q.id=a.question_id JOIN interview_sessions s ON s.id=q.session_id WHERE s.client_id=? AND s.status='COMPLETED'`,[clientId]);
  const recent=(await history(clientId)).slice(0,5);
  const [trendRows]=await p.query('SELECT id,completed_at,overall_score,category FROM interview_sessions WHERE client_id=? AND status=\'COMPLETED\' ORDER BY completed_at DESC LIMIT 12',[clientId]);
  const trend=trendRows.reverse().map(r=>({sessionId:r.id,date:dateIso(r.completed_at),score:r.overall_score,categoryLabel:categories[r.category]}));
  const [topics]=await p.query(`SELECT q.topic,AVG(a.score) avgScore,COUNT(*) count FROM interview_answers a JOIN interview_questions q ON q.id=a.question_id JOIN interview_sessions s ON s.id=q.session_id WHERE s.client_id=? AND s.status='COMPLETED' GROUP BY q.topic`,[clientId]);
  const mapped=topics.map(t=>({topic:t.topic,avgScore:round1(t.avgScore),count:t.count}));
  return {totalCompleted:stats.total,averageScore:round1(stats.average),bestScore:stats.best,totalQuestionsAnswered:count.n,recentSessions:recent,performanceTrend:trend,
    weakestTopics:[...mapped].sort((a,b)=>a.avgScore-b.avgScore).slice(0,5),strongestTopics:[...mapped].sort((a,b)=>b.avgScore-a.avgScore).slice(0,5)};
}

async function reportDto(s) {
  const answered=s.questions.filter(q=>q.answer_text);
  const answers=answered.map(q=>({score:Number(q.score),technical:Number(q.technical_score),clarity:Number(q.clarity_score),concept:Number(q.concept_score)}));
  const avg=answers.length?answers.reduce((a,x)=>a+x.score,0)/answers.length:0;
  const topics={}; for(const q of answered) (topics[q.topic]??=[]).push(Number(q.score));
  const topicBreakdown=Object.entries(topics).map(([topic,values])=>({topic,score:round1(values.reduce((a,v)=>a+v,0)/values.length)}));
  const strong=topicBreakdown.filter(t=>t.score>=7).sort((a,b)=>b.score-a.score).slice(0,5).map(t=>t.topic);
  const weak=topicBreakdown.filter(t=>t.score<7).sort((a,b)=>a.score-b.score).slice(0,5).map(t=>t.topic);
  let insights;
  try {
    insights=await ai(system,`Write a concise interview report for ${categories[s.category]} at ${s.difficulty}. Average score ${round1(avg)}/10. Strong topics: ${strong.join(', ')||'none'}. Weak topics: ${weak.join(', ')||'none'}. Return JSON {"summary":"...","studyTopics":["..."],"improvementPlan":["..."]}.`,0.4);
  } catch (error) {
    console.warn('Gemini report generation unavailable; using built-in report:', error.message);
    insights={summary:'Report generated from your recorded answer scores. AI-written insights were unavailable.',studyTopics:weak,improvementPlan:['Review the questions with the lowest scores.','Practise explaining each answer with a concrete example.']};
  }
  const overall=Math.round(avg*10);
  const percent=key=>answers.length?Math.round(answers.reduce((a,x)=>a+x[key],0)/answers.length*10):0;
  const details=answered.map(q=>({index:q.order_index,question:q.question_text,topic:q.topic,answer:q.answer_text,score:q.score,technicalScore:q.technical_score,
    clarityScore:q.clarity_score,conceptScore:q.concept_score,correctPoints:jsonList(q.correct_points),missingPoints:jsonList(q.missing_points),suggestions:jsonList(q.suggestions),
    idealAnswer:q.ideal_answer,followUpQuestion:q.follow_up_question,verdict:q.verdict}));
  return {sessionId:s.id,category:s.category,categoryLabel:categories[s.category],difficulty:s.difficulty,mode:s.interview_mode,date:dateIso(s.completed_at||new Date()),
    durationSeconds:s.duration_seconds||0,totalQuestions:s.total_questions,questionsAnswered:answered.length,overallScore:overall,averageScore:round1(avg),
    level:overall>=80?'Advanced':overall>=60?'Intermediate':'Beginner',technicalScore:percent('technical'),clarityScore:percent('clarity'),conceptScore:percent('concept'),
    summary:insights.summary||'',strongTopics:strong,weakTopics:weak,studyTopics:list(insights.studyTopics),improvementPlan:list(insights.improvementPlan),topicBreakdown,details};
}

async function analytics(clientId) {
  const p=await db();
  const [rows]=await p.query("SELECT * FROM interview_sessions WHERE client_id=? AND status='COMPLETED' ORDER BY completed_at",[clientId]);
  const avg=rows.length?rows.reduce((a,s)=>a+Number(s.overall_score),0)/rows.length:0;
  const half=Math.floor(rows.length/2); const delta=rows.length>=2?round1(rows.slice(half).reduce((a,s)=>a+Number(s.overall_score),0)/(rows.length-half)-rows.slice(0,half).reduce((a,s)=>a+Number(s.overall_score),0)/half):null;
  const [categoriesRows]=await p.query("SELECT category,AVG(overall_score) average,COUNT(*) interviews FROM interview_sessions WHERE client_id=? AND status='COMPLETED' GROUP BY category ORDER BY average",[clientId]);
  const [topics]=await p.query(`SELECT q.topic,AVG(a.score) avgScore,COUNT(*) count FROM interview_answers a JOIN interview_questions q ON q.id=a.question_id JOIN interview_sessions s ON s.id=q.session_id WHERE s.client_id=? AND s.status='COMPLETED' GROUP BY q.topic`,[clientId]);
  const mapped=topics.map(t=>({topic:t.topic,avgScore:round1(t.avgScore),count:t.count}));
  const tried=new Set(categoriesRows.map(c=>c.category)); const weakest=categoriesRows[0];
  let recommendedNext={category:'JAVA',label:categories.JAVA,difficulty:'BEGINNER',reason:'You have no completed interviews yet. A short Java warm-up is a good place to start.'};
  if(weakest) recommendedNext={category:weakest.category,label:categories[weakest.category],difficulty:Number(weakest.average)<50?'BEGINNER':Number(weakest.average)<75?'INTERMEDIATE':'ADVANCED',reason:`Your lowest category average is ${round1(weakest.average)} out of 100. Practising it again is the fastest way to improve.`};
  else if(rows.length){const next=Object.keys(categories).find(c=>!tried.has(c)); if(next) recommendedNext={category:next,label:categories[next],difficulty:'BEGINNER',reason:`${categories[next]} is something you have not practised yet.`};}
  return {totalCompleted:rows.length,averageScore:round1(avg),improvementDelta:delta,trend:rows.slice(-30).map(s=>({sessionId:s.id,date:dateIso(s.completed_at),score:s.overall_score,categoryLabel:categories[s.category]})),
    categoryAverages:categoriesRows.map(c=>({category:c.category,label:categories[c.category],averageScore:round1(c.average),interviews:c.interviews})),
    frequentWeakTopics:mapped.filter(t=>t.avgScore<7).sort((a,b)=>b.count-a.count||a.avgScore-b.avgScore).slice(0,8),
    strongTopics:mapped.filter(t=>t.avgScore>=7).sort((a,b)=>b.avgScore-a.avgScore).slice(0,8),recommendedNext};
}

export const config = { api: { bodyParser: false } };

export default async function handler(req, res) {
  const url=new URL(req.url,`https://${req.headers.host||'localhost'}`);
  const path=url.pathname.replace(/^\/api\/?/,'').replace(/\/$/,'');
  const parts=path.split('/').filter(Boolean);
  const method=req.method||'GET';
  const client=String(req.headers['x-client-id']||'').trim();
  const send=(status,data)=>res.status(status).json(data);
  if(method==='OPTIONS') return res.status(204).end();
  try {
    if(path==='health'&&method==='GET') return send(200,{status:'UP',aiConfigured:!!process.env.GEMINI_API_KEY,model:process.env.GEMINI_MODEL||'gemini-3.5-flash-lite'});
    if(!client || client.length>64) return send(400,{message:'A valid X-Client-Id header is required.'});
    const p=await db();
    if(path==='dashboard/stats'&&method==='GET') return send(200,await dashboard(client));
    if(path==='analytics/performance'&&method==='GET') return send(200,await analytics(client));
    if(path==='analytics/ai-insights'&&method==='GET') {
      const a=await analytics(client); if(!a.totalCompleted) return send(400,{message:'Complete at least one interview to get AI insights.'});
      return send(200,await ai(system,`Analyze these mock interview results: ${JSON.stringify(a)}. Return JSON {"summary":"...","frequentWeakTopics":["..."],"improvementNotes":["..."],"recommendedNextInterview":"...","studySuggestions":["..."]}.`,0.4));
    }
    if(path==='interviews'&&method==='GET') return send(200,await history(client));
    if(path==='interviews'&&method==='POST') {
      const body=await readJson(req); const category=body.category; const difficulty=body.difficulty; const mode=body.mode;
      const count=Number(body.numberOfQuestions);
      if(!categories[category]||!['BEGINNER','INTERMEDIATE','ADVANCED'].includes(difficulty)||!['TEXT','VOICE'].includes(mode)||![5,10,15].includes(count)) return send(400,{message:'Choose a valid category, difficulty, mode, and 5, 10, or 15 questions.'});
      if(category==='RESUME'&&!body.resumeText) return send(400,{message:'resumeText is required for a resume interview.'});
      const s={category,difficulty,interview_mode:mode,total_questions:count,resume_text:body.resumeText||'',questions:[]};
      const q=await newQuestion(s,1); const [result]=await p.query('INSERT INTO interview_sessions (client_id,category,difficulty,interview_mode,status,total_questions,started_at,resume_text) VALUES (?,?,?,?,?,?,UTC_TIMESTAMP(6),?)',[client,category,difficulty,mode,'IN_PROGRESS',count,s.resume_text]);
      await p.query('INSERT INTO interview_questions (session_id,order_index,question_text,topic,created_at) VALUES (?,?,?,?,UTC_TIMESTAMP(6))',[result.insertId,1,q.question,q.topic]);
      return send(201,interviewDto(await session(client,result.insertId)));
    }
    if(path==='resume/parse'&&method==='POST') {
      const chunks=[]; for await(const chunk of req) chunks.push(chunk); const raw=Buffer.concat(chunks);
      const boundary=String(req.headers['content-type']||'').match(/boundary=(?:"([^"]+)"|([^;]+))/)?.slice(1).find(Boolean);
      if(!boundary) return send(400,{message:'Upload a PDF file.'});
      const payload=raw.toString('latin1'); const start=payload.indexOf('\r\n\r\n'); const end=payload.lastIndexOf(`\r\n--${boundary}`);
      if(start<0||end<0) return send(400,{message:'Upload a PDF file.'});
      const file=Buffer.from(payload.slice(start+4,end),'latin1'); if(file.length>5*1024*1024) return send(400,{message:'Resume PDF must be smaller than 5 MB.'});
      if(!payload.slice(0,start).toLowerCase().includes('application/pdf')) return send(400,{message:'Only PDF files are accepted.'});
      // Load pdf-parse's bundled worker (and its Node canvas globals) before
      // parsing. The inline worker avoids relying on a file path omitted by
      // Vercel's serverless function packaging.
      const { getData }=await import('pdf-parse/worker');
      const { PDFParse } = await import('pdf-parse');
      PDFParse.setWorker(getData());
      const parser=new PDFParse({data:file});
      let parsed;
      try { parsed=await parser.getText(); } finally { await parser.destroy(); }
      const text=parsed.text.trim(); if(text.length<100) return send(400,{message:'Could not extract enough text. Upload a text-based PDF.'});
      return send(200,{text,charCount:text.length});
    }
    if(parts[0]==='interviews'&&parts.length===2&&method==='DELETE') { await p.query('DELETE FROM interview_sessions WHERE id=? AND client_id=?',[parts[1],client]); return res.status(204).end(); }
    if(path==='interviews'&&method==='DELETE') { await p.query('DELETE FROM interview_sessions WHERE client_id=?',[client]); return res.status(204).end(); }
    if(parts[0]==='interviews'&&parts.length>=2) return await handleSession(req,res,p,client,parts,method);
    return send(404,{message:'Endpoint not found.'});
  } catch(e) {
    console.error('Vercel API error:',e.message);
    return send(e.status||500,{message:e.message||'Something went wrong on the server.'});
  }
}

async function readJson(req) {
  if(req.body && typeof req.body==='object'&&!Buffer.isBuffer(req.body)) return req.body;
  const chunks=[]; for await(const chunk of req) chunks.push(chunk); try{return JSON.parse(Buffer.concat(chunks).toString('utf8'));}catch{return {};}
}

async function handleSession(req,res,p,client,parts,method) {
  const id=parts[1]; const rest=parts.slice(2).join('/'); const s=await session(client,id);
  if(!rest&&method==='GET') return res.status(200).json(interviewDto(s));
  if(rest==='answers'&&method==='POST') {
    const body=await readJson(req); const q=s.questions.find(x=>String(x.id)===String(body.questionId));
    if(!q) throw Object.assign(new Error('Question not found in this interview.'),{status:404});
    if(q.answer_text) throw Object.assign(new Error('This question has already been answered.'),{status:409});
    const a=String(body.answer||'').trim(); if(a.length<2||a.length>6000) throw Object.assign(new Error('Answer must be between 2 and 6000 characters.'),{status:400});
    let out;
    try {
      out=await ai(system,`Evaluate this interview answer. Question: ${q.question_text}\nTopic: ${q.topic}\nCandidate answer: ${a}\nReturn JSON with integer fields score,technicalScore,clarityScore,conceptScore from 0-10; arrays correctPoints,missingPoints,suggestions; strings idealAnswer,followUpQuestion,verdict.`,0.3);
    } catch (error) {
      console.warn('Gemini answer evaluation unavailable; using built-in rubric:', error.message);
      out=builtInEvaluation(a);
    }
    const vals=[clamp(out.score,0,10),clamp(out.technicalScore,0,10),clamp(out.clarityScore,0,10),clamp(out.conceptScore,0,10)];
    await p.query('INSERT INTO interview_answers (question_id,answer_text,score,technical_score,clarity_score,concept_score,correct_points,missing_points,suggestions,ideal_answer,follow_up_question,verdict,submitted_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,UTC_TIMESTAMP(6))',[q.id,a,...vals,JSON.stringify(list(out.correctPoints)),JSON.stringify(list(out.missingPoints)),JSON.stringify(list(out.suggestions)),String(out.idealAnswer||''),String(out.followUpQuestion||''),String(out.verdict||'')]);
    return res.status(200).json({questionId:q.id,score:vals[0],technicalScore:vals[1],clarityScore:vals[2],conceptScore:vals[3],correctPoints:list(out.correctPoints),missingPoints:list(out.missingPoints),suggestions:list(out.suggestions),idealAnswer:out.idealAnswer||'',followUpQuestion:out.followUpQuestion||'',verdict:out.verdict||''});
  }
  if(rest==='next'&&method==='POST') {
    if(s.questions.length>=s.total_questions) throw Object.assign(new Error('All questions have been asked. Finish the interview to see your report.'),{status:409});
    if(s.questions.at(-1)&&!s.questions.at(-1).answer_text) throw Object.assign(new Error('Please answer the current question first.'),{status:409});
    const q=await newQuestion(s,s.questions.length+1); const [r]=await p.query('INSERT INTO interview_questions (session_id,order_index,question_text,topic,created_at) VALUES (?,?,?,?,UTC_TIMESTAMP(6))',[id,s.questions.length+1,q.question,q.topic]);
    return res.status(200).json(questionDto({id:r.insertId,order_index:s.questions.length+1,question_text:q.question,topic:q.topic}));
  }
  if(rest==='coach'&&method==='POST') {
    const body=await readJson(req); const q=s.questions.at(-1); let out;
    try { out=await ai(system,`You are a helpful interview coach. The current interview question is: ${q.question_text}. Candidate asks: ${String(body.message||'').slice(0,1000)}. Answer briefly and explain clearly. Return JSON {"answer":"..."}.`,0.5); }
    catch (error) { console.warn('Gemini coach unavailable:', error.message); out={answer:'Review the question, break it into smaller parts, and explain your reasoning with a concrete example.'}; }
    return res.status(200).json({answer:String(out.answer||'')});
  }
  if(rest==='complete'&&method==='POST') {
    if(!s.questions.some(q=>q.answer_text)) throw Object.assign(new Error('Answer at least one question before finishing the interview.'),{status:400});
    const report=await reportDto(s); const now=new Date();
    await p.query(`INSERT INTO interview_reports(session_id,overall_score,average_score,level,technical_score,clarity_score,concept_score,questions_answered,summary,strong_topics,weak_topics,study_topics,improvement_plan,created_at)
      VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,UTC_TIMESTAMP(6)) ON DUPLICATE KEY UPDATE overall_score=VALUES(overall_score),average_score=VALUES(average_score),level=VALUES(level),technical_score=VALUES(technical_score),clarity_score=VALUES(clarity_score),concept_score=VALUES(concept_score),questions_answered=VALUES(questions_answered),summary=VALUES(summary),strong_topics=VALUES(strong_topics),weak_topics=VALUES(weak_topics),study_topics=VALUES(study_topics),improvement_plan=VALUES(improvement_plan)`,
      [id,report.overallScore,report.averageScore,report.level,report.technicalScore,report.clarityScore,report.conceptScore,report.questionsAnswered,report.summary,JSON.stringify(report.strongTopics),JSON.stringify(report.weakTopics),JSON.stringify(report.studyTopics),JSON.stringify(report.improvementPlan)]);
    await p.query("UPDATE interview_sessions SET status='COMPLETED',completed_at=?,duration_seconds=?,overall_score=? WHERE id=? AND client_id=?",[now,Math.max(0,Math.floor((now-new Date(s.started_at))/1000)),report.overallScore,id,client]);
    return res.status(200).json({...report,date:now.toISOString()});
  }
  if(rest==='report'&&method==='GET') return res.status(200).json(await reportDto(s));
  throw Object.assign(new Error('Endpoint not found.'),{status:404});
}
