export type UiLang = "en" | "hi";

export interface IssueChip {
  id: string;
  label: string;
  phrase: string;
  impliesIllness?: boolean;
}

export interface DemoSector {
  id: string;
  nameEn: string;
  nameHi: string;
  lat: number;
  lng: number;
}

export const DEMO_SECTORS: DemoSector[] = [
  {
    id: "sector-a",
    nameEn: "Sector A — North Market",
    nameHi: "सेक्टर A — उत्तरी बाज़ार",
    lat: 22.7228,
    lng: 75.8577,
  },
  {
    id: "sector-b",
    nameEn: "Sector B — Central Chowk",
    nameHi: "सेक्टर B — मुख्य चौक",
    lat: 22.7206,
    lng: 75.8578,
  },
  {
    id: "sector-c",
    nameEn: "Sector C — West Colony",
    nameHi: "सेक्टर C — पश्चिमी कॉलोनी",
    lat: 22.7192,
    lng: 75.855,
  },
  {
    id: "sector-d",
    nameEn: "Sector D — East Tank Road",
    nameHi: "सेक्टर D — पूर्वी टंकी रोड",
    lat: 22.7196,
    lng: 75.8604,
  },
  {
    id: "sector-e",
    nameEn: "Sector E — South Gate",
    nameHi: "सेक्टर E — दक्षिणी गेट",
    lat: 22.7165,
    lng: 75.8577,
  },
];

export interface CitizenStrings {
  portalTag: string;
  officerLink: string;
  simBadgeText: string;
  disclaimer: string;

  // Step 0: Onboarding
  heroTitleLine1: string;
  heroTitleLine2: string;
  heroSubtitle: string;
  pill1: string;
  pill2: string;
  pill3: string;
  privacyNote: string;
  startButton: string;
  checkDistressLink: string;

  // Step 1: Map
  mapStepLabel: string;
  mapTitle: string;
  areaPinnedBadge: string;
  searchPlaceholder: string;
  noSectorMatch: string;
  outsideWardError: string;
  backButton: string;
  nextButton: string;

  // Step 2: Details
  detailsStepLabel: string;
  detailsTitle: string;
  quickChips: IssueChip[];
  textareaPlaceholder: string;
  illnessLabel: string;
  emptyTextError: string;
  submittingButton: string;
  submitButton: string;
  submitErrorFallback: string;
  networkError: string;

  // Step 3: Confirmation
  receivedBadge: string;
  receivedTitle: string;
  receivedBody: string;
  medicalReminder: string;
  checkDistressButton: string;
  submitAnotherButton: string;

  // Step 4: Ward Water Status
  statusTitle: string;
  statusLoading: string;
  statusError: string;
  totalReportsLabel: (hours: number) => string;
  distressLabels: Record<"normal" | "watch" | "warning" | "critical", string>;
  breakdownLabels: {
    odour: string;
    discolouration: string;
    taste: string;
    illness: string;
  };
  reportNowButton: string;
}

export const CITIZEN_STRINGS: Record<UiLang, CitizenStrings> = {
  en: {
    portalTag: "Demo Ward",
    officerLink: "Officer",
    simBadgeText:
      "Simulated data — illustrative ward modelled on the failure pattern",
    disclaimer:
      "Decision-support only. Confirm with lab testing and field inspection.",

    heroTitleLine1: "Bad tap water?",
    heroTitleLine2: "Alert your ward.",
    heroSubtitle: "Help keep your community safe with early water alerts.",
    pill1: "Pin your ward area",
    pill2: "Pick water issue",
    pill3: "Ward officer alerted",
    privacyNote: "No name or phone number needed.",
    startButton: "Start Water Report →",
    checkDistressLink: "Check Ward Water Distress Level",

    mapStepLabel: "Step 1 of 2",
    mapTitle: "Locate your ward area",
    areaPinnedBadge: "Area pinned ✓",
    searchPlaceholder: "Search area (e.g. Sector A, Central Chowk…)",
    noSectorMatch: "No matching sector — tap directly on the map.",
    outsideWardError: "Please tap inside the dashed Demo Ward box.",
    backButton: "← Back",
    nextButton: "Next →",

    detailsStepLabel: "Step 2 of 2",
    detailsTitle: "What is wrong with the water?",
    quickChips: [
      { id: "smell", label: "Bad Smell", phrase: "Water has a bad smell" },
      {
        id: "colour",
        label: "Dirty Colour",
        phrase: "Water looks yellow or dirty",
      },
      { id: "taste", label: "Bad Taste", phrase: "Water tastes bitter" },
      {
        id: "illness",
        label: "Stomach Illness",
        phrase: "Family member has stomach illness / diarrhoea / vomiting",
        impliesIllness: true,
      },
    ],
    textareaPlaceholder: "Or type details in Hindi, Hinglish, or English…",
    illnessLabel: "Someone at home is ill (diarrhoea, vomiting, fever)",
    emptyTextError: "Please select an issue or write a short note.",
    submittingButton: "Submitting…",
    submitButton: "Submit Water Report",
    submitErrorFallback: "Unable to submit report. Please try again.",
    networkError: "Network error. Please try again.",

    receivedBadge: "Report Received",
    receivedTitle: "Thank you for reporting",
    receivedBody:
      "Your report for Demo Ward has been sent to the ward officer for review.",
    medicalReminder:
      "If anyone has severe diarrhoea, vomiting, or fever, please visit a doctor or clinic right away.",
    checkDistressButton: "Check Water Distress Level",
    submitAnotherButton: "Submit Another Report",

    statusTitle: "Ward Water Distress Level",
    statusLoading: "Loading Demo Ward status…",
    statusError: "Unable to load ward status right now.",
    totalReportsLabel: (h) => `Reports in last ${h} hrs`,
    distressLabels: {
      normal: "NORMAL",
      watch: "WATCH",
      warning: "WARNING",
      critical: "HIGH DISTRESS",
    },
    breakdownLabels: {
      odour: "Bad Smell",
      discolouration: "Dirty Colour",
      taste: "Bad Taste",
      illness: "Illness",
    },
    reportNowButton: "Report an Issue →",
  },
  hi: {
    portalTag: "डेमो वार्ड",
    officerLink: "अधिकारी",
    simBadgeText:
      "सिम्युलेटेड डेटा — यह उदाहरण के लिए बनाया गया काल्पनिक वार्ड है",
    disclaimer:
      "केवल निर्णय-सहायता। पानी की जांच लैब और फील्ड निरीक्षण से सुनिश्चित करें।",

    heroTitleLine1: "गंदा पानी?",
    heroTitleLine2: "अपने वार्ड को बताएं।",
    heroSubtitle: "समय पर पानी की शिकायत से अपने वार्ड को सुरक्षित रखें।",
    pill1: "अपना इलाका चुनें",
    pill2: "पानी की समस्या चुनें",
    pill3: "वार्ड अधिकारी को अलर्ट",
    privacyNote: "नाम या फ़ोन नंबर की ज़रूरत नहीं।",
    startButton: "शिकायत दर्ज करें →",
    checkDistressLink: "वार्ड की जल स्थिति देखें",

    mapStepLabel: "चरण 1 / 2",
    mapTitle: "अपना वार्ड इलाका चुनें",
    areaPinnedBadge: "इलाका चुना गया ✓",
    searchPlaceholder: "इलाका खोजें (जैसे सेक्टर A, मुख्य चौक…)",
    noSectorMatch: "कोई मेल नहीं — सीधे नक्शे पर टैप करें।",
    outsideWardError: "कृपया डैश्ड डेमो वार्ड बॉक्स के अंदर टैप करें।",
    backButton: "← पीछे",
    nextButton: "आगे →",

    detailsStepLabel: "चरण 2 / 2",
    detailsTitle: "पानी में क्या समस्या है?",
    quickChips: [
      { id: "smell", label: "बदबू", phrase: "पानी में बहुत बदबू आ रही है" },
      {
        id: "colour",
        label: "गंदा / पीला रंग",
        phrase: "पानी पीला और गंदा आ रहा है",
      },
      { id: "taste", label: "कड़वा स्वाद", phrase: "पानी का स्वाद कड़वा है" },
      {
        id: "illness",
        label: "पेट की बीमारी",
        phrase: "घर में उल्टी और दस्त की शिकायत है",
        impliesIllness: true,
      },
    ],
    textareaPlaceholder: "या हिंदी, हिंग्लिश या अंग्रेज़ी में और लिखें…",
    illnessLabel: "घर में कोई बीमार है (दस्त, उल्टी, बुखार)",
    emptyTextError: "कृपया कोई समस्या चुनें या थोड़ा लिखें।",
    submittingButton: "जमा हो रहा है…",
    submitButton: "शिकायत जमा करें",
    submitErrorFallback: "शिकायत दर्ज नहीं हो सकी। कृपया फिर से प्रयास करें।",
    networkError: "नेटवर्क त्रुटि। कृपया फिर से प्रयास करें।",

    receivedBadge: "शिकायत दर्ज",
    receivedTitle: "जानकारी देने के लिए धन्यवाद",
    receivedBody:
      "डेमो वार्ड के लिए आपकी शिकायत वार्ड अधिकारी को भेज दी गई है।",
    medicalReminder:
      "यदि किसी को तेज़ दस्त, उल्टी या बुखार है, तो कृपया तुरंत डॉक्टर या क्लिनिक जाएं।",
    checkDistressButton: "वार्ड की जल स्थिति देखें",
    submitAnotherButton: "एक और शिकायत दर्ज करें",

    statusTitle: "वार्ड जल संकट स्तर",
    statusLoading: "डेमो वार्ड की स्थिति लोड हो रही है…",
    statusError: "अभी वार्ड की स्थिति लोड नहीं हो सकी।",
    totalReportsLabel: (h) => `पिछले ${h} घंटों में शिकायतें`,
    distressLabels: {
      normal: "सामान्य",
      watch: "निगरानी",
      warning: "चेतावनी",
      critical: "गंभीर संकट",
    },
    breakdownLabels: {
      odour: "बदबू",
      discolouration: "गंदा रंग",
      taste: "कड़वा स्वाद",
      illness: "बीमारी",
    },
    reportNowButton: "शिकायत दर्ज करें →",
  },
};
