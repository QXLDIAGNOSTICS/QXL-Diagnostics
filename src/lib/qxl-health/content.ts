export type Guide = { slug:string; kind:"tool"|"result"; name:string; title:string; description:string; formula:string; example:string; sections:{heading:string;body:string}[]; faqs:{q:string;a:string}[]; tests:string[]; references:{name:string;url:string}[]; related:string[]; version:string; review:null|{version:string;name:string;date:string} };
export const guides: Record<string, Guide> = {
  "homa-ir": {
    "slug": "homa-ir",
    "kind": "tool",
    "name": "HOMA-IR Calculator",
    "title": "HOMA-IR Calculator | QXL Diagnostics",
    "description": "Calculate HOMA1-IR from fasting glucose and insulin. Learn the formula, limitations and related tests in Bengaluru.",
    "formula": "Glucose (mg/dL) × insulin (µIU/mL) ÷ 405",
    "example": "100 × 12 ÷ 405 = 2.96",
    "sections": [
      {
        "heading": "What is HOMA-IR?",
        "body": "Homeostasis Model Assessment of Insulin Resistance (HOMA-IR) is an estimate derived from fasting glucose and insulin. Insulin helps tissues use glucose and limits hepatic glucose production. If insulin sensitivity falls, pancreatic beta cells may compensate by secreting more insulin. Fasting glucose can consequently remain within its reference interval despite a change in insulin secretion. HOMA1 is a simplified mathematical model of this fasting relationship, rather than a direct measurement of insulin action. It is most useful for research and selected specialist assessments."
      },
      {
        "heading": "How to use the calculation",
        "body": "Enter fasting plasma glucose in mg/dL and fasting insulin in µIU/mL from the same collection episode. If glucose is reported in mmol/L, the corresponding HOMA1 formula uses a denominator of 22.5 instead of 405. Do not insert a value expressed in mmol/L into the mg/dL formula. The example of 100 mg/dL and 12 µIU/mL produces approximately 2.96. This number is an estimate without a physical unit. HOMA2 is a separate computer model and is not interchangeable with HOMA1."
      },
      {
        "heading": "Understanding decision limits",
        "body": "There is no universal HOMA-IR cut-off that reliably diagnoses insulin resistance in all individuals. Study-specific thresholds vary by population, age, adiposity and insulin assay. Applying a published threshold to a different population may misclassify individuals. A value of 2.96 alone cannot establish whether a person has a disease or needs medication. The clinician considers the reason for testing, glucose regulation, history, physical findings and other markers. The diagnostic criteria for diabetes and prediabetes use glucose or HbA1c, not HOMA-IR."
      },
      {
        "heading": "When might it help?",
        "body": "Selected people undergoing investigation of metabolic abnormalities or specialist assessment of polycystic ovary syndrome may have fasting insulin measured. The clinical question should be defined before requesting the investigation. In routine care, blood pressure, glucose, HbA1c, lipid measurements and other established markers are often more useful. A person with a normal HOMA-IR result can still have metabolic risk, and a high value does not automatically mean diabetes. It should not be used as a standalone screening test for every healthy adult."
      },
      {
        "heading": "Preparation and analytical limitations",
        "body": "Follow the laboratory instructions for fasting and tell your clinician about medicines and supplements. Do not stop prescribed medication on the basis of this calculator. Acute illness, recent meals, exogenous insulin and impaired endogenous insulin production can reduce interpretability. Differences between insulin assays can make serial results difficult to compare, even when samples are collected under similar conditions. A random or post-meal insulin result should not be substituted for fasting insulin. Pregnancy and unstable glucose regulation also require separate clinical assessment."
      },
      {
        "heading": "Retesting and related investigations",
        "body": "There is no standard HOMA-IR retest interval. Repeat only when the clinician believes the result will answer a defined clinical question. Where serial assessment is appropriate, try to use comparable fasting conditions and the same analytical method. Review fasting glucose and HbA1c separately, rather than treating an isolated ratio as a treatment target. QXL's test catalogue can be used to locate fasting insulin and glucose investigations; confirm availability and preparation before arranging collection. Discuss meaningful abnormalities with your treating clinician."
      }
    ],
    "faqs": [
      {
        "q": "Is fasting required?",
        "a": "Yes. Both values must be collected under appropriate fasting conditions."
      },
      {
        "q": "Does 2.96 diagnose insulin resistance?",
        "a": "No. There is no universally applicable diagnostic cut-off."
      },
      {
        "q": "Is HOMA-IR the same as HbA1c?",
        "a": "No. HbA1c reflects longer-term glycaemic exposure; HOMA-IR estimates a fasting glucose-insulin relationship."
      },
      {
        "q": "Can I use a post-meal insulin result?",
        "a": "No. The fasting model is not appropriate for post-meal results."
      },
      {
        "q": "Can normal glucose coexist with reduced insulin sensitivity?",
        "a": "Yes. Compensatory insulin secretion may maintain glucose for a period."
      },
      {
        "q": "Should everyone have fasting insulin tested?",
        "a": "No. The test should have a defined clinical indication."
      }
    ],
    "tests": [
      "fasting-glucose",
      "fasting-insulin",
      "hba1c"
    ],
    "references": [
      {
        "name": "Endotext: Assessing Insulin Sensitivity and Resistance in Humans",
        "url": "https://www.ncbi.nlm.nih.gov/books/NBK278954/"
      },
      {
        "name": "ADA 2026",
        "url": "https://doi.org/10.2337/dc26-S002"
      }
    ],
    "related": [
      "prediabetes-result-checker",
      "tg-hdl-ratio"
    ],
    "version": "1.0",
    "review": null
  },
  "non-hdl-cholesterol": {
    "slug": "non-hdl-cholesterol",
    "kind": "tool",
    "name": "Non-HDL Cholesterol Calculator",
    "title": "Non-HDL Cholesterol Calculator | QXL Diagnostics",
    "description": "Calculate non-HDL cholesterol from total and HDL cholesterol and understand cardiovascular risk-based goals.",
    "formula": "Total cholesterol − HDL cholesterol",
    "example": "210 − 45 = 165 mg/dL",
    "sections": [
      {
        "heading": "What does non-HDL cholesterol measure?",
        "body": "Non-HDL cholesterol is the cholesterol mass carried in lipoproteins other than HDL. It includes LDL, intermediate-density lipoproteins, very-low-density lipoproteins, remnant particles and lipoprotein(a). These particles contribute to atherosclerotic risk. A routine lipid profile contains the two measurements needed for this calculation, so no separate analytical measurement is usually required. Non-HDL cholesterol can be useful when triglyceride-rich particles carry a substantial share of the circulating cholesterol burden."
      },
      {
        "heading": "Using your lipid profile",
        "body": "Read total cholesterol and HDL cholesterol from the same laboratory report. Both values must be expressed in matching units, either mg/dL or mmol/L. Subtract HDL from total cholesterol. For example, total cholesterol of 210 mg/dL and HDL of 45 mg/dL give 165 mg/dL non-HDL cholesterol. A negative result indicates inconsistent inputs, a unit error or a reporting issue that should be checked rather than interpreted. This calculator does not estimate the number of atherogenic particles."
      },
      {
        "heading": "How to interpret your result",
        "body": "Non-HDL targets are treatment goals tailored to cardiovascular risk, not a single universal laboratory normal range. A goal below 130 mg/dL applies to certain primary prevention groups under contemporary cardiovascular guidance; higher-risk patients may need lower goals. A result of 165 mg/dL is higher than that illustrative goal, but clinical risk assessment is necessary before determining management. A patient with established cardiovascular disease may have a different goal from an otherwise healthy adult. The calculation cannot tell whether a coronary artery is blocked."
      },
      {
        "heading": "Non-HDL versus LDL and ApoB",
        "body": "LDL cholesterol measures the cholesterol content associated with LDL particles, whereas non-HDL includes other atherogenic cholesterol fractions. ApoB estimates the concentration of major atherogenic particles and may help clarify discrepancies between cholesterol content and particle concentration. These markers can therefore complement rather than replace one another. Two people with the same LDL cholesterol may differ in non-HDL cholesterol or ApoB. The clinician selects measurements based on the clinical question, existing treatment, risk factors and whether the additional result would affect management."
      },
      {
        "heading": "Preparation and limitations",
        "body": "Non-HDL cholesterol can be calculated from appropriate fasting or non-fasting lipid measurements. A meal can influence triglycerides and other aspects of the lipid profile, so follow the collection instructions given by the laboratory. Acute illness and medication changes can also affect results. Verify whether the two values came from the same collection. A single lipid measurement is not a complete risk assessment: age, blood pressure, diabetes, smoking and family history can materially change interpretation. Do not use this calculator to decide independently to stop or start medication."
      },
      {
        "heading": "When to repeat and related tests",
        "body": "Follow the clinician's monitoring plan, particularly when lipid-lowering treatment is initiated or changed. Routine repeat intervals depend on risk and treatment status rather than the calculated number alone. Compare serial results using consistent units and consider the circumstances of collection. QXL's lipid profile catalogue entry provides information on the investigations required for this calculation. ApoB and Lp(a) may be considered in selected cases. Confirm current test availability with QXL and discuss whether additional tests would influence clinical care."
      },
      {
        "heading": "Before discussing your report",
        "body": "Bring your previous lipid reports and a list of prescribed medicines to the consultation. Ask what risk category applies to you and whether the non-HDL treatment goal differs from the laboratory reference interval."
      }
    ],
    "faqs": [
      {
        "q": "Does this need a separate blood test?",
        "a": "Usually no; total and HDL cholesterol are sufficient."
      },
      {
        "q": "Is this identical to LDL cholesterol?",
        "a": "No. It includes additional atherogenic cholesterol fractions."
      },
      {
        "q": "Can I use non-fasting values?",
        "a": "Yes, if the lipid measurements are appropriate for the clinical question."
      },
      {
        "q": "Is 130 mg/dL a target for everyone?",
        "a": "No. Treatment goals depend on cardiovascular risk."
      },
      {
        "q": "Does a high result confirm heart disease?",
        "a": "No. It contributes to risk assessment, not diagnosis."
      }
    ],
    "tests": [
      "lipid-profile",
      "apob",
      "lpa"
    ],
    "references": [
      {
        "name": "ACC/AHA 2026 dyslipidaemia guideline",
        "url": "https://doi.org/10.1161/CIR.0000000000001423"
      }
    ],
    "related": [
      "apob-apoa1-ratio",
      "lipoprotein-a",
      "tg-hdl-ratio"
    ],
    "version": "1.0",
    "review": null
  },
  "apob-apoa1-ratio": {
    "slug": "apob-apoa1-ratio",
    "kind": "tool",
    "name": "ApoB/ApoA1 Ratio Calculator",
    "title": "ApoB/ApoA1 Ratio Calculator | QXL Diagnostics",
    "description": "Calculate the ApoB to ApoA1 ratio using matching units and learn its cardiovascular interpretation and limitations.",
    "formula": "ApoB ÷ ApoA1 (same mass units)",
    "example": "100 ÷ 125 = 0.80",
    "sections": [
      {
        "heading": "What are ApoB and ApoA1?",
        "body": "Apolipoproteins are proteins associated with circulating lipoproteins and their metabolic pathways. ApoB is present on the major atherogenic particles, whereas ApoA1 is the principal protein component of HDL. The two measurements provide different perspectives on lipoprotein biology. ApoB is especially useful because it can provide an estimate of atherogenic particle concentration, which may not be apparent from cholesterol mass alone. The ratio compares the mass concentrations of these two proteins, rather than directly measuring the number of HDL particles."
      },
      {
        "heading": "How to calculate the ratio",
        "body": "Obtain the two separately measured concentrations from an appropriate laboratory collection. Ensure the mass units match. If one result is reported in g/L and the other in mg/dL, convert first: one g/L equals 100 mg/dL. ApoB of 100 mg/dL divided by ApoA1 of 125 mg/dL gives 0.80. A zero denominator or an unquantifiable laboratory result cannot be used in the calculation. A reported inequality should not be substituted with an exact value. Check the original report if any input is unclear."
      },
      {
        "heading": "Clinical meaning and cut-offs",
        "body": "Higher ApoB/ApoA1 ratios have been associated with cardiovascular risk in observational research. However, there is no universally accepted diagnostic or treatment threshold for the ratio. Published decision limits may reflect the characteristics of particular study populations. A result of 0.80 cannot independently tell whether an individual has atherosclerosis. Contemporary lipid management considers absolute ApoB, LDL cholesterol, non-HDL cholesterol and the overall cardiovascular risk profile. A ratio can also conceal changes in the individual proteins; both measured values should remain visible to the clinician."
      },
      {
        "heading": "Why absolute ApoB matters",
        "body": "Some people with diabetes, elevated triglycerides or metabolic abnormalities may have a discrepancy between LDL cholesterol and the number of atherogenic particles. In such settings absolute ApoB may add information when the clinician is deciding how to assess risk. The ratio should not be treated as a substitute for established lipid treatment targets. The same numerical ratio can arise from different combinations of ApoB and ApoA1. A ratio that stays unchanged over time does not necessarily mean the underlying lipoprotein concentrations stayed unchanged."
      },
      {
        "heading": "Preparation and limitations",
        "body": "Follow the laboratory's specimen preparation instructions. Acute illness, lipid-modifying medicines and biological variation may influence lipid-related measurements. Results from different analytical methods may not be directly comparable. Do not combine values collected at unrelated times without considering intervening changes. This calculator is not intended to diagnose familial lipid disorders, guide medication dosing or determine whether cardiac imaging is needed. A thorough assessment includes clinical history and conventional risk factors, rather than interpreting a laboratory ratio in isolation."
      },
      {
        "heading": "Retesting and related tests",
        "body": "No standard interval exists for repeating the ApoB/ApoA1 ratio in everyone. A clinician may repeat absolute apolipoproteins when the result is expected to refine risk assessment or guide treatment monitoring. Check the QXL test catalogue for the individual measurements and the lipid profile. Confirm whether both proteins are currently available and discuss the purpose of testing before booking. If comparing results over time, retain the original units, collection dates and individual ApoB and ApoA1 values. These details are often more useful than a ratio alone."
      },
      {
        "heading": "Questions for your clinician",
        "body": "Ask whether the individual ApoB result changes your risk assessment and whether another measurement would change management. A ratio should not replace a discussion of absolute lipid values."
      }
    ],
    "faqs": [
      {
        "q": "Is the ratio unitless?",
        "a": "Yes, if both concentrations use identical mass units."
      },
      {
        "q": "Can a routine lipid profile provide both values?",
        "a": "No. ApoB and ApoA1 require separate measurements."
      },
      {
        "q": "Does a high ratio confirm coronary disease?",
        "a": "No. It is supplementary risk information."
      },
      {
        "q": "Is a universal normal ratio available?",
        "a": "No. Research cut-offs vary."
      },
      {
        "q": "Should I ignore the absolute ApoB result?",
        "a": "No. The absolute concentration is clinically important."
      }
    ],
    "tests": [
      "apob",
      "apoa1",
      "lipid-profile"
    ],
    "references": [
      {
        "name": "ACC/AHA 2026 dyslipidaemia guideline",
        "url": "https://doi.org/10.1161/CIR.0000000000001423"
      }
    ],
    "related": [
      "non-hdl-cholesterol",
      "lipoprotein-a"
    ],
    "version": "1.0",
    "review": null
  },
  "lipoprotein-a": {
    "slug": "lipoprotein-a",
    "kind": "tool",
    "name": "Lipoprotein(a) Result Explainer",
    "title": "Lipoprotein(a) Result Explainer | QXL Diagnostics",
    "description": "Understand Lp(a) in mg/dL or nmol/L, inherited cardiovascular risk and repeat testing.",
    "formula": "Interpret the measured value using its original units; do not use a fixed conversion.",
    "example": "65 mg/dL falls in the higher-risk NLA category.",
    "sections": [
      {
        "heading": "What is lipoprotein(a)?",
        "body": "Lipoprotein(a), abbreviated Lp(a), contains an LDL-like particle linked to apolipoprotein(a). Its concentration is largely determined by inherited variation. Elevated concentrations are associated with atherosclerotic cardiovascular disease and calcific aortic valve stenosis. Unlike many conventional lipid measurements, Lp(a) tends to remain relatively stable through adult life. However, a measured concentration is not a direct picture of an artery or heart valve and cannot determine whether disease is already present. It adds information to a wider clinical assessment."
      },
      {
        "heading": "Interpreting the result",
        "body": "The National Lipid Association's 2024 framework describes lower-risk values below 30 mg/dL, intermediate values from 30 to below 50 mg/dL, and higher-risk values at or above 50 mg/dL. For reports expressed in nmol/L the corresponding decision categories are below 75, 75 to below 125, and at least 125. These are separate reporting-unit thresholds, not a conversion equation. Risk exists along a continuum. A result of 65 mg/dL falls into the higher-risk category but does not establish coronary artery disease."
      },
      {
        "heading": "Why units must not be converted mechanically",
        "body": "The size of apolipoprotein(a) varies between individuals. Mass concentration and molar concentration therefore cannot be reliably converted for a particular person using a universal multiplier. A report in mg/dL should be interpreted using mg/dL decision limits; a report in nmol/L should use nmol/L limits. If a previous laboratory used different units, discuss comparability with the laboratory or clinician. Do not average results expressed in unlike units. The assay and reporting conventions can be important when a result is close to a decision limit."
      },
      {
        "heading": "Who may benefit from measurement?",
        "body": "Contemporary guidelines support at least one adult measurement to refine cardiovascular risk assessment. Family history of premature atherosclerotic disease or known elevated Lp(a) in relatives can make the information particularly relevant. The result should be considered together with LDL cholesterol, blood pressure, smoking, diabetes and personal cardiovascular history. First-degree relatives may benefit from discussion of testing with their clinician. An elevated concentration is not a reason to assume that every family member has the same risk or to make treatment decisions without individual assessment."
      },
      {
        "heading": "What can influence a result?",
        "body": "Although genetic factors predominate, some clinical conditions and treatments may affect Lp(a). Assay characteristics and reporting units also influence comparability. Follow the laboratory's preparation instructions, particularly when the test is combined with other investigations requiring fasting. Do not interpret a low concentration as proof that overall cardiovascular risk is low. Similarly, an elevated concentration should not be used to make a diagnosis of a valve abnormality without appropriate examination and clinical investigation."
      },
      {
        "heading": "Repeat testing and related investigations",
        "body": "Annual repeat testing is usually unnecessary in stable circumstances. A clinician may consider repeat measurement if the original result is analytically uncertain, the clinical circumstances change or specific treatment monitoring is indicated. The aim is to use the information in a meaningful clinical decision rather than repeatedly testing a largely inherited marker. QXL's test catalogue includes Lp(a) and lipid investigations; confirm preparation and current availability before booking. Discuss how the result fits into a personalised cardiovascular prevention plan with your clinician."
      },
      {
        "heading": "Preparing for a consultation",
        "body": "Bring the original laboratory report with the measurement units and any family history of early cardiovascular disease."
      }
    ],
    "faqs": [
      {
        "q": "Is Lp(a) largely inherited?",
        "a": "Yes. Genetics is a major determinant."
      },
      {
        "q": "Does normal LDL exclude high Lp(a)?",
        "a": "No. The measurements provide different information."
      },
      {
        "q": "Can mg/dL be converted to nmol/L using a fixed factor?",
        "a": "No, not reliably for individual results."
      },
      {
        "q": "Do I need annual Lp(a) testing?",
        "a": "Usually not, unless clinically indicated."
      },
      {
        "q": "Does high Lp(a) diagnose a heart attack?",
        "a": "No. It is a cardiovascular risk marker, not a diagnostic test for an acute event."
      }
    ],
    "tests": [
      "lpa",
      "lipid-profile",
      "apob"
    ],
    "references": [
      {
        "name": "NLA focused update 2024",
        "url": "https://pubmed.ncbi.nlm.nih.gov/38565461/"
      },
      {
        "name": "ACC/AHA 2026",
        "url": "https://doi.org/10.1161/CIR.0000000000001423"
      }
    ],
    "related": [
      "non-hdl-cholesterol",
      "apob-apoa1-ratio"
    ],
    "version": "1.0",
    "review": null
  },
  "prediabetes-result-checker": {
    "slug": "prediabetes-result-checker",
    "kind": "tool",
    "name": "Prediabetes Result Checker",
    "title": "Prediabetes Result Checker | QXL Diagnostics",
    "description": "Understand HbA1c, fasting plasma glucose and 75 g OGTT results using ADA criteria.",
    "formula": "Compare each result with the corresponding ADA diagnostic threshold.",
    "example": "HbA1c 6.1% is within the ADA prediabetes range.",
    "sections": [
      {
        "heading": "What is prediabetes?",
        "body": "Prediabetes describes glucose regulation above the usual diagnostic thresholds for normal glucose regulation but below the corresponding diabetes criteria. It can occur without symptoms and is associated with an increased likelihood of developing type 2 diabetes. Progression is not inevitable. Appropriate clinical assessment and preventive management may reduce risk. A laboratory result is only one component of that assessment. This checker uses ADA criteria for nonpregnant individuals and is not intended for monitoring patients who already have diabetes."
      },
      {
        "heading": "HbA1c decision limits",
        "body": "HbA1c reflects glucose exposure over roughly two to three months. Under ADA criteria, a value below 5.7% is below the prediabetes threshold, 5.7–6.4% falls within the prediabetes range and 6.5% or above meets a diabetes diagnostic threshold. These are diagnostic decision limits, not individual treatment targets. HbA1c of 6.1% therefore falls in the prediabetes range in an eligible individual. A diabetes-range result generally requires confirmation unless unequivocal hyperglycaemia is present. The test should be measured with an appropriate standardised laboratory method."
      },
      {
        "heading": "Glucose decision limits",
        "body": "Fasting plasma glucose of 100–125 mg/dL is impaired fasting glucose under ADA criteria; 126 mg/dL or above meets a diabetes threshold. With a standard 75 g oral glucose tolerance test, a two-hour plasma glucose of 140–199 mg/dL indicates impaired glucose tolerance; 200 mg/dL or above meets a diabetes threshold. Other organisations may use different fasting glucose thresholds. An ordinary post-meal blood glucose is not equivalent to the standardised oral glucose tolerance test. Use the original sample type and timing when interpreting the report."
      },
      {
        "heading": "When the tests disagree",
        "body": "HbA1c and plasma glucose capture different aspects of glycaemia and can sometimes disagree. Conditions that affect red cell lifespan, haemoglobin variants, transfusion or certain kidney disorders may affect HbA1c. Acute illness, medicines, fasting duration and sample handling may affect plasma glucose. When a result is unexpected, a clinician may repeat the relevant test or use an alternative appropriate diagnostic method. Pregnancy requires specific diagnostic pathways. A home glucose meter result is not a substitute for a validated laboratory diagnostic measurement."
      },
      {
        "heading": "Retesting and follow-up",
        "body": "People with prediabetes generally warrant at least annual reassessment. If results approach a diagnostic threshold, earlier repeat testing, often within three to six months, may be indicated. A diabetes-range result should receive appropriate clinical confirmation and should not simply be left until the next annual check. Follow the laboratory preparation instructions for fasting plasma glucose and OGTT. HbA1c usually does not require fasting. Seek prompt assessment when abnormal glucose results are accompanied by vomiting, dehydration, confusion or rapid breathing."
      },
      {
        "heading": "Related investigations",
        "body": "QXL's test catalogue includes HbA1c and plasma glucose investigations. The appropriate selection depends on the clinical purpose, previous results and conditions that may interfere with interpretation. A fasting insulin test is not necessary to diagnose prediabetes. A clinician may also assess blood pressure and lipid-related risk factors as part of preventive care. Confirm test availability and preparation before booking. Use this checker to understand the decision limits and prepare questions for your healthcare professional, not to initiate or alter medication independently."
      },
      {
        "heading": "Preparing for follow-up",
        "body": "Bring previous glucose measurements, the collection date and the original report. Ask which test is most suitable for confirmation."
      }
    ],
    "faqs": [
      {
        "q": "Does HbA1c need fasting?",
        "a": "Usually not."
      },
      {
        "q": "Is HbA1c 6.1% diabetes?",
        "a": "It is within the ADA prediabetes range for eligible nonpregnant individuals."
      },
      {
        "q": "Can prediabetes improve?",
        "a": "Yes, appropriate preventive management can reduce progression risk."
      },
      {
        "q": "Can anaemia affect HbA1c?",
        "a": "Yes, depending on the cause and effect on red-cell survival."
      },
      {
        "q": "Is this checker suitable during pregnancy?",
        "a": "No; pregnancy uses separate diagnostic pathways."
      },
      {
        "q": "When should testing be repeated?",
        "a": "Generally at least annually in prediabetes, with earlier assessment when indicated."
      }
    ],
    "tests": [
      "hba1c",
      "fasting-glucose"
    ],
    "references": [
      {
        "name": "ADA 2026",
        "url": "https://doi.org/10.2337/dc26-S002"
      }
    ],
    "related": [
      "homa-ir",
      "tg-hdl-ratio"
    ],
    "version": "1.0",
    "review": null
  },
  "tg-hdl-ratio": {
    "slug": "tg-hdl-ratio",
    "kind": "tool",
    "name": "Triglyceride/HDL Ratio Calculator",
    "title": "Triglyceride/HDL Ratio Calculator | QXL Diagnostics",
    "description": "Calculate TG/HDL in mg/dL and learn the limitations of this metabolic risk marker.",
    "formula": "Triglycerides (mg/dL) ÷ HDL cholesterol (mg/dL)",
    "example": "180 ÷ 40 = 4.5",
    "sections": [
      {
        "heading": "What is the TG/HDL ratio?",
        "body": "This ratio compares triglycerides with HDL cholesterol in a standard lipid profile. Triglycerides are involved in energy transport, and HDL particles have several roles in lipid metabolism. A higher triglyceride concentration combined with relatively low HDL cholesterol is a pattern encountered in some metabolic conditions. The ratio summarises these two measurements as a single numerical value, but does not retain all their clinical information. It is an observational marker rather than a direct test of insulin sensitivity."
      },
      {
        "heading": "How to calculate correctly",
        "body": "Use triglycerides and HDL cholesterol in mg/dL from the same specimen. For example, triglycerides of 180 mg/dL divided by HDL cholesterol of 40 mg/dL gives 4.5. If the report is in mmol/L, do not insert its numbers directly into this mg/dL-based calculator. Triglycerides and cholesterol have different conversion factors, so the numeric ratio differs depending on the units. A zero HDL denominator is invalid. If the report uses an inequality or an unquantifiable value, seek clarification instead of entering an arbitrary number."
      },
      {
        "heading": "Understanding the result",
        "body": "Research has associated higher TG/HDL ratios with insulin resistance and cardiovascular risk in some populations. The association is not equally reliable across different ethnic groups, ages and sexes. Studies including South Asian participants illustrate why thresholds developed in one population may not apply to another. There is no universal diagnostic cut-off for insulin resistance based on this ratio. A result of 4.5 describes a lipid pattern, not a diagnosis. It should not determine medication or dietary treatment independently of a clinical evaluation."
      },
      {
        "heading": "Why the individual lipid values matter",
        "body": "Absolute triglyceride concentration can be important for reasons unrelated to the ratio, including the risk of pancreatitis when triglycerides are markedly elevated. A favourable-looking ratio does not exclude elevated LDL cholesterol or other cardiovascular risk factors. Similarly, HDL cholesterol is not the sole determinant of heart health. The clinician can consider the complete lipid profile, glucose regulation, blood pressure, medical history and other relevant markers. Non-HDL cholesterol and ApoB may offer complementary information in selected circumstances."
      },
      {
        "heading": "Collection and limitations",
        "body": "Triglycerides can vary following a meal, recent alcohol consumption, acute illness and changes in medicines. The laboratory may request fasting depending on the intended assessment. Comparisons over time are easier when preparation and collection conditions are similar. Do not combine a triglyceride value from one visit with an HDL value from a different visit without clinical justification. The ratio is not a validated replacement for glucose testing or a comprehensive cardiovascular risk assessment. Seek medical advice for substantial abnormalities in the original report."
      },
      {
        "heading": "When to retest and related tests",
        "body": "There is no independent routine retest interval for the ratio. Repeat the lipid profile when clinically appropriate based on overall risk and monitoring requirements. If a clinician requests metabolic assessment, fasting glucose or HbA1c may be appropriate depending on the clinical situation. QXL's lipid profile provides the two measurements needed for the calculation; verify preparation and availability before collection. Do not order repeated panels solely to achieve a particular ratio. The goal of follow-up is to assess clinically meaningful changes in the original measurements and overall risk."
      },
      {
        "heading": "Questions to ask",
        "body": "Ask whether your absolute triglyceride concentration warrants follow-up, and whether your cardiovascular risk assessment requires additional information beyond the ratio."
      }
    ],
    "faqs": [
      {
        "q": "Does a high ratio prove insulin resistance?",
        "a": "No. It is a non-specific observational marker."
      },
      {
        "q": "Can I use a routine lipid profile?",
        "a": "Yes, if both measurements are available in the correct units."
      },
      {
        "q": "Does a recent meal affect the ratio?",
        "a": "It can, particularly through triglycerides."
      },
      {
        "q": "Can I enter mmol/L directly?",
        "a": "No, this formula expects mg/dL."
      },
      {
        "q": "Does the ratio replace HbA1c?",
        "a": "No, they assess different aspects of health."
      }
    ],
    "tests": [
      "lipid-profile",
      "hba1c"
    ],
    "references": [
      {
        "name": "TG/HDL and insulin resistance in South Asian and European populations",
        "url": "https://pubmed.ncbi.nlm.nih.gov/23251403/"
      },
      {
        "name": "ACC/AHA 2026",
        "url": "https://doi.org/10.1161/CIR.0000000000001423"
      }
    ],
    "related": [
      "homa-ir",
      "non-hdl-cholesterol"
    ],
    "version": "1.0",
    "review": null
  },
  "urine-acr": {
    "slug": "urine-acr",
    "kind": "tool",
    "name": "Urine Albumin-Creatinine Ratio Calculator",
    "title": "Urine Albumin-Creatinine Ratio Calculator | QXL Diagnostics",
    "description": "Calculate urine ACR in mg/g and understand albuminuria categories and kidney follow-up.",
    "formula": "Urine albumin (mg/L) ÷ urine creatinine (g/L)",
    "example": "60 ÷ 1.2 = 50 mg/g",
    "sections": [
      {
        "heading": "What is urine ACR?",
        "body": "Urine albumin-creatinine ratio compares urinary albumin with urinary creatinine in the same sample. Healthy kidneys usually retain most circulating albumin. Increased excretion can be a marker of kidney damage, although transient changes also occur. Dividing by urine creatinine helps account for variation in urine concentration due to hydration. This is not the same as measuring serum creatinine or performing a routine urine examination. ACR provides clinically useful information alongside estimated glomerular filtration rate, known as eGFR."
      },
      {
        "heading": "Calculation and unit handling",
        "body": "Use urine albumin in mg/L and urine creatinine in g/L. A creatinine concentration reported in mg/dL can be converted to g/L by multiplying by 0.01. Do not substitute serum creatinine for urine creatinine. Both results must come from the same urine specimen. For example, albumin of 60 mg/L divided by creatinine of 1.2 g/L produces 50 mg/g. If the laboratory reports ACR directly, use the reported value and units rather than recalculating with rounded component results."
      },
      {
        "heading": "KDIGO albuminuria categories",
        "body": "KDIGO describes A1 as below 30 mg/g, A2 as 30–300 mg/g and A3 as above 300 mg/g. These describe increasing albuminuria. The example of 50 mg/g is within A2. ACR may also be reported in mg/mmol, for which KDIGO uses corresponding category boundaries below 3, 3–30 and above 30. These rounded category boundaries are not exact unit conversions. Interpret the original units. A single abnormal ACR does not establish chronic kidney disease; the clinical circumstances and persistence of abnormalities matter."
      },
      {
        "heading": "Why eGFR is also important",
        "body": "ACR and eGFR answer different questions. ACR describes one marker of kidney damage, while eGFR estimates filtration. An individual may have increased urinary albumin despite a serum creatinine value within its reference interval. Conversely, reduced filtration may occur without marked albuminuria. Risk assessment considers the underlying cause, GFR category, albuminuria category and other clinical factors. Diabetes and hypertension are important settings in which clinicians may request kidney-related monitoring. This tool does not identify the cause of kidney disease."
      },
      {
        "heading": "Collection and temporary influences",
        "body": "A first-morning midstream urine sample is preferred for confirmation of increased ACR. Strenuous exercise, urinary infection, menstruation and some acute illnesses can influence measurements. Follow the laboratory's collection instructions and discuss possible confounders. Differences in muscle mass and creatinine excretion can also affect the ratio. Do not interpret a diluted urine sample or a very low creatinine concentration without considering analytical and clinical context. Unexpected findings may require repeat collection or another appropriate investigation."
      },
      {
        "heading": "Repeat testing and related investigations",
        "body": "An increased random-sample ACR should generally be confirmed with an appropriate first-morning sample. Chronic kidney disease requires evidence of abnormalities for at least three months or other evidence of chronicity. Acute kidney injury or significant symptoms may require much earlier assessment. Follow-up intervals depend on clinical risk, diabetes status and prior results. QXL's catalogue can help locate urine ACR and serum creatinine investigations; confirm availability before booking. Markedly reduced urine output, breathlessness or severe swelling warrants prompt assessment rather than waiting for a routine repeat test."
      },
      {
        "heading": "Bring the original report",
        "body": "Keep the sample collection date and any urine culture or microscopy results available. Ask whether a temporary factor could explain the abnormality and whether a repeat specimen is appropriate."
      }
    ],
    "faqs": [
      {
        "q": "Does one increased ACR confirm CKD?",
        "a": "No; persistence and clinical evaluation are important."
      },
      {
        "q": "Can ACR be increased with normal creatinine?",
        "a": "Yes, they measure different aspects of kidney health."
      },
      {
        "q": "Is first-morning urine preferred?",
        "a": "Yes, particularly for confirmation."
      },
      {
        "q": "Can infection influence ACR?",
        "a": "Yes, transient increases can occur."
      },
      {
        "q": "Is ACR the same as urine PCR?",
        "a": "No; PCR measures total protein relative to creatinine."
      },
      {
        "q": "Can I use serum creatinine in this formula?",
        "a": "No. The denominator is urine creatinine."
      }
    ],
    "tests": [
      "urine-acr",
      "creatinine"
    ],
    "references": [
      {
        "name": "KDIGO 2024 CKD guideline",
        "url": "https://kdigo.org/guidelines/ckd-evaluation-and-management/"
      }
    ],
    "related": [
      "prediabetes-result-checker"
    ],
    "version": "1.0",
    "review": null
  },
  "ast-alt-ratio": {
    "slug": "ast-alt-ratio",
    "kind": "tool",
    "name": "AST/ALT Ratio Calculator",
    "title": "AST/ALT Ratio Calculator | QXL Diagnostics",
    "description": "Calculate AST/ALT and understand liver enzyme patterns, limitations and follow-up.",
    "formula": "AST (U/L) ÷ ALT (U/L)",
    "example": "80 ÷ 40 = 2.0",
    "sections": [
      {
        "heading": "What are AST and ALT?",
        "body": "Aspartate aminotransferase and alanine aminotransferase are enzymes measured in clinical biochemistry to investigate cellular injury. ALT is relatively more associated with the liver, while AST is also present in skeletal muscle and other tissues. Raised enzyme activity in blood may occur when cells are injured. These enzymes do not independently measure the full functional capacity of the liver. The AST/ALT ratio, also called the De Ritis ratio, is a supplementary way to describe the relative activities."
      },
      {
        "heading": "Calculating the ratio",
        "body": "Use AST and ALT activity from the same collection and in the same activity units, usually U/L. AST of 80 U/L divided by ALT of 40 U/L gives 2.0. A zero denominator or an unquantifiable result is not appropriate for calculation. Retain the actual enzyme values rather than interpreting only the ratio. A ratio of two can arise from AST 20 and ALT 10, or from much higher enzyme activities. The clinical implications can be very different depending on the actual concentrations and reference intervals."
      },
      {
        "heading": "Clinical interpretation",
        "body": "AST predominance can occur in several conditions, including alcohol-associated liver disease, advanced liver disease and skeletal muscle injury. ALT predominance may occur in different forms of hepatocellular injury. No single AST/ALT threshold reliably identifies the cause of abnormal liver chemistry in isolation. A value above two does not independently diagnose alcohol-associated liver disease. Normal enzyme activities do not exclude every liver disorder. The clinician considers the pattern and magnitude of abnormalities, medical history, symptoms and other findings before choosing further investigations."
      },
      {
        "heading": "Looking at the broader liver panel",
        "body": "Bilirubin, alkaline phosphatase, GGT and albumin provide complementary information. ALP and GGT can help evaluate patterns associated with impaired bile flow, although they also have limitations. Albumin can be affected by nutrition, inflammation and protein loss as well as liver synthesis. Depending on the clinical situation, coagulation tests, platelet count, viral hepatitis testing or other investigations may be appropriate. Creatine kinase can help when muscle injury is suspected. Additional testing should be selected based on the clinical question, not automatically ordered because a ratio is elevated."
      },
      {
        "heading": "Factors that affect enzyme activities",
        "body": "Strenuous exercise, muscle injury, haemolysis, alcohol exposure, medicines and acute illnesses can affect AST or ALT. Tell the clinician about recent activities, medication and supplement use. Do not stop prescribed medicines without advice. Method-specific reference intervals, age and other patient characteristics may affect interpretation. A laboratory may identify specimen quality issues that require recollection. An unexpected ratio should prompt review of the original values and any report comments rather than immediate assumptions about a particular disease."
      },
      {
        "heading": "Retesting and related tests",
        "body": "The timing of repeat liver chemistry depends on symptoms, severity, suspected cause and clinical history. Significant or unexplained abnormalities deserve evaluation rather than indefinite repeated testing without investigation. Jaundice with confusion, fever, bleeding or severe abdominal pain requires urgent assessment. QXL's liver function test catalogue entry provides information about relevant measurements; confirm panel contents and preparation before collection. A clinician may recommend further evaluation even when enzyme activities are within reference limits if symptoms or risk factors warrant it. This ratio is an educational adjunct, not a diagnosis."
      },
      {
        "heading": "Preparing for review",
        "body": "Bring previous liver chemistry reports, medicine and supplement lists, and relevant symptoms. Ask which abnormality requires further investigation and why."
      }
    ],
    "faqs": [
      {
        "q": "Does a ratio above two prove alcohol-related disease?",
        "a": "No, clinical context and other findings are essential."
      },
      {
        "q": "Can exercise raise AST?",
        "a": "Yes, skeletal muscle injury can increase AST."
      },
      {
        "q": "Do normal enzymes rule out liver disease?",
        "a": "No."
      },
      {
        "q": "Does elevated ALT indicate liver failure?",
        "a": "Not necessarily; ALT primarily reflects injury."
      },
      {
        "q": "Can I calculate this from an LFT panel?",
        "a": "Yes, if AST and ALT are included in matching units."
      }
    ],
    "tests": [
      "lft"
    ],
    "references": [
      {
        "name": "ACG: Evaluation of Abnormal Liver Chemistries",
        "url": "https://doi.org/10.1038/ajg.2016.517"
      }
    ],
    "related": [],
    "version": "1.0",
    "review": null
  },
  "result-hba1c": {
    "slug": "result-hba1c",
    "kind": "result",
    "name": "HbA1c Result Meaning",
    "title": "HbA1c Result Meaning | QXL Diagnostics",
    "description": "Understand HbA1c, prediabetes and diabetes decision limits.",
    "formula": "Read the original result and its reporting units.",
    "example": "6.2% is within the ADA prediabetes range.",
    "sections": [
      {
        "heading": "What does the test measure?",
        "body": "Glycated haemoglobin reflects glucose exposure over roughly two to three months."
      },
      {
        "heading": "Understanding the result",
        "body": "ADA thresholds for eligible nonpregnant individuals: below 5.7% below prediabetes threshold; 5.7–6.4% prediabetes; 6.5% or above meets a diabetes threshold. Confirmation generally required."
      },
      {
        "heading": "Factors affecting interpretation",
        "body": "Red-cell lifespan, haemoglobin variants, transfusion and some kidney conditions can affect results."
      },
      {
        "heading": "When should it be repeated?",
        "body": "Prediabetes: generally annually. Established diabetes: often every three months if treatment changes or targets are unmet, at least twice yearly when stable."
      },
      {
        "heading": "When to seek medical assessment",
        "body": "Vomiting, confusion, dehydration or rapid breathing with hyperglycaemia requires prompt assessment."
      }
    ],
    "faqs": [
      {
        "q": "Does it need fasting?",
        "a": "Usually no."
      },
      {
        "q": "Is 6.2% diabetes?",
        "a": "It is in the prediabetes range."
      },
      {
        "q": "Can anaemia affect it?",
        "a": "Yes."
      },
      {
        "q": "Is it the same as fasting glucose?",
        "a": "No."
      }
    ],
    "tests": [
      "hba1c"
    ],
    "references": [
      {
        "name": "ADA 2026",
        "url": "https://doi.org/10.2337/dc26-S002"
      }
    ],
    "related": [
      "prediabetes-result-checker",
      "homa-ir"
    ],
    "version": "1.0",
    "review": null
  },
  "result-tsh": {
    "slug": "result-tsh",
    "kind": "result",
    "name": "TSH Result Meaning",
    "title": "TSH Result Meaning | QXL Diagnostics",
    "description": "Understand raised or low TSH, free T4 and thyroid testing.",
    "formula": "Read the original result and its reporting units.",
    "example": "TSH 5.5 mIU/L with normal FT4 may indicate mild subclinical hypothyroidism if persistent.",
    "sections": [
      {
        "heading": "What does the test measure?",
        "body": "TSH regulates thyroid hormone production."
      },
      {
        "heading": "Understanding the result",
        "body": "Interpret using assay, age and pregnancy-specific intervals. High TSH with low FT4 suggests primary overt hypothyroidism; high TSH with normal FT4 may indicate subclinical hypothyroidism. Low TSH needs FT4 and sometimes FT3 assessment."
      },
      {
        "heading": "Factors affecting interpretation",
        "body": "Acute illness, medicines, pituitary disease, pregnancy and biotin interference may affect interpretation."
      },
      {
        "heading": "When should it be repeated?",
        "body": "After treatment changes, follow the clinician’s plan; repeat commonly after at least six weeks, with exceptions."
      },
      {
        "heading": "When to seek medical assessment",
        "body": "Severe palpitations, chest pain or confusion require urgent assessment."
      }
    ],
    "faqs": [
      {
        "q": "Does high TSH always need treatment?",
        "a": "No."
      },
      {
        "q": "Is FT4 important?",
        "a": "Yes."
      },
      {
        "q": "Can biotin interfere?",
        "a": "Yes, depending on assay."
      },
      {
        "q": "Are pregnancy ranges different?",
        "a": "Yes."
      }
    ],
    "tests": [
      "tsh"
    ],
    "references": [
      {
        "name": "NICE NG145",
        "url": "https://www.nice.org.uk/guidance/ng145"
      }
    ],
    "related": [],
    "version": "1.0",
    "review": null
  },
  "result-vitamin-d": {
    "slug": "result-vitamin-d",
    "kind": "result",
    "name": "Vitamin D Result Meaning",
    "title": "Vitamin D Result Meaning | QXL Diagnostics",
    "description": "Understand 25-hydroxy vitamin D in ng/mL and clinical follow-up.",
    "formula": "Read the original result and its reporting units.",
    "example": "14 ng/mL falls in the potentially inadequate range under this framework.",
    "sections": [
      {
        "heading": "What does the test measure?",
        "body": "25-hydroxy vitamin D is the usual marker of vitamin D status."
      },
      {
        "heading": "Understanding the result",
        "body": "NASEM population guidance: below 12 ng/mL associated with deficiency risk; 12 to below 20 potentially inadequate; at least 20 sufficient for most people. Clinical targets may differ."
      },
      {
        "heading": "Factors affecting interpretation",
        "body": "Assay differences, season, supplements and clinical conditions matter. Routine screening is not advised for all healthy adults."
      },
      {
        "heading": "When should it be repeated?",
        "body": "Repeat only when clinically indicated, such as selected treatment monitoring."
      },
      {
        "heading": "When to seek medical assessment",
        "body": "Persistent bone pain, fractures or significant muscle weakness merit evaluation."
      }
    ],
    "faqs": [
      {
        "q": "Does it need fasting?",
        "a": "Usually no."
      },
      {
        "q": "Is 20 sufficient for everyone?",
        "a": "Not necessarily."
      },
      {
        "q": "Can excess supplements harm?",
        "a": "Yes."
      },
      {
        "q": "Should everyone test annually?",
        "a": "No."
      }
    ],
    "tests": [
      "vitamin-d"
    ],
    "references": [
      {
        "name": "NIH ODS vitamin D",
        "url": "https://ods.od.nih.gov/factsheets/VitaminD-HealthProfessional/"
      }
    ],
    "related": [],
    "version": "1.0",
    "review": null
  },
  "result-vitamin-b12": {
    "slug": "result-vitamin-b12",
    "kind": "result",
    "name": "Vitamin B12 Result Meaning",
    "title": "Vitamin B12 Result Meaning | QXL Diagnostics",
    "description": "Understand low and borderline vitamin B12 and supplementary tests.",
    "formula": "Read the original result and its reporting units.",
    "example": "220 pg/mL is indeterminate under NICE guidance.",
    "sections": [
      {
        "heading": "What does the test measure?",
        "body": "Vitamin B12 supports neurological function, DNA synthesis and blood cell production."
      },
      {
        "heading": "Understanding the result",
        "body": "NICE total B12 framework: below 180 pg/mL indicates deficiency, 180–350 indeterminate, above 350 makes deficiency less likely; validated local assay thresholds may differ."
      },
      {
        "heading": "Factors affecting interpretation",
        "body": "Supplements, analytical method and clinical conditions matter. MMA can help selected patients but renal impairment affects it."
      },
      {
        "heading": "When should it be repeated?",
        "body": "Follow-up depends on cause, symptoms and treatment route; repeated B12 is not always useful."
      },
      {
        "heading": "When to seek medical assessment",
        "body": "New numbness or gait disturbance requires timely assessment."
      }
    ],
    "faqs": [
      {
        "q": "Can deficiency occur without anaemia?",
        "a": "Yes."
      },
      {
        "q": "Can metformin affect B12?",
        "a": "Yes."
      },
      {
        "q": "Is 220 definitely deficient?",
        "a": "No."
      },
      {
        "q": "Can MMA help?",
        "a": "In selected cases."
      }
    ],
    "tests": [
      "vitamin-b12"
    ],
    "references": [
      {
        "name": "NICE NG239",
        "url": "https://www.nice.org.uk/guidance/ng239"
      }
    ],
    "related": [],
    "version": "1.0",
    "review": null
  },
  "result-ferritin": {
    "slug": "result-ferritin",
    "kind": "result",
    "name": "Ferritin Result Meaning",
    "title": "Ferritin Result Meaning | QXL Diagnostics",
    "description": "Understand iron stores, low ferritin and inflammation.",
    "formula": "Read the original result and its reporting units.",
    "example": "10 ng/mL suggests depleted stores; evaluate cause.",
    "sections": [
      {
        "heading": "What does the test measure?",
        "body": "Ferritin reflects stored iron and is also an acute-phase protein."
      },
      {
        "heading": "Understanding the result",
        "body": "WHO guidance uses below 15 µg/L in apparently healthy adults; in adults with inflammation below 70 µg/L may indicate deficiency under conditional guidance."
      },
      {
        "heading": "Factors affecting interpretation",
        "body": "Inflammation, liver and metabolic conditions may increase ferritin independent of iron stores."
      },
      {
        "heading": "When should it be repeated?",
        "body": "Repeat based on treatment and clinical purpose, not an automatic schedule."
      },
      {
        "heading": "When to seek medical assessment",
        "body": "Unexplained iron deficiency, bleeding, severe breathlessness or fainting merits assessment."
      }
    ],
    "faqs": [
      {
        "q": "Can ferritin be low with normal Hb?",
        "a": "Yes."
      },
      {
        "q": "Does high ferritin always mean iron overload?",
        "a": "No."
      },
      {
        "q": "Are ng/mL and µg/L equivalent?",
        "a": "Numerically yes."
      },
      {
        "q": "What other tests help?",
        "a": "CBC and transferrin saturation in selected cases."
      }
    ],
    "tests": [
      "ferritin"
    ],
    "references": [
      {
        "name": "WHO ferritin guideline",
        "url": "https://www.who.int/publications/i/item/9789240000124"
      }
    ],
    "related": [],
    "version": "1.0",
    "review": null
  },
  "result-lipid-profile": {
    "slug": "result-lipid-profile",
    "kind": "result",
    "name": "Lipid Profile Result Meaning",
    "title": "Lipid Profile Result Meaning | QXL Diagnostics",
    "description": "Understand LDL, HDL, triglycerides and non-HDL cholesterol.",
    "formula": "Read the original result and its reporting units.",
    "example": "Total 210 − HDL 45 = non-HDL 165 mg/dL.",
    "sections": [
      {
        "heading": "What does the test measure?",
        "body": "A lipid panel describes circulating cholesterol fractions and triglycerides."
      },
      {
        "heading": "Understanding the result",
        "body": "LDL and non-HDL goals are risk-based. Triglycerides at or above 500 mg/dL warrant clinical evaluation, including pancreatitis risk."
      },
      {
        "heading": "Factors affecting interpretation",
        "body": "Meals, illness, alcohol and medicines can influence results; some LDL equations are unreliable at high triglycerides."
      },
      {
        "heading": "When should it be repeated?",
        "body": "Follow the individual treatment and monitoring plan."
      },
      {
        "heading": "When to seek medical assessment",
        "body": "Chest pain or stroke symptoms need emergency care; severe abdominal pain with marked triglyceride elevation needs urgent assessment."
      }
    ],
    "faqs": [
      {
        "q": "Does fasting always matter?",
        "a": "Not for every lipid assessment."
      },
      {
        "q": "Is HDL the only important marker?",
        "a": "No."
      },
      {
        "q": "Does LDL diagnose heart disease?",
        "a": "No."
      },
      {
        "q": "What is non-HDL?",
        "a": "Total cholesterol minus HDL."
      }
    ],
    "tests": [
      "lipid-profile"
    ],
    "references": [
      {
        "name": "ACC/AHA 2026",
        "url": "https://doi.org/10.1161/CIR.0000000000001423"
      }
    ],
    "related": [
      "non-hdl-cholesterol",
      "tg-hdl-ratio",
      "lipoprotein-a"
    ],
    "version": "1.0",
    "review": null
  },
  "result-cbc": {
    "slug": "result-cbc",
    "kind": "result",
    "name": "CBC Blood Report Meaning",
    "title": "CBC Blood Report Meaning | QXL Diagnostics",
    "description": "Understand haemoglobin, WBC, platelets and MCV.",
    "formula": "Read the original result and its reporting units.",
    "example": "Hb 9.5 g/dL with low MCV suggests a microcytic anaemia pattern, not a specific cause.",
    "sections": [
      {
        "heading": "What does the test measure?",
        "body": "CBC evaluates red blood cells, haemoglobin, white cells and platelets."
      },
      {
        "heading": "Understanding the result",
        "body": "Interpret against age, sex and pregnancy-specific reference intervals. Low haemoglobin can indicate anaemia; MCV describes cell size. White-cell and platelet findings need context."
      },
      {
        "heading": "Factors affecting interpretation",
        "body": "Hydration, medicines, specimen quality and platelet clumping may affect findings."
      },
      {
        "heading": "When should it be repeated?",
        "body": "Repeat depends on severity, symptoms and treatment response."
      },
      {
        "heading": "When to seek medical assessment",
        "body": "Active bleeding, fainting, severe breathlessness or fever with severe neutropenia requires urgent assessment."
      }
    ],
    "faqs": [
      {
        "q": "Does CBC require fasting?",
        "a": "Usually not."
      },
      {
        "q": "Does high WBC prove infection?",
        "a": "No."
      },
      {
        "q": "Does CBC prove iron deficiency?",
        "a": "No."
      },
      {
        "q": "Can clumping affect platelets?",
        "a": "Yes."
      }
    ],
    "tests": [
      "cbc"
    ],
    "references": [
      {
        "name": "MedlinePlus CBC",
        "url": "https://medlineplus.gov/lab-tests/complete-blood-count-cbc/"
      }
    ],
    "related": [],
    "version": "1.0",
    "review": null
  },
  "result-liver-function": {
    "slug": "result-liver-function",
    "kind": "result",
    "name": "Liver Function Test Result Meaning",
    "title": "Liver Function Test Result Meaning | QXL Diagnostics",
    "description": "Understand ALT, AST, ALP, bilirubin and albumin.",
    "formula": "Read the original result and its reporting units.",
    "example": "An isolated raised ALT does not diagnose fatty liver.",
    "sections": [
      {
        "heading": "What does the test measure?",
        "body": "Liver panels describe injury, bile flow and selected aspects of liver function."
      },
      {
        "heading": "Understanding the result",
        "body": "ALT and AST are injury markers; ALP and GGT can help assess cholestatic patterns. Bilirubin and albumin need context and local reference intervals."
      },
      {
        "heading": "Factors affecting interpretation",
        "body": "Exercise, alcohol, medication, muscle injury and bone conditions may affect values."
      },
      {
        "heading": "When should it be repeated?",
        "body": "Investigate significant abnormalities rather than repeating indefinitely without assessment."
      },
      {
        "heading": "When to seek medical assessment",
        "body": "Jaundice with confusion, fever, bleeding or severe pain needs urgent care."
      }
    ],
    "faqs": [
      {
        "q": "Do high enzymes mean failure?",
        "a": "Not necessarily."
      },
      {
        "q": "Can exercise raise AST?",
        "a": "Yes."
      },
      {
        "q": "Can fatty liver have normal enzymes?",
        "a": "Yes."
      },
      {
        "q": "Is ALP specific to liver?",
        "a": "No."
      }
    ],
    "tests": [
      "lft"
    ],
    "references": [
      {
        "name": "ACG abnormal liver chemistries",
        "url": "https://doi.org/10.1038/ajg.2016.517"
      }
    ],
    "related": [
      "ast-alt-ratio"
    ],
    "version": "1.0",
    "review": null
  },
  "result-creatinine-egfr": {
    "slug": "result-creatinine-egfr",
    "kind": "result",
    "name": "Creatinine and eGFR Result Meaning",
    "title": "Creatinine and eGFR Result Meaning | QXL Diagnostics",
    "description": "Understand kidney filtration, eGFR categories and urine ACR.",
    "formula": "Read the original result and its reporting units.",
    "example": "52 lies in G3a numerical range; one result alone does not establish CKD.",
    "sections": [
      {
        "heading": "What does the test measure?",
        "body": "Creatinine is associated with muscle metabolism; eGFR estimates filtration."
      },
      {
        "heading": "Understanding the result",
        "body": "KDIGO eGFR categories in mL/min/1.73 m²: G1 ≥90, G2 60–89, G3a 45–59, G3b 30–44, G4 15–29, G5 <15. CKD needs evidence of chronicity and appropriate criteria."
      },
      {
        "heading": "Factors affecting interpretation",
        "body": "Muscle mass, diet, medicines, pregnancy and changing kidney function affect estimates."
      },
      {
        "heading": "When should it be repeated?",
        "body": "Unexpected abnormalities need timely evaluation; chronicity generally requires at least three months or other evidence."
      },
      {
        "heading": "When to seek medical assessment",
        "body": "Reduced urine output, severe swelling or breathlessness requires prompt care."
      }
    ],
    "faqs": [
      {
        "q": "Does raised creatinine always mean CKD?",
        "a": "No."
      },
      {
        "q": "Is ACR complementary?",
        "a": "Yes."
      },
      {
        "q": "Is eGFR reliable in acute kidney injury?",
        "a": "Standard estimates are unreliable with rapidly changing creatinine."
      },
      {
        "q": "Can creatinine be normal with kidney damage?",
        "a": "Yes."
      }
    ],
    "tests": [
      "creatinine",
      "urine-acr"
    ],
    "references": [
      {
        "name": "KDIGO 2024",
        "url": "https://kdigo.org/guidelines/ckd-evaluation-and-management/"
      }
    ],
    "related": [
      "urine-acr"
    ],
    "version": "1.0",
    "review": null
  }
};
