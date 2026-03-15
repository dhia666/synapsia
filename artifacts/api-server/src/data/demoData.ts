export const DEMO_DATA = {
  explanation: {
    topic: "Myocardial Infarction",
    explanation: {
      definition:
        "Myocardial infarction (MI), commonly known as a heart attack, is the irreversible necrosis of myocardial tissue resulting from prolonged ischemia due to sudden occlusion of a coronary artery. It represents the most severe manifestation of coronary artery disease.",
      mechanism:
        "MI most commonly results from rupture of an atherosclerotic plaque within a coronary artery. Plaque rupture exposes the thrombogenic core, triggering platelet aggregation and fibrin clot formation. This leads to partial or complete occlusion of the vessel lumen. Without adequate oxygen delivery, myocytes shift to anaerobic metabolism, ATP depletion occurs within minutes, and irreversible cell death (necrosis) begins within 20–40 minutes. The zone of necrosis expands from the subendocardium (most vulnerable) outward over 3–6 hours.",
      symptoms:
        "Classic presentation includes: severe crushing or pressure-like chest pain radiating to the left arm, jaw, or back; diaphoresis (profuse sweating); dyspnea; nausea and vomiting; and a sense of impending doom. Atypical presentations—more common in women, diabetics, and elderly—may include epigastric pain, fatigue, or syncope. STEMI (ST-elevation MI) causes severe symptoms while NSTEMI may present more subtly.",
      diagnosis:
        "Diagnosis rests on the universal MI definition: rise and/or fall of cardiac biomarkers (preferably troponin) plus ≥1 of: symptoms of ischemia, new ECG changes (ST elevation, LBBB, Q waves), imaging evidence of new wall motion abnormality, or intracoronary thrombus on angiography. Key tests: 12-lead ECG (shows ST elevations in STEMI), serial troponin I/T measurements at 0h and 3h, echocardiography for wall motion, and urgent coronary angiography.",
      treatment:
        "STEMI management: immediate dual antiplatelet therapy (aspirin + P2Y12 inhibitor), anticoagulation, and primary PCI within 90 minutes (door-to-balloon time). If PCI unavailable within 120 min, fibrinolytic therapy. Post-MI: beta-blockers, ACE inhibitors/ARBs, statins, dual antiplatelets for 12 months. NSTEMI: risk-stratify using TIMI/GRACE scores; early invasive strategy for high-risk. Medical therapy: anticoagulation, antiplatelets, beta-blockers.",
      takeaway:
        "Time is muscle — every minute of coronary occlusion means more myocardial cells die. The single most important intervention is rapid restoration of blood flow. Remember the MONA-B mnemonic for initial management: Morphine (for pain), Oxygen, Nitrates, Aspirin, Beta-blockers. Always check troponin and ECG immediately in any patient with chest pain.",
    },
    generatedAt: new Date().toISOString(),
  },

  clinicalCase: {
    topic: "Myocardial Infarction",
    specialty: "cardiology",
    difficulty: "intermediate",
    case: {
      patientAge: 58,
      patientGender: "male",
      chiefComplaint: "Sudden onset severe crushing chest pain radiating to the left arm, started 2 hours ago",
      historyOfPresentIllness:
        "Mr. A.B., a 58-year-old male with a known history of hypertension and type 2 diabetes, presents to the emergency department with a 2-hour history of severe, crushing chest pain rated 9/10, radiating to his left arm and jaw. The pain started suddenly while he was climbing stairs. It is associated with profuse diaphoresis, nausea, and shortness of breath. He took two antacid tablets thinking it was heartburn with no relief. He denies any previous episodes of similar pain.",
      pastMedicalHistory:
        "Hypertension (on amlodipine 5mg), Type 2 Diabetes Mellitus (on metformin 1g BD), Hyperlipidemia (not on statin — non-compliant). Smokes 1 pack/day for 30 years. Family history: father died of heart attack at age 62.",
      examinationFindings:
        "Vitals: BP 160/95 mmHg, HR 105 bpm (regular), RR 22/min, SpO2 92% on room air, T 37.1°C. General: diaphoretic, pale, anxious, in obvious distress. Cardiovascular: JVP not elevated, normal heart sounds, no murmurs. S4 gallop present. Respiratory: bilateral air entry, fine bibasal crackles. Abdomen: soft, non-tender. ECG: ST elevation 3mm in leads II, III, aVF. ST depression in I, aVL. Posterior wall involvement suspected.",
      likelyDiagnosis:
        "Inferior STEMI (ST-Elevation Myocardial Infarction) — likely due to right coronary artery (RCA) occlusion, supported by the inferior ST elevations, reciprocal changes in lateral leads, and high-risk clinical profile (diabetes, hypertension, smoking, family history). Urgent primary PCI is indicated.",
      reflectionQuestions: [
        "What is the significance of the reciprocal ST depression in leads I and aVL in the context of inferior ST elevation?",
        "Why should right-sided ECG leads (V3R, V4R) be performed in this patient, and what would you expect to find?",
        "What is the door-to-balloon time target for STEMI management, and what are the consequences of delay?",
        "How does diabetes mellitus affect the presentation and prognosis of acute myocardial infarction?",
        "Calculate this patient's TIMI risk score and explain what it means for his management.",
      ],
    },
    generatedAt: new Date().toISOString(),
  },

  flashcards: {
    topic: "Myocardial Infarction",
    flashcards: [
      {
        id: "1",
        front: "What is the time threshold for irreversible myocardial cell death after coronary occlusion?",
        back: "Irreversible necrosis begins after 20–40 minutes of complete ischemia. The 'wavefront phenomenon' describes necrosis spreading from subendocardium to epicardium over 3–6 hours.",
      },
      {
        id: "2",
        front: "What ECG changes define STEMI?",
        back: "New ST elevation at J-point: ≥2mm in V2-V3 (males) or ≥1.5mm (females), OR ≥1mm in ≥2 contiguous limb leads. Also new LBBB or posterior MI patterns.",
      },
      {
        id: "3",
        front: "What is the first-line biomarker for MI and its time course?",
        back: "High-sensitivity Troponin I or T. Rises within 2–4 hours, peaks at 12–24 hours, returns to normal in 10–14 days. Serial measurements at 0h and 3h are gold standard.",
      },
      {
        id: "4",
        front: "Name the coronary artery most commonly involved in inferior STEMI",
        back: "Right Coronary Artery (RCA) in ~80% of cases. Supplies SA node, AV node, inferior/posterior LV wall. Always check right-sided leads (V3R, V4R) for RV infarction.",
      },
      {
        id: "5",
        front: "What is the door-to-balloon time target for primary PCI in STEMI?",
        back: "≤90 minutes from first medical contact. If primary PCI is unavailable within 120 minutes, fibrinolytic therapy should be given within 30 minutes (door-to-needle time ≤30 min).",
      },
      {
        id: "6",
        front: "List the 5 components of the post-MI secondary prevention regimen",
        back: "1. Aspirin (75mg lifelong) 2. P2Y12 inhibitor (clopidogrel/ticagrelor × 12 months) 3. Statin (high-intensity, e.g. atorvastatin 80mg) 4. Beta-blocker 5. ACE inhibitor/ARB (especially if EF <40%)",
      },
      {
        id: "7",
        front: "What are Killip classes and why do they matter in MI?",
        back: "Killip classification grades heart failure severity in MI: I=No HF, II=S3/crackles, III=Pulmonary edema, IV=Cardiogenic shock. Higher class = worse prognosis. Class IV mortality ~80%.",
      },
      {
        id: "8",
        front: "What is Dressler syndrome and when does it occur?",
        back: "Post-MI pericarditis (autoimmune). Occurs 2–10 weeks after MI. Features: pleuritic chest pain, fever, pericardial friction rub, elevated ESR. Treat with NSAIDs ± colchicine.",
      },
      {
        id: "9",
        front: "Why is right ventricular infarction a clinical emergency?",
        back: "RV infarction causes right heart failure with low cardiac output but without pulmonary congestion. Nitrates and diuretics are CONTRAINDICATED (preload-dependent). Treatment: IV fluids, reperfusion. Suspect with inferior STEMI + hypotension + clear lungs.",
      },
      {
        id: "10",
        front: "What is the mechanism of action of dual antiplatelet therapy (DAPT) in ACS?",
        back: "Aspirin: irreversibly inhibits COX-1, blocking thromboxane A2-mediated platelet aggregation. P2Y12 inhibitors (clopidogrel, ticagrelor, prasugrel): block ADP receptor on platelets, preventing fibrinogen binding and aggregation. Together they provide synergistic antiplatelet effect.",
      },
    ],
    generatedAt: new Date().toISOString(),
  },

  animationPlan: {
    prompt: "Show how a heart attack happens",
    plan: {
      scenario: "myocardial_infarction",
      organSystem: "Cardiovascular System",
      structures: [
        "Left coronary artery",
        "Left anterior descending artery",
        "Atherosclerotic plaque",
        "Platelet thrombus",
        "Myocardium",
        "Cardiac muscle fibers",
      ],
      labels: [
        "Coronary artery occlusion",
        "Zone of ischemia",
        "Zone of injury",
        "Zone of infarction (necrosis)",
      ],
      animationSteps: [
        {
          step: 1,
          description: "Zoom into coronary artery showing atherosclerotic plaque buildup over years",
          duration: "4s",
        },
        {
          step: 2,
          description: "Plaque cap ruptures, exposing lipid core to bloodstream",
          duration: "3s",
        },
        {
          step: 3,
          description: "Platelets aggregate at rupture site forming white thrombus",
          duration: "4s",
        },
        {
          step: 4,
          description: "Complete vessel occlusion as thrombus grows — blood flow ceases",
          duration: "3s",
        },
        {
          step: 5,
          description: "Ischemic cascade begins: ATP depletion, cell swelling, loss of contractility",
          duration: "5s",
        },
        {
          step: 6,
          description: "Zone of necrosis expands from subendocardium outward (wavefront phenomenon)",
          duration: "5s",
        },
      ],
      cameraFocus: "Left anterior descending artery and anterior wall of left ventricle",
      educationalSummary:
        "A heart attack (myocardial infarction) occurs when a coronary artery is suddenly blocked, cutting off oxygen supply to the heart muscle. The blockage typically results from rupture of a cholesterol-filled plaque followed by rapid clot formation. Without oxygen, heart muscle cells begin dying within 20-40 minutes. The earlier the artery is reopened (through PCI or thrombolytics), the more heart muscle can be saved — this is why 'time is muscle' is the cardinal rule in MI management.",
    },
    supported: true,
    generatedAt: new Date().toISOString(),
  },
};
