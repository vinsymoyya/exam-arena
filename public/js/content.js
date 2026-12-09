export const exams = ['UPSC', 'SSC', 'Railways', 'Banking', 'State PSC', 'Defence'];
const ncert = { title: 'NCERT textbook library', url: 'https://ncert.nic.in/textbook.php' };
const constitution = { title: 'The Constitution of India', url: 'https://www.legislative.gov.in/static/uploads/2025/08/b9a933fb88c0a5afba254256bc55a3f0.pdf' };
const history = { title: 'Rajghat Samadhi Committee chronology', url: 'https://rajghat.gov.in/chronology' };
const rbi = { title: 'RBI monetary policy instruments', url: 'https://www.rbi.org.in/scripts/PublicationsView.aspx?id=23794' };
const neft = { title: 'RBI NEFT FAQ', url: 'https://www.rbi.org.in/commonman/Upload/English/FAQs/PDFs/FAQNEFT20112026.pdf' };
const isro = { title: 'ISRO Chandrayaan-3 mission', url: 'https://www.isro.gov.in/ISRO_EN/Chandrayaan3_Details.html' };
const q = (id, prompt, options, answer, explanation, source, locator) => ({ id, prompt, options, answer, explanation, source: source && { ...source, locator } });

export const episodes = [
  {
    id:'polity', title:'The Constitution Cup', subject:'Indian Polity', difficulty:'Foundations', art:'parliament', colour:'gold', minutes:4,
    exams:['UPSC','SSC','Railways','State PSC','Defence'],
    brief:'Take a seat in Parliament. In this episode, you’ll connect constitutional articles to the jobs they actually do.',
    cue:'Match the article to its function. For example, Article 32 opens the door to the Supreme Court for enforcement of Fundamental Rights.',
    questions:[
      q('p1','Which article guarantees the right to move the Supreme Court to enforce Fundamental Rights?',['Article 14','Article 21','Article 32','Article 44'],2,'Article 32 guarantees the right to move the Supreme Court for enforcement of Part III rights. Article 226 gives High Courts a distinct, broader writ jurisdiction.',constitution,'Articles 32 and 226'),
      q('p2','Which House can a Money Bill be introduced in?',['Lok Sabha','Rajya Sabha','Either House','A joint sitting'],0,'A Money Bill cannot be introduced in Rajya Sabha. After Lok Sabha passes it, Rajya Sabha has 14 days to recommend changes.',constitution,'Articles 109 and 117'),
      q('p3','Where are the Fundamental Duties listed?',['Part III','Part IV','The Tenth Schedule','Part IVA'],3,'Article 51A, in Part IVA, lists Fundamental Duties. Part IV contains the Directive Principles of State Policy.',constitution,'Article 51A'),
      q('p4','What is the maximum permitted gap between two sessions of a House of Parliament?',['Three months','Six months','Nine months','One year'],1,'Article 85 says six months must not intervene between the last sitting of one session and the first sitting of the next.',constitution,'Article 85'),
      q('p5','Which article establishes the Finance Commission?',['Article 148','Article 280','Article 324','Article 368'],1,'Article 280 provides for the Finance Commission. Among its jobs is recommending how certain tax proceeds should be shared between the Union and the states.',constitution,'Article 280'),
      q('p6','Who can decide whether a Bill is a Money Bill when that question arises?',['The President','The Chief Justice of India','The Speaker of the Lok Sabha','The Chairman of the Rajya Sabha'],2,'Article 110(3) assigns this decision to the Speaker of the House of the People (Lok Sabha).',constitution,'Article 110(3)')
    ]
  },{
    id:'quant',title:'The Number Sprint',subject:'Quantitative Aptitude',difficulty:'Foundations',art:'track',colour:'mint',minutes:5,exams:[...exams],
    brief:'Every second counts on the track. Build quick, reliable shortcuts for percentages, speed and ratios.',
    cue:'Keep the base visible. A percentage increase followed by the same percentage decrease uses two different bases.',
    questions:[
      q('q1','A price increases by 20% and then falls by 20%. How does it compare with the original?',['No change','4% lower','4% higher','8% lower'],1,'Start at ₹100. It becomes ₹120 and then ₹96. The second 20% is taken from ₹120.'),
      q('q2','A 180 m train runs at 54 km/h. How long does it take to pass a pole?',['10 seconds','15 seconds','18 seconds','12 seconds'],3,'Multiply 54 by 5/18 to get 15 m/s. To clear a point, the train covers its own length: 180 ÷ 15 = 12 seconds.'),
      q('q3','Two amounts are in the ratio 5:7 and total ₹840. What is the smaller amount?',['₹350','₹420','₹490','₹300'],0,'There are 12 equal parts, each worth ₹70. Five parts are worth ₹350.'),
      q('q4','A can finish a job in 12 days and B in 18 days. How long together at constant rates?',['6 days','8 days','7.2 days','15 days'],2,'Their daily rates total 1/12 + 1/18 = 5/36 of the job. The whole job takes 36/5 = 7.2 days.'),
      q('q5','What is the simple interest on ₹5,000 at 8% per year for 18 months?',['₹400','₹600','₹720','₹900'],1,'Use principal × rate × years. Eighteen months is 1.5 years, so 5,000 × 0.08 × 1.5 = ₹600.'),
      q('q6','The average of five numbers is 18. A sixth number of 30 is added. What is the new average?',['18','19','21','20'],3,'The first five sum to 90. The new total is 120, and 120 ÷ 6 = 20.')
    ]
  },{
    id:'geography',title:'The Map Relay',subject:'Indian Geography',difficulty:'Foundations',art:'mountains',colour:'lilac',minutes:4,exams:['UPSC','SSC','Railways','State PSC','Defence'],
    brief:'Trace India’s rivers, ridges and climate patterns across six quick checkpoints.',
    cue:'Follow the landforms. The Western Ghats force moist air to rise, leaving many places to their east in a rain shadow.',
    questions:[
      q('g1','Into which sea does the Narmada drain?',['Arabian Sea','Bay of Bengal','Red Sea','Andaman Sea'],0,'The Narmada flows west through a rift valley and forms an estuary before reaching the Arabian Sea.',ncert,'India: Physical Environment, Drainage System'),
      q('g2','What name does the Brahmaputra use in Tibet?',['Padma','Tsangpo','Jamuna','Teesta'],1,'In Tibet it is known as the Tsangpo. It enters India in Arunachal Pradesh, where it is known as the Siang or Dihang.',ncert,'India: Physical Environment, Drainage System'),
      q('g3','Which range is the western edge of the Deccan Plateau?',['Aravalli Range','Eastern Ghats','Western Ghats','Shiwaliks'],2,'The Western Ghats run along the western edge of the Deccan Plateau. The Eastern Ghats form a more discontinuous eastern edge.',ncert,'Contemporary India I, Physical Features of India'),
      q('g4','Which Indian state contains the town of Mawsynram?',['Assam','Sikkim','Mizoram','Meghalaya'],3,'Mawsynram is in the Khasi Hills of Meghalaya, where moist monsoon air is lifted by the terrain.',ncert,'Contemporary India I, Climate'),
      q('g5','Which soil is especially associated with cotton cultivation in the Deccan?',['Black soil','Desert soil','Mountain soil','Laterite soil'],0,'Black soil is often called black cotton soil. Its fine clay particles help it retain moisture.',ncert,'Contemporary India II, Resources and Development'),
      q('g6','The Indian Standard Time meridian is which longitude?',['68°7′ E','90° E','82°30′ E','97°25′ E'],2,'Indian Standard Time is based on 82°30′ E, corresponding to UTC+05:30.',ncert,'Contemporary India I, India: Size and Location')
    ]
  },{
    id:'reasoning',title:'The Logic League',subject:'Logical Reasoning',difficulty:'Intermediate',art:'track',colour:'mint',minutes:5,exams:[...exams],
    brief:'Read the pattern, make the pass and keep your chain of reasoning clean.',
    cue:'For sequences, inspect the differences. For deductive questions, accept only what must follow.',
    questions:[
      q('r1','What follows 2, 6, 12, 20, 30 in the pattern n × (n + 1)?',['36','38','40','42'],3,'The terms use n = 1 through 5. The next term is 6 × 7 = 42.'),
      q('r2','All pens are tools. No tools are snacks. What must follow?',['Some pens are snacks','No pens are snacks','All tools are pens','Some snacks are pens'],1,'Any pen is a tool, and the tool and snack sets are disjoint. A pen cannot be a snack.'),
      q('r3','You face north, turn right, then turn 180° clockwise. Which way do you face?',['West','North','East','South'],0,'A right turn from north faces east. A 180° turn faces the opposite direction, west.'),
      q('r4','In a queue, Asha is 8th from the front and 11th from the back. How many people are in the queue?',['17','19','20','18'],3,'Add 8 and 11, then subtract 1 because both ranks count Asha.'),
      q('r5','If CAT becomes DBU by advancing each letter once, what does DOG become?',['CNF','EPH','EQH','FQI'],1,'Move each letter one place forward: D → E, O → P and G → H.'),
      q('r6','A is older than B. C is younger than B. D is older than A. Who is second-oldest?',['D','B','A','C'],2,'The information gives the order D, A, B, C from oldest to youngest.')
    ]
  },{
    id:'history',title:'The Freedom Round',subject:'Modern History',difficulty:'Foundations',art:'parliament',colour:'gold',minutes:4,exams:['UPSC','SSC','Railways','State PSC','Defence'],
    brief:'Follow the Indian freedom movement through movements, places and turning points.',
    cue:'Anchor the events: Champaran in 1917, Dandi in 1930 and Quit India in 1942.',
    questions:[
      q('h1','Where did Gandhi lead a satyagraha on behalf of indigo cultivators in 1917?',['Bardoli','Champaran','Dandi','Chauri Chaura'],1,'Champaran in Bihar is associated with the 1917 satyagraha over the grievances of indigo cultivators.',history,'1917 entries'),
      q('h2','From where did Gandhi set out on the 1930 Salt March?',['Wardha','Porbandar','Sabarmati Ashram','Bombay'],2,'Gandhi left Sabarmati Ashram near Ahmedabad on 12 March 1930 and marched to Dandi to challenge the salt law.',history,'12 March 1930'),
      q('h3','In which year did the Quit India Movement begin?',['1942','1930','1919','1946'],0,'The Quit India resolution was adopted in Bombay in August 1942. The movement followed during the Second World War.',history,'August 1942'),
      q('h4','Which movement did Gandhi suspend after the Chauri Chaura incident?',['Civil Disobedience','Quit India','Home Rule','Non-Cooperation'],3,'Gandhi called off the Non-Cooperation Movement in 1922 in response to the violence at Chauri Chaura.',history,'February 1922'),
      q('h5','What crop was central to the grievance investigated at Champaran?',['Tea','Indigo','Cotton','Jute'],1,'The Champaran dispute concerned the system requiring peasants to grow indigo on part of their land.',history,'April 1917'),
      q('h6','Which two figures signed the pact concluded on 5 March 1931?',['Gandhi and Irwin','Nehru and Mountbatten','Patel and Wavell','Gandhi and Linlithgow'],0,'The Gandhi–Irwin Pact was concluded in March 1931. It paved the way for Gandhi to attend the Second Round Table Conference.',history,'March 1931')
    ]
  },{
    id:'banking',title:'The Rupee Rally',subject:'Banking & Economy',difficulty:'Intermediate',art:'track',colour:'mint',minutes:5,exams:['UPSC','SSC','Railways','Banking','State PSC'],
    brief:'Get comfortable with the institutions and instruments that move money through India’s economy.',
    cue:'Split the terms by purpose: monetary policy manages liquidity and the cost of money, while payment systems move funds.',
    questions:[
      q('b1','Who owns and operates India’s NEFT system?',['SEBI','State Bank of India','Reserve Bank of India','Ministry of Finance'],2,'NEFT is a nationwide centralised payment system owned and operated by the RBI.',neft,'Question 1'),
      q('b2','What does CRR stand for in Indian banking?',['Credit Recovery Rate','Cash Reserve Ratio','Capital Revenue Rule','Currency Repayment Ratio'],1,'The Cash Reserve Ratio refers to the portion of qualifying liabilities that banks hold as cash balances with the RBI.',rbi,'Monetary Policy Tools/Instruments'),
      q('b3','In monetary policy, what typically happens in an RBI open market purchase of government securities?',['Liquidity is injected','Liquidity is withdrawn','Banknotes are cancelled','Income tax rates fall'],0,'The RBI pays for securities, adding money to the banking system. An outright open market sale has the opposite effect.',rbi,'Open Market Operations'),
      q('b4','What is the full form of NEFT?',['National Exchange of Fiscal Transfers','Net Electronic Finance Tool','National Electronic Funds Transfer','National Electronic Fixed Transaction'],2,'NEFT stands for National Electronic Funds Transfer.',neft,'Question 1'),
      q('b5','The policy repo rate is associated with which transaction?',['A bank opens a savings account','RBI lends against eligible collateral under a repurchase agreement','The government collects GST','SEBI approves a public issue'],1,'In a repo, funds are borrowed against securities with an agreement to reverse the transaction later.',rbi,'Repo Rate'),
      q('b6','Which facility allows eligible participants to park funds with RBI without RBI providing collateral?',['Standing Deposit Facility','Marginal Standing Facility','Open market purchase','Policy repo'],0,'The Standing Deposit Facility is a collateral-free liquidity absorption tool.',rbi,'Standing Deposit Facility')
    ]
  },{
    id:'science',title:'The Launch Lab',subject:'General Science',difficulty:'Foundations',art:'mountains',colour:'lilac',minutes:4,exams:['UPSC','SSC','Railways','State PSC','Defence'],
    brief:'From a school lab to the Moon, make the science behind everyday phenomena and space missions stick.',
    cue:'Units are clues: a watt measures power, a joule measures energy and a newton measures force.',
    questions:[
      q('s1','What is the SI unit of power?',['Joule','Pascal','Newton','Watt'],3,'Power is energy transferred per unit time. One watt equals one joule per second.',ncert,'Science, Class IX, Work and Energy'),
      q('s2','Which structure in a plant leaf regulates most gas exchange with the atmosphere?',['Stomata','Root hairs','Petals','Seeds'],0,'Stomata are small pores controlled by guard cells. Carbon dioxide, oxygen and water vapour can pass through them.',ncert,'Science, Class X, Life Processes'),
      q('s3','Which part of Chandrayaan-3 carried the SHAPE scientific payload?',['The rover','The propulsion module','The lander legs','The launch vehicle fairing'],1,'SHAPE was carried aboard the propulsion module. It was designed to study spectral and polarimetric measurements of Earth.',isro,'Propulsion module and payloads'),
      q('s4','Sound from a tuning fork cannot propagate through which medium?',['Water','Air','Steel','Vacuum'],3,'Sound is a mechanical wave. It needs matter to transmit the disturbance, so it cannot travel through a vacuum.',ncert,'Science, Class IX, Sound'),
      q('s5','What does an acidic aqueous solution have at 25 °C?',['pH below 7','pH exactly 7','pH above 7','No hydrogen ions'],0,'At 25 °C, a neutral aqueous solution has pH 7. A lower pH indicates acidity.',ncert,'Science, Class X, Acids, Bases and Salts'),
      q('s6','Which Chandrayaan-3 instrument studies the thermal properties of the lunar near-surface?',['SHAPE','LIBS','ChaSTE','APXS'],2,'ChaSTE is the Chandra’s Surface Thermophysical Experiment on the lander. The propulsion module’s SHAPE observes Earth.',isro,'Lander scientific payloads')
    ]
  },{
    id:'english',title:'The Word Playoffs',subject:'English',difficulty:'Intermediate',art:'parliament',colour:'gold',minutes:4,exams:['SSC','Banking','State PSC','Defence'],
    brief:'Sharpen exam English with short passages, grammar and vocabulary in context.',
    cue:'Check the grammatical subject before choosing a verb. A phrase between the subject and verb can be a distraction.',
    questions:[
      q('e1','Choose the correct verb: “Each of the applicants ___ an admit card.”',['have','has','are having','were having'],1,'The subject is the singular “each”. The nearby plural “applicants” does not change the verb agreement.'),
      q('e2','Choose the most precise synonym for “mitigate” in “mitigate flood damage”.',['Measure','Ignore','Intensify','Reduce'],3,'To mitigate something is to make it less severe. Here it means reducing the damage.'),
      q('e3','Which is the correct passive form of “The panel reviewed the applications”?',['The applications were reviewed by the panel.','The applications are reviewed by the panel.','The applications had reviewed the panel.','The panel was reviewed by the applications.'],0,'The object becomes the subject, and the past tense is preserved with “were reviewed”.'),
      q('e4','Choose the correct preposition: “She is proficient ___ data analysis.”',['on','with','in','for'],2,'“Proficient in” is the standard expression for skill in a field or activity.'),
      q('e5','Choose the correct conditional: “If I had seen the notice, I ___ applied.”',['will have','would have','would','had'],1,'An unreal past condition takes “if + past perfect” and “would have + past participle”.'),
      q('e6','A notice says: “Entries received after 5 p.m. will be considered on the next working day.” What must follow?',['Late entries are automatically rejected.','Every day is a working day.','All entries are considered immediately.','An entry received at 6 p.m. is considered on the next working day.'],3,'The notice specifies delayed consideration for entries received after 5 p.m.; 6 p.m. falls after that cutoff.')
    ]
  }
];
export const officialSources = [
  { title:'UPSC Civil Services', desc:'Preliminary exam syllabus and scheme', url:'https://upsc.gov.in/uploads/2026/05/Civil-Services-Preliminary-Examination-2026-Notice-E.pdf#page=32' },
  { title:'SSC CGL', desc:'Tier I and II scheme and syllabus', url:'https://ssc.gov.in/api/attachment/uploads/masterData/NoticeBoards/Notice_of_adv_cgl_2026.pdf#page=25' },
  { title:'Railway Recruitment Boards', desc:'NTPC undergraduate notice and syllabus', url:'https://www.rrbcdg.gov.in/uploads/2025/07-NTPCUG/072025NTPCUG-CEN.pdf#page=19' },
  { title:'IBPS PO/MT', desc:'Recruitment process and exam pattern', url:'https://www.ibps.in/index.php/management-trainees-xvi/' },
  { title:'TNPSC Group IV', desc:'Example state commission syllabus', url:'https://www.tnpsc.gov.in/static_pdf/syllabus/final_g4_syll_english.pdf#page=1' },
  { title:'UPSC NDA & NA', desc:'Defence entry mathematics and general ability syllabus', url:'https://www.upsc.gov.in/uploads/2026/05/National-Defence-Academy-and-Naval-Academy-Examination-I-2026-Notice-E.pdf#page=18' },
  { title:'NCERT textbooks', desc:'School-level geography, science and mathematics', url:ncert.url },
  { title:'Constitution of India', desc:'Legislative Department reference edition', url:constitution.url },
  { title:'Reserve Bank of India', desc:'Monetary policy tools and instruments', url:rbi.url },
  { title:'ISRO', desc:'Chandrayaan-3 mission and instruments', url:isro.url }
];
