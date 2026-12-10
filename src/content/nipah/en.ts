import { NIPAH_EN_PATH, NIPAH_KN_PATH, NIPAH_REFERENCES, type NipahContent } from "./types";

/**
 * Medically approved English copy (Developer Pack V3), kept word for word, except
 * "publishes this proposed educational resource" → "publishes this educational resource"
 * (the word "proposed" only made sense before publication).
 */
export const NIPAH_EN: NipahContent = {
  lang: "en-IN",
  path: NIPAH_EN_PATH,
  altPath: NIPAH_KN_PATH,
  altLabel: "ಈ ಲೇಖನವನ್ನು ಕನ್ನಡದಲ್ಲಿ ಓದಿ (Read in Kannada)",
  seoTitle: "Nipah Virus: Symptoms, RT-PCR, Prevention | QXL Bengaluru",
  metaDescription:
    "Learn Nipah virus warning signs, transmission, RT-PCR diagnosis, treatment and prevention, with the Telangana update and 33 FAQs. Know when to seek urgent care.",
  title: "Nipah Virus Infection: Symptoms, Warning Signs, Diagnosis, Treatment and Prevention in India",
  kicker: "Infectious diseases · Public health · Molecular diagnostics",
  breadcrumb: { home: "Home", homeHref: "/", blog: "Blog", blogHref: "/blog", current: "Nipah virus" },
  evidenceLine: "Prepared for QXL Diagnostics Super Speciality Lab, Bengaluru · Evidence checked: 9 December 2026",
  review: { heading: "Medically reviewed and approved by" },
  intro:
    "Nipah can start with symptoms similar to a common viral fever. The important signals are worsening neurological or respiratory symptoms and a credible exposure history. Learn how to recognize urgent signs, how authorized diagnosis works and how to protect families and healthcare workers.",
  emergency: {
    heading: "Emergency warning: do not wait for a test",
    text: "Fever with confusion, marked drowsiness, seizures, collapse or severe difficulty breathing needs immediate hospital assessment. Disclose any possible Nipah exposure before arrival. Do not go to a routine diagnostic centre or request home collection if Nipah is suspected.",
    button: "Emergency help: 112",
  },
  imageAlt:
    "Nipah virus awareness graphic listing confusion, severe drowsiness, seizures and breathing difficulty as urgent warning signs.",
  summaryBox: {
    heading: "ಕನ್ನಡದಲ್ಲಿ ಮುಖ್ಯ ಮಾಹಿತಿ",
    lang: "kn",
    text: "ನಿಪಾ ವೈರಸ್ ಸೋಂಕಿನ ಆರಂಭದಲ್ಲಿ ಜ್ವರ, ತಲೆನೋವು, ವಾಂತಿ ಅಥವಾ ಕೆಮ್ಮು ಕಾಣಿಸಿಕೊಳ್ಳಬಹುದು. ಗೊಂದಲ, ಅತಿಯಾದ ನಿದ್ರೆ, ಸೆಳೆತ (ಫಿಟ್ಸ್), ಪ್ರಜ್ಞೆ ತಪ್ಪುವುದು ಅಥವಾ ಉಸಿರಾಟದ ತೊಂದರೆ ಕಂಡುಬಂದರೆ ತಕ್ಷಣ ತುರ್ತು ವೈದ್ಯಕೀಯ ನೆರವು ಪಡೆಯಿರಿ. ಸೋಂಕಿತ ವ್ಯಕ್ತಿಯ ಸಂಪರ್ಕ ಅಥವಾ ಸಂಭವನೀಯ ಸೋಂಕಿನ ಇತಿಹಾಸವನ್ನು ಆಸ್ಪತ್ರೆಗೆ ಮುಂಚಿತವಾಗಿ ತಿಳಿಸಿ. ನಿಪಾ ಸೋಂಕಿನ ಅನುಮಾನವಿದ್ದರೆ ಸಾಮಾನ್ಯ ಲ್ಯಾಬ್‌ಗೆ ಅಥವಾ ಮನೆ ಮಾದರಿ ಸಂಗ್ರಹಣೆಗೆ ಹೋಗಬೇಡಿ. ಆರೋಗ್ಯ ಇಲಾಖೆಯ ಸೂಚನೆಗಳನ್ನು ಪಾಲಿಸಿ. ತುರ್ತು ಸಹಾಯ: 112.",
  },
  tocLabel: "On this page",
  sections: [
    {
      id: "telangana-update",
      heading: "Telangana Nipah outbreak: what is known on 9 December 2026",
      body: `The Ministry of Health and Family Welfare reported that initial infections were confirmed on 2 December 2026. Its 7 December communication describes an outbreak response involving national and state teams, expanded diagnostic support and investigation of transmission chains. [4]

Reuters and the Times of India reported six confirmed infections and four deaths on 9 December. Later reporting cited district bulletins with a different distinction between confirmed and suspected deaths. These figures are a dated news snapshot, not an official consolidated live count. The source of the outbreak should not be presumed before investigation is complete. [5–7]

India has previously investigated Nipah outbreaks in West Bengal and Kerala, including events in 2026. A report from another state does not mean that every fever in Bengaluru is Nipah. People should follow current district and state health advisories, especially if they have a relevant exposure. [8,9,12]`,
    },
    {
      id: "what-is-nipah",
      heading: "What is Nipah virus and why is it serious?",
      body: `Nipah virus (NiV) is an enveloped RNA virus in the genus Henipavirus, family Paramyxoviridae. It is a zoonotic pathogen: infection can cross from animals into humans. Fruit bats of the family Pteropodidae are natural reservoir hosts. Infection may involve the respiratory tract, central nervous system and other organs.

The danger is not that every infected person develops the same symptoms, but that a seemingly uncomplicated illness can deteriorate into encephalitis (inflammation of the brain), respiratory failure or critical systemic disease. A history of exposure can therefore be as important as the initial fever pattern.

WHO estimates historical case fatality at about 40–75%, with substantial variation across outbreaks. This is not a prediction of an individual patient’s prognosis; differences in case detection, care access and outbreak characteristics affect the estimate. [1,12]`,
    },
    {
      id: "transmission",
      heading: "How Nipah spreads — and what does not establish exposure",
      body: `Infection may follow contact with infected animals or their secretions, ingestion of food contaminated by infected bats, or close contact with an infected person’s secretions. Unprotected caregiving and healthcare contact are important transmission settings. [1–3]

In South Asia, unprocessed date palm sap contaminated by bats has been an established risk in some outbreaks. The Malaysian outbreak historically involved pigs as an intermediate host. The precise route in a new cluster needs epidemiological confirmation.

Living near a tree, seeing a bat outdoors, eating properly handled fruit or visiting an entire state does not by itself establish a high-risk exposure. Avoid touching bats, injured wildlife and sick animals; do not harm or attempt to eliminate bat populations. Authorities should assess unusual animal illness.`,
    },
    {
      id: "symptoms",
      heading: "Early symptoms, incubation and progression",
      body: `WHO describes a usual interval of 3–14 days between infection and illness, with uncommon longer intervals. The monitoring period assigned by health authorities depends on the exposure and current protocol; it should not be shortened because an individual feels well. [1]

At the beginning, fever, headache, weakness, muscle discomfort, nausea or vomiting can resemble many other infections. Cough or respiratory symptoms may also occur. Some infections have little or no obvious illness. The absence of an early neurological symptom is not reassuring after a credible exposure.

The clinical course is variable. Worsening alertness, disorientation, seizures or respiratory distress can develop, sometimes rapidly. Not every patient passes through these stages, and a symptom checklist cannot diagnose or exclude Nipah. [2,3]`,
    },
    {
      id: "emergency-signs",
      heading: "When fever becomes an emergency",
      body: `Immediate emergency assessment is needed for new confusion, inability to stay awake, a seizure, collapse, severe breathlessness or reduced consciousness. These signs can indicate dangerous conditions even when Nipah is not the cause.

Call 112 in India if emergency transport is required. Tell the dispatcher and receiving hospital about any suspected Nipah exposure before arrival. Do not delay emergency care for a laboratory report or an online consultation. If fever develops after a credible exposure, contact the designated public health service or a hospital promptly even without severe symptoms. [2,11]

While awaiting medical help, minimize close contact, avoid sharing utensils and follow instructions from the emergency team. Do not attempt to force oral fluids or medicines into a person who is not fully alert.`,
    },
    {
      id: "differential",
      heading: "Nipah versus common fever and encephalitis causes",
      body: `Dengue, influenza, COVID-19, malaria, scrub typhus, leptospirosis, bacterial meningitis, Japanese encephalitis and herpes simplex encephalitis can overlap with parts of the presentation. Other local infections and non-infectious causes of altered consciousness must also be considered.

Clinical evaluation may include geography, season, travel, contact history, neurological examination, oxygenation and targeted investigations. A low platelet count, elevated liver enzymes or raised inflammatory markers are not specific for Nipah. A positive result for an alternative pathogen does not automatically exclude a concurrent illness when epidemiological suspicion remains.

Clinicians should investigate time-critical alternatives and initiate appropriate care while coordinating safe testing and isolation; an encephalitis workup must not be delayed by waiting for a single pathogen result.`,
    },
    {
      id: "diagnosis",
      heading: "Laboratory diagnosis: why RT-PCR matters",
      body: `RT-PCR detects viral RNA and is central to confirming acute Nipah infection. Depending on the patient and disease stage, designated laboratories may request respiratory specimens, blood, urine or cerebrospinal fluid. Antibody testing, typically using a validated ELISA, may complement molecular findings. [1,2,8]

Appropriate specimen choice, illness timing, validated assay performance and transport conditions all influence interpretation. A negative result is not an absolute exclusion if collected too early, if the specimen is unsuitable or if the clinical suspicion is substantial. Repeat testing and interpretation belong to the designated clinical and public health team.

Lumbar puncture is a clinician-led decision, not a routine collection-centre procedure. It may be unsafe in certain critically ill patients and should not be performed solely to obtain a Nipah result without assessing clinical contraindications.

Routine investigations such as CBC, renal and hepatic function, electrolytes, glucose and blood gas assessment may assist management when performed through approved hospital pathways. They assess physiological disturbance, not the identity of the virus. Ordinary respiratory PCR panels and general viral fever packages must not be described as Nipah tests.`,
    },
    {
      id: "biosafety",
      heading: "Laboratory biosafety and QXL referral policy",
      body: `Nipah-suspected specimens pose a serious occupational risk. Collection, referral, transport, processing and testing must follow instructions from public health authorities and the designated receiving laboratory. Untreated infectious material requires the highest level of containment for laboratory testing; institutions must use approved risk assessments, validated methods and authorized facilities. [1,10]

For hospital laboratory teams: promptly notify the treating team, infection control lead and relevant surveillance authorities; avoid routine specimen routing until authorized instructions have been received. Maintain confidential documentation and traceability within the approved referral pathway. Follow institutional exposure reporting and waste-management policies.

QXL’s general molecular diagnostics capability and laboratory accreditation do not establish authorization to test Nipah. This article does not advertise a Nipah test, booking, price, turnaround time, collection service or accredited scope. Patients with suspected infection should not visit routine QXL centres or arrange home collection; they should use the hospital/public health pathway.`,
    },
    {
      id: "treatment",
      heading: "Treatment, prognosis and follow-up",
      body: `Care is hospital-based. Clinicians assess airway, breathing, circulation, consciousness and organ function, and provide appropriate oxygenation, fluid management, seizure care and intensive monitoring. Critical care may include ventilatory or other organ support when indicated. [1,2]

As of the evidence review, no Nipah-specific treatment or vaccine is established as a licensed standard of care in the cited guidance. Candidate antivirals, monoclonal antibodies and vaccines remain research or investigational options; availability through a study or special pathway is not proof of efficacy. Do not self-medicate with an antiviral or antibiotic to prevent Nipah.

Survivors may need neurological, cognitive, psychological and rehabilitation assessment. Recovery is individualized, and new or recurrent neurological symptoms after discharge should prompt urgent reassessment. [1,3]`,
    },
    {
      id: "prevention",
      heading: "Prevention for Bengaluru and other communities",
      body: `Choose clean, intact fruit, wash it under safe running water and peel when appropriate; discard fruit showing signs of animal bites or contamination. Avoid raw date palm sap and other products known to have been exposed to bats. Do not handle bats or sick animals without appropriate professional arrangements. [1,3]

Wash hands regularly, avoid unprotected close contact with someone suspected of infection and follow instructions for household contacts. A mask alone is not a complete protection strategy. Follow official food and travel advice for affected locations rather than forwarding unverified claims about all fruit, animals or travellers.

If a public health team identifies you as a contact, provide accurate information and follow their instructions for monitoring, isolation or quarantine. Do not independently decide to end follow-up based on a home test or a single symptom-free day.`,
    },
    {
      id: "hospital-response",
      heading: "Hospital infection prevention and public health response",
      body: `Healthcare facilities should triage possible cases early, isolate them from routine patient flow and alert the designated infection prevention team. Staff must follow facility protocols and current national guidance for personal protection, environmental hygiene, patient transport and exposure follow-up.

WHO recommends contact and droplet precautions for suspected or confirmed cases, with airborne precautions for aerosol-generating procedures; local protocols may require additional measures. Family visits and caregiving should be managed by the treating facility. [1,2]

Contact tracing, case investigation and authorized diagnostic referral help public health teams interrupt transmission. Hospitals should preserve confidentiality, provide accurate staff communication and avoid stigmatizing families or communities.`,
    },
    {
      id: "research",
      heading: "Research: established care versus emerging science",
      body: `Active research includes vaccine candidates, neutralizing antibodies, antiviral candidates, improved diagnostics and surveillance across human and animal health. These are scientifically important, but evidence from cell studies, animal models or early human trials should not be treated as proof of routine clinical benefit.

For clinicians, the useful distinction is between validated diagnostic pathways and supportive care available now, versus investigational interventions that need regulatory authorization, ethical oversight and clinical evidence. Review the latest WHO, ICMR and national recommendations before considering any research-based intervention.`,
    },
    {
      id: "bengaluru-today",
      heading: "What should people in Bengaluru do today?",
      body: `Do not panic or seek indiscriminate screening simply because an outbreak has been reported elsewhere. If you have ordinary fever without a known exposure, arrange appropriate medical evaluation according to severity. If you have a potential contact or exposure, disclose it before visiting any health facility.

For warning signs, go through emergency services and call ahead where possible. For an identified exposure without symptoms, seek advice from the district surveillance team or the designated hospital and follow its instructions. This page is educational, not a live outbreak dashboard or a diagnostic decision tool.

QXL Diagnostics Super Speciality Lab, Bengaluru, publishes this educational resource to improve laboratory literacy and promote safe clinical referral. For unrelated routine services, use the main QXL website only after the treating team has excluded the need for a special infection-control pathway.`,
    },
  ],
  faqHeading: "33 frequently asked questions",
  faqs: [
    { q: "What is Nipah virus?", a: "Nipah is a zoonotic RNA virus that can cause illness involving the brain, lungs and other organs. It can spread from infected animals to humans and between people." },
    { q: "Why is Nipah virus dangerous?", a: "It can cause rapidly progressive encephalitis and serious breathing problems. Severe disease requires hospital care; early symptoms alone do not predict the final severity." },
    { q: "What is the current Telangana Nipah outbreak update?", a: "On 9 December 2026, Reuters and Times of India reported six confirmed cases and four deaths. Other district reporting used different confirmed and suspected counts. Check the latest official state or national bulletin before relying on these numbers. [4–7]" },
    { q: "Has Nipah occurred in India before?", a: "Yes. India has documented outbreaks including in West Bengal and Kerala, and the Union Health Ministry confirmed initial Telangana cases in December 2026. [4,8,9]" },
    { q: "Is Nipah virus spreading in Bengaluru?", a: "This article does not establish local transmission in Bengaluru. Consult current Karnataka and district health advisories. A Telangana outbreak does not prove that a Bengaluru resident is infected." },
    { q: "What are the first symptoms of Nipah virus infection?", a: "Fever, headache, tiredness, vomiting and sometimes cough may occur. These symptoms overlap with common infections; exposure history and clinical assessment are important." },
    { q: "What are the emergency warning signs?", a: "Confusion, unusual drowsiness, seizures, collapse, severe breathlessness or reduced consciousness need emergency assessment. Call ahead and disclose any suspected exposure." },
    { q: "How long after exposure can symptoms appear?", a: "WHO describes a typical incubation of 3–14 days, with rare longer intervals. Follow the monitoring period assigned by health authorities rather than relying on this range alone. [1]" },
    { q: "Can Nipah infection be asymptomatic?", a: "Yes, infection without obvious symptoms is possible. Identified contacts should follow public health instructions even if they feel well." },
    { q: "Does every patient with Nipah develop encephalitis?", a: "No. Clinical presentations vary; some have predominantly respiratory illness, neurological disease or a combination. A clinician must assess suspected cases." },
    { q: "How is Nipah transmitted from animals?", a: "Contact with infected animals or contaminated food and secretions can transmit infection. Fruit bats are reservoir hosts; other animals may play a role in certain outbreaks." },
    { q: "Can Nipah spread from one person to another?", a: "Yes. Close unprotected contact with infected people or their secretions can spread the virus, especially during caregiving or healthcare exposure." },
    { q: "Can eating fruit cause Nipah?", a: "Fruit contaminated by infected animals can be a risk. Choose undamaged fruit, wash and peel appropriately, and discard visibly bitten or contaminated fruit. There is no basis for avoiding all fruit." },
    { q: "Is raw date palm sap safe during a Nipah outbreak?", a: "Avoid unprocessed sap that may have been contaminated by bats. Follow local food safety instructions; WHO recommends boiling freshly collected date palm juice. [1]" },
    { q: "Can mosquitoes spread Nipah virus?", a: "Mosquito bites are not an established route of Nipah transmission. Continue mosquito prevention for other diseases such as dengue and malaria." },
    { q: "Does Nipah spread exactly like COVID-19?", a: "No. Transmission patterns differ. Nipah can spread during close contact and healthcare exposure; infection-control measures must follow Nipah-specific guidance rather than assumptions about COVID-19." },
    { q: "How can I distinguish Nipah from dengue or influenza?", a: "Symptoms overlap and cannot reliably distinguish them. Exposure history, examination and clinician-directed laboratory tests guide diagnosis." },
    { q: "Which test confirms Nipah virus infection?", a: "Validated RT-PCR performed through the designated laboratory network is a principal test for acute infection. Authorities determine the appropriate confirmation pathway. [1,2]" },
    { q: "Which specimens may be used for Nipah testing?", a: "The reference laboratory may request respiratory specimens, blood, urine or cerebrospinal fluid according to clinical stage and protocol. Do not collect or transport suspected specimens independently." },
    { q: "Can a negative Nipah RT-PCR rule out infection?", a: "Not always. Timing, sample suitability and test performance matter. Clinicians and public health teams decide whether further testing is required." },
    { q: "What is the role of Nipah IgM or IgG testing?", a: "Validated antibody assays may support diagnosis in appropriate phases of illness. Interpretation depends on timing, assay characteristics and the reference laboratory’s algorithm." },
    { q: "Can CBC, CRP or liver function tests diagnose Nipah?", a: "No. They may help assess severity and organ function but cannot identify Nipah infection or reliably exclude it." },
    { q: "Can a routine respiratory viral panel detect Nipah?", a: "Do not assume so. A panel detects only its validated target organisms; specific authorized Nipah testing is required when indicated." },
    { q: "Is Nipah testing available at QXL Diagnostics?", a: "Nipah testing authorization and test scope at QXL have not been verified for this article. Suspected cases must use designated public health and hospital referral services, not routine QXL collection." },
    { q: "Can I book a home collection for suspected Nipah?", a: "No. Do not arrange routine home or walk-in specimen collection for suspected Nipah. Contact the designated hospital or public health team before any collection is arranged." },
    { q: "What treatment is available for Nipah?", a: "Hospital treatment focuses on supportive care, management of neurological and respiratory complications and critical organ support as needed. No self-treatment regimen is recommended." },
    { q: "Is there a cure or approved Nipah vaccine?", a: "The cited WHO guidance does not identify an approved Nipah-specific drug or vaccine. Research candidates are being developed; check updated regulatory and clinical guidance. [1]" },
    { q: "Do antibiotics or common antiviral medicines prevent Nipah?", a: "There is no established self-administered preventive regimen using these medicines. Antibiotics do not treat the virus, although clinicians may use them for separate bacterial indications." },
    { q: "What is the survival rate of Nipah infection?", a: "Outcomes vary. WHO estimates historical case fatality at 40–75%; this is not an individual prognosis and cannot be applied directly to every outbreak. [12]" },
    { q: "Can survivors develop long-term problems?", a: "Yes. Some survivors experience persistent neurological or cognitive difficulties. Follow-up and rehabilitation may be needed; recurrent neurological symptoms warrant urgent assessment." },
    { q: "How can healthcare workers protect themselves?", a: "Use early triage, isolation, appropriate PPE and facility-approved infection-control procedures. Aerosol-generating procedures require additional respiratory precautions under applicable guidance." },
    { q: "Should everyone in Bengaluru get a Nipah test or quarantine?", a: "No blanket screening or quarantine is recommended here. Health authorities determine who needs contact monitoring or testing based on actual exposure and current guidance." },
    { q: "What should I do if I suspect Nipah infection in myself or a family member?", a: "Call the designated hospital or public health service, disclose exposure and follow their instructions. For severe symptoms seek emergency help through 112. Avoid routine laboratory visits and home sample collection." },
  ],
  referencesHeading: "References",
  references: NIPAH_REFERENCES.map((r) => ({ label: r.en, url: r.url })),
  backgroundNote:
    "Background framework for clinical review (not directly consulted): Harrison’s 22nd edition, Tietz Fundamentals, Henry’s 2022.",
  disclaimer:
    "This page is educational and does not replace medical advice. It is not a live outbreak dashboard, a diagnostic decision tool or an offer of Nipah testing.",
};
