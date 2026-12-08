import type { InteractiveStep } from '../types';

export interface JurisdictionProfile {
    key: string;
    aliases: string[];
    nameEn: string;
    nameFa: string;
    legalFamilyEn: string;
    legalFamilyFa: string;
    apexCourtsEn: string;
    apexCourtsFa: string;
    primarySourcesEn: string;
    primarySourcesFa: string;
    officialDomains: string[];
    evidenceLawFa: string;
    evidenceLawEn: string;
    citationStyleHint: string;
}

const JURISDICTION_PROFILES: JurisdictionProfile[] = [
    {
        key: 'Iran',
        aliases: ['iran', 'جمهوری اسلامی ایران', 'ایران'],
        nameEn: 'Islamic Republic of Iran',
        nameFa: 'جمهوری اسلامی ایران',
        legalFamilyEn: 'Codified Civil & Islamic Jurisprudence (Imamiyyah Feqh)',
        legalFamilyFa: 'نظام حقوقی مدون ایران و فقه امامیه',
        apexCourtsEn: 'Supreme Court of Iran (Diwan-e Ali-ye Keshvar) & Court of Administrative Justice',
        apexCourtsFa: 'دیوان عالی کشور (آرای وحدت رویه و اصراری)، دیوان عدالت اداری و محاکم تجدیدنظر استان',
        primarySourcesEn: 'Constitution of Iran, Iranian Civil Code, Islamic Penal Code, Commercial Code, Civil & Criminal Procedure Codes',
        primarySourcesFa: 'قانون اساسی، قانون مدنی، قانون مجازات اسلامی، قانون تجارت، آیین دادرسی مدنی و کیفری و قوانین خاص (qavanin.ir / dotic.ir / rrk.ir)',
        officialDomains: ['qavanin.ir', 'dotic.ir', 'rrk.ir', 'rc.majlis.ir', 'divan-edalat.ir'],
        evidenceLawFa: 'مواد ۱۲۵۷ به بعد قانون مدنی، قانون آیین دادرسی مدنی و کیفری و قانون تجارت الکترونیک در خصوص ادله الکترونیک و صوتی/تصویری',
        evidenceLawEn: 'Iranian Civil Code (Arts. 1257 et seq.), Civil/Criminal Procedure Codes, and Electronic Commerce Law',
        citationStyleHint: 'قوانین موضوعه ایران و آرای وحدت رویه دیوان عالی کشور',
    },
    {
        key: 'Australia',
        aliases: ['australia', 'استرالیا', 'au', 'commonwealth of australia'],
        nameEn: 'Australia (Commonwealth & State/Territory Law)',
        nameFa: 'استرالیا (فدرال کامنولث و ایالات)',
        legalFamilyEn: 'Common Law System (Federal Constitutional Parliamentary Monarchy)',
        legalFamilyFa: 'نظام کامن‌لا و فدرال استرالیا',
        apexCourtsEn: 'High Court of Australia [HCA], Federal Court of Australia [FCA], and State/Territory Supreme Courts',
        apexCourtsFa: 'دادگاه عالی استرالیا (High Court of Australia)، دادگاه فدرال (FCA) و دیوان‌های عالی ایالتی',
        primarySourcesEn: 'Australian Constitution 1901 (Cth), Commonwealth & State Acts (Federal Register of Legislation), Competition and Consumer Act 2010 (Cth) / ACL, Corporations Act 2001 (Cth), Cheques Act 1986 (Cth), Bills of Exchange Act 1909 (Cth), Evidence Act 1995 (Cth), Criminal Code Act 1995 (Cth)',
        primarySourcesFa: 'قانون اساسی استرالیا ۱۹۰۱، قوانین فدرال و ایالتی (legislation.gov.au و AustLII)، قوانین تجارت، شرکت‌ها (Corporations Act 2001)، چک (Cheques Act 1986)، برات (Bills of Exchange Act 1909) و رویه قضایی لازم‌الاتباع (Stare Decisis)',
        officialDomains: ['legislation.gov.au', 'austlii.edu.au', 'hcourt.gov.au', 'fedcourt.gov.au', 'ag.gov.au', 'asic.gov.au', 'alrc.gov.au'],
        evidenceLawFa: 'قانون ادله استرالیا (Evidence Act 1995 (Cth) و قوانین ادله ایالتی)، اصول زنجیره نگهداری دلیل (Chain of Custody) و رویه‌های قضایی دادگاه عالی استرالیا (HCA)',
        evidenceLawEn: 'Uniform Evidence Law (Evidence Act 1995 (Cth) & State equivalents), common law admissibility, hearsay/authentication rules, and High Court of Australia precedents',
        citationStyleHint: 'Australian Guide to Legal Citation (AGLC4) — e.g., Cheques Act 1986 (Cth), s 16; [Year] HCA Number',
    },
    {
        key: 'USA',
        aliases: ['usa', 'united states', 'united states of america', 'us', 'آمریکا', 'ایالات متحده'],
        nameEn: 'United States of America (Federal & State Law)',
        nameFa: 'ایالات متحده آمریکا (فدرال و ایالتی)',
        legalFamilyEn: 'Common Law System (Federal & State Constitutional System)',
        legalFamilyFa: 'نظام کامن‌لا و حقوق فدرال/ایالتی ایالات متحده آمریکا',
        apexCourtsEn: 'Supreme Court of the United States (SCOTUS), US Circuit Courts of Appeals, and State Supreme Courts',
        apexCourtsFa: 'دیوان عالی ایالات متحده (SCOTUS)، دادگاه‌های استیناف فدرال و دیوان‌های عالی ایالتی',
        primarySourcesEn: 'US Constitution, United States Code (U.S.C.), Code of Federal Regulations (C.F.R.), Uniform Commercial Code (UCC), Restatements of Law, Federal Rules of Civil/Criminal Procedure & Evidence (FRCP/FRE), Model Penal Code',
        primarySourcesFa: 'قانون اساسی آمریکا، مجموعه قوانین فدرال (U.S.C.)، کد متحدالشکل تجاری (UCC)، ریستیتمنت‌ها (Restatements)، آیین دادرسی و ادله فدرال (FRCP/FRE) و آرای دیوان عالی فدرال',
        officialDomains: ['law.cornell.edu', 'supremecourt.gov', 'uscode.house.gov', 'justia.com', 'oyez.org', 'uscourts.gov'],
        evidenceLawFa: 'قواعد فدرال ادله (Federal Rules of Evidence - FRE، به‌ویژه مواد ۹۰۱ و ۹۰۲ در احراز اصالت ادله دیجیتال)، استاندارد Daubert و رویه قضایی فدرال',
        evidenceLawEn: 'Federal Rules of Evidence (FRE Arts. VII–X, Rules 901–902 authentication), Daubert standard, and US Supreme Court / Circuit precedents',
        citationStyleHint: 'The Bluebook — U.S.C., UCC §, U.S. Reports / F.3d / F.4th',
    },
    {
        key: 'UK',
        aliases: ['uk', 'united kingdom', 'england', 'britain', 'great britain', 'انگلستان', 'بریتانیا'],
        nameEn: 'United Kingdom (England & Wales / UK Statutory & Common Law)',
        nameFa: 'انگلستان و ولز / پادشاهی متحد بریتانیا',
        legalFamilyEn: 'Common Law & Equity System (Parliamentary Sovereignty & Binding Precedent)',
        legalFamilyFa: 'نظام کامن‌لا و انصاف (Equity) بریتانیا',
        apexCourtsEn: 'Supreme Court of the United Kingdom [UKSC], Privy Council [UKPC], Court of Appeal [EWCA], High Court [EWHC]',
        apexCourtsFa: 'دیوان عالی بریتانیا (UKSC)، دادگاه استیناف (EWCA) و دادگاه عالی دادگستری (EWHC)',
        primarySourcesEn: 'Acts of Parliament (legislation.gov.uk), Sale of Goods Act 1979, Bills of Exchange Act 1882, Cheques Act 1957/1992, Consumer Rights Act 2015, Civil Procedure Rules (CPR), Police and Criminal Evidence Act 1984 (PACE)',
        primarySourcesFa: 'قوانین مصوب پارلمان بریتانیا (legislation.gov.uk)، قانون برات ۱۸۸۲ و چک ۱۹۵۷/۱۹۹۲، آیین دادرسی مدنی (CPR)، قانون ادله کیفری (PACE 1984) و رویه‌های لازم‌الاتباع کامن‌لا و انصاف',
        officialDomains: ['legislation.gov.uk', 'bailii.org', 'supremecourt.uk', 'judiciary.uk', 'caselaw.nationalarchives.gov.uk'],
        evidenceLawFa: 'قواعد ادله مدنی و کیفری انگلستان (Civil Evidence Act 1995، Criminal Justice Act 2003، قانون PACE 1984 و دستورالعمل‌های آیین دادرسی CPR)',
        evidenceLawEn: 'Civil Evidence Act 1995, Criminal Justice Act 2003, PACE 1984, Civil Procedure Rules (CPR Part 32/35), and UKSC/EWCA case law',
        citationStyleHint: 'OSCOLA — [Year] UKSC No / [Year] EWCA Civ No / Acts of Parliament by chapter & section',
    },
    {
        key: 'France',
        aliases: ['france', 'فرانسه', 'french republic'],
        nameEn: 'France (French Civil Law / Droit français)',
        nameFa: 'فرانسه (نظام حقوقی نوشته رومی-ژرمنی)',
        legalFamilyEn: 'Civil Law Tradition (Codified Romano-Germanic & Dual Administrative Jurisdiction)',
        legalFamilyFa: 'نظام حقوقی نوشته رومی-ژرمنی و دادرسی دوگانه قضایی/اداری فرانسه',
        apexCourtsEn: 'Cour de cassation (Civil/Commercial/Criminal), Conseil d\'État (Administrative), Conseil constitutionnel',
        apexCourtsFa: 'دیوان تمییز فرانسه (Cour de cassation)، شورای دولتی (Conseil d\'État) و شورای قانون اساسی',
        primarySourcesEn: 'Constitution de 1958, Code civil, Code de commerce, Code monétaire et financier (CMF), Code pénal, Code de procédure civile (CPC), Code de procédure pénale (CPP)',
        primarySourcesFa: 'قانون اساسی ۱۹۵۸، قانون مدنی (Code civil)، قانون تجارت (Code de commerce)، قانون پولی و مالی (CMF)، قانون جزا، آیین دادرسی مدنی/کیفری فرانسه (Légifrance) و دکترین فرانسوی',
        officialDomains: ['legifrance.gouv.fr', 'courdecassation.fr', 'conseil-etat.fr', 'conseil-constitutionnel.fr', 'dalloz.fr'],
        evidenceLawFa: 'مواد ۱۳۵۳ تا ۱۳۸۶-۱ قانون مدنی فرانسه (درباره ادله و سند الکترونیک)، ماده ۴۲۷ آیین دادرسی کیفری (CPP) و رویه‌های دیوان تمییز (Cour de cassation)',
        evidenceLawEn: 'Code civil (Arts. 1353–1386-1 on proof & electronic evidence), Code de procédure civile, Code de procédure pénale (Art. 427), and Cour de cassation jurisprudence',
        citationStyleHint: 'French official citation: Code civil, art. X; Cass. civ. / Cass. com. / CE dates & pourvoi',
    },
    {
        key: 'Germany',
        aliases: ['germany', 'آلمان', 'deutschland'],
        nameEn: 'Federal Republic of Germany (Deutsches Recht)',
        nameFa: 'جمهوری فدرال آلمان (نظام ژرمنی / BGB)',
        legalFamilyEn: 'Civil Law Tradition (Pandectist / Germanic Codified System)',
        legalFamilyFa: 'نظام حقوقی نوشته ژرمنی',
        apexCourtsEn: 'Bundesverfassungsgericht (BVerfG), Bundesgerichtshof (BGH), Bundesverwaltungsgericht (BVerwG)',
        apexCourtsFa: 'دادگاه قانون اساسی فدرال (BVerfG) و دیوان عالی فدرال آلمان (BGH)',
        primarySourcesEn: 'Grundgesetz (GG), Bürgerliches Gesetzbuch (BGB), Handelsgesetzbuch (HGB), Scheckgesetz (ScheckG), Wechselgesetz (WG), Strafgesetzbuch (StGB), ZPO, StPO',
        primarySourcesFa: 'قانون اساسی آلمان (Grundgesetz)، قانون مدنی (BGB)، قانون تجارت (HGB)، قانون چک (ScheckG)، قانون جزا (StGB) و آیین دادرسی مدنی/کیفری (ZPO/StPO)',
        officialDomains: ['gesetze-im-internet.de', 'bundesgerichtshof.de', 'bundesverfassungsgericht.de', 'rechtsprechung-im-internet.de'],
        evidenceLawFa: 'قانون آیین دادرسی مدنی آلمان (ZPO § 286، § 371a درباره اسناد الکترونیک)، قانون آیین دادرسی کیفری (StPO § 244، § 261) و رویه‌های BGH',
        evidenceLawEn: 'ZPO (§§ 286, 371a electronic documents, 415 et seq.), StPO (§§ 244, 261 free evaluation of evidence), and BGH / BVerfG precedents',
        citationStyleHint: 'German legal citation: § X BGB / HGB / ScheckG; BGH NJW / BGHZ',
    },
    {
        key: 'Canada',
        aliases: ['canada', 'کانادا'],
        nameEn: 'Canada (Federal Common Law & Quebec Bijural Civil Law)',
        nameFa: 'کانادا (کامن‌لا فدرال و نظام مدنی کبک)',
        legalFamilyEn: 'Bijural System (Federal/Provincial Common Law & Quebec Civil Law)',
        legalFamilyFa: 'نظام دوجانبه کامن‌لا و حقوق مدنی کبک کانادا',
        apexCourtsEn: 'Supreme Court of Canada (SCC), Federal Court of Appeal (FCA), Provincial Courts of Appeal',
        apexCourtsFa: 'دیوان عالی کانادا (Supreme Court of Canada)، دادگاه استیناف فدرال و محاکم عالی استانی',
        primarySourcesEn: 'Constitution Acts 1867 & 1982 (Canadian Charter of Rights), Bills of Exchange Act (R.S.C. 1985, c. B-4), Canada Evidence Act, Criminal Code (R.S.C. 1985, c. C-46), Civil Code of Québec',
        primarySourcesFa: 'قانون اساسی و منشور حقوق و آزادی‌های کانادا ۱۹۸۲، قوانین فدرال کانادا (Justice Laws / CanLII)، قانون برات و چک، قانون جزا و قانون مدنی کبک',
        officialDomains: ['laws-lois.justice.gc.ca', 'canlii.org', 'scc-csc.ca', 'decisions.fct-cf.gc.ca'],
        evidenceLawFa: 'قانون ادله کانادا (Canada Evidence Act، به‌ویژه بخش‌های ۳۱.۱ تا ۳۱.۸ درباره اسناد الکترونیک) و منشور حقوق کانادا',
        evidenceLawEn: 'Canada Evidence Act (ss. 31.1–31.8 electronic documents), Provincial Evidence Acts, Charter s. 24(2), and SCC rulings',
        citationStyleHint: 'McGill Guide — [Year] SCC No; R.S.C. 1985, c. X, s. Y',
    },
    {
        key: 'Switzerland',
        aliases: ['switzerland', 'سوئیس', 'swiss'],
        nameEn: 'Switzerland (Schweizerisches Recht)',
        nameFa: 'کنفدراسیون سوئیس (نظام مدنی مدون ZGB / OR)',
        legalFamilyEn: 'Civil Law Tradition (Swiss Codified Law — ZGB & Code of Obligations)',
        legalFamilyFa: 'نظام حقوقی مدنی مدون سوئیس',
        apexCourtsEn: 'Swiss Federal Supreme Court (Bundesgericht / Tribunal fédéral)',
        apexCourtsFa: 'دیوان عالی فدرال سوئیس (Bundesgericht / Tribunal fédéral)',
        primarySourcesEn: 'Federal Constitution (BV/Cst), Swiss Civil Code (ZGB/CC), Swiss Code of Obligations (OR/CO), Swiss Criminal Code (StGB), Swiss CPC/CPP',
        primarySourcesFa: 'قانون اساسی فدرال سوئیس، قانون مدنی سوئیس (ZGB)، قانون تعهدات سوئیس (OR/CO)، قانون جزا و آیین دادرسی مدنی/کیفری فدرال (Fedlex)',
        officialDomains: ['fedlex.admin.ch', 'bger.ch', 'admin.ch'],
        evidenceLawFa: 'مواد ۱۵۰ تا ۱۹۳ قانون آیین دادرسی مدنی سوئیس (ZPO) و قانون آیین دادرسی کیفری (StPO) و آرای دیوان عالی فدرال (BGE)',
        evidenceLawEn: 'Swiss Civil Procedure Code (ZPO Arts. 150–193), Swiss Criminal Procedure Code (StPO Arts. 139–195), and BGE/ATF rulings',
        citationStyleHint: 'Swiss citation: Art. X ZGB / OR; BGE/ATF citation',
    },
    {
        key: 'Japan',
        aliases: ['japan', 'ژاپن'],
        nameEn: 'Japan (Japanese Six Codes / Roppō)',
        nameFa: 'ژاپن (نظام حقوق نوشته / شش قانون اساسی روپو)',
        legalFamilyEn: 'Civil Law Tradition (Japanese Codified System)',
        legalFamilyFa: 'نظام حقوق نوشته ژاپن (Roppō)',
        apexCourtsEn: 'Supreme Court of Japan (Saikō-Saibansho) & High Courts',
        apexCourtsFa: 'دیوان عالی ژاپن (Saikō-Saibansho) و دادگاه‌های عالی',
        primarySourcesEn: 'Constitution of Japan 1947, Civil Code (Minpō), Commercial Code (Shōhō), Companies Act, Checks Act (Kogittehō), Penal Code, Code of Civil/Criminal Procedure',
        primarySourcesFa: 'قانون اساسی ژاپن، قانون مدنی (Minpō)، قانون تجارت، قانون چک ژاپن (Kogittehō)، قانون جزا و آیین دادرسی مدنی/کیفری ژاپن',
        officialDomains: ['japaneselawtranslation.go.jp', 'courts.go.jp', 'elaws.e-gov.go.jp'],
        evidenceLawFa: 'آیین دادرسی مدنی ژاپن (به‌ویژه مواد ۱۷۹ به بعد درباره اسناد و ادله الکترونیک) و آیین دادرسی کیفری (ماده ۳۱۷ به بعد)',
        evidenceLawEn: 'Japanese Code of Civil Procedure (Arts. 179 et seq.) and Code of Criminal Procedure (Arts. 317 et seq.)',
        citationStyleHint: 'Japanese statutes (e-Gov) & Supreme Court of Japan rulings (Minshū / Keishū)',
    },
    {
        key: 'Singapore',
        aliases: ['singapore', 'سنگاپور'],
        nameEn: 'Singapore (Singapore Common Law & Commercial Arbitration Hub)',
        nameFa: 'سنگاپور (نظام کامن‌لا و هاب داوری/تجارت بین‌الملل)',
        legalFamilyEn: 'Common Law System (English Common Law Heritage & Singapore Statutes)',
        legalFamilyFa: 'نظام کامن‌لا و حقوق بازرگانی سنگاپور',
        apexCourtsEn: 'Court of Appeal of Singapore [SGCA] & General Division of the High Court [SGHC] / SICC',
        apexCourtsFa: 'دادگاه استیناف دیوان عالی سنگاپور (SGCA) و دادگاه عالی تجاری بین‌المللی (SICC)',
        primarySourcesEn: 'Constitution of Singapore, Bills of Exchange Act 1949, Electronic Transactions Act 2010, Evidence Act 1893, Companies Act 1967, International Arbitration Act 1994',
        primarySourcesFa: 'قانون اساسی سنگاپور، قوانین موضوعه سنگاپور (sso.agc.gov.sg)، قانون اسناد تجاری و برات، قانون معاملات الکترونیک، قانون ادله و قانون داوری بین‌المللی',
        officialDomains: ['sso.agc.gov.sg', 'judiciary.gov.sg', 'elitigation.sg', 'siac.org.sg'],
        evidenceLawFa: 'قانون ادله سنگاپور (Evidence Act 1893، بخش‌های ۳۵ و ۳۶ درباره ادله الکترونیک)، قانون معاملات الکترونیک و آرای SGCA',
        evidenceLawEn: 'Singapore Evidence Act 1893 (electronic records ss. 35–36, 116A), Electronic Transactions Act 2010, and SGCA rulings',
        citationStyleHint: '[Year] SGCA No / [Year] SGHC No / Singapore Statutes Online (sso.agc.gov.sg)',
    },
    {
        key: 'India',
        aliases: ['india', 'هند', 'هندوستان'],
        nameEn: 'Republic of India (Indian Constitutional, Statutory & Common Law)',
        nameFa: 'جمهوری هند (نظام کامن‌لا و قوانین مدون پارلمان هند)',
        legalFamilyEn: 'Common Law & Constitutional Statutory System',
        legalFamilyFa: 'نظام کامن‌لا و قوانین مدون هندوستان',
        apexCourtsEn: 'Supreme Court of India (SCI) and State High Courts',
        apexCourtsFa: 'دیوان عالی هند (Supreme Court of India) و دادگاه‌های عالی ایالتی',
        primarySourcesEn: 'Constitution of India, Bharatiya Nyaya Sanhita (BNS 2023) / IPC, Bharatiya Sakshya Adhiniyam (BSA 2023) / Evidence Act, Negotiable Instruments Act 1881 (s. 138), Indian Contract Act 1872, CPC 1908',
        primarySourcesFa: 'قانون اساسی هند، قانون اسناد قابل انتقال ۱۸۸۱ (Negotiable Instruments Act)، قانون قراردادها ۱۸۷۲، قوانین جدید جزایی و ادله (BNS/BSA 2023) و آرای دیوان عالی هند',
        officialDomains: ['indiacode.nic.in', 'sci.gov.in', 'indiankanoon.org', 'legislative.gov.in'],
        evidenceLawFa: 'قانون جدید ادله هند (Bharatiya Sakshya Adhiniyam 2023 - بخش ۶۳ درباره اصالت مدارک الکترونیک) و آرای دیوان عالی هند',
        evidenceLawEn: 'Bharatiya Sakshya Adhiniyam (BSA 2023, s. 63 electronic records, formerly Indian Evidence Act s. 65B) and Supreme Court of India rulings',
        citationStyleHint: 'Indian Code citations & SCC / AIR / INSC citations',
    },
    {
        key: 'UAE',
        aliases: ['uae', 'united arab emirates', 'امارات', 'امارات متحده عربی'],
        nameEn: 'United Arab Emirates (Federal Civil/Commercial Law & DIFC/ADGM)',
        nameFa: 'امارات متحده عربی (قوانین فدرال مدنی/تجاری و محاکم DIFC/ADGM)',
        legalFamilyEn: 'Mixed Civil Law, Islamic Sharia & Financial Free-Zone Common Law (DIFC/ADGM)',
        legalFamilyFa: 'نظام ترکیبی مدنی-تجاری فدرال امارات و مناطق آزاد مالی DIFC/ADGM',
        apexCourtsEn: 'Federal Supreme Court, Dubai Court of Cassation, Abu Dhabi Court of Cassation, DIFC Courts',
        apexCourtsFa: 'دادگاه عالی فدرال امارات، محکمه تمییز دبی و ابوظبی و دادگاه‌های DIFC/ADGM',
        primarySourcesEn: 'UAE Constitution, Federal Civil Transactions Law (Law No. 5/1985), Federal Commercial Transactions Law (Decree-Law No. 50/2022), Federal Penal Code (Decree-Law No. 31/2021), Evidence Law (Decree-Law No. 35/2022)',
        primarySourcesFa: 'قانون معاملات مدنی فدرال امارات (قانون شماره ۵/۱۹۸۵)، قانون معاملات تجاری (فرمان قانون ۵۰/۲۰۲۲ درباره چک و اسناد تجاری)، قانون ادله (فرمان ۳۵/۲۰۲۲) و آرای محکمه تمییز دبی و ابوظبی',
        officialDomains: ['elaws.moj.gov.ae', 'uaelegislation.gov.ae', 'dc.gov.ae', 'adjd.gov.ae', 'difccourts.ae'],
        evidenceLawFa: 'قانون ادله اثبات در معاملات مدنی و تجاری امارات (فرمان قانون فدرال شماره ۳۵ سال ۲۰۲۲) و قانون معاملات الکترونیک امارات',
        evidenceLawEn: 'UAE Federal Decree-Law No. 35 of 2022 on Evidence in Civil and Commercial Transactions & Federal Decree-Law No. 46 of 2021 on Electronic Transactions',
        citationStyleHint: 'UAE Federal Decree-Law citations & Dubai/Abu Dhabi Court of Cassation judgments',
    },
    {
        key: 'Qatar',
        aliases: ['qatar', 'قطر'],
        nameEn: 'State of Qatar (Qatari Civil/Commercial Law & QFC)',
        nameFa: 'دولت قطر (حقوق مدنی، تجاری و مرکز مالی QFC)',
        legalFamilyEn: 'Mixed Civil Law, Sharia & QFC Regulatory Framework',
        legalFamilyFa: 'نظام مدنی و تجاری قطر',
        apexCourtsEn: 'Qatar Court of Cassation (محكمة التمييز) & QICDRC',
        apexCourtsFa: 'دادگاه تمییز قطر (محكمة التمييز) و دادگاه بین‌المللی QICDRC',
        primarySourcesEn: 'Permanent Constitution of Qatar, Civil Code (Law No. 22/2004), Commercial Law (Law No. 27/2006), Penal Code (Law No. 11/2004), Civil & Commercial Procedure Law (Law No. 13/1990)',
        primarySourcesFa: 'قانون مدنی قطر (شماره ۲۲/۲۰۰۴)، قانون تجارت (شماره ۲۷/۲۰۰۶)، قانون جزا و آیین دادرسی قطر و آرای محکمه تمییز قطر (Al Meezan)',
        officialDomains: ['almeezan.qa', 'sjc.gov.qa', 'qicdrc.gov.qa'],
        evidenceLawFa: 'قانون آیین دادرسی مدنی و تجاری قطر (قانون ۱۳/۱۹۹۰ مواد ۲۱۱ به بعد) و قانون معاملات و تجارت الکترونیک قطر (۱۶/۲۰۱۰)',
        evidenceLawEn: 'Qatari Law No. 13 of 1990 (Civil & Commercial Procedure, Arts. 211 et seq.), Law No. 16 of 2010 on Electronic Commerce, and Court of Cassation rulings',
        citationStyleHint: 'Qatar Law No. X/YYYY (Al Meezan) & Qatar Court of Cassation',
    },
    {
        key: 'SaudiArabia',
        aliases: ['saudiarabia', 'saudi arabia', 'ksa', 'عربستان', 'عربستان سعودی'],
        nameEn: 'Kingdom of Saudi Arabia (Codified Sharia & Modern Transactions Law)',
        nameFa: 'پادشاهی عربستان سعودی (قانون معاملات مدنی ۱۴۰۴ق / ۲۰۲۳م و نظام تقنین نوین)',
        legalFamilyEn: 'Codified Islamic Sharia & Specialized Royal Decrees',
        legalFamilyFa: 'نظام تقنین نوین شریعت و قوانین مدون عربستان سعودی',
        apexCourtsEn: 'Saudi Supreme Court (المحكمة العليا) & Board of Grievances High Administrative Court',
        apexCourtsFa: 'دادگاه عالی عربستان سعودی (المحكمة العليا) و دیوان مظالم',
        primarySourcesEn: 'Basic Law of Governance, Civil Transactions Law (Royal Decree M/191, 2023), Law of Evidence (Royal Decree M/43, 2021), Commercial Papers Law, Law of Civil Procedure (M/1)',
        primarySourcesFa: 'نظام معاملات مدنی عربستان (فرمان سلطنتی M/191 سال ۲۰۲۳)، نظام اثبات ادله (فرمان M/43 سال ۲۰۲۱)، نظام اوراق تجاری (چک و سفته) و آیین دادرسی عربستان',
        officialDomains: ['laws.boe.gov.sa', 'moj.gov.sa', 'bog.gov.sa'],
        evidenceLawFa: 'نظام اثبات عربستان سعودی (نظام الإثبات، فرمان سلطنتی م/۴۳ سال ۱۴۴۳ق — مواد ۵۳ به بعد درباره ادله دیجیتال)',
        evidenceLawEn: 'Saudi Law of Evidence (Royal Decree M/43, 2021, Arts. 53–61 on digital evidence) and Supreme Court / Commercial Court precedents',
        citationStyleHint: 'Saudi Royal Decrees (Bureau of Experts laws.boe.gov.sa) & Supreme Court principles',
    },
    {
        key: 'Egypt',
        aliases: ['egypt', 'مصر'],
        nameEn: 'Arab Republic of Egypt (Egyptian Sanhouri Civil Law)',
        nameFa: 'جمهوری عربی مصر (نظام حقوقی سنهوری / قضاء مصری)',
        legalFamilyEn: 'Civil Law Tradition (Sanhouri Civil Code & Dual Judicial/Administrative Courts)',
        legalFamilyFa: 'نظام حقوقی مدنی سنهوری و محاکم نقض/مجلس‌الدوله مصر',
        apexCourtsEn: 'Egyptian Court of Cassation (محكمة النقض), Supreme Constitutional Court (SCC), State Council (مجلس الدولة)',
        apexCourtsFa: 'دادگاه نقض مصر (محكمة النقض)، دادگاه عالی قانون اساسی و مجلس‌الدوله مصر',
        primarySourcesEn: 'Egyptian Constitution 2014, Egyptian Civil Code (Law No. 131/1948), Trade Law (Law No. 17/1999 on Cheques), Penal Code (Law No. 58/1937), Evidence Law (Law No. 25/1968)',
        primarySourcesFa: 'قانون مدنی مصر (شماره ۱۳۱/۱۹۴۸)، قانون تجارت مصر (شماره ۱۷/۱۹۹۹ درباره چک)، قانون اثبات ادله (۲۵/۱۹۶۸) و آرای محکمه نقض مصر',
        officialDomains: ['cc.gov.eg', 'egypt.gov.eg', 'laws.egypt.gov.eg', 'manshurat.org'],
        evidenceLawFa: 'قانون اثبات مصر در امور مدنی و تجاری (شماره ۲۵/۱۹۶۸)، قانون امضای الکترونیک (شماره ۱۵/۲۰۰۴) و آرای محکمه نقض مصر',
        evidenceLawEn: 'Egyptian Evidence Law No. 25/1968, Electronic Signature Law No. 15/2004, and Court of Cassation (Mahkamat al-Naqd) rulings',
        citationStyleHint: 'Egyptian Law No. X/YYYY & Mahkamat al-Naqd (محكمة النقض) rulings',
    },
    {
        key: 'Turkey',
        aliases: ['turkey', 'türkiye', 'ترکیه'],
        nameEn: 'Republic of Turkey (Türk Hukuku)',
        nameFa: 'جمهوری ترکیه (نظام حقوق نوشته رومی-ژرمنی)',
        legalFamilyEn: 'Civil Law Tradition (Swiss-Inspired Civil Code & Continental Codes)',
        legalFamilyFa: 'نظام حقوق نوشته ترکیه (متأثر از حقوق سوئیس و قاره اروپا)',
        apexCourtsEn: 'Constitutional Court (AYM), Court of Cassation (Yargıtay), Council of State (Danıştay)',
        apexCourtsFa: 'دادگاه قانون اساسی (AYM)، دیوان عالی تمییز ترکیه (Yargıtay) و شورای دولتی (Danıştay)',
        primarySourcesEn: 'Turkish Constitution, Turkish Civil Code (TMK No. 4721), Code of Obligations (TBK No. 6098), Commercial Code (TTK No. 6102), Cheque Law (Çek Kanunu No. 5941), Criminal Code (TCK No. 5237)',
        primarySourcesFa: 'قانون مدنی ترکیه (TMK 4721)، قانون تعهدات (TBK 6098)، قانون تجارت (TTK 6102)، قانون چک ترکیه (5941) و آرای دیوان عالی تمییز (Yargıtay)',
        officialDomains: ['mevzuat.gov.tr', 'yargitay.gov.tr', 'anayasa.gov.tr', 'danistay.gov.tr'],
        evidenceLawFa: 'قانون آیین دادرسی مدنی ترکیه (HMK شماره ۶۱۰۰، مواد ۱۸۷ به بعد درباره ادله الکترونیک) و قانون آیین دادرسی کیفری (CMK 5271)',
        evidenceLawEn: 'Turkish Civil Procedure Code (HMK No. 6100, Arts. 187–224), Criminal Procedure Code (CMK No. 5271), and Yargıtay decisions',
        citationStyleHint: 'Turkish Law No. X (mevzuat.gov.tr) & Yargıtay Chamber / HGK decisions',
    },
    {
        key: 'China',
        aliases: ['china', 'prc', 'چین'],
        nameEn: 'People\'s Republic of China (PRC Statutory & Civil Code 2021)',
        nameFa: 'جمهوری خلق چین (قانون مدنی ۲۰۲۱ و قوانین موضوعه چین)',
        legalFamilyEn: 'Socialist Civil Law System with Chinese Statutory Characteristics',
        legalFamilyFa: 'نظام حقوق مدنی چین (کتاب قانون مدنی ۲۰۲۱)',
        apexCourtsEn: 'Supreme People\'s Court of the PRC (SPC) & Guiding Cases',
        apexCourtsFa: 'دیوان عالی خلق چین (Supreme People\'s Court) و آرای راهنمای دیوان',
        primarySourcesEn: 'PRC Constitution, PRC Civil Code (2020/2021), Negotiable Instruments Law of PRC, Criminal Law, Civil Procedure Law (2023 Amendment), Company Law (2023 Revision)',
        primarySourcesFa: 'قانون مدنی جمهوری خلق چین (مصوب ۲۰۲۰/اجرایی ۲۰۲۱)، قانون اسناد قابل انتقال چین، قانون شرکت‌ها، آیین دادرسی مدنی/کیفری و تفسیرهای قضایی دیوان عالی خلق',
        officialDomains: ['npc.gov.cn', 'court.gov.cn', 'pkulaw.com', 'flk.npc.gov.cn'],
        evidenceLawFa: 'مواد ۶۶ به بعد آیین دادرسی مدنی چین و مقررات دیوان عالی خلق درباره اصالت داده‌های الکترونیک (SPC Provisions on Electronic Evidence)',
        evidenceLawEn: 'PRC Civil Procedure Law (Arts. 66 et seq.), Criminal Procedure Law (Art. 50), and SPC Guiding Provisions on Electronic Data Evidence',
        citationStyleHint: 'PRC Statutes (NPC) & Supreme People\'s Court Judicial Interpretations / Guiding Cases',
    },
    {
        key: 'Russia',
        aliases: ['russia', 'russian federation', 'روسیه'],
        nameEn: 'Russian Federation (Российское право)',
        nameFa: 'فدراسیون روسیه (نظام رومی-ژرمنی و کدهای فدرال)',
        legalFamilyEn: 'Civil Law Tradition (Federal Codified Law)',
        legalFamilyFa: 'نظام حقوق نوشته فدراسیون روسیه',
        apexCourtsEn: 'Constitutional Court of Russia, Supreme Court of the Russian Federation (Верховный Суд РФ)',
        apexCourtsFa: 'دادگاه قانون اساسی و دیوان عالی فدراسیون روسیه (پلنوم دیوان عالی)',
        primarySourcesEn: 'Constitution of Russia, Civil Code of RF (GK RF Parts I–IV), Criminal Code (UK RF), Civil Procedure Code (GPK RF), Arbitrazh Procedure Code (APK RF)',
        primarySourcesFa: 'قانون اساسی روسیه، قانون مدنی فدرال (GK RF)، قانون جزا (UK RF)، آیین دادرسی مدنی و داوری اقتصادی (GPK/APK RF) و آرای پلنوم دیوان عالی روسیه',
        officialDomains: ['pravo.gov.ru', 'vsrf.ru', 'ksrf.ru', 'consultant.ru'],
        evidenceLawFa: 'آیین دادرسی مدنی (GPK RF مواد ۵۵ به بعد)، آیین دادرسی تجاری/آربیتراژ (APK RF ماده ۷۵) و مصوبات پلنوم دیوان عالی روسیه',
        evidenceLawEn: 'Russian Civil Procedure Code (GPK RF Arts. 55–71), Arbitrazh Procedure Code (APK RF Art. 75), Criminal Procedure Code (UPK RF), and Supreme Court Plenum Resolutions',
        citationStyleHint: 'Federal Codes (GK/UK/GPK/APK RF) & Supreme Court RF Plenum Resolutions',
    },
    {
        key: 'Lebanon',
        aliases: ['lebanon', 'لبنان'],
        nameEn: 'Lebanese Republic (Code of Obligations and Contracts)',
        nameFa: 'جمهوری لبنان (حقوق مدنی و تعهدات متأثر از فرانسه)',
        legalFamilyEn: 'Civil Law Tradition (French-Rooted Codified Obligations & Religious Personal Status)',
        legalFamilyFa: 'نظام حقوق مدنی لبنان و قانون موجبات و عقود',
        apexCourtsEn: 'Lebanese Court of Cassation (محكمة التمييز) & State Council (مجلس شورى الدولة)',
        apexCourtsFa: 'دادگاه تمییز لبنان و شورای دولتی (مجلس شوری الدوله)',
        primarySourcesEn: 'Lebanese Constitution, Code of Obligations and Contracts (COC 1932), Code of Commerce (cheques/bills), Civil Procedure Code, Penal Code',
        primarySourcesFa: 'قانون موجبات و عقود لبنان (۱۹۳۲)، قانون تجارت (بخش چک و اسناد تجاری)، قانون اصول محاکمات مدنی و قانون جزای لبنان',
        officialDomains: ['legallaw.ul.edu.lb', 'justice.gov.lb', 'lp.gov.lb'],
        evidenceLawFa: 'قانون اصول محاکمات مدنی لبنان (مواد ۱۳۱ به بعد)، قانون معاملات الکترونیک (شماره ۸۱/۲۰۱۸) و آرای محکمه تمییز لبنان',
        evidenceLawEn: 'Lebanese Code of Civil Procedure (Arts. 131 et seq.), Electronic Transactions Law No. 81/2018, and Court of Cassation rulings',
        citationStyleHint: 'Lebanese Code of Obligations & Contracts (COC) & Court of Cassation (محكمة التمييز)',
    },
    {
        key: 'Iraq',
        aliases: ['iraq', 'عراق'],
        nameEn: 'Republic of Iraq (Iraqi Civil Code No. 40/1951 & Federal Law)',
        nameFa: 'جمهوری عراق (قانون مدنی سنهوری شماره ۴۰/۱۹۵۱ و قوانین فدرال)',
        legalFamilyEn: 'Mixed Civil Law (Sanhouri Codification) & Islamic Constitutional Principles',
        legalFamilyFa: 'نظام حقوقی مدنی ترکیبی عراق',
        apexCourtsEn: 'Federal Supreme Court of Iraq & Iraqi Federal Court of Cassation (محكمة التمييز الاتحادية)',
        apexCourtsFa: 'دادگاه عالی فدرال عراق و محکمه تمییز اتحادیه عراق',
        primarySourcesEn: 'Constitution of Iraq 2005, Iraqi Civil Code No. 40/1951, Commercial Law No. 30/1984 (Cheques), Penal Code No. 111/1969, Evidence Law No. 107/1979',
        primarySourcesFa: 'قانون اساسی ۲۰۰۵ عراق، قانون مدنی عراق (۴۰/۱۹۵۱)، قانون تجارت (۳۰/۱۹۸۴ درباره چک)، قانون اثبات ادله (۱۰۷/۱۹۷۹) و آرای محکمه تمییز اتحادیه',
        officialDomains: ['iraqfsc.iq', 'hjc.iq', 'moj.gov.iq'],
        evidenceLawFa: 'قانون اثبات ادله عراق (قانون الإثبات شماره ۱۰۷ سال ۱۹۷۹)، قانون امضای الکترونیک (۷۸/۲۰۱۲) و رویه‌های محکمه تمییز اتحادیه عراق',
        evidenceLawEn: 'Iraqi Evidence Law No. 107/1979, Electronic Signature & Transactions Law No. 78/2012, and Federal Court of Cassation rulings',
        citationStyleHint: 'Iraqi Civil Code No. 40/1951, Evidence Law No. 107/1979 & Federal Court of Cassation',
    },
    {
        key: 'Brazil',
        aliases: ['brazil', 'برزیل', 'brasil'],
        nameEn: 'Federative Republic of Brazil (Direito Brasileiro)',
        nameFa: 'جمهوری فدرال برزیل (نظام حقوق نوشته آمریکای لاتین)',
        legalFamilyEn: 'Civil Law Tradition (Codified Constitutional & Statutory System)',
        legalFamilyFa: 'نظام حقوق نوشته برزیل',
        apexCourtsEn: 'Supremo Tribunal Federal (STF) & Superior Tribunal de Justiça (STJ)',
        apexCourtsFa: 'دادگاه عالی فدرال (STF) و دیوان عالی دادگستری برزیل (STJ)',
        primarySourcesEn: 'Constitution of 1988, Código Civil (Law 10.406/2002), Lei do Cheque (Law 7.357/1985), Código de Processo Civil (Law 13.105/2015), Código Penal',
        primarySourcesFa: 'قانون اساسی ۱۹۸۸ برزیل، قانون مدنی (۲۰۰۲)، قانون چک برزیل (Lei 7.357/1985)، آیین دادرسی مدنی (CPC 2015) و آرای STJ/STF',
        officialDomains: ['planalto.gov.br', 'stf.jus.br', 'stj.jus.br'],
        evidenceLawFa: 'آیین دادرسی مدنی برزیل (CPC 2015 مواد ۳۶۹ تا ۴۴۱ درباره ادله دیجیتال و سند رسمی) و آرای STJ',
        evidenceLawEn: 'Brazilian Code of Civil Procedure (CPC/2015 Arts. 369–441), Criminal Procedure Code (CPP), and STJ/STF precedents',
        citationStyleHint: 'Brazilian Federal Laws (planalto.gov.br) & STF/STJ Súmulas / Acórdãos',
    },
    {
        key: 'EU',
        aliases: ['eu', 'european union', 'اتحادیه اروپا'],
        nameEn: 'European Union Law (Supranational Treaties, Directives & CJEU)',
        nameFa: 'حقوق اتحادیه اروپا (معاهدات بنیادین، مقررات و آرای دیوان دادگستری CJEU)',
        legalFamilyEn: 'Supranational Autonomous Legal Order (TEU, TFEU & Directives/Regulations)',
        legalFamilyFa: 'نظام حقوقی فراملی اتحادیه اروپا',
        apexCourtsEn: 'Court of Justice of the European Union (CJEU / ECJ) & General Court, plus ECtHR (Council of Europe)',
        apexCourtsFa: 'دیوان دادگستری اتحادیه اروپا (CJEU) و دادگاه اروپایی حقوق بشر (ECtHR)',
        primarySourcesEn: 'Treaty on European Union (TEU), TFEU, EU Charter of Fundamental Rights, EU Regulations & Directives (EUR-Lex), Rome I & Rome II Regulations, Brussels I Recast, GDPR, eIDAS',
        primarySourcesFa: 'معاهده اتحادیه اروپا (TEU)، معاهده عملکرد اتحادیه اروپا (TFEU)، منشور حقوق بنیادین، مقررات و دایرکتیوهای EUR-Lex (رم ۱ و ۲، بروکسل، GDPR، eIDAS) و آرای CJEU',
        officialDomains: ['eur-lex.europa.eu', 'curia.europa.eu', 'echr.coe.int', 'europa.eu'],
        evidenceLawFa: 'مقررات eIDAS اتحادیه اروپا (۹۱۰/۲۰۱۴ درباره ادله و امضای الکترونیک)، مقرره ادله مدنی (۲۰۲۰/۱۷۸۳) و آرای CJEU',
        evidenceLawEn: 'EU eIDAS Regulation (910/2014), Regulation (EU) 2020/1783 on taking of evidence, GDPR, and CJEU case law',
        citationStyleHint: 'EUR-Lex CELEX / Official Journal & CJEU Case C-XX/YY (ECLI)',
    },
    {
        key: 'International',
        aliases: ['international', 'international law', 'حقوق بین‌الملل', 'بین‌الملل'],
        nameEn: 'Public & Private International Law (ICJ, UN Treaties, CISG, UNIDROIT)',
        nameFa: 'حقوق بین‌الملل عمومی و خصوصی (دیوان لاهه ICJ، کنوانسیون‌های بین‌المللی و داوری)',
        legalFamilyEn: 'Public & Private International Law (Article 38(1) ICJ Statute Sources)',
        legalFamilyFa: 'نظام حقوق بین‌الملل (معاهدات، عرف بین‌المللی و اصول کلی حقوقی)',
        apexCourtsEn: 'International Court of Justice (ICJ), International Criminal Court (ICC), PCA, ICSID, WTO Appellate Body',
        apexCourtsFa: 'دیوان بین‌المللی دادگستری (ICJ)، دیوان کیفری بین‌المللی (ICC)، دیوان دائمی داوری (PCA) و ایکسید (ICSID)',
        primarySourcesEn: 'UN Charter, ICJ Statute (Art. 38), Vienna Convention on the Law of Treaties (VCLT 1969), CISG (1980), UNIDROIT Principles, New York Convention (1958), Geneva Conventions on Cheques/Bills (1930/1931)',
        primarySourcesFa: 'منشور ملل متحد، اساسنامه دیوان لاهه (ماده ۳۸)، کنوانسیون وین حقوق معاهدات ۱۹۶۹، کنوانسیون بیع بین‌المللی کالا (CISG)، اصول UNIDROIT، کنوانسیون نیویورک ۱۹۵۸ و کنوانسیون‌های ژنو اسناد تجاری ۱۹۳۱',
        officialDomains: ['icj-cij.org', 'un.org', 'legal.un.org', 'uncitral.un.org', 'icc-cpi.int', 'pca-cpa.org', 'echr.coe.int'],
        evidenceLawFa: 'اساسنامه و قواعد دادرسی دیوان بین‌المللی دادگستری (ICJ Rules)، قواعد ادله IBA در داوری بین‌المللی و رویه دیوان لاهه',
        evidenceLawEn: 'ICJ Statute & Rules of Court, IBA Rules on the Taking of Evidence in International Arbitration, and international tribunal jurisprudence',
        citationStyleHint: 'ICJ Reports / UNTS / Treaty Articles & International Arbitral Awards',
    },
];

export function resolveJurisdictionProfile(countryKey?: string): JurisdictionProfile {
    const raw = (countryKey || 'Iran').trim();
    if (!raw) return JURISDICTION_PROFILES[0];
    const lower = raw.toLowerCase();

    const exactKeyMatch = JURISDICTION_PROFILES.find((p) => p.key.toLowerCase() === lower);
    if (exactKeyMatch) return exactKeyMatch;

    const aliasMatch = JURISDICTION_PROFILES.find((p) =>
        p.aliases.some((a) => a.toLowerCase() === lower || lower.includes(a.toLowerCase()))
    );
    if (aliasMatch) return aliasMatch;

    // Fallback dynamic profile for any custom country name passed
    return {
        key: raw,
        aliases: [lower],
        nameEn: raw,
        nameFa: raw,
        legalFamilyEn: `National Legal System of ${raw}`,
        legalFamilyFa: `نظام حقوقی کشور ${raw}`,
        apexCourtsEn: `Supreme Court and Appellate Courts of ${raw}`,
        apexCourtsFa: `دیوان عالی و محاکم استیناف/تجدیدنظر کشور ${raw}`,
        primarySourcesEn: `Constitution, Statutory Codes, Acts of Parliament, and Judicial Precedents of ${raw}`,
        primarySourcesFa: `قانون اساسی، قوانین موضوعه، مقررات و رویه قضایی کشور ${raw}`,
        officialDomains: ['worldlii.org', 'heinonline.org', 'oxfordacademic.com'],
        evidenceLawFa: `قوانین موضوعه ادله اثبات و آیین دادرسی کشور ${raw}`,
        evidenceLawEn: `Statutory rules of evidence and procedure of ${raw}`,
        citationStyleHint: `Official statutory and judicial citations of ${raw}`,
    };
}

export function isIranJurisdiction(countryKey?: string): boolean {
    const profile = resolveJurisdictionProfile(countryKey);
    return profile.key === 'Iran';
}

/**
 * Deterministically scrubs hardcoded Iranian legal references (Feqh, Vahdat-e-Ruyeh,
 * Iranian Civil/Penal Code boilerplate, Iranian e-justice portals) from system instructions
 * whenever a non-Iran jurisdiction (e.g. Australia, USA, UK, France) is active.
 */
export function sanitizeInstructionForJurisdiction(instruction: string, countryKey?: string): string {
    if (!instruction || isIranJurisdiction(countryKey)) return instruction;
    const profile = resolveJurisdictionProfile(countryKey);

    let out = instruction;

    // 1. Replace specific long Iranian phrases first
    const replacements: Array<[RegExp, string]> = [
        [/جمهوری اسلامی ایران\s*\(حقوق ایران\)/g, profile.nameFa],
        [/laws and regulations of Iran\s*\(حقوق ایران\)/gi, `laws and regulations of ${profile.nameEn}`],
        [/laws and regulations of the Islamic Republic of Iran/gi, `laws and regulations of ${profile.nameEn}`],
        [/آرای وحدت رویه دیوان عالی کشور،?\s*نظریات مشورتی اداره حقوقی قوه قضاییه/g, `رویه‌های قضایی لازم‌الاتباع و آرای ${profile.apexCourtsFa}`],
        [/آرای وحدت رویه دیوان عالی کشور و بخشنامه‌های قوه قضائیه/g, `آرای محاکم عالی (${profile.apexCourtsFa}) و مقررات لازم‌الاجرای ${profile.nameFa}`],
        [/بخشنامه‌ها و دستورالعمل‌های رئیس قوه قضائیه،?\s*آرای وحدت رویه دیوان عالی کشور و نظریات مشورتی اداره کل حقوقی قوه قضائیه/g, `مقررات اجرایی، رویه‌های قضایی ${profile.apexCourtsFa} و قوانین موضوعه ${profile.nameFa}`],
        [/قوانین آیین دادرسی مدنی\/کیفری،?\s*/g, `قوانین آیین دادرسی ${profile.nameFa}، `],
        [/\(قانون مدنی،\s*آیین دادرسی مدنی،\s*مجازات اسلامی،\s*تجارت و قوانین خاص\)/g, `(${profile.primarySourcesFa})`],
        [/مواد قانون مدنی،\s*مجازات،\s*تجارت،\s*آیین دادرسی و قوانین خاص/g, `نصوص قوانین موضوعه، استاتوها و کدهای معتبر نظام حقوقی ${profile.nameFa}`],
        [/مواد قانون مدنی،\s*قانون مجازات،\s*آیین دادرسی/g, `مواد قانونی و مقررات موضوعه ${profile.nameFa}`],
        [/قواعد فقهی و حقوقی مرتبط\s*\(مانند لاضرر،\s*استصحاب،\s*تسلیط،\s*اقدام و غیره\)/g, `اصول بنیادین حقوقی و قواعد استنباط نظام حقوقی ${profile.nameFa}`],
        [/فقیه و نظریه‌پرداز ارشد/g, `نظریه‌پرداز ارشد حقوق تطبیقی و نظام حقوقی ${profile.nameFa}`],
        [/دکترین‌های فقهی و حقوقی/g, `دکترین‌های حقوقی و مکاتب تفسیری ${profile.nameFa}`],
        [/دکترین‌های فقهی-حقوقی/g, `دکترین‌های حقوقی معتبر ${profile.nameFa}`],
        [/فقهی-حقوقی/g, `حقوقی ${profile.nameFa}`],
        [/دکترین دانشگاهی و فقهی/g, `دکترین دانشگاهی و منابع تفسیری ${profile.nameFa}`],
        [/یا فقه اسلامی/g, `یا سایر نظام‌های مرجع`],
        [/یا فقه/g, `یا دکترین بیگانه`],
        [/قانون مدنی،\s*ماده ۱۹۰/g, `قوانین موضوعه و استاتوهای معتبر ${profile.nameFa}`],
        [/رأی وحدت رویه شماره ۸۲۰/g, `آرای مهم و لازم‌الاتباع ${profile.apexCourtsFa}`],
        [/آرای وحدت رویه دیوان عالی کشور/g, `آرای قضایی ${profile.apexCourtsFa}`],
        [/آراء وحدت رویه دیوان عالی کشور/g, `آرای قضایی ${profile.apexCourtsFa}`],
        [/آرای وحدت رویه و محاکم/g, `آرای ${profile.apexCourtsFa}`],
        [/آرای وحدت رویه/g, `رویه‌های قضایی معتبر ${profile.nameFa}`],
        [/آراء وحدت رویه/g, `رویه‌های قضایی معتبر ${profile.nameFa}`],
        [/رأی وحدت رویه/g, `رأی لازم‌الاتباع دادگاه عالی ${profile.nameFa}`],
        [/رای وحدت رویه/g, `رأی لازم‌الاتباع دادگاه عالی ${profile.nameFa}`],
        [/نظریات مشورتی اداره حقوقی قوه قضاییه/g, `تفاسیر رسمی و کمیسیون‌های اصلاح قوانین ${profile.nameFa}`],
        [/نظریات مشورتی/g, `تفاسیر حقوقی و آرای تفسیری`],
        [/بخشنامه‌های قوه قضائیه/g, `دستورالعمل‌ها و مقررات دادرسی ${profile.nameFa}`],
        [/رئیس قوه قضائیه/g, `مقامات عالی قضایی ${profile.nameFa}`],
        [/قوه قضاییه/g, `دستگاه قضایی ${profile.nameFa}`],
        [/قوه قضائیه/g, `دستگاه قضایی ${profile.nameFa}`],
        [/دفاتر خدمات الکترونیک قضایی یا ارسال به شعبه/g, `ثبت رسمی دادرسی الکترونیک (e-Filing / Court Registry) در محاکم ${profile.nameFa}`],
        [/دفاتر خدمات الکترونیک قضایی/g, `دفتر ثبت الکترونیک دادگاه (Court Registry) در ${profile.nameFa}`],
        [/دادگاه تجدیدنظر استان/g, `دادگاه استیناف/تجدیدنظر ${profile.nameFa}`],
        [/دیوان عدالت اداری/g, `مراجع و دیوان‌های دادرسی اداری ${profile.nameFa}`],
        [/دادسرا\/بازپرسی/g, `مراجع تعقیب و دادستانی ${profile.nameFa}`],
        [/مستند به مواد قانون مدنی، مجازات و آیین دادرسی/g, `مستند به نصوص قوانین موضوعه ${profile.nameFa}`],
        [/\(مانند قانون مدنی مواد ۱۲۵۷ به بعد، قانون آیین دادرسی کیفری، قانون تجارت الکترونیک در خصوص داده‌پیام‌های صوتی\/تصویری\)/g, `(${profile.evidenceLawFa})`],
        [/حقوق ایران/g, `حقوق ${profile.nameFa}`],
        [/قوانین ایران/g, `قوانین ${profile.nameFa}`],
        [/نظام حقوقی ایران/g, `نظام حقوقی ${profile.nameFa}`],
        [/Iranian Civil Code, Penal Code/gi, `${profile.nameEn} statutory codes`],
        [/Iranian law/gi, `${profile.nameEn} law`],
    ];

    for (const [pattern, replacement] of replacements) {
        out = out.replace(pattern, replacement);
    }

    return out;
}

/**
 * Builds the unmistakable top-level System Instruction block for the selected jurisdiction.
 */
export function buildJurisdictionSystemPreamble(
    countryKey?: string,
    uiLang: 'fa' | 'en' = 'fa',
    responseLanguage: string = 'fa',
    useLiveSearch: boolean = true
): string {
    const profile = resolveJurisdictionProfile(countryKey);

    if (profile.key === 'Iran') {
        return `[EXECUTIVE DIRECTIVE: GOVERNING JURISDICTION = IRAN (حقوق جمهوری اسلامی ایران)]\n` +
            `The active governing jurisdiction is the Islamic Republic of Iran (حقوق ایران). Ground all statutory analysis in Iranian codified statutes (${profile.primarySourcesFa}), ${profile.apexCourtsFa}, and authoritative Iranian legal doctrine.\n`;
    }

    const searchInstruction = useLiveSearch
        ? `USE GOOGLE SEARCH ACTIVELY: Before finalizing your analysis, run targeted Google Search queries (especially across authoritative portals of ${profile.nameEn} such as ${profile.officialDomains.join(', ')}) using English/native legal terms of ${profile.nameEn} to verify exact current statutes, section numbers, amendments, and judicial decisions.`
        : `Retrieve from your authoritative doctrinal knowledge of ${profile.nameEn} without fabricating uncertain section numbers.`;

    const languageBridgeNote = responseLanguage === 'fa'
        ? `PERSIAN RESPONSE + FOREIGN JURISDICTION BRIDGE: The user interface or response language is Persian (fa), even though the user selected "${profile.nameEn}" as the Governing Jurisdiction. You MUST translate the legal concept behind the Persian question into authentic ${profile.nameEn} legal terminology (e.g., "چک وعده‌دار" -> "post-dated cheque"), analyze it 100% strictly under ${profile.nameEn} law, cite official ${profile.nameEn} Act/Code titles, section numbers, and court rulings in their exact authentic original form (e.g., *Cheques Act 1986 (Cth)*, s 16; *High Court of Australia [HCA]*) alongside clear, academic Persian prose. Note that pure Persian-only heading rules do NOT prohibit citing authentic foreign statute titles, Act years, section numbers, and case names inside the body and footnotes—you MUST cite them accurately.`
        : `Write the complete doctoral analysis in ${responseLanguage} strictly grounded in ${profile.nameEn} law, citing exact statutes, sections, and court rulings of ${profile.nameEn}.`;

    return `[SUPREME EXECUTIVE DIRECTIVE: MANDATORY GOVERNING JURISDICTION = ${profile.key.toUpperCase()} — ${profile.nameEn.toUpperCase()}]\n` +
        `NON-NEGOTIABLE JURISDICTION BINDING:\n` +
        `1. SOLE GOVERNING LEGAL SYSTEM: "${profile.nameEn}" (${profile.nameFa}) | Legal Family: ${profile.legalFamilyEn}.\n` +
        `2. ZERO IRANIAN LAW LEAKAGE: Regardless of whether the user's question is typed in Persian (e.g. "چک وعده‌دار", "خسارت تأخیر", "عقد بیع") or any other language, you are ABSOLUTELY AND STRICTLY FORBIDDEN from applying, analyzing, or citing Iranian law (such as Iranian Civil Code, Iranian Commercial Code, Cheque Issuance Act of Iran, Islamic Penal Code of Iran, Diwan-e-Ali Vahdat-e-Ruyeh, or Shia Feqh), UNLESS the user explicitly asks for a comparative section with Iran.\n` +
        `3. AUTHENTIC PRIMARY SOURCES OF ${profile.nameEn.toUpperCase()}:\n` +
        `   - Primary Statutes & Codes: ${profile.primarySourcesEn}\n` +
        `   - Apex & Appellate Courts: ${profile.apexCourtsEn}\n` +
        `   - Authoritative Official Portals: ${profile.officialDomains.join(', ')}\n` +
        `   - Evidence / Procedure Baseline: ${profile.evidenceLawEn}\n` +
        `   - Citation Standard: ${profile.citationStyleHint}\n` +
        `4. ${searchInstruction}\n` +
        `5. ${languageBridgeNote}\n` +
        (uiLang === 'fa'
            ? `۶. فرمان قطعی قلمرو حاکم: هم‌اکنون نظام حقوقی منتخب کاربر منحصراً «${profile.nameFa}» است. کل استدلال، مواد قانونی، رویه محاکم و منابع پاورقی باید ۱۰۰٪ متعلق به نظام حقوقی ${profile.nameFa} باشد و ورود به قوانین ایران مطلقاً ممنوع است.\n`
            : '');
}

/**
 * Wraps the user's prompt right before transmission to Gemini when a non-Iran jurisdiction
 * is active so LLM attention on Persian idioms never overrides the selected country.
 * (Never displayed in the user's UI chat bubble—only sent to the model.)
 */
export function buildJurisdictionUserPromptFrame(
    userPrompt: string,
    countryKey?: string,
    responseLanguage: string = 'fa'
): string {
    const cleanPrompt = (userPrompt || '').trim();
    if (!cleanPrompt || isIranJurisdiction(countryKey)) return cleanPrompt;

    const profile = resolveJurisdictionProfile(countryKey);
    return `[ACTIVE GOVERNING JURISDICTION LOCKED: ${profile.nameEn} (${profile.nameFa}) — ${profile.legalFamilyEn}]\n` +
        `[MANDATORY EXECUTION RULE: Answer the user's question below EXCLUSIVELY within the substantive and procedural legal system of ${profile.nameEn}. ` +
        `Cite authentic statutes, codes, sections, court rulings (${profile.apexCourtsEn}), and scholarly treatises of ${profile.nameEn} (official sources: ${profile.officialDomains.slice(0, 4).join(', ')}). ` +
        `Do NOT analyze or cite Iranian law unless explicitly requested. Output language: ${responseLanguage}.]\n\n` +
        `USER QUESTION:\n${cleanPrompt}`;
}

const IRAN_ONLY_CALC_KEYS = new Set(['dowry', 'diyah', 'governmentalHalfTenth']);

function getCurrencyHint(countryKey: string, lang: 'fa' | 'en'): string {
    const k = countryKey.toLowerCase();
    if (k === 'usa') return lang === 'fa' ? 'به دلار آمریکا - USD' : 'in USD';
    if (k === 'uk') return lang === 'fa' ? 'به پوند استرلینگ - GBP' : 'in GBP';
    if (k === 'france' || k === 'germany' || k === 'eu') return lang === 'fa' ? 'به یورو - EUR' : 'in EUR';
    if (k === 'switzerland') return lang === 'fa' ? 'به فرانک سوئیس - CHF' : 'in CHF';
    if (k === 'canada') return lang === 'fa' ? 'به دلار کانادا - CAD' : 'in CAD';
    if (k === 'australia') return lang === 'fa' ? 'به دلار استرالیا - AUD' : 'in AUD';
    if (k === 'japan') return lang === 'fa' ? 'به ین ژاپن - JPY' : 'in JPY';
    if (k === 'singapore') return lang === 'fa' ? 'به دلار سنگاپور - SGD' : 'in SGD';
    if (k === 'uae') return lang === 'fa' ? 'به درهم امارات - AED' : 'in AED';
    if (k === 'saudiarabia') return lang === 'fa' ? 'به ریال سعودی - SAR' : 'in SAR';
    if (k === 'qatar') return lang === 'fa' ? 'به ریال قطر - QAR' : 'in QAR';
    if (k === 'china') return lang === 'fa' ? 'به یوان چین - CNY' : 'in CNY';
    if (k === 'india') return lang === 'fa' ? 'به روپیه هند - INR' : 'in INR';
    if (k === 'turkey') return lang === 'fa' ? 'به لیر ترکیه - TRY' : 'in TRY';
    if (k === 'russia') return lang === 'fa' ? 'به روبل روسیه - RUB' : 'in RUB';
    if (k === 'brazil') return lang === 'fa' ? 'به رئال برزیل - BRL' : 'in BRL';
    return lang === 'fa' ? 'به ارز محلی یا USD/EUR' : 'in local currency or USD/EUR';
}

/**
 * Runtime-adapts interactive wizard steps when a non-Iran jurisdiction is active,
 * stripping Iran-specific tribunals/currencies/Shamsi placeholders and localizing
 * prompts and options cleanly to the selected sovereign jurisdiction.
 */
export function adaptInteractiveStepsForJurisdiction(
    steps: readonly InteractiveStep[],
    countryKey?: string,
    lang: 'fa' | 'en' = 'fa'
): InteractiveStep[] {
    if (!steps || steps.length === 0) return [];
    const profile = resolveJurisdictionProfile(countryKey);
    if (profile.key === 'Iran') {
        return steps.map((s) => ({ ...s }));
    }

    const currencyHint = getCurrencyHint(profile.key, lang);

    const localizeStr = (raw?: string): string | undefined => {
        if (!raw) return raw;
        let out = sanitizeInstructionForJurisdiction(raw, profile.key);
        out = out
            .replace(/\(به ریال\)/g, `(${currencyHint})`)
            .replace(/\(in Rials\)/gi, `(${currencyHint})`)
            .replace(/کمیسیون ماده ۱۰۰ شهرداری/g, lang === 'fa' ? `کمیسیون‌های برنامه‌ریزی و تخلفات ساختمانی در ${profile.nameFa}` : `Municipal Planning & Zoning Board in ${profile.nameEn}`)
            .replace(/کمیسیون ماده ۱۰۰/g, lang === 'fa' ? `هیئت/کمیسیون شهرسازی ${profile.nameFa}` : `Zoning & Building Board of ${profile.nameEn}`)
            .replace(/سازمان تعزیرات حکومتی/g, lang === 'fa' ? `مراجع تنظیم‌گر بازار و حمایت از مصرف‌کننده ${profile.nameFa}` : `Market & Consumer Protection Authority of ${profile.nameEn}`)
            .replace(/تعزیرات حکومتی/g, lang === 'fa' ? `تخلفات تعزیراتی/رگولاتوری ${profile.nameFa}` : `Regulatory & Trade Enforcement (${profile.nameEn})`)
            .replace(/ماده ۴۷۷ آیین دادرسی کیفری/g, lang === 'fa' ? `اعاده دادرسی فوق‌العاده در ${profile.apexCourtsFa}` : `Extraordinary Appellate Review before ${profile.apexCourtsEn}`)
            .replace(/اعمال ماده ۴۷۷/g, lang === 'fa' ? `درخواست تجدیدنظر فوق‌العاده (${profile.apexCourtsFa})` : `Extraordinary Review Petition (${profile.apexCourtsEn})`)
            .replace(/شورای حل اختلاف/g, lang === 'fa' ? `دادگاه دعاوی خرد / داوری کوچک (${profile.nameFa})` : `Small Claims Tribunal / ADR (${profile.nameEn})`)
            .replace(/شهرداری تهران/g, lang === 'fa' ? `شهرداری / مرجع محلی ${profile.nameFa}` : `Municipal Authority (${profile.nameEn})`)
            .replace(/مثال:\s*۱۳۸۵\/۰۱\/۱۵/g, 'مثال: 2021-03-21')
            .replace(/مثال:\s*۱۴۰۳\/۰۵\/۲۰/g, 'مثال: 2026-08-11')
            .replace(/e\.g\.,\s*1385\/01\/15/gi, 'e.g., 2021-03-21')
            .replace(/e\.g\.,\s*1403\/05\/20/gi, 'e.g., 2026-08-11')
            .replace(/1380|1403|۱۴۰۳/g, '2026');
        return out;
    };

    const firstPass = steps.filter((step) => {
        if (!step.showIf?.answerKey) return true;
        const depKeys = Array.isArray(step.showIf.answerKey) ? step.showIf.answerKey : [step.showIf.answerKey];
        if (depKeys.length === 0) return true;
        return !depKeys.every((k) => IRAN_ONLY_CALC_KEYS.has(k));
    });

    // Transitively remove any step whose gating stepId was filtered out (e.g. dowry_yearOfMarriage -> dowry_dowryType)
    let converged = firstPass;
    let pruned = true;
    while (pruned) {
        pruned = false;
        const survivingIds = new Set(converged.map((s) => s.id));
        const next = converged.filter((step) => {
            if (!step.showIf?.stepId) return true;
            return survivingIds.has(step.showIf.stepId);
        });
        if (next.length !== converged.length) {
            converged = next;
            pruned = true;
        }
    }

    return converged.map((step) => {
            const localizedOptions = step.options
                ?.filter((opt) => !(step.id === 'calculationType' && IRAN_ONLY_CALC_KEYS.has(opt.key)))
                .map((opt) => ({
                    ...opt,
                    text: localizeStr(opt.text) || opt.text,
                    description: localizeStr(opt.description),
                    source: localizeStr(opt.source),
                }));

            // For legislativeIntentAnalysis, update placeholder to match active jurisdiction
            const customPlaceholder =
                step.id === 'law_article'
                    ? (lang === 'fa'
                        ? `مثال: مقرره یا ماده قانونی معتبر در نظام حقوقی ${profile.nameFa} (${profile.citationStyleHint})`
                        : `e.g., Specific statute section or article under ${profile.nameEn} (${profile.citationStyleHint})`)
                    : localizeStr(step.placeholder);

            return {
                ...step,
                question: localizeStr(step.question) || step.question,
                description: localizeStr(step.description),
                placeholder: customPlaceholder,
                options: localizedOptions,
            };
        });
}

