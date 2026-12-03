/**
 * Gateway To Future (GTF) — Plain-English Lesson Title & Subtitle Catalog (A1–C1)
 *
 * Ensures every chapter, vocabulary deck, grammar lesson, listening/reading lab, and
 * practice exam across A1–C1 presents:
 *  1. Clear plain-English meaning alongside the authentic German topic.
 *  2. Pure English subtitles explaining what the student learns (zero German-only walls,
 *     zero Roman Hinglish in chapter titles, zero cryptic internal codes like "122 Säulen",
 *     "122 Zeilen", "Säule 01", "Daily Factory", or raw lab numbers).
 */

export interface CleanLessonCopy {
  title: string;
  subtitle: string;
}

export const LESSON_ENGLISH_CATALOG: Record<string, CleanLessonCopy> = {
  // ── A1 GRAMMAR & TEXTBOOK LESSONS ──────────────────────────────────────────
  "a1-grammar-01-satzbau-v2": {
    title: "Word Order, W-Questions & Sentence Frame (Satzbau & Verbposition 2)",
    subtitle:
      "Learn how to build clear German statements, yes/no questions, and W-questions with the conjugated verb in position 2.",
  },
  "a1-grammar-02-akkusativ-artikel": {
    title: "Articles, Accusative Case & Negation (Artikel, Akkusativ & kein/nicht)",
    subtitle:
      "Master definite and indefinite articles (der -> den, ein -> einen), common accusative verbs, and when to negate with kein vs. nicht.",
  },
  "a1-grammar-03-trennbare-modalverben": {
    title: "Separable Verbs, Modal Verbs & Time Prepositions (Trennbare & Modalverben)",
    subtitle:
      "Use können, müssen, and wollen with the sentence bracket, separable prefixes (auf-, an-, ein-), and time words (um, am, im).",
  },
  "book-a1-kapitel-1-a1_kapitel_1_grundlagen_und_satzbau": {
    title: "Basic Foundations, Greetings & Sentence Structure (Grundlagen & Satzbau)",
    subtitle:
      "Core A1 textbook lesson covering first German greetings, personal pronouns, present-tense verbs, and basic word order.",
  },
  "book-a1-kapitel-1-a1_1_kapitel_01": {
    title: "Hello Germany! Greetings, Alphabet & Pronunciation (Begrüßung & Phonetik)",
    subtitle:
      "Practice formal vs. informal greetings, spelling names aloud, German umlauts (ä, ö, ü, ß), and natural pronunciation.",
  },
  "book-a1-kapitel-2-a1_1_kapitel_02": {
    title: "At the Supermarket & The Accusative Case (Im Supermarkt & Akkusativ)",
    subtitle:
      "Learn food vocabulary, quantities, euro prices, and direct-object article changes while shopping in Germany.",
  },
  "book-a1-kapitel-3-a1_1_kapitel_03": {
    title: "Daily Routine & Separable Verbs (Mein Tagesablauf & Trennbare Verben)",
    subtitle:
      "Describe your daily schedule from morning to evening using official clock times and separable verbs like aufstehen and einkaufen.",
  },
  "book-a1-kapitel-4-a1_1_kapitel_04": {
    title: "Family, Friends & Possessive Articles (Familie & Possessivartikel)",
    subtitle:
      "Talk about family members, marital status, and relationships using possessive determiners (mein, dein, sein, ihr).",
  },

  // ── A1 LISTENING & READING LESSONS ─────────────────────────────────────────
  "a1-lab-01-begruessung": {
    title: "Greetings, Introductions & Origin (Begrüßung, Vorstellung & Herkunft)",
    subtitle:
      "Introduce yourself, spell your name, and state your home country and languages using sein, heißen, and kommen.",
  },
  "a1-lab-02-familie": {
    title: "Family, Friends & Relationships (Familie, Freunde & Beziehungen)",
    subtitle:
      "Describe family members, age, and relationships accurately with possessive pronouns and everyday dialogue.",
  },
  "a1-lab-03-einkaufen": {
    title: "Grocery Shopping, Food & Prices (Einkaufen, Lebensmittel & Preise)",
    subtitle:
      "Ask for prices in euros, understand quantities at a Berlin supermarket, and use indefinite articles in the accusative case.",
  },
  "a1-lab-04-wohnen": {
    title: "Housing, Apartment Search & Furniture (Wohnen, Wohnungssuche & Möbel)",
    subtitle:
      "Read short German housing ads and describe rooms, rent, and furniture using essential adjectives (groß, hell, ruhig, möbliert).",
  },
  "a1-lab-05-tagesablauf": {
    title: "Daily Schedule, Telling Time & Weekdays (Tagesablauf, Uhrzeit & Wochentage)",
    subtitle:
      "Understand official 24-hour vs. everyday German clock times and build daily routine sentences with separable verbs.",
  },
  "a1-lab-06-freizeit": {
    title: "Free Time, Hobbies & Making Plans (Freizeit, Hobbys & Verabredungen)",
    subtitle:
      "Talk about sports and leisure activities, express likes with gern / nicht gern, and arrange meetups with friends.",
  },
  "a1-lab-07-restaurant": {
    title: "At the Restaurant: Ordering Food & Drinks (Im Restaurant, Speisen & Getränke)",
    subtitle:
      "Read a German café or restaurant menu, order politely with Ich möchte / Ich hätte gern, and ask for the bill.",
  },
  "a1-lab-08-beruf-alltag": {
    title: "Jobs, Workplace & Daily Tasks (Berufe, Arbeitsplatz & Tätigkeiten)",
    subtitle:
      "Name common professions (masculine and feminine forms), workplaces, and everyday job responsibilities.",
  },
  "a1-lab-09-gesundheit": {
    title: "Body, Health & Visiting the Doctor (Körper, Gesundheit & Beim Arzt)",
    subtitle:
      "Name parts of the body, describe symptoms, use müssen for medical advice, and book a doctor's appointment.",
  },
  "a1-lab-10-stadt-orientierung": {
    title: "Around the City, Transit & Directions (In der Stadt & Orientierung)",
    subtitle:
      "Navigate S-Bahn, U-Bahn, and buses in Berlin, ask for simple directions, and use basic dative location phrases.",
  },
  "a1-lab-11-baecker-supermarkt": {
    title: "At the Bakery & Supermarket: Numbers & Polite Requests (Beim Bäcker & Supermarkt)",
    subtitle:
      "Follow a realistic Berlin shopping dialogue covering euro prices, quantities, and polite requests with 6 comprehension questions.",
  },
  "a1-lab-12-verkehr-wegbeschreibung": {
    title: "Public Transit, Tickets & Asking Directions (Öffentliche Verkehrsmittel & BVG)",
    subtitle:
      "Read transit timetables, buy the right train or bus ticket, and understand step-by-step street directions.",
  },
  "a1-lab-14-nachbarschaft-paket": {
    title: "Apartment Neighbors: Parcel Pickup & Quiet Hours (Hausgemeinschaft in Berlin)",
    subtitle:
      "Read short hallway notes from neighbors, politely ask for help with packages, and understand building rules.",
  },
  "a1-lab-15-wochenmarkt-bestellung": {
    title: "Ordering Fresh Food at the Weekly Market (Auf dem Wochenmarkt bestellen)",
    subtitle:
      "Practice a natural market dialogue between seller and customer comparing prices, weights, and paying politely.",
  },
  "daf-audio-exams-daf-a1-hoeren-01": {
    title: "Listening: Platform Changes & Ticket Counter at Central Station (Am Hauptbahnhof)",
    subtitle:
      "Understand train station loudspeaker announcements, track changes, and ticket counter dialogues in Berlin.",
  },
  "daf-audio-exams-daf-a1-hoeren-02": {
    title: "Listening: Bakery Order & Booking a Doctor's Appointment (Bäckerei & Arzttermin)",
    subtitle:
      "Follow everyday spoken German in a neighborhood bakery and when scheduling an appointment at a clinic.",
  },
  "daf-audio-exams-daf-a1-hoeren-03": {
    title: "Listening: Viewing an Apartment in Berlin (Wohnungsbesichtigung)",
    subtitle:
      "Listen to a landlord showing a flat in Berlin-Neukölln and answer key questions on rooms, rent, and move-in dates.",
  },
  "wb-factory-a1-hoeren-batch1": {
    title: "Listening: Arriving in Berlin & City Registration (Ankunft & Bürgeramt-Anmeldung)",
    subtitle:
      "Interactive audio dialogue covering arrival at Berlin Central Station and registering your address, with full answer explanations.",
  },
  "a1-modelltest-kompakt-02": {
    title: "A1 Mini Practice Test: Everyday Forms, Short Messages & Notices (Start Deutsch A1)",
    subtitle:
      "8 exam-style A1 practice tasks covering registration forms, short notices, times, and foundational grammar.",
  },

  // ── A2 GRAMMAR & TEXTBOOK LESSONS ──────────────────────────────────────────
  "a2-grammar-01-perfekt-vergangenheit": {
    title: "Spoken Past Tense with haben & sein (Das Perfekt & Partizip II)",
    subtitle:
      "Form the conversational past tense accurately: choose between haben and sein (movement/change of state) and build past participles.",
  },
  "a2-grammar-02-wechselpraepositionen": {
    title: "Two-Way Prepositions: Location vs. Direction (Wechselpräpositionen)",
    subtitle:
      "Master all 9 two-way prepositions (in, an, auf, neben, hinter, über, unter, vor, zwischen) with Wo? (Dative) vs. Wohin? (Accusative).",
  },
  "a2-grammar-03-nebensaetze-adjektive": {
    title: "Subordinate Clauses & Adjective Endings (Nebensätze mit weil/dass/wenn & Adjektive)",
    subtitle:
      "Move the conjugated verb to the end after weil, dass, and wenn, and apply clear adjective endings after articles.",
  },
  "gtf-a2-alltag-beruf": {
    title: "Everyday Life & Workplace Grammar Practice (Alltag & Beruf)",
    subtitle:
      "Guided A2 exercises reviewing the Perfekt past tense, modal verbs in the past (Präteritum), and two-way prepositions.",
  },
  "wb-a2-gtf-a2-alltag-und-wohnung-berlin": {
    title: "Living & Renting in Berlin: Core Grammar Workbook (Alltag & Wohnung)",
    subtitle:
      "Practical A2 sentence-building drills focused on apartment hunting, household communication, and everyday Berlin life.",
  },
  "book-a2-kapitel-1-a2_kapitel_1_perfekt_und_alltag": {
    title: "Past Tense Stories & Daily Life in Germany (Perfekt & Alltag)",
    subtitle:
      "Core A2 textbook lesson on recounting past events, weekend experiences, and daily routines in spoken and written German.",
  },

  // ── A2 LISTENING & READING LESSONS ─────────────────────────────────────────
  "a2-lab-01-wegbeschreibung": {
    title: "Detailed Directions, City Maps & Mobility (Wegbeschreibung & Stadtplan)",
    subtitle:
      "Understand and give multi-step directions across town using two-way prepositions with dative and accusative.",
  },
  "a2-lab-02-arbeit-berufsalltag": {
    title: "Office Life, Phone Calls & Work Emails (Arbeitswelt, Büroalltag & Telefonate)",
    subtitle:
      "Handle polite workplace phone calls, ask follow-up questions, and write short messages to colleagues.",
  },
  "a2-lab-03-reisen-urlaub": {
    title: "Travel Stories, Holidays & Train Tickets (Reisen, Urlaub & Das Perfekt)",
    subtitle:
      "Book rail tickets with Deutsche Bahn and talk about past trips and travel experiences using the Perfekt tense.",
  },
  "a2-lab-04-wohnungssuche-berlin": {
    title: "Flat-Sharing, Rental Ads & Lease Rules (Wohnungssuche, WG-Leben & Mietvertrag)",
    subtitle:
      "Understand Berlin shared-flat interviews (WG-Castings), rental listings, house rules, and utility costs (Nebenkosten).",
  },
  "a2-lab-05-kleidung-wetter": {
    title: "Shopping for Clothes, Weather & Adjectives (Kleidung, Wetter & Adjektive)",
    subtitle:
      "Shop for sizes and colors, understand German weather forecasts, and practice adjective endings after definite articles.",
  },
  "a2-lab-06-kultur-veranstaltungen": {
    title: "Culture, Public Holidays & Invitations (Kultur, Feste & Einladungen)",
    subtitle:
      "Send, accept, or politely decline invitations and learn about major German holidays and social customs.",
  },
  "a2-lab-07-gesundheit-beratung": {
    title: "Illness, Pharmacy Advice & Polite Suggestions (Krankheit, Apotheke & Ratschläge)",
    subtitle:
      "Describe symptoms at a German pharmacy, read medicine instructions, and give polite advice using sollte.",
  },
  "a2-lab-08-medien-nachrichten": {
    title: "Media, Internet & Digital Habits (Medien, Internet & Digitale Welt)",
    subtitle:
      "Discuss smartphones, online shopping, and social media while weighing everyday pros and cons in clear A2 German.",
  },
  "a2-lab-09-bank-finanzen": {
    title: "Opening a Bank Account & Citizen Registration (Bankkonto, Girokonto & Bürgeramt)",
    subtitle:
      "Open a German checking account (Girokonto), understand bank transfers, and complete city address registration.",
  },
  "a2-lab-10-ausbildung-zukunft": {
    title: "Vocational Training, CV Basics & Future Plans (Ausbildung & Zukunftspläne)",
    subtitle:
      "Explore Germany's paid dual vocational training system, structure a simple CV, and express future goals with werden.",
  },
  "a2-lab-11-perfekt-praeteritum-alltag": {
    title: "Past Tense in Action: Perfekt vs. Präteritum (Tagesablauf & Wochenende)",
    subtitle:
      "Compare when Germans use Perfekt vs. war/hatte/konnte in everyday conversation, with 6 guided comprehension drills.",
  },
  "a2-lab-12-arzt-apotheke-krankmeldung": {
    title: "Doctor's Visit, Prescriptions & Calling in Sick (Arztbesuch & Krankmeldung)",
    subtitle:
      "Understand digital sick notes (eAU), prescription types, and how to notify your employer properly using weil and wenn.",
  },
  "a2-lab-14-buergeramt-anmeldung-dialog": {
    title: "Registering Your Address at the Citizen Office (Wohnsitz-Anmeldung im Bürgeramt)",
    subtitle:
      "Follow a realistic counter dialogue covering the landlord confirmation form (Wohnungsgeberbestätigung) and tax ID.",
  },
  "a2-lab-15-fahrrad-werkstatt": {
    title: "At the Repair Shop: Describing Damage & Cost Estimates (In der Fahrradwerkstatt)",
    subtitle:
      "Explain what is broken, ask about repair times and prices, and make polite requests with Könnten Sie…?",
  },
  "daf-audio-exams-daf-a2-hoeren-01": {
    title: "Listening: Radio Traffic, Weather & Office Voicemails (Verkehrsfunk & Büronachrichten)",
    subtitle:
      "Train selective listening on short German radio updates and voicemail messages from workplace colleagues.",
  },
  "daf-audio-exams-daf-a2-hoeren-02": {
    title: "Listening: Shared-Flat Viewing & Lease Details (WG-Besichtigung & Mietvertrag)",
    subtitle:
      "Follow a Berlin-Prenzlauer Berg flat-share conversation about deposit, move-in date, and shared chores.",
  },
  "wb-factory-a2-lesen-batch1": {
    title: "Reading: Shift Schedules, House Rules & Sick Leave Notices (Dienstplan & Hausordnung)",
    subtitle:
      "Read authentic workplace notices, duty rosters, and building rules with step-by-step English explanations.",
  },
  "a2-modelltest-kompakt-02": {
    title: "A2 Mini Practice Test: Emails, Classified Ads & Grammar Cloze (Goethe / telc A2)",
    subtitle:
      "8 exam-style A2 tasks testing reading comprehension, past tense, two-way prepositions, and clause connectors.",
  },

  // ── B1 GRAMMAR & WORKBOOK LESSONS ──────────────────────────────────────────
  "b1-grammar-01-nebensaetze-konnektoren": {
    title: "Subordinate Clauses & Connectors (Nebensätze: weil, obwohl, damit, sodass)",
    subtitle:
      "Contrast verb-final subordinating conjunctions (weil, obwohl) with inverted adverbial connectors (deshalb, trotzdem).",
  },
  "b1-grammar-02-passiv-formen": {
    title: "Process Passive Voice Across Tenses (Vorgangspassiv: werden + Partizip II)",
    subtitle:
      "Focus on actions and processes in present, past, and modal passive structures, including von (agent) vs. durch (means).",
  },
  "b1-grammar-03-relativsaetze": {
    title: "Relative Clauses in All Four Cases (Relativsätze & Präpositionen)",
    subtitle:
      "Connect ideas smoothly by matching gender/number to the noun and case to the verb inside the relative clause (der, dem, denen, dessen).",
  },
  "b1-grammar-04-konjunktiv-ii": {
    title: "Polite Requests, Wishes & Unreal Conditionals (Konjunktiv II: würde, wäre, hätte)",
    subtitle:
      "Express diplomatic requests, advice (sollte), wishes, and hypothetical wenn-sentences accurately in spoken and written B1 German.",
  },
  "b1-grammar-05-infinitivsaetze": {
    title: "Infinitive Clauses with zu, um…zu, ohne…zu & statt…zu (Infinitivkonstruktionen)",
    subtitle:
      "Know exactly when to use zu + infinitive, where zu sits inside separable verbs (anzufangen), and which verbs omit zu.",
  },
  "b1-grammar-06-genitiv-n-deklination": {
    title: "Genitive Prepositions, n-Declension & Two-Part Connectors (Genitiv & Doppelkonnektoren)",
    subtitle:
      "Use wegen, trotz, and während with the genitive, spot weak masculine nouns (-n/-en), and pair sowohl…als auch / je…desto.",
  },
  "gtf-b1-grammatik-booster": {
    title: "Clause Connectors & Word Order Practice Sheet (Nebensätze & Konnektoren)",
    subtitle:
      "Targeted B1 sentence drills reinforcing cause, contrast, and purpose clauses for Goethe and telc exams.",
  },
  "gtf-b1-pruefungstraining": {
    title: "Reading & Writing Exam Workshop: Passive, Relatives & Phrases (B1 Prüfungstraining)",
    subtitle:
      "Integrated B1 exam training combining reading tasks, passive voice, relative clauses, and high-scoring writing phrases.",
  },

  // ── B1 LISTENING & READING LESSONS ─────────────────────────────────────────
  "b1-lab-01-goethe-hoeren-teil1": {
    title: "Listening Part 1: Station Announcements & Short Reports (Goethe B1 Hören Teil 1)",
    subtitle:
      "Practice authentic airport, rail, and radio announcements with True/False + detail questions in exam format.",
  },
  "b1-lab-02-telc-hoeren-alltag": {
    title: "Listening Part 2: Workplace Culture & Interviews (telc B1 Hören Teil 2)",
    subtitle:
      "Follow a longer interview about modern work-life balance, hybrid teams, and sustainability in Berlin companies.",
  },
  "b1-lab-03-lesen-blog-meinung": {
    title: "Reading Part 1: Opinion Blogs & Everyday Society (Goethe B1 Lesen Teil 1)",
    subtitle:
      "Read blog posts on urban living, e-mobility, and sustainability while solving gist and detail questions.",
  },
  "b1-lab-04-sprachbausteine-brief": {
    title: "Grammar in Context: Formal Letter Cloze Practice (telc B1 Sprachbausteine)",
    subtitle:
      "Complete authentic telc B1 gap-fill letters testing fixed prepositions, relative pronouns, Konjunktiv II, and connectors.",
  },
  "b1-lab-05-hoeren-vortrag": {
    title: "Listening Part 3: Short Lectures & Note-Taking (B1 Hören Teil 3)",
    subtitle:
      "Follow structured informational talks, catch signposting phrases, and answer key comprehension questions.",
  },
  "b1-lab-06-lesen-anzeigen-suche": {
    title: "Reading Part 2: Matching Job & Housing Ads to Profiles (B1 Lesen Teil 2)",
    subtitle:
      "Scan classified ads for jobs, courses, and apartments and match every requirement accurately to candidate profiles.",
  },
  "b1-lab-07-schreiben-redemittel": {
    title: "Formal Writing: Complaints, Requests & Email Phrases (B1 Schreiben)",
    subtitle:
      "Build high-scoring Goethe/telc formal emails with ready-to-use subject lines, polite openings, reasons, and closings.",
  },
  "b1-lab-08-sprechen-praesentation": {
    title: "Speaking Part 2: Giving a 5-Step Topic Presentation (B1 Sprechen Teil 2)",
    subtitle:
      "Structure your B1 oral presentation clearly: introduce the topic, share experience, compare countries, weigh pros/cons, and conclude.",
  },
  "b1-lab-09-diskussion-argumente": {
    title: "Speaking Part 3: Joint Planning & Polite Negotiation (B1 Sprechen Teil 3)",
    subtitle:
      "Practice partner exam dialogues: make suggestions, politely disagree, schedule times, and agree on a shared plan.",
  },
  "b1-lab-10-vollsimulation-b1": {
    title: "Full B1 Mock Exam Rehearsal: Reading, Listening & Grammar (B1 Generalprobe)",
    subtitle:
      "Complete an integrated B1 dress-rehearsal paper across reading, listening, and grammar in context with full answer keys.",
  },
  "b1-lab-11-wohnungssuche-mietvertrag": {
    title: "Reading & Grammar: Apartment Hunting & Lease Agreements (Wohnungssuche & Mietvertrag)",
    subtitle:
      "Analyze a realistic landlord email and rental contract terms with 6 Goethe/telc comprehension and cloze questions.",
  },
  "b1-lab-12-arbeitsvertrag-probezeit": {
    title: "Employment Contracts, Probation Period & Paid Leave (Arbeitsvertrag & Probezeit)",
    subtitle:
      "Understand essential clauses in a German employment contract while practicing passive voice, relative clauses, and obwohl.",
  },
  "b1-lab-14-wg-casting-kaution": {
    title: "Shared Housing: Rent, Security Deposits & Subletting Safely (Warmmiete & Kaution)",
    subtitle:
      "Evaluate Berlin rental listings critically, spot deposit scams, and understand cold rent vs. warm rent (Kalt-/Warmmiete).",
  },
  "b1-lab-15-probezeit-feedbackgespraech": {
    title: "Probation Review Meeting: Discussing Strengths & Goals (Feedbackgespräch)",
    subtitle:
      "Understand constructive supervisor feedback during probation, present your progress, and request training support.",
  },
  "daf-audio-exams-daf-b1-hoeren-01": {
    title: "Listening: Remote Work, Home Office & Berlin Work Culture (Mobiles Arbeiten)",
    subtitle:
      "Goethe/telc B1 interview on flexible working hours, team communication, and modern office life in Germany.",
  },
  "daf-audio-exams-daf-b1-hoeren-02": {
    title: "Listening: Campus Life & Sustainability Habits in Berlin (Universitätsleben)",
    subtitle:
      "Follow a student conversation at TU Berlin discussing university routines, transport, and everyday eco-habits.",
  },
  "wb-factory-b1-hoeren-batch1": {
    title: "Listening: Career Counseling & Further Training Appointment (Agentur für Arbeit)",
    subtitle:
      "Authentic B1 consultation dialogue at the German Employment Agency covering training vouchers and career steps.",
  },
  "b1-modelltest-kompakt-02": {
    title: "B1 Mini Practice Test: Non-Fiction Reading & Connectors (Goethe / telc B1)",
    subtitle:
      "8 focused B1 exam tasks covering workplace digitalization, Konjunktiv II, um…zu infinitive clauses, and genitive prepositions.",
  },

  // ── B2 GRAMMAR & WORKBOOK LESSONS ──────────────────────────────────────────
  "b2-grammar-01-nominalstil": {
    title: "Nominal Style vs. Verbal Style & Noun-Verb Collocations (Nominalisierung)",
    subtitle:
      "Transform spoken clauses into concise professional noun phrases used in German contracts, reports, and official letters.",
  },
  "b2-grammar-02-passiversatz-konjunktiv1": {
    title: "Passive Alternatives & Indirect Speech (Passiversatzformen & Konjunktiv I)",
    subtitle:
      "Master sein + zu + infinitive, sich lassen + infinitive, -bar/-lich adjectives, and neutral reporting with Konjunktiv I.",
  },
  "b2-grammar-03-partizipialattribute": {
    title: "Extended Participial Modifiers & Subjective Modal Verbs (Partizipialattribute)",
    subtitle:
      "Decode dense left-hand noun modifiers in specialist articles and express degrees of certainty with müssen, dürften, and sollen.",
  },
  "wb-b2-gtf-b2-fachsprache-und-anerkennung": {
    title: "Professional German & Credential Recognition Grammar (Fachsprache & Anerkennung)",
    subtitle:
      "B2 grammar and formal expression drills tailored for international professionals and licensing pathways in Germany.",
  },
  "wb_mat_combined_deutsch_b2_c1_gesamtwerk_122_saeulen_first": {
    title: "Complete B2–C1 Reference Grammar Compendium (Referenzgrammatik B2/C1)",
    subtitle:
      "Comprehensive advanced German grammar reference covering professional and university sentence structures.",
  },
  "wb_mat_deutsch_b2_komplette_grammatik_122_saeulen_gesamtwerk": {
    title: "Complete B2 Reference Grammar Compendium (Referenzgrammatik B2)",
    subtitle:
      "Structured B2 reference handbook covering complex clauses, passive alternatives, and formal style.",
  },
  "gtf-b2-pflege-beruf": {
    title: "Healthcare & Workplace Communication: Handover & Patient Talks (Pflege & Beruf)",
    subtitle:
      "Practice structured clinical shift handovers, care documentation, and empathetic patient conversations at B2 level.",
  },

  // ── B2 LISTENING & READING LESSONS ─────────────────────────────────────────
  "b2-lab-01-beruf-arbeitswelt": {
    title: "Workplace Communication & Leading Team Meetings (Teambesprechung)",
    subtitle:
      "Moderate professional meetings, structure agendas, and deliver diplomatic feedback to colleagues and managers.",
  },
  "b2-lab-02-bewerbung-anschreiben": {
    title: "Professional Cover Letters & German CV Standards (Anschreiben DIN 5008)",
    subtitle:
      "Write persuasive German job application letters formatted to DIN 5008 standards, highlighting strengths and salary expectations.",
  },
  "b2-lab-03-vorstellungsgespraech": {
    title: "Mastering the German Job Interview & Salary Talks (Das Vorstellungsgespräch)",
    subtitle:
      "Present your professional background confidently, answer strengths/weaknesses questions, and negotiate contract terms.",
  },
  "b2-lab-04-berufsbezogenes-hoeren": {
    title: "Listening: Executive Briefings & Works Council Meetings (Fachvortrag & Betriebsrat)",
    subtitle:
      "Understand natural-pace workplace presentations, idiomatic expressions, and discussions on company policy.",
  },
  "b2-lab-05-fachartikel-lesen": {
    title: "Reading: Economic Reports & Specialist Articles (Wirtschaftsbericht & Fachartikel)",
    subtitle:
      "Analyze demanding German business journalism featuring participial modifiers and passive replacement structures.",
  },
  "b2-lab-06-formelle-korrespondenz": {
    title: "Formal Business Correspondence, Deadlines & Reminders (Geschäftskorrespondenz)",
    subtitle:
      "Draft clear B2B emails, set binding deadlines, respond to delivery delays, and write polite payment reminders.",
  },
  "b2-lab-07-argumentation-debatte": {
    title: "Structured Argumentation & Debating Complex Topics (Argumentation & Debatte)",
    subtitle:
      "Defend nuanced viewpoints, weigh counterarguments, and use past-tense Konjunktiv II (hätte…gemacht) accurately.",
  },
  "b2-lab-08-daten-diagramme": {
    title: "Describing Charts, Trends & Statistics Precisely (Grafik- & Diagrammbeschreibung)",
    subtitle:
      "Summarize graphs, percentages, and year-over-year changes clearly for Goethe B2 and telc presentations.",
  },
  "b2-lab-09-fachsprache-vertraege": {
    title: "German Employment Law, Probation & Dismissal Protection (Arbeitsvertrag & Recht)",
    subtitle:
      "Decode key German contract clauses step by step: probation, working-time accounts, confidentiality, and notice periods.",
  },
  "b2-lab-10-vollsimulation-b2": {
    title: "Full B2 Workplace Mock Exam Rehearsal (B2 Beruf Generalprobe)",
    subtitle:
      "Complete a full telc / Goethe B2 Beruf mock unit testing workplace reading, listening, and formal language accuracy.",
  },
  "b2-lab-11-beruf-emails-beschwerdemanagement": {
    title: "Professional Emails & Handling Customer Complaints (Beschwerdemanagement)",
    subtitle:
      "Navigate a realistic German office scenario on delivery delays and customer de-escalation with 6 graded tasks.",
  },
  "b2-lab-12-anerkennung-behordenbrief": {
    title: "Credential Recognition & Official Authority Letters (Anerkennungsverfahren)",
    subtitle:
      "Understand formal German administrative notices (Defizitbescheid), legal deadlines, and B2 nominal style.",
  },
  "b2-lab-14-arbeitszeitmodelle-vier-tage": {
    title: "Reading Debate: The Four-Day Workweek vs. Shift Work (Vier-Tage-Woche)",
    subtitle:
      "Analyze a balanced B2 economic commentary comparing office productivity trials with hospital and industry shift schedules.",
  },
  "b2-lab-15-epa-digitalisierung-gesundheit": {
    title: "Digital Health Records & Data Privacy in Hospitals (Elektronische Patientenakte)",
    subtitle:
      "Read a B2 healthcare & data-protection article on electronic patient files, medication safety, and patient consent.",
  },
  "daf-audio-exams-daf-b2-hoeren-01": {
    title: "Listening: Radio Panel on AI in Modern Medicine & Nursing (KI in Medizin & Pflege)",
    subtitle:
      "Follow a multi-speaker German radio panel debating clinical AI tools, ethics, and hospital workload relief.",
  },
  "daf-audio-exams-daf-b2-hoeren-02": {
    title: "Listening: Skilled Labor Shortage, Opportunity Card & Licensing (Chancenkarte)",
    subtitle:
      "Science & policy podcast examining Germany's Opportunity Card and recognition of international qualifications.",
  },
  "wb-factory-b2-hoeren-batch1": {
    title: "Listening: Hospital Symposium on Digitalization & Staffing (Klinik-Symposium)",
    subtitle:
      "B2 panel discussion on hospital digital workflows and nursing team management with detailed comprehension key.",
  },
  "wb-factory-b2-lesen-batch1": {
    title: "Reading: Collective Bargaining, Labor Law & Licensing (Tarifvertrag & Arbeitsrecht)",
    subtitle:
      "Editorial B2 reading passage on German union wage agreements, working hours, and professional recognition.",
  },
  "b2-modelltest-kompakt-02": {
    title: "B2 Mini Practice Test: Specialist Articles, Konjunktiv I & Passive (Goethe / telc B2)",
    subtitle:
      "8 advanced B2 tasks covering formal reporting, noun-verb collocations, passive alternatives, and participial modifiers.",
  },

  // ── C1 GRAMMAR & ACADEMIC LESSONS ──────────────────────────────────────────
  "c1-grammar-01-nominalisierung": {
    title: "Academic Nominalization & Clause Compression (Nominalisierung im Wissenschaftsstil)",
    subtitle:
      "Convert causal, concessive, conditional, and modal clauses into compact C1 genitive prepositional phrases.",
  },
  "c1-grammar-02-konjunktiv-1": {
    title: "Academic Indirect Speech & Reporting Sources (Konjunktiv I & Ersatzformen)",
    subtitle:
      "Cite research and expert claims neutrally (sei, habe, werde) and switch cleanly to Konjunktiv II when plural forms overlap.",
  },
  "c1-grammar-03-partizipialattribute": {
    title: "Extended Participial Attributes & Gerundive Forms (Partizipialattribute & Gerundivum)",
    subtitle:
      "Unpack dense university-level left-hand modifiers and zu + Partizip I structures into clear relative clauses.",
  },
  "c1-grammar-04-funktionsverbgefuege": {
    title: "Advanced Noun-Verb Structures & Academic Connectors (Funktionsverbgefüge)",
    subtitle:
      "Master high-register collocations (Rechnung tragen, in Betracht ziehen) and formal C1 discourse connectors.",
  },
  "c1-lab-01-hochschul-kolloquium": {
    title: "Listening: University Colloquium on AI in Academic Research (Hochschul-Kolloquium)",
    subtitle:
      "Authentic C1 seminar discussion between a professor and a master's candidate on citation standards, AI disclosure, and originality.",
  },
  "c1-lab-02-fachkraefte-demografie": {
    title: "Reading: Demographic Change & Skilled Immigration Analysis (Demografischer Wandel)",
    subtitle:
      "University-level analytical article testing paraphrase recognition, genitive prepositions, and extended modifiers.",
  },
  "c1-lab-03-klinik-interprofessionell": {
    title: "Listening: Interprofessional Case Conference & Discharge Planning (Fallkonferenz)",
    subtitle:
      "Natural C1 clinical briefing between senior physician and ward lead on complex medication and post-discharge care.",
  },
  "c1-lab-04-sprachbausteine-stil": {
    title: "Academic Style Transformation & Cloze Precision (Akademische Sprachbausteine)",
    subtitle:
      "Targeted Goethe C1 and telc C1 Hochschule training on genitive prepositions, Konjunktiv I, and formal register.",
  },
};

/**
 * Strips internal/cryptic prefixes (`Säule 01 ·`, `122 Säulen`, `122 Zeilen`, `Daily Factory`,
 * duplicate `GTF A2`, raw `LAB 14` codes) if an unmapped dynamic workbook ID ever appears.
 */
export function sanitizeFallbackTitle(rawTitle: string): string {
  return (rawTitle || "")
    .replace(/^[^\wÄÖÜäöüß0-9]+/, "")
    .replace(/^Säule\s*\d+\s*[·•:\-–—]\s*/i, "")
    .replace(/\b122\s*(Säulen|Saeulen|Zeilen)\b\s*[·•:\-–—]?\s*/gi, "")
    .replace(/^GTF\s+([A-C][12])\s+Arbeitsbuch\s*[—–-]\s*GTF\s+\1\s+/i, "$1 Workbook: ")
    .replace(/^GTF\s+Deutsch\s+([A-C][12])\s+Lehrbuch\s*[•·\-–—]\s*/i, "$1 Textbook · ")
    .replace(/\s+—\s+Wortschatz$/i, " — Vocabulary Deck")
    .replace(/\s{2,}/g, " ")
    .trim();
}

export function sanitizeFallbackSubtitle(rawSubtitle: string, fallbackLabel = "German"): string {
  const s = (rawSubtitle || "").trim();
  if (
    !s ||
    /Official material for German Language Academy/i.test(s) ||
    /Daily Factory/i.test(s) ||
    /Original Lehrmaterial \(Drive Cloud Sync\)/i.test(s)
  ) {
    return `Guided ${fallbackLabel} lesson with clear examples, vocabulary support, and practice questions.`;
  }
  return s
    .replace(/^122\s*(Säulen|Saeulen|Zeilen)\s*[^:]*:\s*/i, "")
    .replace(/\bHindi\/English Musterlösung\b/gi, "English & German answer key")
    .replace(/\bHindi\/Englisch-Bedeutung\b/gi, "clear English meanings")
    .replace(/\s{2,}/g, " ")
    .trim();
}

/**
 * Resolves clear Plain-English + German title & pure English subtitle for any topic or workbook ID.
 */
export function resolveCleanLessonCopy(
  id: string,
  rawTitle: string,
  rawSubtitle?: string,
  levelLabel = "German",
): CleanLessonCopy {
  const cleanId = (id || "").trim();

  // 1. Direct catalog match (covers all A1–C1 grammar, labs, audio exams, and workbooks)
  const direct = LESSON_ENGLISH_CATALOG[cleanId];
  if (direct) return direct;

  // 2. Lab-derived vocabulary deck (`vocab-<labId>`)
  if (cleanId.startsWith("vocab-")) {
    const baseId = cleanId.slice("vocab-".length);
    const base = LESSON_ENGLISH_CATALOG[baseId];
    if (base) {
      const englishTopic = base.title.split("(")[0].trim();
      return {
        title: `${base.title} — Vocabulary`,
        subtitle: `Practice essential ${levelLabel} words, articles, and real-life example sentences for "${englishTopic}" with native German audio.`,
      };
    }
  }

  // 3. Workbook-derived flashcard deck (`wb-fc-<wbId>`)
  if (cleanId.startsWith("wb-fc-")) {
    const baseId = cleanId.slice("wb-fc-".length);
    const base = LESSON_ENGLISH_CATALOG[baseId];
    if (base) {
      return {
        title: `${base.title} — Flashcards`,
        subtitle: `Review key ${levelLabel} vocabulary, phrases, and example sentences from this lesson with native German audio.`,
      };
    }
  }

  return {
    title: sanitizeFallbackTitle(rawTitle) || `${levelLabel} Lesson`,
    subtitle: sanitizeFallbackSubtitle(rawSubtitle || "", levelLabel),
  };
}
