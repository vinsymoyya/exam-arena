const ssc='https://ssc.gov.in/api/attachment/uploads/masterData/NoticeBoards/';
const upsc='https://www.upsc.gov.in/uploads/2026/';
const third='Wrong objective answers lose one-third of the marks assigned to the question.';
const railwayWrong='A wrong CBT answer loses one-third of a mark.';
const bankWrong='A wrong objective answer loses one-quarter of the marks assigned to that question.';
const fixed=points=>'Each wrong answer loses '+points+(points===1?' mark.':' marks.');
const subjects=(points,...names)=>names.map(name=>[name,points]);
const stage=(name,marks,minutes,parts=[],meta={})=>({name,marks,minutes,parts,...meta});
const check=(prompt,correct,other,reason)=>({prompt,correct,other,reason});
const guide=(slug,title,tracks,cycle,url,locator,stages,notes=[],checks=[])=>
  ({id:'pattern-'+slug,title,tracks,cycle,url,locator,stages,notes,checks});

const sscTierOne=['Reasoning','General awareness','Quantitative aptitude','English'];
const mainsCommon=[['Mathematical abilities and reasoning',180],['English and general awareness',180],['Computer knowledge',45]];
const railwayOne=[['General awareness',40],['Mathematics',30],['Reasoning',30]];
const railwayTwo=[['General awareness',50],['Mathematics',35],['Reasoning',35]];
const railwayDeductions={rule:railwayWrong};
const ntpc=(title,slug,cycle,url,graduate)=>guide(slug,title,['rail-entry',...(graduate?[]:['foundation'])],cycle,url,'Recruitment process and CBT scheme',[
  stage('CBT 1',100,90,railwayOne,{questions:100,...railwayDeductions}),
  stage('CBT 2',120,90,railwayTwo,{questions:120,...railwayDeductions}),
  stage('Post-specific screening',null,null,[],{rule:graduate?'The aptitude or typing stage depends on the post.':'Typing applies to the notified clerk and typist posts.'}),
  stage('Document and medical checks',null,null,[],{rule:'Follow the requirements for the post you selected.'})
],['The section distributions are indicative. Check the post-specific rows before booking practice.',
  graduate?'Station Master and other posts flagged for aptitude testing have a separate CBAT; typing applies to specified roles.':'The undergraduate notice specifies typing for Accounts Clerk cum Typist and Junior Clerk cum Typist.']);
const gateByBranch=[
  ['ce','Civil Engineering','gate-ce'],['me','Mechanical Engineering','technical-me'],
  ['ee','Electrical Engineering','technical-ee'],['ec','Electronics and Communication','technical-ec'],
  ['cs','Computer Science and IT','technical-cs']
].map(([code,title,track])=>guide('gate-'+code,'GATE '+title,[track],'GATE 2026',
  'https://gate2026.iitg.ac.in/question-paper-pattern.html','Question Paper Pattern',[
    stage('Computer-based paper',100,180,[['General Aptitude',15],['Engineering Mathematics',13],[title+' questions',72]],
      {questions:65,rule:'Wrong MCQs lose ⅓ on a one-mark item and ⅔ on a two-mark item. MSQ and NAT items carry no negative marks; there is no partial credit for MSQs.'})
  ],['The computer-based paper mixes single-answer MCQ, multiple-select MSQ and numeric-entry NAT items.'],[
    check('Which question type has a wrong-answer deduction in GATE '+code.toUpperCase()+'?','Single-answer MCQ',
      ['Numeric-entry NAT','Multiple-select MSQ','Every question type'],'GATE deducts marks on wrong MCQs only.'),
    check('What is the deduction for a wrong two-mark MCQ in GATE '+code.toUpperCase()+'?','Two-thirds of a mark',
      ['One-third of a mark','One mark','No deduction'],'Two-mark MCQs carry a two-thirds-mark penalty.')
  ]));

export const patternGuides=[
  guide('ssc-mts','SSC MTS and Havaldar',['ssc-entry','foundation'],'SSC MTS and Havaldar 2025',
    ssc+'Notice_of_adv_mts_2025.pdf#page=19','Section 14.5, Computer Based Examination',[
      stage('Session I',120,45,[['Numerical and mathematical ability',60],['Reasoning and problem solving',60]],{questions:40,wrong:0,rule:'Session I has no negative marking.'}),
      stage('Session II',150,45,[['General awareness',75],['English language and comprehension',75]],{questions:50,wrong:1,rule:fixed(1)}),
      stage('Physical tests for Havaldar',null,null,[],{rule:'Havaldar candidates have the physical efficiency and standards tests prescribed by the notice.'})
    ],['Both computer sessions are mandatory. Session I is qualifying; Session II is used for merit under the notice.']),
  guide('ssc-chsl','SSC CHSL',['ssc-entry','foundation'],'SSC CHSL 2026',
    'https://sscmpr.gov.in/newlook/downloads/noticeboard/Notice_of_adv_chsl_2026_07092026.pdf#page=16','Section 13, Scheme of Examination',[
      stage('Tier I',200,60,subjects(50,...sscTierOne),{questions:100,wrong:0.5,rule:'15 minutes per subject. '+fixed(0.5)}),
      stage('Tier II Session I',405,135,mainsCommon,{questions:135,wrong:1,rule:'Computer knowledge is qualifying. '+fixed(1)}),
      stage('Tier II Session II',null,null,[],{rule:'Qualifying skill or typing test; standard times are 15 minutes for DEO and 10 minutes for LDC/JSA.'})
    ],['Tier II objective Sections I and II account for 360 scoring marks. Add the qualifying 45-mark computer test to reach the Session I paper total.']),
  guide('ssc-cgl','SSC CGL',['ssc-cgl'],'SSC CGL 2026',
    ssc+'Notice_of_adv_cgl_2026.pdf#page=25','Sections 13.8 and 13.9, examination scheme',[
      stage('Tier I',200,60,subjects(50,...sscTierOne),{questions:100,wrong:0.5,rule:'15 minutes per subject. '+fixed(0.5)}),
      stage('Tier II Paper I Session I',450,135,[['Mathematics and reasoning',180],['English and general awareness',210],['Computer knowledge',60]],{questions:150,wrong:1,rule:'Computer knowledge is qualifying. '+fixed(1)}),
      stage('Tier II Paper I Session II',null,15,[],{rule:'The qualifying Data Entry Speed Test is part of Paper I.'}),
      stage('Tier II Statistics Paper II',200,120,[],{questions:100,wrong:0.5,rule:'Only for relevant statistical posts. '+fixed(0.5)}),
      stage('Tier II Finance and Economics Paper III',200,120,[],{questions:100,wrong:0.5,rule:'Only for the posts designated in the notice. '+fixed(0.5)})
    ],['Paper I is compulsory. Read the post-specific rules for Paper II and Paper III, and check the qualifying computer knowledge and data-entry requirements.']),
  guide('ssc-cpo','SSC CPO Sub-Inspector',['ssc-cgl','defence'],'SSC Sub-Inspector 2026',
    ssc+'Notice_of_adv_CAPF_2026.pdf','Scheme of Examination and Mode of Selection',[
      stage('Paper I',100,60,subjects(25,...sscTierOne),{questions:100,wrong:0.25,rule:'15 minutes per section. '+fixed(0.25)}),
      stage('Physical tests',null,null,[],{rule:'Physical standards and efficiency tests are qualifying.'}),
      stage('Paper II',320,120,[...subjects(40,...sscTierOne.slice(0,3)),['English comprehension',200]],
        {questions:160,wrong:0.5,rule:'20 minutes for each of the first three sections and 60 minutes for English. '+fixed(0.5)}),
      stage('Medical examination and verification',null,null,[],{rule:'Follow the post-specific eligibility and examination rules.'})
    ],['The 2026 notice uses Paper II for final merit subject to the qualifying stages. Older cycles have a different structure.']),
  guide('ssc-je','SSC Junior Engineer',['ssc-je','technical-me','technical-ee','technical-ec'],'SSC JE 2026',
    ssc+'Notice_of_adv_je_2026.pdf#page=20','Sections 13.1–13.16, examination scheme',[
      stage('Paper I',200,120,[['Reasoning',50],['General awareness',50],['Selected engineering subject',100]],{questions:200,wrong:0.25,rule:'Used for qualifying and shortlisting. '+fixed(0.25)}),
      stage('Paper II',300,120,[['Selected engineering subject',300]],{questions:100,wrong:1,rule:'The notice bases final merit on normalized Paper-II scores. '+fixed(1)})
    ],['Select the discipline and post option in the notice. Civil and structural, mechanical, electrical and other notified post-specific branches use their prescribed technical paper.']),
  ntpc('RRB NTPC Graduate','rrb-ntpc-g','RRB CEN 06/2025',
    'https://rrbchennai.gov.in/downloads/Final-CEN-06-2025-21-10-2025-Publish.pdf#page=18',true),
  ntpc('RRB NTPC Undergraduate','rrb-ntpc-ug','RRB CEN 07/2025',
    'https://www.rrbcdg.gov.in/uploads/2025/07-NTPCUG/072025NTPCUG-CEN.pdf#page=19',false),
  guide('rrb-level-one','RRB Level 1 (Group D)',['rail-entry','foundation'],'RRB CEN 09/2025',
    'https://www.rrbchennai.gov.in/downloads/Final-Detailed-CEN-09-2025-Level-1-updated-on-30-01-2026.pdf#page=28','Recruitment Process, CBT and PET',[
      stage('Computer-based test',100,90,[['General science',25],['Mathematics',25],['Reasoning',30],['General awareness and current affairs',20]],{questions:100,...railwayDeductions}),
      stage('Physical efficiency test',null,null,[],{rule:'The physical efficiency test is qualifying for candidates required to take it.'}),
      stage('Document and medical checks',null,null,[],{rule:'Apply the post-specific medical standards and the rules in the notification.'})
    ],['The CBT section split is indicative, so the actual counts can vary.']),
  guide('rrb-je','RRB Junior Engineer',['rrb-je','technical-me','technical-ee','technical-ec'],'RRB CEN 05/2025',
    'https://www.rrbcdg.gov.in/uploads/2025/05-JE/052025JE-CEN.pdf#page=20','Sections 13.1 and 13.2, CBT stages',[
      stage('CBT 1',100,90,[['Mathematics',30],['Reasoning',25],['General awareness',15],['General science',30]],{questions:100,...railwayDeductions}),
      stage('CBT 2',150,120,[['General awareness',15],['Physics and chemistry',15],['Computers and applications',10],['Environment and pollution control',10],['Technical abilities',100]],{questions:150,...railwayDeductions}),
      stage('Document and medical checks',null,null,[],{rule:'Your qualification and selected post determine the technical group and medical standard.'})
    ]),
  guide('upsc-cse','UPSC Civil Services',['upsc-cse','state-psc'],'UPSC Civil Services 2026',
    upsc+'05/Civil-Services-Preliminary-Examination-2026-Notice-E.pdf#page=25','Sections I and II, Plan and Scheme',[
      stage('Preliminary written exam',400,240,[['General Studies Paper I',200],['General Studies Paper II (CSAT)',200]],
        {rule:'Two two-hour objective papers. CSAT requires 33%; prelims marks do not determine final rank. '+third}),
      stage('Main written merit papers',1750,1260,[['Essay',250],['General Studies I–IV combined',1000],['Optional Subject Papers I and II combined',500]],
        {rule:'Seven descriptive merit papers, three hours each. The two qualifying language papers have separate requirements.'}),
      stage('Personality test',275,null,[],{rule:'The personality-test score is combined with the merit papers.'})
    ],['Final merit is out of 2,025. The Indian-language and English qualifying papers, where applicable, carry 300 marks each and do not count toward merit.'],[
      check('Which prelims paper has a 33% minimum in the UPSC CSE notice?','General Studies Paper II (CSAT)',
        ['General Studies Paper I','Essay','English qualifying paper'],'General Studies Paper II is the qualifying CSAT paper.'),
      check('What is the UPSC CSE final merit total?','2025 marks',['2000 marks','1750 marks','2150 marks'],'Add the 1,750 written merit marks and 275 personality-test marks.')
    ]),
  guide('upsc-ese','UPSC Engineering Services',['upsc-ese','technical-me','technical-ee','technical-ec'],'UPSC ESE 2027',
    upsc+'09/Notif-ESEP-2027-Engl-160926.pdf#page=38','Scheme and syllabus, Stage I–III tables',[
      stage('Stage I Preliminary',500,300,[['General studies and engineering aptitude',200],['Discipline paper',300]],{rule:'Paper I lasts two hours; Paper II lasts three hours. '+third}),
      stage('Stage II Main',600,360,[['Discipline Paper I',300],['Discipline Paper II',300]],{rule:'Two conventional engineering papers of three hours each.'}),
      stage('Stage III Personality test',200,null,[],{rule:'The preliminary, main and personality marks all contribute to final merit.'})
    ],['The same stage framework applies to Civil, Mechanical, Electrical, and Electronics & Telecommunication. Study the syllabus for your selected category. Final merit is out of 1,300.']),
  guide('upsc-nda','UPSC NDA & NA',['defence'],'UPSC NDA & NA II 2026',
    upsc+'06/Notif-NDA-II-2026-Engl-200526.pdf#page=19','Appendix I, scheme of examination',[
      stage('Written objective examination',900,300,[['Mathematics',300],['General Ability Test',600]],{rule:'Each paper lasts two and a half hours. '+third}),
      stage('SSB test and interview',900,null,[],{rule:'The SSB is a separate selection stage.'})
    ],['The written and SSB maxima are 900 each.']),
  guide('upsc-cds','UPSC Combined Defence Services',['defence'],'UPSC CDS II 2026',
    upsc+'06/Notif-CDS-II-2026-Engl-200526.pdf#page=19','Appendix I, academy-specific written schemes',[
      stage('IMA, INA and AFA written route',300,360,subjects(100,'English','General knowledge','Elementary mathematics'),{rule:'Three two-hour objective papers. '+third}),
      stage('Officers Training Academy written route',200,240,subjects(100,'English','General knowledge'),{rule:'An alternative two-paper route. '+third}),
      stage('Academy-specific SSB',null,null,[['IMA, INA or AFA SSB',300],['OTA SSB',200]],{rule:'The SSB maximum equals the corresponding written maximum.'})
    ],['The listed written routes are alternatives. OTA candidates do not sit Elementary Mathematics.'],[
      check('Which CDS route excludes Elementary Mathematics?','Officers Training Academy',['Indian Military Academy','Indian Naval Academy','Air Force Academy'],'The OTA written route contains English and General Knowledge only.')
    ]),
  guide('tnpsc-group-iv','TNPSC Group IV',['state-psc','foundation'],'TNPSC Group IV published scheme',
    'https://tnpsc.gov.in/static_pdf/syllabus/G4_Scheme_Revised_27012022.pdf#page=2','Group IV and VAO scheme table and notes',[
      stage('Single objective paper',300,180,[['Tamil eligibility and scoring',150],['General studies and mental ability combined',150]],{questions:200,rule:'Part A Tamil is 100 questions. Part B contains 75 General Studies and 25 Aptitude/Mental Ability questions.'})
    ],['Part B is evaluated only after the minimum 40% in Part A is met, subject to the applicable notice. The scheme lists 90 marks as the overall minimum qualifying mark.'],[
      check('How many questions in Part B are General Studies?', '75',['25','50','100'],'Part B contains 75 General Studies and 25 Aptitude/Mental Ability items.'),
      check('What is the Part A benchmark before Part B is evaluated?', '40%',['25%','33%','50%'],'The scheme specifies 40% in the Tamil eligibility and scoring component.')
    ]),
  guide('ibps-po','IBPS Probationary Officer',['bank-entry'],'IBPS CRP PO/MT-XVI (2026)',
    'https://www.ibps.in/wp-content/uploads/Detailed-Notification_CRP-PO-XVI_Final_V1_30.06.2026.pdf#page=15','Section D, Structure of the Examination',[
      stage('Preliminary objective test',100,60,[['English',30],['Quantitative aptitude',30],['Reasoning',40]],
        {questions:100,rule:'Each section has 20 minutes and its own qualifying cutoff. '+bankWrong}),
      stage('Main objective test',200,160,[['Reasoning',60],['Banking, economy and financial awareness',60],['English',20],['Data analysis and interpretation',60]],
        {questions:170,rule:bankWrong}),
      stage('Main descriptive test',25,30,[],{questions:2,rule:'English essay and comprehension.'}),
      stage('Personality test',null,null,[],{rule:'The notice requires candidates shortlisted for interview to appear for the personality test.'}),
      stage('Interview',100,null,[],{rule:'The Main examination and interview carry an 80:20 weighting for the combined score.'})
    ],[],[
      check('How are the Main examination and the interview weighted for IBPS PO final merit?','80:20',['50:50','75:25','90:10'],'The Main examination has 80% weight and the interview has 20%.'),
      check('How much does a wrong objective IBPS PO answer cost?','One-quarter of the item’s marks',['One mark for every question','One-third of the item’s marks','No deduction'],'The deduction depends on the marks assigned to the item.')
    ]),
  guide('ibps-csa','IBPS Customer Service Associate',['bank-entry'],'IBPS CRP CSA-XVI (2026)',
    'https://www.ibps.in/wp-content/uploads/Notification_CRP_CSA_XVI-Final.pdf#page=13','Structure of the Examination and Provisional Allotment',[
      stage('Preliminary objective test',100,60,[['English',30],['Numerical ability',35],['Reasoning',35]],
        {questions:100,rule:'Each section has 20 minutes and its own qualifying cutoff. '+bankWrong}),
      stage('Main objective test',200,125,[['General and financial awareness',50],['English',40],['Reasoning',60],['Quantitative aptitude',50]],
        {questions:160,rule:'This is the scheme in the detailed notification. Check the Main information handout for any updates. '+bankWrong}),
      stage('Local language proficiency',null,null,[],{rule:'The local-language requirement applies as specified for the State or Union Territory. Eligible school records can satisfy it.'})
    ],['The Main exam score is used for final merit.']),
  guide('appsc-aee','APPSC AEE Civil',['appsc-aee','irrigation'],'APPSC Notification 27/2026',
    'https://psc.ap.gov.in/Documents/NotificationDocuments/AEE_FINAL_DETAILED_02112026.pdf','Scheme of Examination and Computer Proficiency Test',[
      stage('Paper I',150,150,[['General studies and mental ability',150]],{questions:150,rule:third}),
      stage('Paper II',150,150,[['Civil and mechanical engineering (common paper for Civil posts)',150]],{questions:150,rule:third}),
      stage('Paper III',150,150,[['Technical subject specified by post code',150]],{questions:150,rule:third}),
      stage('Computer Proficiency Test',100,60,[],{rule:'Qualifying practical test.'})
    ],['The three objective papers account for 450 written merit marks. Paper III has a Civil Engineering option for post codes 01, 03, 04 and 07, and a common Civil and Mechanical paper for post codes 02 and 06.'],[
      check('What is the combined written merit maximum for APPSC AEE 27/2026?','450 marks',['300 marks','550 marks','600 marks'],'Three papers contribute 150 marks each. The Computer Proficiency Test is qualifying.'),
      check('What determines the APPSC AEE Paper III syllabus?','The post code',['The test centre','The Paper I score','The quota selected'],'Use the specific Paper III row for your post code.'),
      check('Which APPSC AEE test is practical and qualifying?','Computer Proficiency Test',['Paper I','Paper II','Paper III'],'The Computer Proficiency Test is a separate qualifying stage.')
    ]),
  guide('tgpsc-aee','TGPSC AEE Civil',['tgpsc-aee','irrigation'],'Telangana PSC Notification 12/2022',
    'https://websitenew.tspsc.gov.in/preview/DIRECTRECRUITMENTNOTI/12-2022-AEES-NOTIFN20220916120651.pdf#page=20','Annexure III, Scheme of Examination',[
      stage('Paper I',150,150,[['General studies and general abilities',150]],{questions:150,rule:'Available in English and Telugu.'}),
      stage('Paper II Civil',300,150,[['Degree-level civil engineering',300]],{questions:150,rule:'The concerned-subject paper is in English.'})
    ],['The two objective papers total 450 marks. The technical paper carries two-thirds of the maximum marks.'],[
      check('Which TGPSC AEE paper carries the higher maximum?','Paper II',['Paper I','Both papers carry equal marks','The language paper'],'Both papers have 150 questions, and Paper II carries 300 marks to Paper I’s 150.'),
      check('What is the combined written maximum for TGPSC AEE 12/2022?','450 marks',['300 marks','600 marks','500 marks'],'Paper I is worth 150 and Paper II is worth 300.'),
      check('What level is the TGPSC Civil Engineering Paper II?','Degree level',['Class 10 level','Class 12 level','General aptitude only'],'Annexure III lists the Civil Engineering paper at degree level.')
    ]),
  guide('appsc-ae','APPSC Assistant Engineer (Civil and Environmental)',['state-ae','irrigation'],'APPSC Notification 11/2021',
    'https://s3-ap-south-1.amazonaws.com/adda247jobs-wp-assets-adda247/jobs/wp-content/uploads/sites/9/2021/10/07194547/appsc-ae-notification-2021.pdf#page=17',
    'Commission notice copy, Annexure II, civil paper options',[
      stage('Paper I',150,150,[['General studies and mental ability',150]],{questions:150,rule:third}),
      stage('Technical paper for the post',150,150,[],{questions:150,rule:'Paper II is common Civil and Mechanical engineering for the applicable posts. Post code 03 takes Paper III in Environmental and Civil Engineering. '+third})
    ],['The written exam totals 300 marks. Candidates take Paper I and the technical paper for their post.'],[
      check('Which technical paper does APPSC AE post code 03 use?','Environmental and Civil Engineering',['Electrical Engineering','Electronics and Communication','General Studies and Mental Ability'],'Post code 03 takes the Environmental and Civil Engineering option in the notification.')
    ]),
  guide('kerala-ae','Kerala PSC Assistant Engineer (Civil)',['state-ae','irrigation'],'Kerala PSC Category 537/2025 (July 2026 test)',
    'https://www.keralapsc.gov.in/sites/default/files/2026-06/after_confirmation_july_2026_m1.pdf#page=5',
    'July 2026 examination programme, direct Irrigation recruitment, row 42',[
      stage('Civil engineering written exam',100,90,[],{questions:100,rule:'English-language multiple-choice paper with an OMR answer sheet.'})
    ],['This example covers the direct-recruitment Irrigation paper. Check the category notice and question booklet for conditions on scoring and selection.'],[
      check('What response format does Kerala PSC use for this AE Civil paper?','OMR answer sheet',['Descriptive answer booklet','Live interview only','Computer coding exercise'],'The Commission’s exam programme lists the paper as OMR.'),
      check('Which department is named for Kerala PSC AE category 537/2025?','Irrigation',['Health Services','Kerala Ports','State Housing Board'],'The Commission’s row for category 537/2025 lists direct Irrigation recruitment.')
    ]),
  guide('cert-in-scientist','CERT-In Scientist B',['technical-cs'],'CERT-In Advertisement NIELIT/ICERT/2023/1',
    'https://online-apply.nielit.gov.in/PDF/ICERT2023/ICERT_Full%20Adv2023_SB.pdf#page=4','Sections 3–5, selection and written examination',[
      stage('Written objective exam',120,180,[['Technical area',78],['Generic area',42]],{questions:120,wrong:0.25,rule:fixed(0.25)}),
      stage('Interview',null,null,[],{rule:'Mandatory for shortlisted candidates. Written and interview scores have an 85:15 weighting.'})
    ],[],[
      check('What share of CERT-In Scientist B written questions is technical?','65%',['35%','50%','85%'],'The official scheme allocates 65% of the written questions to the technical area.'),
      check('What is the written-to-interview weighting for CERT-In Scientist B?','85:15',['65:35','80:20','75:25'],'Written marks carry 85% weight, and the interview carries 15%.')
    ]),
  ...gateByBranch
];
