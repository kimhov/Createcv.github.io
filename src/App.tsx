import React, { useState, ChangeEvent, useEffect } from 'react';
import { Printer, Image as ImageIcon, Plus, Trash2, Languages, User, Briefcase, GraduationCap, Settings, Globe, Heart, Mail, Phone, MapPin, Monitor, Link as LinkIcon, Palette, LayoutTemplate, Code, Book, Music, Plane, Dumbbell, Coffee, Camera, Gamepad2, PenTool, MonitorPlay, Car, Bike, Utensils, Globe2, FileText, History, Search, Save, Type, Download, Key, ChevronDown, LogIn, LogOut, UserPlus, GripVertical, Trophy, Award, MessageCircle } from 'lucide-react';
import { Reorder, motion } from 'motion/react';
import { toPng, toSvg } from 'html-to-image';
import { jsPDF } from 'jspdf';
import pptxgen from 'pptxgenjs';
import ReactQuill from 'react-quill-new';
import { auth, db } from './firebase';
import { onAuthStateChanged, signInWithPopup, GoogleAuthProvider, signOut } from 'firebase/auth';
import { doc, getDoc, setDoc, serverTimestamp, getDocFromServer } from 'firebase/firestore';
import DonationModal from './components/DonationModal';

enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId: string | undefined;
    email: string | null | undefined;
    emailVerified: boolean | undefined;
    isAnonymous: boolean | undefined;
    tenantId: string | null | undefined;
    providerInfo: {
      providerId: string;
      displayName: string | null;
      email: string | null;
      photoUrl: string | null;
    }[];
  }
}

function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo: auth.currentUser?.providerData.map(provider => ({
        providerId: provider.providerId,
        displayName: provider.displayName,
        email: provider.email,
        photoUrl: provider.photoURL
      })) || []
    },
    operationType,
    path
  }
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

interface ErrorBoundaryProps {
  children: React.ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  error: any;
}

class ErrorBoundary extends React.Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false, error: null };

  static getDerivedStateFromError(error: any) {
    return { hasError: true, error };
  }

  componentDidCatch(error: any, errorInfo: any) {
    console.error("Uncaught error:", error, errorInfo);
  }

  render() {
    const { hasError, error } = this.state as ErrorBoundaryState;
    const { children } = (this as any).props as ErrorBoundaryProps;

    if (hasError) {
      let errorMessage = "Something went wrong.";
      try {
        const parsedError = JSON.parse(error.message);
        if (parsedError.error) {
          errorMessage = `Firestore Error: ${parsedError.error} during ${parsedError.operationType} on ${parsedError.path}`;
        }
      } catch (e) {
        errorMessage = error.message || errorMessage;
      }

      return (
        <div className="min-h-screen flex items-center justify-center bg-gray-100 p-4">
          <div className="bg-white p-8 rounded-lg shadow-md max-w-md w-full">
            <h1 className="text-2xl font-bold text-red-600 mb-4">Oops!</h1>
            <p className="text-gray-700 mb-4">{errorMessage}</p>
            <button
              onClick={() => window.location.reload()}
              className="w-full bg-blue-600 text-white py-2 rounded hover:bg-blue-700 transition"
            >
              Reload Page
            </button>
          </div>
        </div>
      );
    }

    return children;
  }
}

async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if(error instanceof Error && error.message.includes('the client is offline')) {
      console.error("Please check your Firebase configuration. ");
    }
    // Skip logging for other errors, as this is simply a connection test.
  }
}
testConnection();

const interestIcons: Record<string, any> = {
  Heart, Code, Book, Music, Plane, Dumbbell, Coffee, Camera, Gamepad2, Palette, PenTool, MonitorPlay, Car, Bike, Utensils, Globe: Globe2
};

type Language = 'en' | 'km';
type PhotoShape = 'circle' | '4x6';
type HeaderStyle = 'wave' | 'solid' | 'minimal';
type SectionStyle = 'pill' | 'underline';
type IconStyle = 'default' | 'circle' | 'square';
type FontStyle = 'Inter' | 'Battambang' | 'Hanuman' | 'Kantumruy Pro' | 'Suwannaphum' | 'Montserrat' | 'Roboto' | 'Open Sans' | 'Lato' | 'Oswald' | 'Raleway' | 'Merriweather' | 'Siemreap';
type NameFontStyle = 'Battambang' | 'Moul' | 'Bokor' | 'Chenla' | 'Fasthand' | 'Playfair Display' | 'Cinzel' | 'Inter' | 'Koulen' | 'Bayon' | 'Freehand' | 'Metal' | 'Odor Mean Chey' | 'Preahvihear';
type ResumeTemplate = 'classic' | 'modern' | 'professional' | 'minimal' | 'creative' | 'sidebar-dark' | 'ribbon' | 'modern-right' | 'elegant-header' | 'timeline-pro';

const RichTextEditor = ({ value, onChange, placeholder }: { value: string, onChange: (val: string) => void, placeholder?: string }) => {
  const modules = {
    toolbar: [
      ['bold', 'italic', 'underline'],
      ['link'],
      [{ 'list': 'ordered'}, { 'list': 'bullet' }],
      [{ 'align': [] }],
      ['clean']
    ],
  };

  return (
    <div className="rich-text-editor">
      <ReactQuill 
        theme="snow" 
        value={value} 
        onChange={onChange} 
        placeholder={placeholder}
        modules={modules}
      />
    </div>
  );
};

const renderHTML = (html: string, className?: string) => {
  return <div className={`html-content ${className || ''}`} dangerouslySetInnerHTML={{ __html: html }} />;
};

const stripHTML = (html: string) => {
  const tmp = document.createElement("DIV");
  tmp.innerHTML = html;
  return tmp.textContent || tmp.innerText || "";
};

interface Award {
  id: string;
  title: string;
  issuer: string;
  year: string;
}

interface Experience {
  id: string;
  title: string;
  company: string;
  startDate: string;
  endDate: string;
  description: string;
}

interface Education {
  id: string;
  degree: string;
  school: string;
  startDate: string;
  endDate: string;
  description: string;
}

interface Skill {
  id: string;
  name: string;
  level: number; // 1 to 5
}

interface LanguageItem {
  id: string;
  name: string;
  level: number; // 1 to 5
}

interface Interest {
  id: string;
  name: string;
  icon: string;
}

interface CVData {
  fullName: string;
  jobTitle: string;
  email: string;
  phone: string;
  address: string;
  website: string;
  summary: string;
  experience: Experience[];
  education: Education[];
  skills: Skill[];
  languages: LanguageItem[];
  interests: Interest[];
  awards: Award[];
}

const translations = {
  en: {
    appTitle: "CV Builder",
    photoSize: "Photo Size",
    moveUp: "Move Up",
    moveDown: "Move Down",
    themeAndStyle: "Theme & Style",
    color: "Theme Color",
    headerDesign: "Header Design",
    wave: "Wave",
    solid: "Solid",
    minimal: "Minimal",
    sectionDesign: "Section Design",
    pill: "Pill Shape",
    underline: "Underline",
    iconDesign: "Icon Style",
    iconDefault: "Default",
    iconCircle: "Circle",
    iconSquare: "Square",
    personalInfo: "Personal Information",
    fullName: "Full Name",
    jobTitle: "Job Title",
    email: "Email",
    phone: "Phone",
    address: "Address",
    website: "Website / LinkedIn",
    summary: "Summary",
    experience: "Work Experience",
    education: "Education",
    skills: "Skills",
    languagesSection: "Languages",
    interestsSection: "Interests",
    addExperience: "Add Experience",
    addEducation: "Add Education",
    addSkill: "Add Skill",
    addLanguage: "Add Language",
    addInterest: "Add Interest",
    photo: "Profile Photo",
    photoShape: "Photo Shape",
    photoPosition: "Photo Position",
    photoPositionX: "Horizontal (X)",
    photoPositionY: "Vertical (Y)",
    circle: "Circle",
    rect4x6: "4x6 Rectangle",
    print: "Print / Save PDF",
    language: "ប្តូរទៅភាសាខ្មែរ",
    company: "Company / Organization",
    school: "School / University",
    degree: "Degree / Certificate",
    startDate: "Start Date",
    endDate: "End Date",
    description: "Description",
    remove: "Remove",
    uploadPhoto: "Upload Photo",
    level: "Level (1-5)",
    fontStyle: "General Font",
    nameFontStyle: "Name Font",
    saveWord: "Word",
    savePdf: "PDF",
    contact: "Contact",
    template: "Template",
    classic: "Classic",
    modern: "Modern",
    professional: "Professional",
    minimalTemplate: "Minimalist",
    creative: "Creative",
    sidebarDark: "Sidebar Dark",
    ribbon: "Ribbon Style",
    modernRight: "Modern Right Sidebar",
    elegantHeader: "Elegant Header",
    timelinePro: "Timeline Professional",
    awards: "Awards",
    paperSize: "Paper Size",
    a4: "A4 (210 x 297mm)",
    letter: "Letter (8.5 x 11in)",
    addAward: "Add Award",
    issuer: "Issuer",
    year: "Year",
    history: "History",
    searchHistory: "Search history...",
    saveCurrent: "Save Current CV",
    noHistory: "No saved CVs found.",
    load: "Load",
    login: "Login",
    signup: "Sign Up",
    logout: "Logout",
    loginWithGoogle: "Login with Google",
    welcome: "Welcome",
  },
  km: {
    appTitle: "កម្មវិធីបង្កើតប្រវត្តិរូប (CV)",
    photoSize: "ទំហំរូបថត",
    moveUp: "ឡើងលើ",
    moveDown: "ចុះក្រោម",
    themeAndStyle: "ពណ៌ និង រចនាប័ទ្ម",
    color: "ពណ៌គោល (Theme Color)",
    headerDesign: "រចនាប័ទ្មក្បាល (Header)",
    wave: "រាងកោង (Wave)",
    solid: "រាងជ្រុង (Solid)",
    minimal: "សាមញ្ញ (Minimal)",
    sectionDesign: "រចនាប័ទ្មចំណងជើង",
    pill: "រាងមូល (Pill)",
    underline: "បន្ទាត់ក្រោម (Underline)",
    iconDesign: "រចនាប័ទ្ម Icon",
    iconDefault: "ធម្មតា (Default)",
    iconCircle: "រង្វង់ (Circle)",
    iconSquare: "ជ្រុង (Square)",
    personalInfo: "ព័ត៌មានផ្ទាល់ខ្លួន",
    fullName: "ឈ្មោះពេញ",
    jobTitle: "មុខតំណែង",
    email: "អ៊ីមែល",
    phone: "លេខទូរស័ព្ទ",
    address: "អាសយដ្ឋាន",
    website: "គេហទំព័រ / LinkedIn",
    summary: "សង្ខេបប្រវត្តិរូប",
    experience: "បទពិសោធន៍ការងារ",
    education: "ការអប់រំ",
    skills: "ជំនាញ",
    languagesSection: "ភាសា",
    interestsSection: "ចំណូលចិត្ត",
    addExperience: "បន្ថែមបទពិសោធន៍",
    addEducation: "បន្ថែមការអប់រំ",
    addSkill: "បន្ថែមជំនាញ",
    addLanguage: "បន្ថែមភាសា",
    addInterest: "បន្ថែមចំណូលចិត្ត",
    photo: "រូបថតប្រវត្តិរូប",
    photoShape: "ទម្រង់រូបថត",
    photoPosition: "ទីតាំងរូបថត",
    photoPositionX: "ផ្ដេក (X)",
    photoPositionY: "បញ្ឈរ (Y)",
    circle: "រង្វង់ (Circle)",
    rect4x6: "៤គុណ៦ (4x6)",
    print: "បោះពុម្ព / រក្សាទុកជា PDF",
    language: "Switch to English",
    company: "ក្រុមហ៊ុន / ស្ថាប័ន",
    school: "សាលា / សាកលវិទ្យាល័យ",
    degree: "សញ្ញាបត្រ / វគ្គសិក្សា",
    startDate: "ថ្ងៃចាប់ផ្តើម",
    endDate: "ថ្ងៃបញ្ចប់",
    description: "ការពិពណ៌នា",
    remove: "លុប",
    uploadPhoto: "បញ្ចូលរូបថត",
    level: "កម្រិត (១-៥)",
    fontStyle: "ម៉ូដអក្សរទូទៅ",
    nameFontStyle: "ម៉ូដអក្សរឈ្មោះ",
    saveWord: "Word",
    savePdf: "PDF",
    contact: "ព័ត៌មានទំនាក់ទំនង",
    template: "រចនាប័ទ្ម (Template)",
    classic: "បែបបុរាណ (Classic)",
    modern: "បែបទំនើប (Modern)",
    professional: "បែបអាជីព (Professional)",
    minimalTemplate: "បែបសាមញ្ញ (Minimalist)",
    creative: "បែបច្នៃប្រឌិត (Creative)",
    sidebarDark: "បែបមានរបារចំហៀង (Sidebar Dark)",
    ribbon: "បែបបូ (Ribbon Style)",
    modernRight: "បែប Sidebar ខាងស្តាំ (Modern Right)",
    elegantHeader: "បែប Header ឆើតឆាយ (Elegant Header)",
    timelinePro: "បែប Timeline អាជីព (Timeline Pro)",
    awards: "ពានរង្វាន់",
    paperSize: "ទំហំក្រដាស",
    a4: "A4 (២១០ x ២៩៧មម)",
    letter: "Letter (៨.៥ x ១១អ៊ីង)",
    addAward: "បន្ថែមពានរង្វាន់",
    issuer: "ស្ថាប័នផ្តល់",
    year: "ឆ្នាំ",
    history: "ប្រវត្តិ (History)",
    searchHistory: "ស្វែងរកប្រវត្តិ...",
    saveCurrent: "រក្សាទុក CV បច្ចុប្បន្ន",
    noHistory: "មិនមានប្រវត្តិរក្សាទុកទេ។",
    load: "បើកមើល",
    login: "ចូលប្រើ",
    signup: "ចុះឈ្មោះ",
    logout: "ចាកចេញ",
    loginWithGoogle: "ចូលប្រើជាមួយ Google",
    welcome: "សូមស្វាគមន៍",
  }
};

const presetColors = ['#2b78c5', '#10b981', '#8b5cf6', '#ef4444', '#f59e0b', '#374151'];

export default function App() {
  return (
    <ErrorBoundary>
      <AppContent />
    </ErrorBoundary>
  );
}

function AppContent() {
  const [lang, setLang] = useState<Language>('km');
  const [photoShape, setPhotoShape] = useState<PhotoShape>('circle');
  const [photoPosition, setPhotoPosition] = useState({ x: 0, y: 0 });
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);
  const [contactOrder, setContactOrder] = useState<string[]>(['phone', 'email', 'address', 'website']);
  const [contactPositions, setContactPositions] = useState<Record<string, {x: number, y: number}>>({
    email: { x: 0, y: 0 },
    phone: { x: 0, y: 0 },
    address: { x: 0, y: 0 },
    website: { x: 0, y: 0 }
  });
  const [photoSize, setPhotoSize] = useState<number>(160);
  const [activeTab, setActiveTab] = useState<'theme' | 'personal' | 'experience' | 'education' | 'skills' | 'more'>('personal');
  const [isHorizontal, setIsHorizontal] = useState(true);
  const [leftSectionOrder, setLeftSectionOrder] = useState<string[]>(['photo', 'contact', 'skills', 'languages', 'interests', 'awards']);
  const [rightSectionOrder, setRightSectionOrder] = useState<string[]>(['summary', 'education', 'experience']);
  
  // Theme States
  const [themeColor, setThemeColor] = useState<string>('#2b78c5');
  const [headerStyle, setHeaderStyle] = useState<HeaderStyle>('wave');
  const [sectionStyle, setSectionStyle] = useState<SectionStyle>('pill');
  const [iconStyle, setIconStyle] = useState<IconStyle>('default');
  const [template, setTemplate] = useState<ResumeTemplate>('professional');
  const [paperSize, setPaperSize] = useState<'A4' | 'Letter'>('A4');
  const [fontStyle, setFontStyle] = useState<FontStyle>('Battambang');
  const [nameFontStyle, setNameFontStyle] = useState<NameFontStyle>('Moul');
  const [openIconPickerId, setOpenIconPickerId] = useState<string | null>(null);
  const [showColorPicker, setShowColorPicker] = useState(false);
  const [showPremiumModal, setShowPremiumModal] = useState(false);
  const [pendingPremiumTemplate, setPendingPremiumTemplate] = useState<ResumeTemplate | null>(null);
  
  const [savedCVs, setSavedCVs] = useState<any[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [isExporting, setIsExporting] = useState(false);
  const [zoom, setZoom] = useState(0.8);
  const [user, setUser] = useState<any>(null);
  const [authLoading, setAuthLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setAuthLoading(false);
      if (currentUser) {
        // Sync with Firestore
        fetchFromFirestore(currentUser.uid);
      }
    });
    return () => unsubscribe();
  }, []);

  const fetchFromFirestore = async (uid: string) => {
    const path = `cvs/${uid}`;
    try {
      const docRef = doc(db, 'cvs', uid);
      const docSnap = await getDoc(docRef);
      if (docSnap.exists()) {
        const data = docSnap.data();
        setCvData(data.data);
        setThemeColor(data.theme.themeColor);
        setHeaderStyle(data.theme.headerStyle);
        setSectionStyle(data.theme.sectionStyle);
        setIconStyle(data.theme.iconStyle);
        setTemplate(data.theme.template || 'classic');
        setFontStyle(data.theme.fontStyle || 'Battambang');
        setNameFontStyle(data.theme.nameFontStyle || 'Moul');
        setPhotoShape(data.theme.photoShape);
        if (data.theme.photoPosition) {
          setPhotoPosition(data.theme.photoPosition);
        }
        setPhotoUrl(data.theme.photoUrl);
        if (data.theme.contactOrder) {
          setContactOrder(data.theme.contactOrder);
        }
        if (data.theme.contactPositions) {
          setContactPositions(data.theme.contactPositions);
        }
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, path);
    }
  };

  const saveToFirestore = async () => {
    if (!user) return;
    const path = `cvs/${user.uid}`;
    try {
      const docRef = doc(db, 'cvs', user.uid);
      await setDoc(docRef, {
        uid: user.uid,
        data: cvData,
        theme: { themeColor, headerStyle, sectionStyle, iconStyle, template, fontStyle, nameFontStyle, photoShape, photoPosition, photoUrl, contactOrder, contactPositions },
        updatedAt: serverTimestamp()
      });
      alert(lang === 'km' ? 'បានរក្សាទុកក្នុង Firestore!' : 'Saved to Firestore!');
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
    }
  };

  const handleGoogleLogin = async () => {
    const provider = new GoogleAuthProvider();
    try {
      await signInWithPopup(auth, provider);
    } catch (error) {
      console.error("Login error:", error);
    }
  };

  const handleLogout = async () => {
    try {
      await signOut(auth);
    } catch (error) {
      console.error("Logout error:", error);
    }
  };

  useEffect(() => {
    const saved = localStorage.getItem('cvHistory');
    if (saved) {
      try {
        setSavedCVs(JSON.parse(saved));
      } catch (e) {}
    }
  }, []);

  const [cvData, setCvData] = useState<CVData>({
    fullName: 'សុខ សាន្ត',
    jobTitle: 'អ្នកអភិវឌ្ឍន៍កម្មវិធី (Web Developer)',
    email: 'soksan@example.com',
    phone: '+855 12 345 678',
    address: 'ភ្នំពេញ, កម្ពុជា',
    website: 'www.soksan.com',
    summary: 'ខ្ញុំគឺជាអ្នកអភិវឌ្ឍន៍កម្មវិធីដែលមានបទពិសោធន៍ជាង ៣ ឆ្នាំក្នុងការបង្កើតគេហទំព័រ និងកម្មវិធីទូរស័ព្ទ។ ខ្ញុំមានចំណង់ចំណូលចិត្តក្នុងការរៀនបច្ចេកវិទ្យាថ្មីៗ និងដោះស្រាយបញ្ហាស្មុគស្មាញប្រកបដោយភាពច្នៃប្រឌិត។',
    experience: [
      {
        id: '1',
        title: 'Senior Web Developer',
        company: 'Tech Cambodia Co., Ltd',
        startDate: '2021',
        endDate: 'បច្ចុប្បន្ន',
        description: 'ដឹកនាំក្រុមអភិវឌ្ឍន៍គេហទំព័រដោយប្រើ React និង TypeScript។ បង្កើតប្រព័ន្ធគ្រប់គ្រងទិន្នន័យដែលមានសុវត្ថិភាពខ្ពស់។'
      },
      {
        id: '2',
        title: 'Web Developer',
        company: 'Digital Solutions',
        startDate: '2019',
        endDate: '2021',
        description: 'សរសេរកូដផ្នែក Frontend និង Backend សម្រាប់គម្រោងអតិថិជនជាង ២០ គម្រោង។'
      }
    ],
    education: [
      {
        id: '1',
        degree: 'បរិញ្ញាបត្រ វិទ្យាសាស្ត្រកុំព្យូទ័រ',
        school: 'សាកលវិទ្យាល័យភូមិន្ទភ្នំពេញ',
        startDate: '2015',
        endDate: '2019',
        description: 'សិក្សាផ្តោតលើការសរសេរកូដ វិស្វកម្មកម្មវិធី និងប្រព័ន្ធទិន្នន័យ។'
      }
    ],
    skills: [
      { id: '1', name: 'HTML/CSS', level: 5 },
      { id: '2', name: 'React / JS', level: 4 },
      { id: '3', name: 'Node.js', level: 4 },
      { id: '4', name: 'UI/UX Design', level: 3 }
    ],
    languages: [
      { id: '1', name: 'ខ្មែរ (Khmer)', level: 5 },
      { id: '2', name: 'English', level: 4 },
      { id: '3', name: 'ចិន (Chinese)', level: 2 }
    ],
    interests: [
      { id: '1', name: 'Coding', icon: 'Code' },
      { id: '2', name: 'Reading', icon: 'Book' },
      { id: '3', name: 'Music', icon: 'Music' },
      { id: '4', name: 'Travel', icon: 'Plane' }
    ],
    awards: [
      { id: '1', title: 'Design Awards (2021)', issuer: 'Barcelo Company', year: '2021' },
      { id: '2', title: 'Best Leader (2019)', issuer: 'Barcelo Company', year: '2019' }
    ]
  });

  const t = translations[lang];

  const handlePhotoUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setPhotoUrl(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const updateField = (field: keyof CVData, value: any) => {
    setCvData(prev => ({ ...prev, [field]: value }));
  };

  const saveToHistory = () => {
    const newEntry = {
      id: Date.now().toString(),
      date: new Date().toLocaleString(lang === 'km' ? 'km-KH' : 'en-US'),
      name: cvData.fullName || 'Untitled CV',
      data: cvData,
      theme: { themeColor, headerStyle, sectionStyle, iconStyle, template, fontStyle, nameFontStyle, photoShape, photoPosition, photoUrl, contactOrder, contactPositions }
    };
    const updated = [newEntry, ...savedCVs];
    setSavedCVs(updated);
    localStorage.setItem('cvHistory', JSON.stringify(updated));
    
    if (user) {
      saveToFirestore();
    }
  };

  const loadFromHistory = (entry: any) => {
    setCvData(entry.data);
    setThemeColor(entry.theme.themeColor);
    setHeaderStyle(entry.theme.headerStyle);
    setSectionStyle(entry.theme.sectionStyle);
    setIconStyle(entry.theme.iconStyle);
    setTemplate(entry.theme.template || 'classic');
    setFontStyle(entry.theme.fontStyle || 'Battambang');
    setNameFontStyle(entry.theme.nameFontStyle || 'Moul');
    setPhotoShape(entry.theme.photoShape);
    if (entry.theme.photoPosition) {
      setPhotoPosition(entry.theme.photoPosition);
    } else {
      setPhotoPosition({ x: 0, y: 0 });
    }
    setPhotoUrl(entry.theme.photoUrl);
    if (entry.theme.contactOrder) {
      setContactOrder(entry.theme.contactOrder);
    }
    if (entry.theme.contactPositions) {
      setContactPositions(entry.theme.contactPositions);
    } else {
      setContactPositions({
        email: { x: 0, y: 0 },
        phone: { x: 0, y: 0 },
        address: { x: 0, y: 0 },
        website: { x: 0, y: 0 }
      });
    }
  };

  const deleteFromHistory = (id: string) => {
    const updated = savedCVs.filter(cv => cv.id !== id);
    setSavedCVs(updated);
    localStorage.setItem('cvHistory', JSON.stringify(updated));
  };

  const handleSavePDF = async () => {
    setIsExporting(true);
    const element = document.getElementById('cv-preview-content');
    if (!element) return;

    // Store original transform to restore later
    const originalTransform = element.style.transform;
    const originalMarginBottom = element.style.marginBottom;
    
    try {
      // Temporarily reset transform for clean capture
      element.style.transform = 'none';
      element.style.marginBottom = '0';
      
      // Use a higher scale for better quality
      const isLetter = paperSize === 'Letter';
      const widthMm = isLetter ? 215.9 : 210;
      const heightMm = isLetter ? 279.4 : 297;
      
      const dataUrl = await toPng(element, { 
        quality: 1, 
        pixelRatio: 3,
        backgroundColor: '#ffffff',
        width: widthMm * 3.7795, // mm to pixels at 96dpi
        height: heightMm * 3.7795
      });
      
      const pdf = new jsPDF('p', 'mm', paperSize.toLowerCase());
      const imgProps = pdf.getImageProperties(dataUrl);
      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pdfHeight = (imgProps.height * pdfWidth) / imgProps.width;
      
      pdf.addImage(dataUrl, 'PNG', 0, 0, pdfWidth, pdfHeight);
      pdf.save(`${cvData.fullName || 'CV'}.pdf`);
    } catch (error) {
      console.error('Error generating PDF:', error);
    } finally {
      // Restore original styles
      element.style.transform = originalTransform;
      element.style.marginBottom = originalMarginBottom;
      setIsExporting(false);
    }
  };

  const handleSavePPT = async () => {
    setIsExporting(true);
    try {
      const pptx = new pptxgen();
      const isLetter = paperSize === 'Letter';
      const widthIn = isLetter ? 8.5 : 8.27;
      const heightIn = isLetter ? 11 : 11.69;
      
      pptx.defineLayout({ name: paperSize, width: widthIn, height: heightIn });
      pptx.layout = paperSize;
      
      const slide = pptx.addSlide();
      const themeHex = themeColor.replace('#', '');
      
      // Header Style
      if (headerStyle === 'wave') {
        slide.addShape(pptx.ShapeType.rect, { x: 0, y: 0, w: widthIn, h: 1.5, fill: { color: themeHex } });
      } else if (headerStyle === 'solid') {
        slide.addShape(pptx.ShapeType.rect, { x: 0, y: 0, w: widthIn, h: 1.5, fill: { color: themeHex } });
      } else if (headerStyle === 'minimal') {
        slide.addShape(pptx.ShapeType.rect, { x: 0, y: 0, w: widthIn, h: 0.2, fill: { color: themeHex } });
      }
      
      // Left Column Background (38% width)
      const leftWidth = widthIn * 0.38;
      slide.addShape(pptx.ShapeType.rect, { x: 0, y: 0, w: leftWidth, h: heightIn, fill: { color: themeHex } });
      
      let leftY = 0.5;
      
      // Profile Image
      if (cvData.profileImage) {
        const imgSize = photoSize / 96; // convert px to inches
        const imgX = (leftWidth - imgSize) / 2;
        slide.addImage({ 
          data: cvData.profileImage, 
          x: imgX, 
          y: leftY, 
          w: imgSize, 
          h: imgSize, 
          sizing: { type: 'cover', w: imgSize, h: imgSize },
          rounding: photoShape === 'circle' ? true : false
        });
        leftY += imgSize + 0.5;
      }
      
      // Left Column Sections
      leftSectionOrder.forEach(sectionId => {
        if (sectionId === 'skills' && cvData.skills.length > 0) {
          slide.addText(t.skills.toUpperCase(), { x: 0.3, y: leftY, w: leftWidth - 0.6, h: 0.3, fontSize: 14, bold: true, color: 'FFFFFF' });
          leftY += 0.4;
          cvData.skills.forEach(skill => {
            if (skill.name.trim()) {
              slide.addText(skill.name, { x: 0.3, y: leftY, w: leftWidth - 0.6, h: 0.2, fontSize: 10, color: 'FFFFFF' });
              // Add progress bar
              slide.addShape(pptx.ShapeType.rect, { x: 0.3, y: leftY + 0.2, w: leftWidth - 0.6, h: 0.05, fill: { color: 'FFFFFF', transparency: 70 } });
              slide.addShape(pptx.ShapeType.rect, { x: 0.3, y: leftY + 0.2, w: (leftWidth - 0.6) * (skill.level / 5), h: 0.05, fill: { color: 'FFFFFF' } });
              leftY += 0.35;
            }
          });
          leftY += 0.3;
        }
        
        if (sectionId === 'languages' && cvData.languages.length > 0) {
          slide.addText(t.languagesSection.toUpperCase(), { x: 0.3, y: leftY, w: leftWidth - 0.6, h: 0.3, fontSize: 14, bold: true, color: 'FFFFFF' });
          leftY += 0.4;
          cvData.languages.forEach(lang => {
            if (lang.name.trim()) {
              slide.addText(`${lang.name} - ${lang.level}`, { x: 0.3, y: leftY, w: leftWidth - 0.6, h: 0.2, fontSize: 10, color: 'FFFFFF' });
              leftY += 0.25;
            }
          });
          leftY += 0.3;
        }
        
        if (sectionId === 'interests' && cvData.interests.length > 0) {
          slide.addText(t.interestsSection.toUpperCase(), { x: 0.3, y: leftY, w: leftWidth - 0.6, h: 0.3, fontSize: 14, bold: true, color: 'FFFFFF' });
          leftY += 0.4;
          cvData.interests.forEach(interest => {
            if (interest.name.trim()) {
              slide.addText(interest.name, { x: 0.3, y: leftY, w: leftWidth - 0.6, h: 0.2, fontSize: 10, color: 'FFFFFF' });
              leftY += 0.25;
            }
          });
          leftY += 0.3;
        }
      });
      
      // Right Column
      const rightX = leftWidth + 0.5;
      const rightWidth = widthIn - leftWidth - 1.0;
      let rightY = headerStyle === 'wave' || headerStyle === 'solid' ? 1.8 : 0.5;
      
      // Name & Title
      slide.addText(cvData.fullName || 'Your Name', { x: rightX, y: rightY, w: rightWidth, h: 0.5, fontSize: 28, bold: true, color: '333333' });
      rightY += 0.5;
      slide.addText(cvData.jobTitle || 'Job Title', { x: rightX, y: rightY, w: rightWidth, h: 0.3, fontSize: 14, color: themeHex });
      rightY += 0.6;

      // Contact Info (Top Right)
      let contactX = rightX;
      let contactY = rightY;
      let colCount = 0;
      
      contactOrder.forEach(field => {
        let text = '';
        if (field === 'email' && cvData.email) text = cvData.email;
        if (field === 'phone' && cvData.phone) text = cvData.phone;
        if (field === 'address' && cvData.address) text = cvData.address;
        if (field === 'website' && cvData.website) text = cvData.website;
        
        if (text) {
          const pos = contactPositions[field] || { x: 0, y: 0 };
          const offsetX = pos.x / 96;
          const offsetY = pos.y / 96;
          
          const finalX = contactX + offsetX;
          const finalY = contactY + offsetY;

          // Add icon shape
          if (iconStyle === 'circle') {
            slide.addShape(pptx.ShapeType.ellipse, { x: finalX, y: finalY, w: 0.2, h: 0.2, fill: { color: themeHex } });
          } else if (iconStyle === 'square') {
            slide.addShape(pptx.ShapeType.rect, { x: finalX, y: finalY, w: 0.2, h: 0.2, fill: { color: themeHex } });
          } else {
            slide.addShape(pptx.ShapeType.ellipse, { x: finalX, y: finalY, w: 0.2, h: 0.2, fill: { color: themeHex, transparency: 80 } });
          }

          slide.addText(text, { x: finalX + 0.3, y: finalY, w: rightWidth / 2 - 0.4, h: 0.2, fontSize: 9, color: '666666' });
          
          colCount++;
          if (colCount % 2 === 0) {
            contactX = rightX;
            contactY += 0.3;
          } else {
            contactX = rightX + rightWidth / 2;
          }
        }
      });
      
      if (colCount > 0) {
        rightY = contactY + (colCount % 2 === 0 ? 0.1 : 0.4);
      }
      
      // Right Column Sections
      rightSectionOrder.forEach(sectionId => {
        if (sectionId === 'profile' && cvData.summary) {
          if (sectionStyle === 'pill') {
            slide.addShape(pptx.ShapeType.roundRect, { x: rightX, y: rightY, w: 1.5, h: 0.3, fill: { color: themeHex }, rectRadius: 0.15 });
            slide.addText(t.summary.toUpperCase(), { x: rightX, y: rightY, w: 1.5, h: 0.3, fontSize: 12, bold: true, color: 'FFFFFF', align: 'center' });
          } else {
            slide.addText(t.summary.toUpperCase(), { x: rightX, y: rightY, w: rightWidth, h: 0.3, fontSize: 14, bold: true, color: themeHex });
            slide.addShape(pptx.ShapeType.rect, { x: rightX, y: rightY + 0.3, w: rightWidth, h: 0.02, fill: { color: themeHex } });
          }
          rightY += 0.4;
          slide.addText(stripHTML(cvData.summary), { x: rightX, y: rightY, w: rightWidth, h: 1.0, fontSize: 10, color: '666666', valign: 'top' });
          rightY += 1.2;
        }
        
        if (sectionId === 'experience' && cvData.experience.length > 0) {
          if (sectionStyle === 'pill') {
            slide.addShape(pptx.ShapeType.roundRect, { x: rightX, y: rightY, w: 1.5, h: 0.3, fill: { color: themeHex }, rectRadius: 0.15 });
            slide.addText(t.experience.toUpperCase(), { x: rightX, y: rightY, w: 1.5, h: 0.3, fontSize: 12, bold: true, color: 'FFFFFF', align: 'center' });
          } else {
            slide.addText(t.experience.toUpperCase(), { x: rightX, y: rightY, w: rightWidth, h: 0.3, fontSize: 14, bold: true, color: themeHex });
            slide.addShape(pptx.ShapeType.rect, { x: rightX, y: rightY + 0.3, w: rightWidth, h: 0.02, fill: { color: themeHex } });
          }
          rightY += 0.4;
          cvData.experience.forEach(exp => {
            if (exp.title || exp.company) {
              slide.addText(exp.title, { x: rightX, y: rightY, w: rightWidth, h: 0.2, fontSize: 12, bold: true, color: '333333' });
              rightY += 0.25;
              slide.addText(`${exp.company} | ${exp.startDate} - ${exp.endDate}`, { x: rightX, y: rightY, w: rightWidth, h: 0.2, fontSize: 10, color: themeHex });
              rightY += 0.25;
              if (exp.description) {
                slide.addText(stripHTML(exp.description), { x: rightX, y: rightY, w: rightWidth, h: 0.8, fontSize: 10, color: '666666', valign: 'top' });
                rightY += 0.9;
              }
            }
          });
          rightY += 0.2;
        }
        
        if (sectionId === 'education' && cvData.education.length > 0) {
          if (sectionStyle === 'pill') {
            slide.addShape(pptx.ShapeType.roundRect, { x: rightX, y: rightY, w: 1.5, h: 0.3, fill: { color: themeHex }, rectRadius: 0.15 });
            slide.addText(t.education.toUpperCase(), { x: rightX, y: rightY, w: 1.5, h: 0.3, fontSize: 12, bold: true, color: 'FFFFFF', align: 'center' });
          } else {
            slide.addText(t.education.toUpperCase(), { x: rightX, y: rightY, w: rightWidth, h: 0.3, fontSize: 14, bold: true, color: themeHex });
            slide.addShape(pptx.ShapeType.rect, { x: rightX, y: rightY + 0.3, w: rightWidth, h: 0.02, fill: { color: themeHex } });
          }
          rightY += 0.4;
          cvData.education.forEach(edu => {
            if (edu.degree || edu.school) {
              slide.addText(edu.degree, { x: rightX, y: rightY, w: rightWidth, h: 0.2, fontSize: 12, bold: true, color: '333333' });
              rightY += 0.25;
              slide.addText(`${edu.school} | ${edu.startDate} - ${edu.endDate}`, { x: rightX, y: rightY, w: rightWidth, h: 0.2, fontSize: 10, color: themeHex });
              rightY += 0.25;
              if (edu.description) {
                slide.addText(stripHTML(edu.description), { x: rightX, y: rightY, w: rightWidth, h: 0.5, fontSize: 10, color: '666666', valign: 'top' });
                rightY += 0.6;
              }
            }
          });
          rightY += 0.2;
        }
      });
      
      await pptx.writeFile({ fileName: `${cvData.fullName || 'CV'}.pptx` });
    } catch (error) {
      console.error('Error generating PPTX:', error);
      alert('Failed to generate PPTX file.');
    } finally {
      setIsExporting(false);
    }
  };

  const handleSaveAI = async () => {
    const element = document.getElementById('cv-preview-content');
    if (!element) return;
    
    setIsExporting(true);
    const originalZoom = zoom;
    setZoom(1);
    
    await new Promise(resolve => setTimeout(resolve, 200));

    try {
      // Hide no-print elements temporarily
      const noPrintElements = element.querySelectorAll('.no-print');
      noPrintElements.forEach(el => (el as HTMLElement).style.display = 'none');

      const svgDataUrl = await toSvg(element, {
        backgroundColor: '#ffffff',
        pixelRatio: 2,
        style: {
          transform: 'scale(1)',
          transformOrigin: 'top left'
        }
      });
      
      // Restore no-print elements
      noPrintElements.forEach(el => (el as HTMLElement).style.display = '');

      const link = document.createElement('a');
      link.href = svgDataUrl;
      link.download = `${cvData.fullName || 'CV'}.svg`; // SVG opens perfectly in Illustrator
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch (error) {
      console.error("Error generating AI/SVG", error);
    } finally {
      setZoom(originalZoom);
      setIsExporting(false);
    }
  };

  const handleSaveWord = async () => {
    const element = document.getElementById('cv-preview-content');
    if (!element) return;
    
    setIsExporting(true);
    const originalZoom = zoom;
    setZoom(1);
    
    // Wait for zoom to apply
    await new Promise(resolve => setTimeout(resolve, 200));

    try {
      // Create a deep clone of the element
      const clone = element.cloneNode(true) as HTMLElement;
      
      // Remove all elements with 'no-print' class
      const noPrintElements = clone.querySelectorAll('.no-print');
      noPrintElements.forEach(el => el.parentNode?.removeChild(el));

      // We need to map original elements to clone elements to copy styles correctly
      // We'll do this AFTER removing no-print elements from the original too, 
      // or just be careful with the mapping.
      // Better: use a recursive function to copy styles.
      
      const copyStyles = (original: HTMLElement, cloned: HTMLElement) => {
        const style = window.getComputedStyle(original);
        
        // Apply critical styles for Word
        cloned.style.fontFamily = style.fontFamily;
        cloned.style.fontSize = style.fontSize;
        cloned.style.fontWeight = style.fontWeight;
        cloned.style.color = style.color;
        cloned.style.backgroundColor = style.backgroundColor;
        cloned.style.padding = style.padding;
        cloned.style.margin = style.margin;
        cloned.style.border = style.border;
        cloned.style.borderTop = style.borderTop;
        cloned.style.borderBottom = style.borderBottom;
        cloned.style.borderLeft = style.borderLeft;
        cloned.style.borderRight = style.borderRight;
        cloned.style.borderRadius = style.borderRadius;
        cloned.style.width = style.width;
        cloned.style.height = style.height;
        cloned.style.boxSizing = 'border-box';
        cloned.style.textAlign = style.textAlign;
        cloned.style.lineHeight = style.lineHeight;
        cloned.style.display = style.display;
        
        // MSO specific styles
        (cloned.style as any).msoLineHeightRule = 'exactly';
        if (style.display === 'flex') {
          (cloned.style as any).msoElement = 'frame';
        }
        
        if (style.position === 'absolute') {
          cloned.style.position = 'absolute';
          cloned.style.top = style.top;
          cloned.style.left = style.left;
          cloned.style.right = style.right;
          cloned.style.bottom = style.bottom;
          cloned.style.zIndex = style.zIndex;
        }

        // Handle flex containers - Word doesn't like them
        if (style.display === 'flex') {
          cloned.style.display = 'block';
          // If it has multiple children and is a row, it's likely a layout that needs a table
          if (style.flexDirection === 'row' && original.children.length > 1) {
            // We'll handle the main layout separately, but for small flex rows:
            cloned.style.width = '100%';
          }
        }

        // Recursively copy styles for children
        const originalChildren = Array.from(original.children) as HTMLElement[];
        const clonedChildren = Array.from(cloned.children) as HTMLElement[];
        
        // Note: we need to skip children that were removed from clone (no-print)
        let clonedIdx = 0;
        for (let i = 0; i < originalChildren.length; i++) {
          const origChild = originalChildren[i];
          if (origChild.classList.contains('no-print')) continue;
          
          if (clonedChildren[clonedIdx]) {
            copyStyles(origChild, clonedChildren[clonedIdx]);
            clonedIdx++;
          }
        }
      };

      // Convert all SVGs to images because Word doesn't support SVG in HTML
      const svgs = Array.from(element.querySelectorAll('svg'));
      const svgImages = await Promise.all(svgs.map(async (svg) => {
        try {
          return await toPng(svg as any, { backgroundColor: 'transparent' });
        } catch (e) {
          console.error("SVG to PNG failed", e);
          return '';
        }
      }));
      
      // Replace SVGs in clone with images
      // We need to find the corresponding SVGs in the clone
      // Since we removed no-print, the indices might shift if SVGs were in no-print
      // But SVGs are usually NOT in no-print here.
      const cloneSvgs = Array.from(clone.querySelectorAll('svg'));
      cloneSvgs.forEach((svg, i) => {
        // Find the original SVG to get its style
        // This is tricky if indices shifted. Let's find by matching some property or just assume no-print didn't contain SVGs.
        if (svgImages[i]) {
          const img = document.createElement('img');
          img.src = svgImages[i];
          
          // Try to find the original SVG
          const originalSvg = svgs[i];
          if (originalSvg) {
            const style = window.getComputedStyle(originalSvg);
            img.style.width = style.width;
            img.style.height = style.height;
            img.setAttribute('width', parseInt(style.width) + '');
            img.setAttribute('height', parseInt(style.height) + '');
            img.style.display = 'block';
            if (style.position === 'absolute') {
              img.style.position = 'absolute';
              img.style.top = style.top;
              img.style.left = style.left;
              img.style.right = style.right;
              img.style.bottom = style.bottom;
              img.style.zIndex = style.zIndex;
            }
          }
          svg.parentNode?.replaceChild(img, svg);
        }
      });

      // Now copy all styles
      copyStyles(element, clone);

      // Special handling for the main two-column layout
      const mainContentWrapper = clone.querySelector('.relative.z-10.flex.w-full.flex-1');
      if (mainContentWrapper) {
        const wrapper = mainContentWrapper as HTMLElement;
        const leftCol = wrapper.children[0] as HTMLElement;
        const rightCol = wrapper.children[1] as HTMLElement;

        if (leftCol && rightCol) {
          const table = document.createElement('table');
          table.style.width = '100%';
          table.style.borderCollapse = 'collapse';
          table.setAttribute('border', '0');
          table.setAttribute('cellspacing', '0');
          table.setAttribute('cellpadding', '0');
          
          const tr = document.createElement('tr');
          const tdLeft = document.createElement('td');
          const tdRight = document.createElement('td');
          
          tdLeft.style.width = '38%';
          tdLeft.style.verticalAlign = 'top';
          tdLeft.style.padding = '0';
          
          tdRight.style.width = '62%';
          tdRight.style.verticalAlign = 'top';
          tdRight.style.padding = '0';

          // Move children
          while (leftCol.firstChild) tdLeft.appendChild(leftCol.firstChild);
          while (rightCol.firstChild) tdRight.appendChild(rightCol.firstChild);

          tr.appendChild(tdLeft);
          tr.appendChild(tdRight);
          table.appendChild(tr);

          wrapper.innerHTML = '';
          wrapper.appendChild(table);
          wrapper.style.display = 'block';
        }
      }

      // Ensure all images in clone have width/height attributes
      const allImages = Array.from(clone.querySelectorAll('img'));
      allImages.forEach(img => {
        if (img.style.width) img.setAttribute('width', parseInt(img.style.width) + '');
        if (img.style.height) img.setAttribute('height', parseInt(img.style.height) + '');
      });

      const htmlContent = clone.innerHTML;
      
      const header = `
        <html xmlns:o='urn:schemas-microsoft-com:office:office' xmlns:w='urn:schemas-microsoft-com:office:word' xmlns='http://www.w3.org/TR/REC-html40'>
        <head>
          <meta charset='utf-8'>
          <title>CV Export</title>
          <!--[if gte mso 9]>
          <xml>
            <w:WordDocument>
              <w:View>Print</w:View>
              <w:Zoom>100</w:Zoom>
              <w:DoNotOptimizeForBrowser/>
            </w:WordDocument>
          </xml>
          <![endif]-->
          <style>
            @page {
              size: ${paperSize === 'Letter' ? '215.9mm 279.4mm' : '210mm 297mm'};
              margin: 0;
            }
            body {
              font-family: 'Inter', 'Battambang', 'Hanuman', sans-serif;
              margin: 0;
              padding: 0;
              mso-line-height-rule: exactly;
            }
            .cv-preview-content {
              width: ${paperSize === 'Letter' ? '215.9mm' : '210mm'};
              min-height: ${paperSize === 'Letter' ? '279.4mm' : '297mm'};
              background: white;
              position: relative;
            }
            table { border-collapse: collapse; mso-table-lspace: 0pt; mso-table-rspace: 0pt; }
            td { vertical-align: top; }
            img { display: block; outline: none; text-decoration: none; -ms-interpolation-mode: bicubic; }
            p, div, span { margin: 0; }
          </style>
        </head>
        <body>
          <div class="cv-preview-content" style="width: ${paperSize === 'Letter' ? '215.9mm' : '210mm'}; min-height: ${paperSize === 'Letter' ? '279.4mm' : '297mm'}; background-color: white; position: relative; margin: 0 auto;">
            ${htmlContent}
          </div>
        </body>
        </html>
      `;
      
      const blob = new Blob(['\ufeff', header], { type: 'application/msword' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `${cvData.fullName || 'CV'}.doc`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch (error) {
      console.error("Error generating Word doc", error);
    } finally {
      setZoom(originalZoom);
      setIsExporting(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const filteredHistory = savedCVs.filter(cv => cv.name.toLowerCase().includes(searchQuery.toLowerCase()));

  // --- Handlers ---
  const addExperience = () => setCvData(prev => ({ ...prev, experience: [...prev.experience, { id: Date.now().toString(), title: '', company: '', startDate: '', endDate: '', description: '' }] }));
  const updateExperience = (id: string, field: keyof Experience, value: string) => setCvData(prev => ({ ...prev, experience: prev.experience.map(exp => exp.id === id ? { ...exp, [field]: value } : exp) }));
  const removeExperience = (id: string) => setCvData(prev => ({ ...prev, experience: prev.experience.filter(exp => exp.id !== id) }));

  const addEducation = () => setCvData(prev => ({ ...prev, education: [...prev.education, { id: Date.now().toString(), degree: '', school: '', startDate: '', endDate: '', description: '' }] }));
  const updateEducation = (id: string, field: keyof Education, value: string) => setCvData(prev => ({ ...prev, education: prev.education.map(edu => edu.id === id ? { ...edu, [field]: value } : edu) }));
  const removeEducation = (id: string) => setCvData(prev => ({ ...prev, education: prev.education.filter(edu => edu.id !== id) }));

  const addSkill = () => setCvData(prev => ({ ...prev, skills: [...prev.skills, { id: Date.now().toString(), name: '', level: 3 }] }));
  const updateSkill = (id: string, field: keyof Skill, value: any) => { const newSkills = cvData.skills.map(s => s.id === id ? { ...s, [field]: value } : s); updateField('skills', newSkills); };
  const removeSkill = (id: string) => updateField('skills', cvData.skills.filter(s => s.id !== id));

  const addLanguage = () => setCvData(prev => ({ ...prev, languages: [...prev.languages, { id: Date.now().toString(), name: '', level: 3 }] }));
  const updateLanguage = (id: string, field: keyof LanguageItem, value: any) => { const newLangs = cvData.languages.map(l => l.id === id ? { ...l, [field]: value } : l); updateField('languages', newLangs); };
  const removeLanguage = (id: string) => updateField('languages', cvData.languages.filter(l => l.id !== id));

  const addInterest = () => setCvData(prev => ({ ...prev, interests: [...prev.interests, { id: Date.now().toString(), name: '', icon: 'Heart' }] }));
  const updateInterest = (id: string, field: keyof Interest, value: string) => { const newInterests = cvData.interests.map(i => i.id === id ? { ...i, [field]: value } : i); updateField('interests', newInterests); };
  const removeInterest = (id: string) => updateField('interests', cvData.interests.filter(i => i.id !== id));

  const addAward = () => setCvData(prev => ({ ...prev, awards: [...prev.awards, { id: Date.now().toString(), title: '', issuer: '', year: '' }] }));
  const updateAward = (id: string, field: keyof Award, value: string) => { const newAwards = cvData.awards.map(a => a.id === id ? { ...a, [field]: value } : a); updateField('awards', newAwards); };
  const removeAward = (id: string) => updateField('awards', cvData.awards.filter(a => a.id !== id));

  const filteredLeftOrder = leftSectionOrder.filter(sectionId => {
    if (sectionId === 'photo') return true;
    if (sectionId === 'contact') return !!(cvData.email || cvData.phone || cvData.address || cvData.website);
    if (sectionId === 'skills') return cvData.skills.length > 0;
    if (sectionId === 'languages') return cvData.languages.length > 0;
    if (sectionId === 'interests') return cvData.interests.length > 0 && cvData.interests.some(i => i.name.trim() !== '');
    if (sectionId === 'awards') return cvData.awards.length > 0;
    return false;
  });

  const filteredRightOrder = rightSectionOrder.filter(sectionId => {
    if (sectionId === 'summary') return !!cvData.summary;
    if (sectionId === 'education') return cvData.education.length > 0;
    if (sectionId === 'experience') return cvData.experience.length > 0;
    return false;
  });

  const moveSection = (column: 'left' | 'right', direction: 'up' | 'down', id: string) => {
    const order = column === 'left' ? leftSectionOrder : rightSectionOrder;
    const setOrder = column === 'left' ? setLeftSectionOrder : setRightSectionOrder;
    const filteredOrder = column === 'left' ? filteredLeftOrder : filteredRightOrder;
    
    const filteredIndex = filteredOrder.indexOf(id);
    if (filteredIndex === -1) return;

    const newOrder = [...order];
    if (direction === 'up' && filteredIndex > 0) {
      const prevId = filteredOrder[filteredIndex - 1];
      const idx1 = newOrder.indexOf(id);
      const idx2 = newOrder.indexOf(prevId);
      [newOrder[idx1], newOrder[idx2]] = [newOrder[idx2], newOrder[idx1]];
    } else if (direction === 'down' && filteredIndex < filteredOrder.length - 1) {
      const nextId = filteredOrder[filteredIndex + 1];
      const idx1 = newOrder.indexOf(id);
      const idx2 = newOrder.indexOf(nextId);
      [newOrder[idx1], newOrder[idx2]] = [newOrder[idx2], newOrder[idx1]];
    }
    setOrder(newOrder);
  };

  const SectionWrapper = ({ children, column, id }: any) => (
    <Reorder.Item 
      value={id} 
      className="relative group/section"
      dragListener={!isExporting}
    >
      <div className={`absolute ${column === 'left' ? '-right-10' : '-left-10'} top-0 flex flex-col gap-1 opacity-0 group-hover/section:opacity-100 no-print`}>
        <div className="p-1 bg-white border rounded shadow-sm cursor-grab active:cursor-grabbing text-gray-400 hover:bg-gray-50" title="Drag to reorder">
          <GripVertical size={12} />
        </div>
        <button 
          onClick={() => moveSection(column, 'up', id)}
          className="p-1 bg-white border rounded shadow-sm hover:bg-gray-50 text-gray-500"
          title={t.moveUp}
        >
          <ChevronDown size={12} className="rotate-180" />
        </button>
        <button 
          onClick={() => moveSection(column, 'down', id)}
          className="p-1 bg-white border rounded shadow-sm hover:bg-gray-50 text-gray-500"
          title={t.moveDown}
        >
          <ChevronDown size={12} />
        </button>
      </div>
      {children}
    </Reorder.Item>
  );

  // --- Helper Components for CV Preview ---
  const SectionHeader = ({ title, icon: Icon }: { title: string, icon: any }) => {
    const renderIcon = () => {
      if (iconStyle === 'circle') {
        return <div className="w-8 h-8 rounded-full flex items-center justify-center text-white shrink-0" style={{ backgroundColor: themeColor }}><Icon size={16} /></div>;
      }
      if (iconStyle === 'square') {
        return <div className="w-8 h-8 rounded-md flex items-center justify-center text-white shrink-0" style={{ backgroundColor: themeColor }}><Icon size={16} /></div>;
      }
      return <Icon size={20} style={{ color: sectionStyle === 'pill' ? 'white' : themeColor }} className="shrink-0" />;
    };

    if (sectionStyle === 'pill') {
      return (
        <div className="flex items-center justify-between text-white px-5 py-1.5 rounded-full mb-5 shadow-sm" style={{ backgroundColor: themeColor }}>
          <h3 className="font-bold uppercase tracking-widest text-sm">{title}</h3>
          {iconStyle === 'default' ? <Icon size={18} className="shrink-0" /> : (
             <div className={`w-7 h-7 flex items-center justify-center bg-white text-gray-800 shrink-0 ${iconStyle === 'circle' ? 'rounded-full' : 'rounded-sm'}`}>
               <Icon size={14} style={{ color: themeColor }} />
             </div>
          )}
        </div>
      );
    } else {
      return (
        <div className="flex items-center gap-3 mb-5 border-b-2 pb-2" style={{ borderColor: themeColor }}>
          {renderIcon()}
          <h3 className="font-bold uppercase tracking-widest text-sm" style={{ color: themeColor }}>{title}</h3>
        </div>
      );
    }
  };

  const LeftSectionHeader = ({ title, icon: Icon }: { title: string, icon: any }) => {
    const renderIcon = () => {
      if (iconStyle === 'circle') {
        return <div className="w-8 h-8 rounded-full flex items-center justify-center text-white shadow-sm shrink-0" style={{ backgroundColor: themeColor }}><Icon size={16} /></div>;
      }
      if (iconStyle === 'square') {
        return <div className="w-8 h-8 rounded-md flex items-center justify-center text-white shadow-sm shrink-0" style={{ backgroundColor: themeColor }}><Icon size={16} /></div>;
      }
      return <Icon size={20} style={{ color: themeColor }} className="shrink-0" />;
    };

    return (
      <div className="flex items-center gap-3 mb-4">
        {renderIcon()}
        <h3 className="font-bold text-gray-800 uppercase tracking-widest text-sm">{title}</h3>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-gray-100 flex flex-col font-sans">
      {/* Top Global Header */}
      <header className="h-16 bg-white border-b border-gray-200 flex items-center justify-between px-6 fixed top-0 left-0 right-0 z-50 no-print shrink-0">
        <div className="flex items-center gap-4">
          <div className="relative">
            <button 
              onClick={() => setShowColorPicker(!showColorPicker)}
              className={`w-10 h-10 rounded-full flex items-center justify-center transition-colors ${showColorPicker ? 'bg-emerald-100 text-emerald-600' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}
              title="Theme Color"
            >
              <Palette size={20} />
            </button>
            
            {showColorPicker && (
              <div className="absolute top-full left-0 mt-2 p-3 bg-white rounded-xl border border-gray-200 shadow-xl z-[60] flex flex-col gap-3 min-w-[200px]">
                <div className="text-xs font-bold text-gray-400 uppercase tracking-wider px-1">ជ្រើសរើសពណ៌</div>
                <div className="grid grid-cols-6 gap-2">
                  {presetColors.map((color) => (
                    <button
                      key={color}
                      onClick={() => {
                        setThemeColor(color);
                        setShowColorPicker(false);
                      }}
                      className={`w-6 h-6 rounded-full border-2 transition-transform hover:scale-110 ${themeColor === color ? 'border-white ring-2 ring-emerald-500' : 'border-transparent'}`}
                      style={{ backgroundColor: color }}
                    />
                  ))}
                </div>
                <div className="h-px bg-gray-100 w-full"></div>
                <div className="flex items-center gap-2 px-1">
                  <div className="text-xs text-gray-500">ពណ៌ផ្សេងៗ:</div>
                  <input 
                    type="color" 
                    value={themeColor} 
                    onChange={(e) => setThemeColor(e.target.value)}
                    className="w-8 h-8 rounded-lg overflow-hidden border-0 p-0 cursor-pointer bg-transparent"
                  />
                </div>
              </div>
            )}
          </div>
          
          <div className="text-lg font-bold text-gray-800 hidden md:block">
            កម្មវិធីបង្កើតប្រវត្តិរូប (CV)
          </div>

          <button 
            onClick={handlePrint}
            className="w-10 h-10 rounded-full bg-gray-100 flex items-center justify-center text-gray-600 hover:bg-gray-200"
            title={t.print}
          >
            <Printer size={20} />
          </button>
          <div className="h-8 w-px bg-gray-200 mx-2 hidden lg:block"></div>
          <div className="hidden lg:flex items-center gap-3">
            <button 
              onClick={handleSavePDF}
              disabled={isExporting}
              className="flex items-center justify-center w-10 h-10 md:w-auto md:px-4 md:py-2 bg-emerald-600 text-white rounded-full text-sm font-bold hover:bg-emerald-700 shadow-sm disabled:opacity-50"
            >
              <Download size={16} />
              <span className="hidden md:inline ml-2">{isExporting ? '...' : t.savePdf}</span>
            </button>
            <button 
              onClick={handleSaveWord}
              disabled={isExporting}
              className="flex items-center justify-center w-10 h-10 md:w-auto md:px-4 md:py-2 bg-blue-600 text-white rounded-full text-sm font-bold hover:bg-blue-700 shadow-sm disabled:opacity-50"
            >
              <FileText size={16} />
              <span className="hidden md:inline ml-2">{isExporting ? '...' : t.saveWord}</span>
            </button>
            <button 
              onClick={handleSavePPT}
              disabled={isExporting}
              className="flex items-center justify-center w-10 h-10 md:w-auto md:px-4 md:py-2 bg-orange-600 text-white rounded-full text-sm font-bold hover:bg-orange-700 shadow-sm disabled:opacity-50"
            >
              <MonitorPlay size={16} />
              <span className="hidden md:inline ml-2">{isExporting ? '...' : 'PPT'}</span>
            </button>
          </div>
        </div>

        <span className="absolute left-1/2 -translate-x-1/2 text-sm font-bold bg-clip-text text-transparent bg-gradient-to-r from-pink-500 via-purple-500 to-indigo-500 animate-pulse hidden md:block">
          រចនា និងអភិវឌ្ឍដោយ៖ គង់ គីមហ៊ៅ
        </span>

        <div className="flex items-center gap-2 md:gap-4">
          <div className="flex items-center gap-2 md:gap-3">
            {user && (
              <button 
                onClick={saveToFirestore}
                className="flex items-center justify-center w-10 h-10 md:w-auto md:px-4 md:py-2 bg-blue-50 text-blue-600 rounded-full text-sm font-bold hover:bg-blue-100"
              >
                <Save size={16} />
                <span className="hidden md:inline ml-2">{lang === 'km' ? 'រក្សាទុកក្នុង Cloud' : 'Save to Cloud'}</span>
              </button>
            )}
          </div>
          {authLoading ? (
            <div className="w-8 h-8 rounded-full bg-gray-200"></div>
          ) : user ? (
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-2 px-3 py-1.5 bg-gray-50 rounded-full border border-gray-100 cursor-pointer hover:bg-gray-100 group relative">
                {user.photoURL ? (
                  <img src={user.photoURL} alt={user.displayName} className="w-8 h-8 rounded-full object-cover" />
                ) : (
                  <div className="w-8 h-8 rounded-full bg-orange-500 flex items-center justify-center text-white font-bold text-sm">
                    {user.displayName?.charAt(0) || user.email?.charAt(0).toUpperCase()}
                  </div>
                )}
                <span className="text-sm font-medium text-gray-700 hidden sm:inline">{user.displayName || user.email}</span>
                <ChevronDown size={14} className="text-gray-400" />
                
                {/* Dropdown */}
                <div className="absolute top-full right-0 mt-2 w-48 bg-white border rounded-lg shadow-xl opacity-0 invisible group-hover:opacity-100 group-hover:visible z-50">
                  <div className="p-3 border-b">
                    <p className="text-xs text-gray-500">{t.welcome}</p>
                    <p className="text-sm font-bold truncate">{user.displayName || user.email}</p>
                  </div>
                  <button 
                    onClick={handleLogout}
                    className="w-full flex items-center gap-2 px-4 py-3 text-sm text-red-600 hover:bg-red-50 rounded-b-lg"
                  >
                    <LogOut size={16} />
                    {t.logout}
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div className="relative group">
              <button 
                className="flex items-center justify-center w-10 h-10 md:w-auto md:px-4 md:py-2 bg-blue-600 text-white rounded-full text-sm font-bold hover:bg-blue-700"
              >
                <UserPlus size={16} />
                <span className="hidden md:inline ml-2">{lang === 'km' ? 'ចូលប្រើ/ចុះឈ្មោះ' : 'Login/Signup'}</span>
                <ChevronDown size={14} className="ml-2" />
              </button>
              
              {/* Dropdown */}
              <div className="absolute top-full right-0 mt-2 w-48 bg-white border border-gray-200 rounded-xl shadow-xl opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all z-50 flex flex-col overflow-hidden">
                <button 
                  onClick={handleGoogleLogin}
                  className="flex items-center gap-2 px-4 py-3 text-sm text-gray-700 hover:bg-gray-50"
                >
                  <LogIn size={16} />
                  {t.login}
                </button>
                <button 
                  onClick={handleGoogleLogin}
                  className="flex items-center gap-2 px-4 py-3 text-sm text-blue-600 hover:bg-blue-50"
                >
                  <UserPlus size={16} />
                  {t.signup}
                </button>
                <div className="h-px bg-gray-100"></div>
                <button className="flex items-center gap-2 px-4 py-3 text-sm text-emerald-600 hover:bg-emerald-50">
                  <Key size={16} />
                  {lang === 'km' ? 'កំណត់ API Key' : 'Set API Key'}
                </button>
              </div>
            </div>
          )}
          
          <div 
            onClick={() => setLang(lang === 'km' ? 'en' : 'km')}
            className="flex items-center justify-center w-10 h-10 md:w-auto md:px-4 md:py-2 border border-gray-200 rounded-full text-sm font-bold cursor-pointer hover:bg-gray-50"
          >
            <img 
              src={lang === 'km' ? "https://flagcdn.com/kh.svg" : "https://flagcdn.com/us.svg"} 
              alt={lang === 'km' ? "KH" : "US"} 
              className="w-5 h-3.5 object-cover rounded-sm" 
            />
            <span className="hidden md:inline ml-2">{lang === 'km' ? "ភាសាខ្មែរ" : "English"}</span>
          </div>

          <div className="flex-1 flex justify-center">
          </div>

          <div className="relative group flex items-center gap-2">
            <div className="w-10 h-10 rounded-full bg-slate-50 flex items-center justify-center cursor-pointer hover:bg-slate-100 transition-colors relative border border-gray-100">
              <MessageCircle size={20} className="text-slate-700" />
              <div className="absolute top-2 right-2 w-2.5 h-2.5 bg-red-500 rounded-full border-2 border-slate-50"></div>
            </div>
            
            {/* Hover Dropdown */}
            <div className="absolute top-full right-0 mt-2 p-3 bg-white border border-gray-200 rounded-xl shadow-xl opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all z-50 flex flex-col gap-2">
              <a href="https://t.me/kongkimhov" target="_blank" rel="noopener noreferrer" className="p-2 hover:bg-gray-100 rounded-lg text-blue-500">
                <MessageCircle size={20} />
              </a>
              <a href="https://www.facebook.com/kimhov2020" target="_blank" rel="noopener noreferrer" className="p-2 hover:bg-gray-100 rounded-lg text-blue-600">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/></svg>
              </a>
              <a href="https://www.instagram.com/kimhov_kong" target="_blank" rel="noopener noreferrer" className="p-2 hover:bg-gray-100 rounded-lg text-pink-600">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.77 1.683 4.918 4.918.058 1.265.069 1.645.069 4.849 0 3.204-.012 3.584-.069 4.849-.148 3.252-1.683 4.77-4.918 4.918-1.265.058-1.645.069-4.85.069-3.204 0-3.584-.012-4.849-.069-3.252-.148-4.77-1.683-4.918-4.918-.058-1.265-.069-1.645-.069-4.849 0-3.204.012-3.584.069-4.849.148-3.252 1.683-4.77 4.918-4.918 1.265-.058 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.28-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.28.058 1.689.073 4.948.073 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.668-.072-4.948-.2-4.354-2.618-6.78-6.979-6.98-1.28-.059-1.689-.073-4.948-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z"/></svg>
              </a>
              <a href="https://www.tiktok.com/@kong.kimhov" target="_blank" rel="noopener noreferrer" className="p-2 hover:bg-gray-100 rounded-lg text-black">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.77 0 2.89 2.89 0 0 1 2.89-2.89h.56V9.45h-.56a6.34 6.34 0 1 0 6.34 6.34V6.69z"/></svg>
              </a>
              <a href="https://www.youtube.com/@kongkimhov" target="_blank" rel="noopener noreferrer" className="p-2 hover:bg-gray-100 rounded-lg text-red-600">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.377.505 9.377.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z"/></svg>
              </a>
            </div>
          </div>
        </div>
      </header>

      <div className="flex-1 flex flex-col md:flex-row overflow-hidden pt-16">
        {/* Left Panel: Form Controls (Hidden on Print) */}
        <div className={`w-full md:w-1/2 lg:w-1/3 bg-white border-r border-gray-200 flex ${isHorizontal ? 'flex-col' : 'flex-row'} h-[calc(100vh-4rem)] no-print shadow-lg z-10 relative`}>
          {/* Tabs - Fixed */}
          <div className={`flex ${isHorizontal ? 'flex-row' : 'flex-col'} ${isHorizontal ? 'border-b' : 'border-r'} border-gray-200 bg-white shrink-0 ${isHorizontal ? 'h-[60px]' : 'w-[80px]'} z-20 overflow-hidden`}>
            <button onClick={() => setIsHorizontal(!isHorizontal)} className="p-4 text-gray-500 hover:text-gray-900 flex items-center justify-center">
              <LayoutTemplate size={24} />
            </button>
            {[
              { id: 'theme', label: t.themeAndStyle, icon: Palette },
              { id: 'personal', label: t.personalInfo, icon: User },
              { id: 'experience', label: t.experience, icon: Briefcase },
              { id: 'education', label: t.education, icon: GraduationCap },
              { id: 'skills', label: t.skills, icon: Settings },
              { id: 'more', label: lang === 'km' ? 'ផ្សេងៗ' : 'More', icon: LayoutTemplate },
            ].map(tab => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={`flex flex-col items-center justify-center ${isHorizontal ? 'flex-1' : 'w-full'} ${isHorizontal ? 'h-full' : 'h-20'} px-2 transition-colors relative ${
                  activeTab === tab.id 
                    ? 'text-emerald-600 bg-emerald-50' 
                    : 'text-gray-500 hover:text-gray-900 hover:bg-gray-50'
                }`}
              >
                {!isHorizontal && activeTab === tab.id && (
                  <div className="absolute left-0 top-0 bottom-0 w-1 bg-emerald-500" />
                )}
                {isHorizontal && activeTab === tab.id && (
                  <div className="absolute bottom-0 left-0 right-0 h-1 bg-emerald-500" />
                )}
                <tab.icon size={24} className="mb-1" />
                <span className="text-[10px] truncate">{tab.label}</span>
              </button>
            ))}
          </div>

          {/* Scrollable Form Content */}
          <div className="p-6 space-y-8 overflow-y-auto flex-1 sidebar-scroll bg-white">
          {/* Theme & Style Settings */}
          {activeTab === 'theme' && (
          <section className="space-y-4 bg-gray-50 p-4 rounded-xl border border-gray-100">
            <h2 className="text-lg font-semibold flex items-center gap-2 border-b pb-2">
              <Palette size={20} style={{ color: themeColor }} />
              {t.themeAndStyle}
            </h2>
            
            <div className="space-y-4">
              {/* Download Buttons (Visible on Mobile/Tablet) */}
              <div className="lg:hidden flex flex-col gap-3">
                <button 
                  onClick={handleSavePDF}
                  disabled={isExporting}
                  className="flex items-center justify-center gap-2 px-4 py-3 text-white rounded-lg text-sm font-bold shadow-sm disabled:opacity-50"
                  style={{ backgroundColor: themeColor }}
                >
                  <Download size={16} />
                  {isExporting ? '...' : t.savePdf}
                </button>
                <button 
                  onClick={handleSaveWord}
                  disabled={isExporting}
                  className="flex items-center justify-center gap-2 px-4 py-3 text-white rounded-lg text-sm font-bold shadow-sm disabled:opacity-50"
                  style={{ backgroundColor: themeColor }}
                >
                  <Download size={16} />
                  {isExporting ? '...' : 'Save as Word'}
                </button>
              </div>

              {/* Color Picker */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">{t.color}</label>
                <div className="flex items-center gap-3 flex-wrap">
                  {presetColors.map(color => (
                    <button
                      key={color}
                      onClick={() => setThemeColor(color)}
                      className={`w-8 h-8 rounded-full shadow-sm border-2 ${themeColor === color ? 'border-gray-800 scale-110' : 'border-transparent'}`}
                      style={{ backgroundColor: color }}
                    />
                  ))}
                  <div className="relative w-8 h-8 rounded-full overflow-hidden border-2 border-gray-300 shadow-sm">
                    <input 
                      type="color" 
                      value={themeColor} 
                      onChange={(e) => setThemeColor(e.target.value)}
                      className="absolute -top-2 -left-2 w-12 h-12 cursor-pointer"
                    />
                  </div>
                </div>
              </div>

              {/* Template Selection */}
              <div className="relative group/template">
                <label className="block text-sm font-medium text-gray-700 mb-2">{t.template}</label>
                <div className="relative">
                  <select 
                    value={template} 
                    onChange={(e) => {
                      const selectedTemp = e.target.value as ResumeTemplate;
                      const isFree = !['classic', 'modern'].includes(selectedTemp);
                      if (!isFree) {
                        setPendingPremiumTemplate(selectedTemp);
                        setShowPremiumModal(true);
                        // Reset select to current template since they haven't paid yet
                        e.target.value = template;
                      } else {
                        setTemplate(selectedTemp);
                      }
                    }}
                    className="w-full p-2.5 bg-white border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none appearance-none cursor-pointer pr-10"
                  >
                    <option value="classic">{t.classic} (Premium)</option>
                    <option value="modern">{t.modern} (Premium)</option>
                    <option value="professional">{t.professional} (Free)</option>
                    <option value="minimal">{t.minimalTemplate} (Free)</option>
                    <option value="creative">{t.creative} (Free)</option>
                    <option value="sidebar-dark">{t.sidebarDark} (Free)</option>
                    <option value="ribbon">{t.ribbon} (Free)</option>
                    <option value="modern-right">{t.modernRight} (Free)</option>
                    <option value="elegant-header">{t.elegantHeader} (Free)</option>
                    <option value="timeline-pro">{t.timelinePro} (Free)</option>
                  </select>
                  <div className="absolute inset-y-0 right-0 flex items-center px-3 pointer-events-none text-gray-500">
                    <ChevronDown size={16} />
                  </div>
                </div>

                {/* Template Preview on Hover/Touch */}
                <div className="mt-3 grid grid-cols-5 gap-1.5">
                  {(['classic', 'modern', 'professional', 'minimal', 'creative', 'sidebar-dark', 'ribbon', 'modern-right', 'elegant-header', 'timeline-pro'] as ResumeTemplate[]).map((temp) => {
                    const isFree = !['classic', 'modern'].includes(temp);
                    return (
                      <button
                        key={temp}
                        onClick={() => {
                          if (!isFree) {
                            setPendingPremiumTemplate(temp);
                            setShowPremiumModal(true);
                          } else {
                            setTemplate(temp);
                          }
                        }}
                        className={`relative aspect-[3/4] rounded-lg border-2 overflow-hidden transition-all hover:shadow-md ${template === temp ? 'border-emerald-500 ring-2 ring-emerald-200' : 'border-gray-200'}`}
                      >
                        <div className={`absolute top-0 left-0 right-0 z-10 text-[10px] py-0.5 font-bold text-center ${isFree ? 'bg-[#00c853] text-white' : 'bg-[#f59e0b] text-white'}`}>
                          {isFree ? 'Free' : 'Premium'}
                        </div>
                        {/* Mini Preview Representation */}
                        <div className="absolute inset-0 bg-white flex flex-col p-1 gap-1 pointer-events-none">
                          {temp === 'classic' && (
                            <>
                              <div className="h-2 w-full" style={{ backgroundColor: themeColor }}></div>
                              <div className="flex gap-1 flex-1">
                                <div className="w-1/3 h-full bg-gray-100"></div>
                                <div className="flex-1 h-full flex flex-col gap-1">
                                  <div className="h-1 w-3/4 bg-gray-200"></div>
                                  <div className="h-1 w-full bg-gray-100"></div>
                                  <div className="h-1 w-full bg-gray-100"></div>
                                </div>
                              </div>
                            </>
                          )}
                          {temp === 'modern' && (
                            <div className="flex gap-1 h-full">
                              <div className="w-1/3 h-full bg-gray-100 flex flex-col p-0.5 gap-1">
                                <div className="w-4 h-4 rounded-full bg-gray-300 mx-auto"></div>
                                <div className="h-0.5 w-full bg-gray-200"></div>
                                <div className="h-0.5 w-full bg-gray-200"></div>
                              </div>
                              <div className="flex-1 h-full flex flex-col gap-1">
                                <div className="h-2 w-full border-b" style={{ borderColor: themeColor }}></div>
                                <div className="h-1 w-full bg-gray-100"></div>
                                <div className="h-1 w-full bg-gray-100"></div>
                              </div>
                            </div>
                          )}
                          {temp === 'professional' && (
                            <div className="flex gap-1 h-full">
                              <div className="w-1/3 h-full bg-[#1a2b4b] flex flex-col p-0.5 gap-1">
                                <div className="h-1 w-full bg-white/20"></div>
                                <div className="h-1 w-full bg-white/20"></div>
                              </div>
                              <div className="flex-1 h-full flex flex-col gap-1">
                                <div className="h-2 w-full bg-gray-100"></div>
                                <div className="h-1 w-full bg-gray-100"></div>
                                <div className="h-1 w-full bg-gray-100"></div>
                              </div>
                            </div>
                          )}
                          {temp === 'minimal' && (
                            <div className="flex flex-col h-full items-center p-1 gap-1">
                              <div className="h-1 w-1/2 bg-gray-300"></div>
                              <div className="h-0.5 w-1/3 bg-gray-200"></div>
                              <div className="mt-1 w-full space-y-0.5">
                                <div className="h-0.5 w-full bg-gray-100"></div>
                                <div className="h-0.5 w-full bg-gray-100"></div>
                                <div className="h-0.5 w-full bg-gray-100"></div>
                              </div>
                            </div>
                          )}
                          {temp === 'creative' && (
                            <div className="flex flex-col h-full gap-1">
                              <div className="h-3 w-full" style={{ backgroundColor: themeColor, opacity: 0.2 }}></div>
                              <div className="flex gap-1 flex-1">
                                <div className="flex-1 h-full flex flex-col gap-1">
                                  <div className="h-1 w-3/4 bg-gray-200"></div>
                                  <div className="h-1 w-full bg-gray-100"></div>
                                </div>
                                <div className="w-1/4 h-full bg-gray-50"></div>
                              </div>
                            </div>
                          )}
                          {temp === 'sidebar-dark' && (
                            <div className="flex h-full">
                              <div className="w-1/3 h-full bg-gray-800 flex flex-col p-0.5 gap-1">
                                <div className="w-3 h-3 rounded-full bg-gray-600 mx-auto"></div>
                                <div className="h-0.5 w-full bg-gray-700"></div>
                                <div className="h-0.5 w-full bg-gray-700"></div>
                              </div>
                              <div className="flex-1 h-full flex flex-col p-1 gap-1">
                                <div className="h-1 w-3/4 bg-gray-200"></div>
                                <div className="h-0.5 w-full bg-gray-100"></div>
                                <div className="h-0.5 w-full bg-gray-100"></div>
                              </div>
                            </div>
                          )}
                          {temp === 'ribbon' && (
                            <div className="flex h-full">
                              <div className="w-1/4 h-full bg-gray-200 flex flex-col p-0.5 gap-1">
                                <div className="w-4 h-4 rounded-full bg-gray-400 mx-auto"></div>
                                <div className="h-1 w-full bg-gray-300"></div>
                              </div>
                              <div className="flex-1 h-full flex flex-col p-1 gap-1">
                                <div className="h-1 w-full bg-gray-100"></div>
                                <div className="h-0.5 w-full bg-gray-100"></div>
                              </div>
                            </div>
                          )}
                          {temp === 'modern-right' && (
                            <div className="flex h-full">
                              <div className="flex-1 h-full flex flex-col p-1 gap-1">
                                <div className="h-1 w-full bg-gray-100"></div>
                                <div className="h-1 w-full bg-gray-100"></div>
                              </div>
                              <div className="w-1/3 h-full bg-gray-200 flex flex-col p-0.5 gap-1">
                                <div className="h-1 w-full bg-gray-300"></div>
                                <div className="h-1 w-full bg-gray-300"></div>
                              </div>
                            </div>
                          )}
                          {temp === 'elegant-header' && (
                            <div className="flex flex-col h-full gap-1">
                              <div className="h-4 w-full border-b-2" style={{ borderColor: themeColor }}></div>
                              <div className="flex-1 h-full flex flex-col p-1 gap-1">
                                <div className="h-1 w-full bg-gray-100"></div>
                                <div className="h-1 w-full bg-gray-100"></div>
                              </div>
                            </div>
                          )}
                          {temp === 'timeline-pro' && (
                            <div className="flex flex-col h-full gap-1 p-1">
                              <div className="h-1 w-full bg-gray-200"></div>
                              <div className="flex gap-1 h-full">
                                <div className="w-0.5 h-full bg-gray-200"></div>
                                <div className="flex-1 h-full flex flex-col gap-1">
                                  <div className="h-1 w-full bg-gray-100"></div>
                                  <div className="h-1 w-full bg-gray-100"></div>
                                </div>
                              </div>
                            </div>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Paper Size Selection */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">{t.paperSize}</label>
                <div className="grid grid-cols-2 gap-2">
                  <button 
                    onClick={() => setPaperSize('A4')}
                    className={`flex items-center justify-center gap-2 p-2.5 rounded-lg border-2 text-sm font-bold transition-all ${paperSize === 'A4' ? 'border-emerald-500 bg-emerald-50 text-emerald-700' : 'border-gray-200 bg-white text-gray-600 hover:border-gray-300'}`}
                  >
                    <FileText size={16} />
                    {t.a4.split(' ')[0]}
                  </button>
                  <button 
                    onClick={() => setPaperSize('Letter')}
                    className={`flex items-center justify-center gap-2 p-2.5 rounded-lg border-2 text-sm font-bold transition-all ${paperSize === 'Letter' ? 'border-emerald-500 bg-emerald-50 text-emerald-700' : 'border-gray-200 bg-white text-gray-600 hover:border-gray-300'}`}
                  >
                    <FileText size={16} />
                    {t.letter.split(' ')[0]}
                  </button>
                </div>
              </div>

              {/* Header Style */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">{t.headerDesign}</label>
                <div className="flex gap-4">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input type="radio" name="headerStyle" value="wave" checked={headerStyle === 'wave'} onChange={() => setHeaderStyle('wave')} style={{ accentColor: themeColor }} />
                    <span className="text-sm">{t.wave}</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input type="radio" name="headerStyle" value="solid" checked={headerStyle === 'solid'} onChange={() => setHeaderStyle('solid')} style={{ accentColor: themeColor }} />
                    <span className="text-sm">{t.solid}</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input type="radio" name="headerStyle" value="minimal" checked={headerStyle === 'minimal'} onChange={() => setHeaderStyle('minimal')} style={{ accentColor: themeColor }} />
                    <span className="text-sm">{t.minimal}</span>
                  </label>
                </div>
              </div>

              {/* Section Style */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">{t.sectionDesign}</label>
                <div className="flex gap-4">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input type="radio" name="sectionStyle" value="pill" checked={sectionStyle === 'pill'} onChange={() => setSectionStyle('pill')} style={{ accentColor: themeColor }} />
                    <span className="text-sm">{t.pill}</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input type="radio" name="sectionStyle" value="underline" checked={sectionStyle === 'underline'} onChange={() => setSectionStyle('underline')} style={{ accentColor: themeColor }} />
                    <span className="text-sm">{t.underline}</span>
                  </label>
                </div>
              </div>

              {/* Icon Style */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">{t.iconDesign}</label>
                <div className="flex gap-4">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input type="radio" name="iconStyle" value="default" checked={iconStyle === 'default'} onChange={() => setIconStyle('default')} style={{ accentColor: themeColor }} />
                    <span className="text-sm">{t.iconDefault}</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input type="radio" name="iconStyle" value="circle" checked={iconStyle === 'circle'} onChange={() => setIconStyle('circle')} style={{ accentColor: themeColor }} />
                    <span className="text-sm">{t.iconCircle}</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input type="radio" name="iconStyle" value="square" checked={iconStyle === 'square'} onChange={() => setIconStyle('square')} style={{ accentColor: themeColor }} />
                    <span className="text-sm">{t.iconSquare}</span>
                  </label>
                </div>
              </div>

              {/* Font Style */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">{t.fontStyle}</label>
                  <select 
                    value={fontStyle}
                    onChange={(e) => setFontStyle(e.target.value as FontStyle)}
                    className="w-full p-2 border rounded-md outline-none text-sm"
                    style={{ fontFamily: fontStyle }}
                  >
                    <optgroup label="Khmer Fonts">
                      <option value="Battambang" style={{ fontFamily: 'Battambang' }}>បាត់ដំបង (Battambang)</option>
                      <option value="Hanuman" style={{ fontFamily: 'Hanuman' }}>ហនុមាន (Hanuman)</option>
                      <option value="Suwannaphum" style={{ fontFamily: 'Suwannaphum' }}>សុវណ្ណភូមិ (Suwannaphum)</option>
                      <option value="Kantumruy Pro" style={{ fontFamily: 'Kantumruy Pro' }}>កន្ត្រឹមរុយ (Kantumruy)</option>
                      <option value="Siemreap" style={{ fontFamily: 'Siemreap' }}>សៀមរាប (Siemreap)</option>
                    </optgroup>
                    <optgroup label="English Fonts">
                      <option value="Inter" style={{ fontFamily: 'Inter' }}>Inter</option>
                      <option value="Montserrat" style={{ fontFamily: 'Montserrat' }}>Montserrat</option>
                      <option value="Roboto" style={{ fontFamily: 'Roboto' }}>Roboto</option>
                      <option value="Open Sans" style={{ fontFamily: 'Open Sans' }}>Open Sans</option>
                      <option value="Lato" style={{ fontFamily: 'Lato' }}>Lato</option>
                      <option value="Oswald" style={{ fontFamily: 'Oswald' }}>Oswald</option>
                      <option value="Raleway" style={{ fontFamily: 'Raleway' }}>Raleway</option>
                      <option value="Merriweather" style={{ fontFamily: 'Merriweather' }}>Merriweather</option>
                    </optgroup>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">{t.nameFontStyle}</label>
                  <select 
                    value={nameFontStyle}
                    onChange={(e) => setNameFontStyle(e.target.value as NameFontStyle)}
                    className="w-full p-2 border rounded-md outline-none text-sm"
                    style={{ fontFamily: nameFontStyle }}
                  >
                    <optgroup label="Khmer Decorative">
                      <option value="Moul" style={{ fontFamily: 'Moul' }}>មួល (Moul)</option>
                      <option value="Bokor" style={{ fontFamily: 'Bokor' }}>បូកគោ (Bokor)</option>
                      <option value="Chenla" style={{ fontFamily: 'Chenla' }}>ចេនឡា (Chenla)</option>
                      <option value="Fasthand" style={{ fontFamily: 'Fasthand' }}>Fasthand</option>
                      <option value="Koulen" style={{ fontFamily: 'Koulen' }}>គូលែន (Koulen)</option>
                      <option value="Bayon" style={{ fontFamily: 'Bayon' }}>បាយ័ន (Bayon)</option>
                      <option value="Freehand" style={{ fontFamily: 'Freehand' }}>Freehand</option>
                      <option value="Metal" style={{ fontFamily: 'Metal' }}>Metal</option>
                      <option value="Odor Mean Chey" style={{ fontFamily: 'Odor Mean Chey' }}>Odor Mean Chey</option>
                      <option value="Preahvihear" style={{ fontFamily: 'Preahvihear' }}>Preahvihear</option>
                    </optgroup>
                    <optgroup label="Standard">
                      <option value="Battambang" style={{ fontFamily: 'Battambang' }}>បាត់ដំបង</option>
                      <option value="Playfair Display" style={{ fontFamily: 'Playfair Display' }}>Playfair</option>
                      <option value="Cinzel" style={{ fontFamily: 'Cinzel' }}>Cinzel</option>
                      <option value="Inter" style={{ fontFamily: 'Inter' }}>Inter</option>
                    </optgroup>
                  </select>
                </div>
              </div>
            </div>
          </section>
          )}

          {/* Photo Settings */}
          {activeTab === 'personal' && (
            <>
          <section className="space-y-4">
            <h2 className="text-lg font-semibold flex items-center gap-2 border-b pb-2">
              <ImageIcon size={20} style={{ color: themeColor }} />
              {t.photo}
            </h2>
            <div className="space-y-3">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">{t.uploadPhoto}</label>
                <input 
                  type="file" 
                  accept="image/*" 
                  onChange={handlePhotoUpload}
                  className="w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:text-sm file:font-semibold file:bg-gray-100 hover:file:bg-gray-200"
                  style={{ color: themeColor }}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">{t.photoSize}</label>
                <input 
                  type="range" 
                  min="100" 
                  max="250" 
                  value={photoSize} 
                  onChange={(e) => setPhotoSize(parseInt(e.target.value))}
                  className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer"
                  style={{ accentColor: themeColor }}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">{t.photoShape}</label>
                <div className="flex gap-4 mb-4">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input type="radio" name="photoShape" value="circle" checked={photoShape === 'circle'} onChange={() => setPhotoShape('circle')} style={{ accentColor: themeColor }} />
                    <span className="text-sm">{t.circle}</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input type="radio" name="photoShape" value="4x6" checked={photoShape === '4x6'} onChange={() => setPhotoShape('4x6')} style={{ accentColor: themeColor }} />
                    <span className="text-sm">{t.rect4x6}</span>
                  </label>
                </div>
                
                <label className="block text-sm font-medium text-gray-700 mb-1">{t.photoPosition}</label>
                <div className="space-y-3">
                  <div>
                    <div className="flex justify-between text-xs text-gray-500 mb-1">
                      <span>{t.photoPositionX}</span>
                      <span>{photoPosition.x}px</span>
                    </div>
                    <input 
                      type="range" 
                      min="-150" 
                      max="150" 
                      value={photoPosition.x} 
                      onChange={(e) => setPhotoPosition({...photoPosition, x: parseInt(e.target.value)})}
                      className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer"
                      style={{ accentColor: themeColor }}
                    />
                  </div>
                  <div>
                    <div className="flex justify-between text-xs text-gray-500 mb-1">
                      <span>{t.photoPositionY}</span>
                      <span>{photoPosition.y}px</span>
                    </div>
                    <input 
                      type="range" 
                      min="-150" 
                      max="150" 
                      value={photoPosition.y} 
                      onChange={(e) => setPhotoPosition({...photoPosition, y: parseInt(e.target.value)})}
                      className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer"
                      style={{ accentColor: themeColor }}
                    />
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* Personal Info */}
          <section className="space-y-4">
            <h2 className="text-lg font-semibold flex items-center gap-2 border-b pb-2">
              <User size={20} style={{ color: themeColor }} />
              {t.personalInfo}
            </h2>
            <div className="grid grid-cols-1 gap-4">
              <input type="text" placeholder={t.fullName} value={cvData.fullName} onChange={e => updateField('fullName', e.target.value)} className="w-full p-2 border rounded-md outline-none" style={{ focusRing: themeColor }} />
              <input type="text" placeholder={t.jobTitle} value={cvData.jobTitle} onChange={e => updateField('jobTitle', e.target.value)} className="w-full p-2 border rounded-md outline-none" />
              
              <Reorder.Group axis="y" values={contactOrder} onReorder={setContactOrder} className="grid grid-cols-1 gap-4">
                {contactOrder.map((fieldId) => {
                  if (fieldId === 'email') {
                    return (
                      <Reorder.Item key="email" value="email" className="relative flex items-center bg-white border rounded-md overflow-hidden">
                        <div className="pl-3 py-2 cursor-grab active:cursor-grabbing text-gray-400 hover:text-gray-600">
                          <GripVertical size={16} />
                        </div>
                        <div className="pl-2 py-2">
                          <Mail size={16} className="text-gray-400" />
                        </div>
                        <input type="email" placeholder={t.email} value={cvData.email} onChange={e => updateField('email', e.target.value)} className="w-full p-2 outline-none" />
                      </Reorder.Item>
                    );
                  }
                  if (fieldId === 'phone') {
                    return (
                      <Reorder.Item key="phone" value="phone" className="relative flex items-center bg-white border rounded-md overflow-hidden">
                        <div className="pl-3 py-2 cursor-grab active:cursor-grabbing text-gray-400 hover:text-gray-600">
                          <GripVertical size={16} />
                        </div>
                        <div className="pl-2 py-2">
                          <Phone size={16} className="text-gray-400" />
                        </div>
                        <input type="text" placeholder={t.phone} value={cvData.phone} onChange={e => updateField('phone', e.target.value)} className="w-full p-2 outline-none" />
                      </Reorder.Item>
                    );
                  }
                  if (fieldId === 'address') {
                    return (
                      <Reorder.Item key="address" value="address" className="relative flex items-center bg-white border rounded-md overflow-hidden">
                        <div className="pl-3 py-2 cursor-grab active:cursor-grabbing text-gray-400 hover:text-gray-600">
                          <GripVertical size={16} />
                        </div>
                        <div className="pl-2 py-2">
                          <MapPin size={16} className="text-gray-400" />
                        </div>
                        <input type="text" placeholder={t.address} value={cvData.address} onChange={e => updateField('address', e.target.value)} className="w-full p-2 outline-none" />
                      </Reorder.Item>
                    );
                  }
                  if (fieldId === 'website') {
                    return (
                      <Reorder.Item key="website" value="website" className="relative flex items-center bg-white border rounded-md overflow-hidden">
                        <div className="pl-3 py-2 cursor-grab active:cursor-grabbing text-gray-400 hover:text-gray-600">
                          <GripVertical size={16} />
                        </div>
                        <div className="pl-2 py-2">
                          <Globe size={16} className="text-gray-400" />
                        </div>
                        <input type="text" placeholder={t.website} value={cvData.website} onChange={e => updateField('website', e.target.value)} className="w-full p-2 outline-none" />
                      </Reorder.Item>
                    );
                  }
                  return null;
                })}
              </Reorder.Group>

              <RichTextEditor 
                value={cvData.summary} 
                onChange={val => updateField('summary', val)} 
                placeholder={t.summary}
              />
            </div>
          </section>
          </>
          )}
          {activeTab === 'experience' && (
          <section className="space-y-4">
            <div className="flex items-center justify-between border-b pb-2">
              <h2 className="text-lg font-semibold flex items-center gap-2">
                <Briefcase size={20} style={{ color: themeColor }} />
                {t.experience}
              </h2>
              <button onClick={addExperience} className="p-1 hover:opacity-70" style={{ color: themeColor }}><Plus size={20} /></button>
            </div>
            <Reorder.Group axis="y" values={cvData.experience} onReorder={(newOrder) => updateField('experience', newOrder)} className="space-y-4">
              {cvData.experience.map((exp, index) => (
                <Reorder.Item key={exp.id || `exp-${index}`} value={exp} className="p-4 bg-gray-50 rounded-lg border border-gray-100 space-y-3 relative group bg-white">
                  <div className="absolute top-2 left-2 cursor-grab active:cursor-grabbing text-gray-400 opacity-0 group-hover:opacity-100">
                    <GripVertical size={16} />
                  </div>
                  <button onClick={() => removeExperience(exp.id)} className="absolute top-2 right-2 text-red-400 hover:text-red-600 opacity-0 group-hover:opacity-100"><Trash2 size={16} /></button>
                  <input type="text" placeholder={t.jobTitle} value={exp.title} onChange={e => updateExperience(exp.id, 'title', e.target.value)} className="w-full p-2 border rounded-md text-sm mt-4" />
                  <input type="text" placeholder={t.company} value={exp.company} onChange={e => updateExperience(exp.id, 'company', e.target.value)} className="w-full p-2 border rounded-md text-sm" />
                  <div className="flex gap-2">
                    <input type="text" placeholder={t.startDate} value={exp.startDate} onChange={e => updateExperience(exp.id, 'startDate', e.target.value)} className="w-1/2 p-2 border rounded-md text-sm" />
                    <input type="text" placeholder={t.endDate} value={exp.endDate} onChange={e => updateExperience(exp.id, 'endDate', e.target.value)} className="w-1/2 p-2 border rounded-md text-sm" />
                  </div>
                  <RichTextEditor 
                    value={exp.description} 
                    onChange={val => updateExperience(exp.id, 'description', val)} 
                    placeholder={t.description}
                  />
                </Reorder.Item>
              ))}
            </Reorder.Group>
          </section>
          )}

          {/* Education */}
          {activeTab === 'education' && (
          <section className="space-y-4">
            <div className="flex items-center justify-between border-b pb-2">
              <h2 className="text-lg font-semibold flex items-center gap-2">
                <GraduationCap size={20} style={{ color: themeColor }} />
                {t.education}
              </h2>
              <button onClick={addEducation} className="p-1 hover:opacity-70" style={{ color: themeColor }}><Plus size={20} /></button>
            </div>
            <Reorder.Group axis="y" values={cvData.education} onReorder={(newOrder) => updateField('education', newOrder)} className="space-y-4">
              {cvData.education.map((edu, index) => (
                <Reorder.Item key={edu.id || `edu-${index}`} value={edu} className="p-4 bg-gray-50 rounded-lg border border-gray-100 space-y-3 relative group bg-white">
                  <div className="absolute top-2 left-2 cursor-grab active:cursor-grabbing text-gray-400 opacity-0 group-hover:opacity-100">
                    <GripVertical size={16} />
                  </div>
                  <button onClick={() => removeEducation(edu.id)} className="absolute top-2 right-2 text-red-400 hover:text-red-600 opacity-0 group-hover:opacity-100"><Trash2 size={16} /></button>
                  <input type="text" placeholder={t.degree} value={edu.degree} onChange={e => updateEducation(edu.id, 'degree', e.target.value)} className="w-full p-2 border rounded-md text-sm mt-4" />
                  <input type="text" placeholder={t.school} value={edu.school} onChange={e => updateEducation(edu.id, 'school', e.target.value)} className="w-full p-2 border rounded-md text-sm" />
                  <div className="flex gap-2">
                    <input type="text" placeholder={t.startDate} value={edu.startDate} onChange={e => updateEducation(edu.id, 'startDate', e.target.value)} className="w-1/2 p-2 border rounded-md text-sm" />
                    <input type="text" placeholder={t.endDate} value={edu.endDate} onChange={e => updateEducation(edu.id, 'endDate', e.target.value)} className="w-1/2 p-2 border rounded-md text-sm" />
                  </div>
                  <RichTextEditor 
                    value={edu.description} 
                    onChange={val => updateEducation(edu.id, 'description', val)} 
                    placeholder={t.description}
                  />
                </Reorder.Item>
              ))}
            </Reorder.Group>
          </section>
          )}

          {/* Skills */}
          {activeTab === 'skills' && (
          <section className="space-y-4">
            <div className="flex items-center justify-between border-b pb-2">
              <h2 className="text-lg font-semibold flex items-center gap-2">
                <Settings size={20} style={{ color: themeColor }} />
                {t.skills}
              </h2>
              <button onClick={addSkill} className="p-1 hover:opacity-70" style={{ color: themeColor }}><Plus size={20} /></button>
            </div>
            <Reorder.Group axis="y" values={cvData.skills} onReorder={(newOrder) => updateField('skills', newOrder)} className="space-y-3">
              {cvData.skills.map((skill, index) => (
                <Reorder.Item key={skill.id || `skill-${index}`} value={skill} className="flex items-center gap-2 bg-white rounded-md">
                  <div className="cursor-grab active:cursor-grabbing text-gray-400 p-1">
                    <GripVertical size={16} />
                  </div>
                  <input type="text" value={skill.name} placeholder="Skill" onChange={e => updateSkill(skill.id, 'name', e.target.value)} className="flex-1 p-2 border rounded-md text-sm" />
                  <input type="range" min="1" max="5" value={skill.level} onChange={e => updateSkill(skill.id, 'level', parseInt(e.target.value))} style={{ accentColor: themeColor }} className="w-24" title={t.level} />
                  <button onClick={() => removeSkill(skill.id)} className="text-red-400 hover:text-red-600 p-2"><Trash2 size={16} /></button>
                </Reorder.Item>
              ))}
            </Reorder.Group>
          </section>
          )}

          {/* Languages */}
          {activeTab === 'more' && (
            <>
          <section className="space-y-4">
            <div className="flex items-center justify-between border-b pb-2">
              <h2 className="text-lg font-semibold flex items-center gap-2">
                <Globe size={20} style={{ color: themeColor }} />
                {t.languagesSection}
              </h2>
              <button onClick={addLanguage} className="p-1 hover:opacity-70" style={{ color: themeColor }}><Plus size={20} /></button>
            </div>
            <Reorder.Group axis="y" values={cvData.languages} onReorder={(newOrder) => updateField('languages', newOrder)} className="space-y-3">
              {cvData.languages.map((langItem, index) => (
                <Reorder.Item key={langItem.id || `lang-${index}`} value={langItem} className="flex items-center gap-2 bg-white rounded-md">
                  <div className="cursor-grab active:cursor-grabbing text-gray-400 p-1">
                    <GripVertical size={16} />
                  </div>
                  <input type="text" value={langItem.name} placeholder="Language" onChange={e => updateLanguage(langItem.id, 'name', e.target.value)} className="flex-1 p-2 border rounded-md text-sm" />
                  <input type="range" min="1" max="5" value={langItem.level} onChange={e => updateLanguage(langItem.id, 'level', parseInt(e.target.value))} style={{ accentColor: themeColor }} className="w-24" title={t.level} />
                  <button onClick={() => removeLanguage(langItem.id)} className="text-red-400 hover:text-red-600 p-2"><Trash2 size={16} /></button>
                </Reorder.Item>
              ))}
            </Reorder.Group>
          </section>

          {/* Interests */}
          <section className="space-y-4 pb-10">
            <div className="flex items-center justify-between border-b pb-2">
              <h2 className="text-lg font-semibold flex items-center gap-2">
                <Heart size={20} style={{ color: themeColor }} />
                {t.interestsSection}
              </h2>
              <button onClick={addInterest} className="p-1 hover:opacity-70" style={{ color: themeColor }}><Plus size={20} /></button>
            </div>
            <Reorder.Group axis="y" values={cvData.interests} onReorder={(newOrder) => updateField('interests', newOrder)} className="space-y-2">
              {cvData.interests.map((interest, index) => {
                const SelectedIcon = interestIcons[interest.icon] || Heart;
                return (
                  <Reorder.Item key={interest.id || `interest-${index}`} value={interest} className="flex items-center gap-2 bg-white rounded-md">
                    <div className="cursor-grab active:cursor-grabbing text-gray-400 p-1">
                      <GripVertical size={16} />
                    </div>
                    <div className="relative">
                      <button
                        onClick={() => setOpenIconPickerId(openIconPickerId === interest.id ? null : interest.id)}
                        className="flex items-center justify-center w-10 h-10 border rounded-md bg-white hover:bg-gray-50 shrink-0"
                        style={{ color: themeColor }}
                        title="Change Icon"
                      >
                        <SelectedIcon size={18} />
                      </button>
                      
                      {openIconPickerId === interest.id && (
                        <>
                          <div className="fixed inset-0 z-40" onClick={() => setOpenIconPickerId(null)}></div>
                          <div className="absolute bottom-12 left-0 z-50 bg-white border rounded-lg shadow-xl p-2 w-64 grid grid-cols-6 gap-1">
                            {Object.keys(interestIcons).map(iconName => {
                              const IconOpt = interestIcons[iconName];
                              return (
                                <button
                                  key={iconName}
                                  onClick={() => {
                                    updateInterest(interest.id, 'icon', iconName);
                                    setOpenIconPickerId(null);
                                  }}
                                  className={`p-2 flex items-center justify-center rounded-md hover:bg-gray-100 ${interest.icon === iconName ? 'bg-gray-100' : ''}`}
                                  title={iconName}
                                >
                                  <IconOpt size={18} style={{ color: interest.icon === iconName ? themeColor : '#4b5563' }} />
                                </button>
                              );
                            })}
                          </div>
                        </>
                      )}
                    </div>
                    <input type="text" value={interest.name} placeholder="Interest" onChange={e => updateInterest(interest.id, 'name', e.target.value)} className="flex-1 p-2 border rounded-md text-sm" />
                    <button onClick={() => removeInterest(interest.id)} className="text-red-400 hover:text-red-600 p-2"><Trash2 size={16} /></button>
                  </Reorder.Item>
                );
              })}
            </Reorder.Group>
          </section>

          {/* Awards */}
          <section className="space-y-4 pb-10">
            <div className="flex items-center justify-between border-b pb-2">
              <h2 className="text-lg font-semibold flex items-center gap-2">
                <Trophy size={20} style={{ color: themeColor }} />
                {t.awards}
              </h2>
              <button onClick={addAward} className="p-1 hover:opacity-70" style={{ color: themeColor }}><Plus size={20} /></button>
            </div>
            <Reorder.Group axis="y" values={cvData.awards} onReorder={(newOrder) => updateField('awards', newOrder)} className="space-y-3">
              {cvData.awards.map((award, index) => (
                <Reorder.Item key={award.id || `award-${index}`} value={award} className="flex flex-col gap-2 p-3 bg-white border rounded-md shadow-sm">
                  <div className="flex items-center justify-between">
                    <div className="cursor-grab active:cursor-grabbing text-gray-400">
                      <GripVertical size={16} />
                    </div>
                    <button onClick={() => removeAward(award.id)} className="text-red-400 hover:text-red-600"><Trash2 size={16} /></button>
                  </div>
                  <input type="text" value={award.title} placeholder="Award Title" onChange={e => updateAward(award.id, 'title', e.target.value)} className="w-full p-2 border rounded-md text-sm font-bold" />
                  <div className="grid grid-cols-2 gap-2">
                    <input type="text" value={award.issuer} placeholder={t.issuer} onChange={e => updateAward(award.id, 'issuer', e.target.value)} className="w-full p-2 border rounded-md text-xs" />
                    <input type="text" value={award.year} placeholder={t.year} onChange={e => updateAward(award.id, 'year', e.target.value)} className="w-full p-2 border rounded-md text-xs" />
                  </div>
                </Reorder.Item>
              ))}
            </Reorder.Group>
          </section>

          {/* History Section */}
          <section className="space-y-4 pt-4 border-t border-gray-200 mt-8 pb-10">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold flex items-center gap-2 text-gray-800">
                <History size={20} style={{ color: themeColor }} />
                {t.history}
              </h2>
              <button 
                onClick={saveToHistory}
                className="flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium text-white rounded-md shadow-sm hover:opacity-90"
                style={{ backgroundColor: themeColor }}
              >
                <Save size={16} />
                {t.saveCurrent}
              </button>
            </div>
            
            <div className="relative">
              <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <input 
                type="text" 
                placeholder={t.searchHistory}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-3 py-2 border rounded-md text-sm outline-none focus:ring-1"
                style={{ focusRing: themeColor }}
              />
            </div>

            <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
              {filteredHistory.length > 0 ? (
                filteredHistory.map(cv => (
                  <div key={cv.id} className="flex flex-col p-3 bg-white border rounded-lg shadow-sm hover:border-gray-300 gap-2">
                    <div className="flex items-center justify-between">
                      <h4 className="font-medium text-sm text-gray-800 truncate">{cv.name}</h4>
                      <p className="text-xs text-gray-500">{cv.date}</p>
                    </div>
                    <div className="flex items-center justify-between mt-1">
                      <div className="flex items-center gap-1">
                        <div className="w-3 h-3 rounded-full" style={{ backgroundColor: cv.theme.themeColor }}></div>
                        <span className="text-xs text-gray-500">{cv.theme.fontStyle}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <button 
                          onClick={() => loadFromHistory(cv)}
                          className="px-3 py-1 text-xs font-medium rounded-md bg-gray-100 hover:bg-gray-200 text-gray-700"
                        >
                          {t.load}
                        </button>
                        <button 
                          onClick={() => deleteFromHistory(cv.id)}
                          className="p-1.5 text-red-400 hover:text-red-600 hover:bg-red-50 rounded-md"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </div>
                  </div>
                ))
              ) : (
                <p className="text-sm text-gray-500 text-center py-4">{t.noHistory}</p>
              )}
            </div>
          </section>
          </>
          )}

        </div>
      </div>

      {/* Right Panel: CV Preview */}
      <div className="flex-1 overflow-hidden bg-gray-300 flex flex-col items-center cv-preview-container relative">
        {/* Zoom Controls */}
        <div className="fixed bottom-8 right-8 flex flex-col items-end gap-3 z-40 no-print">
          {/* Paper Size Selector in Preview Area */}
          <div className="flex items-center gap-2 bg-white/90 backdrop-blur-sm p-2 rounded-full shadow-lg border border-gray-200 px-4">
            <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">{t.paperSize}</span>
            <div className="flex gap-1">
              <button 
                onClick={() => setPaperSize('A4')}
                className={`px-3 py-1 rounded-full text-[10px] font-bold transition-colors ${paperSize === 'A4' ? 'bg-emerald-600 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}
              >
                A4
              </button>
              <button 
                onClick={() => setPaperSize('Letter')}
                className={`px-3 py-1 rounded-full text-[10px] font-bold transition-colors ${paperSize === 'Letter' ? 'bg-emerald-600 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}
              >
                Letter
              </button>
            </div>
          </div>

          <div className="flex items-center gap-3 bg-white/90 backdrop-blur-sm p-2 rounded-full shadow-lg border border-gray-200">
            <button 
              onClick={() => setZoom(Math.max(0.4, zoom - 0.1))}
              className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-gray-100 text-gray-600"
            >
              -
            </button>
            <span className="text-xs font-bold text-gray-600 min-w-[40px] text-center">
              {Math.round(zoom * 100)}%
            </span>
            <button 
              onClick={() => setZoom(Math.min(1.5, zoom + 0.1))}
              className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-gray-100 text-gray-600"
            >
              +
            </button>
          </div>
        </div>

        {/* Scrollable Wrapper for Paper */}
        <div className="flex-1 w-full overflow-auto flex flex-col items-center py-12 px-4 no-print cv-preview-scroll">
          {/* Page Container */}
          <div 
            id="cv-preview-content" 
            className={`bg-white shadow-2xl cv-preview relative flex flex-col text-gray-800 origin-top ${(isExporting && !['professional', 'minimal', 'creative', 'sidebar-dark', 'ribbon', 'modern-right', 'elegant-header', 'timeline-pro'].includes(template)) ? 'overflow-visible h-auto' : 'overflow-hidden h-full'}`} 
            style={{ 
              fontFamily: fontStyle,
              width: paperSize === 'Letter' ? '215.9mm' : '210mm',
              height: (isExporting && !['professional', 'minimal', 'creative', 'sidebar-dark', 'ribbon', 'modern-right', 'elegant-header', 'timeline-pro'].includes(template)) ? 'auto' : (paperSize === 'Letter' ? '279.4mm' : '297mm'),
              minHeight: paperSize === 'Letter' ? '279.4mm' : '297mm',
              transform: `scale(${zoom})`,
              marginBottom: `${(zoom - 1) * (paperSize === 'Letter' ? 279.4 : 297)}mm` 
            }}
          >
          
          {template === 'classic' && (
            <>
              {/* Top Background */}
              {headerStyle === 'wave' && (
                <>
                  <svg className="absolute top-0 left-0 w-full h-48 z-0" preserveAspectRatio="none" viewBox="0 0 1440 320">
                    <path fill={themeColor} fillOpacity="1" d="M0,96L48,112C96,128,192,160,288,160C384,160,480,128,576,112C672,96,768,96,864,112C960,128,1056,160,1152,160C1248,160,1344,128,1392,112L1440,96L1440,0L1392,0C1344,0,1248,0,1152,0C1056,0,960,0,864,0C768,0,672,0,576,0C480,0,384,0,288,0C192,0,96,0,48,0L0,0Z"></path>
                  </svg>
                  <svg className="absolute top-0 left-0 w-full h-64 z-0 opacity-20" preserveAspectRatio="none" viewBox="0 0 1440 320">
                    <path fill={themeColor} fillOpacity="1" d="M0,160L48,144C96,128,192,96,288,101.3C384,107,480,149,576,154.7C672,160,768,128,864,112C960,96,1056,96,1152,112C1248,128,1344,160,1392,176L1440,192L1440,0L1392,0C1344,0,1248,0,1152,0C1056,0,960,0,864,0C768,0,672,0,576,0C480,0,384,0,288,0C192,0,96,0,48,0L0,0Z"></path>
                  </svg>
                </>
              )}
              {headerStyle === 'solid' && (
                <div className="absolute top-0 left-0 w-full h-32 z-0" style={{ backgroundColor: themeColor }}></div>
              )}
              {headerStyle === 'minimal' && (
                <div className="absolute top-0 left-0 w-full h-4 z-0" style={{ backgroundColor: themeColor }}></div>
              )}

              {/* Bottom Background */}
              {headerStyle === 'wave' && (
                <svg className="absolute bottom-0 left-0 w-full h-32 z-0 rotate-180" preserveAspectRatio="none" viewBox="0 0 1440 320">
                  <path fill={themeColor} fillOpacity="1" d="M0,96L48,112C96,128,192,160,288,160C384,160,480,128,576,112C672,96,768,96,864,112C960,128,1056,160,1152,160C1248,160,1344,128,1392,112L1440,96L1440,0L1392,0C1344,0,1248,0,1152,0C1056,0,960,0,864,0C768,0,672,0,576,0C480,0,384,0,288,0C192,0,96,0,48,0L0,0Z"></path>
                </svg>
              )}
              {headerStyle === 'solid' && (
                <div className="absolute bottom-0 left-0 w-full h-8 z-0" style={{ backgroundColor: themeColor }}></div>
              )}
              {headerStyle === 'minimal' && (
                <div className="absolute bottom-0 left-0 w-full h-2 z-0" style={{ backgroundColor: themeColor }}></div>
              )}

              {/* Content Wrapper */}
              <div className="relative z-10 flex w-full flex-1 pt-12 pb-20">
                
                {/* Left Column */}
                <div className="w-[38%] px-8 flex flex-col gap-8">
                {/* Left Column Sections (Reorderable) */}
                <Reorder.Group 
                  axis="y" 
                  values={filteredLeftOrder} 
                  onReorder={(newFilteredOrder) => {
                    const result = [...leftSectionOrder];
                    let newIdx = 0;
                    for (let i = 0; i < result.length; i++) {
                      if (filteredLeftOrder.includes(result[i])) {
                        result[i] = newFilteredOrder[newIdx++];
                      }
                    }
                    setLeftSectionOrder(result);
                  }} 
                  className="flex flex-col gap-8"
                >
                  {filteredLeftOrder.map((sectionId) => {
                    if (sectionId === 'photo') {
                      const photoWidth = photoSize;
                      const photoHeight = photoShape === '4x6' ? (photoSize * 1.5) : photoSize;
                      return (
                        <SectionWrapper key="photo" column="left" id="photo">
                          <div className="flex flex-col items-center text-center">
                            {photoUrl ? (
                              <img 
                                src={photoUrl} 
                                alt="Profile" 
                                style={{ width: photoWidth, height: photoHeight, transform: `translate(${photoPosition.x}px, ${photoPosition.y}px)` }}
                                className={`object-cover border-[6px] border-white shadow-xl mb-4 ${
                                  photoShape === 'circle' 
                                    ? 'rounded-full' 
                                    : 'rounded-none'
                                }`}
                              />
                            ) : (
                              <div 
                                style={{ width: photoWidth, height: photoHeight, transform: `translate(${photoPosition.x}px, ${photoPosition.y}px)` }}
                                className={`bg-gray-200 border-[6px] border-white shadow-xl mb-4 flex items-center justify-center text-gray-400 ${
                                photoShape === 'circle' ? 'rounded-full' : 'rounded-none'
                              }`}>
                                <User size={photoSize / 3} />
                              </div>
                            )}
                            <h1 className="text-2xl font-bold text-gray-900 uppercase leading-tight mt-2 tracking-wide" style={{ fontFamily: nameFontStyle }}>
                              {cvData.fullName || t.fullName}
                            </h1>
                            <h2 className="text-sm font-semibold uppercase tracking-widest mt-1" style={{ color: themeColor }}>{cvData.jobTitle || t.jobTitle}</h2>
                          </div>
                        </SectionWrapper>
                      );
                    }
                    if (sectionId === 'skills') {
                      return (
                        <SectionWrapper key="skills" column="left" id="skills">
                          <div>
                            <LeftSectionHeader title={t.skills} icon={Settings} />
                            <div className="space-y-3">
                              {cvData.skills.map((skill, index) => (
                                <div key={skill.id || `skill-left-${index}`} className="flex items-center justify-between text-xs">
                                  <span className="w-2/5 font-bold text-gray-700 uppercase tracking-wide">{skill.name}</span>
                                  <div className="w-3/5 h-2.5 bg-gray-200 rounded-full overflow-hidden flex shadow-inner">
                                    <div className="h-full rounded-full" style={{ width: `${(skill.level / 5) * 100}%`, backgroundColor: themeColor }}></div>
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>
                        </SectionWrapper>
                      );
                    }
                    if (sectionId === 'languages') {
                      return (
                        <SectionWrapper key="languages" column="left" id="languages">
                          <div>
                            <LeftSectionHeader title={t.languagesSection} icon={Globe} />
                            <div className="space-y-3">
                              {cvData.languages.map((langItem, index) => (
                                <div key={langItem.id || `lang-left-${index}`} className="flex items-center justify-between text-xs">
                                  <span className="w-1/2 font-bold text-gray-700 uppercase tracking-wide">{langItem.name}</span>
                                  <div className="w-1/2 flex gap-1.5 justify-end">
                                    {[1, 2, 3, 4, 5].map(i => (
                                      <div key={i} className={`w-2.5 h-2.5 rounded-full ${i <= langItem.level ? '' : 'bg-gray-300'}`} style={i <= langItem.level ? { backgroundColor: themeColor } : {}}></div>
                                    ))}
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>
                        </SectionWrapper>
                      );
                    }
                    if (sectionId === 'awards') {
                      return (
                        <SectionWrapper key="awards" column="left" id="awards">
                          <div>
                            <LeftSectionHeader title={t.awards} icon={Trophy} />
                            <div className="space-y-3">
                              {cvData.awards.map((award, index) => (
                                <div key={award.id || `award-left-${index}`} className="flex flex-col text-xs">
                                  <span className="font-bold text-gray-700 uppercase tracking-wide">{award.title}</span>
                                  <div className="flex justify-between text-[10px] text-gray-500 italic mt-0.5">
                                    <span>{award.issuer}</span>
                                    <span>{award.year}</span>
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>
                        </SectionWrapper>
                      );
                    }
                    if (sectionId === 'interests') {
                      return (
                        <SectionWrapper key="interests" column="left" id="interests">
                          <div>
                            <LeftSectionHeader title={t.interestsSection} icon={Heart} />
                            {(() => {
                              const filteredInterests = cvData.interests.filter(i => i.name.trim() !== '');
                              return (
                                <Reorder.Group 
                                  axis="x" 
                                  values={filteredInterests} 
                                  onReorder={(newFilteredInterests) => {
                                    const result = [...cvData.interests];
                                    let newIdx = 0;
                                    for (let i = 0; i < result.length; i++) {
                                      if (result[i].name.trim() !== '') {
                                        result[i] = newFilteredInterests[newIdx++];
                                      }
                                    }
                                    updateField('interests', result);
                                  }} 
                                  className="flex flex-wrap gap-4 justify-center mt-4"
                                >
                                  {filteredInterests.map((interest, index) => {
                                    const IconComponent = interestIcons[interest.icon as keyof typeof interestIcons] || Heart;
                                    return (
                                      <Reorder.Item key={interest.id || `filtered-interest-${index}`} value={interest} className="flex flex-col items-center gap-1.5 cursor-grab active:cursor-grabbing">
                                        {iconStyle === 'square' ? (
                                          <div className="w-10 h-10 rounded-md text-white flex items-center justify-center shadow-md" style={{ backgroundColor: themeColor }}>
                                            <IconComponent size={18} />
                                          </div>
                                        ) : iconStyle === 'default' ? (
                                          <div className="w-10 h-10 flex items-center justify-center" style={{ color: themeColor }}>
                                            <IconComponent size={24} />
                                          </div>
                                        ) : (
                                          <div className="w-10 h-10 rounded-full text-white flex items-center justify-center shadow-md" style={{ backgroundColor: themeColor }}>
                                            <IconComponent size={18} />
                                          </div>
                                        )}
                                        <span className="text-[10px] text-gray-700 uppercase font-bold tracking-wider">{interest.name}</span>
                                      </Reorder.Item>
                                    );
                                  })}
                                </Reorder.Group>
                              );
                            })()}
                          </div>
                        </SectionWrapper>
                      );
                    }
                    return null;
                  })}
                </Reorder.Group>
                </div>

                {/* Right Column */}
                <div className="w-[62%] px-8 flex flex-col gap-6 pt-2">
                  
                  {/* Contact Info (Top Right) */}
                  {(() => {
                    const visibleContacts = contactOrder.filter(id => {
                      if (id === 'email') return !!cvData.email;
                      if (id === 'phone') return !!cvData.phone;
                      if (id === 'address') return !!cvData.address;
                      if (id === 'website') return !!cvData.website;
                      return false;
                    });
                    return (
                      <div className="grid grid-cols-2 gap-y-3 gap-x-2 text-xs text-gray-700 mb-4 relative">
                        {visibleContacts.map(fieldId => {
                          const pos = contactPositions[fieldId] || { x: 0, y: 0 };
                          
                          const handleDragEnd = (e: any, info: any) => {
                            setContactPositions(prev => ({
                              ...prev,
                              [fieldId]: {
                                x: (prev[fieldId]?.x || 0) + info.offset.x / zoom,
                                y: (prev[fieldId]?.y || 0) + info.offset.y / zoom
                              }
                            }));
                          };

                          if (fieldId === 'email' && cvData.email) {
                            return (
                              <motion.div 
                                key="email" 
                                drag 
                                dragMomentum={false}
                                animate={{ x: pos.x, y: pos.y }}
                                transition={{ duration: 0 }}
                                onDragEnd={handleDragEnd}
                                className="flex items-center gap-2 cursor-grab active:cursor-grabbing relative z-50"
                              >
                                {iconStyle === 'circle' ? (
                                  <div className="w-6 h-6 rounded-full flex items-center justify-center text-white shadow-sm shrink-0" style={{ backgroundColor: themeColor }}><Mail size={12}/></div>
                                ) : iconStyle === 'square' ? (
                                  <div className="w-6 h-6 rounded-md flex items-center justify-center text-white shadow-sm shrink-0" style={{ backgroundColor: themeColor }}><Mail size={12}/></div>
                                ) : (
                                  <div className="w-6 h-6 rounded-full flex items-center justify-center shrink-0" style={{ backgroundColor: `${themeColor}20`, color: themeColor }}><Mail size={12}/></div>
                                )}
                                <span className="truncate">{cvData.email}</span>
                              </motion.div>
                            );
                          }
                          if (fieldId === 'phone' && cvData.phone) {
                            return (
                              <motion.div 
                                key="phone" 
                                drag 
                                dragMomentum={false}
                                animate={{ x: pos.x, y: pos.y }}
                                transition={{ duration: 0 }}
                                onDragEnd={handleDragEnd}
                                className="flex items-center gap-2 cursor-grab active:cursor-grabbing relative z-50"
                              >
                                {iconStyle === 'circle' ? (
                                  <div className="w-6 h-6 rounded-full flex items-center justify-center text-white shadow-sm shrink-0" style={{ backgroundColor: themeColor }}><Phone size={12}/></div>
                                ) : iconStyle === 'square' ? (
                                  <div className="w-6 h-6 rounded-md flex items-center justify-center text-white shadow-sm shrink-0" style={{ backgroundColor: themeColor }}><Phone size={12}/></div>
                                ) : (
                                  <div className="w-6 h-6 rounded-full flex items-center justify-center shrink-0" style={{ backgroundColor: `${themeColor}20`, color: themeColor }}><Phone size={12}/></div>
                                )}
                                <span>{cvData.phone}</span>
                              </motion.div>
                            );
                          }
                          if (fieldId === 'address' && cvData.address) {
                            return (
                              <motion.div 
                                key="address" 
                                drag 
                                dragMomentum={false}
                                animate={{ x: pos.x, y: pos.y }}
                                transition={{ duration: 0 }}
                                onDragEnd={handleDragEnd}
                                className="flex items-center gap-2 cursor-grab active:cursor-grabbing relative z-50"
                              >
                                {iconStyle === 'circle' ? (
                                  <div className="w-6 h-6 rounded-full flex items-center justify-center text-white shadow-sm shrink-0" style={{ backgroundColor: themeColor }}><MapPin size={12}/></div>
                                ) : iconStyle === 'square' ? (
                                  <div className="w-6 h-6 rounded-md flex items-center justify-center text-white shadow-sm shrink-0" style={{ backgroundColor: themeColor }}><MapPin size={12}/></div>
                                ) : (
                                  <div className="w-6 h-6 rounded-full flex items-center justify-center shrink-0" style={{ backgroundColor: `${themeColor}20`, color: themeColor }}><MapPin size={12}/></div>
                                )}
                                <span className="truncate">{cvData.address}</span>
                              </motion.div>
                            );
                          }
                          if (fieldId === 'website' && cvData.website) {
                            return (
                              <motion.div 
                                key="website" 
                                drag 
                                dragMomentum={false}
                                animate={{ x: pos.x, y: pos.y }}
                                transition={{ duration: 0 }}
                                onDragEnd={handleDragEnd}
                                className="flex items-center gap-2 cursor-grab active:cursor-grabbing relative z-50"
                              >
                                {iconStyle === 'circle' ? (
                                  <div className="w-6 h-6 rounded-full flex items-center justify-center text-white shadow-sm shrink-0" style={{ backgroundColor: themeColor }}><LinkIcon size={12}/></div>
                                ) : iconStyle === 'square' ? (
                                  <div className="w-6 h-6 rounded-md flex items-center justify-center text-white shadow-sm shrink-0" style={{ backgroundColor: themeColor }}><LinkIcon size={12}/></div>
                                ) : (
                                  <div className="w-6 h-6 rounded-full flex items-center justify-center shrink-0" style={{ backgroundColor: `${themeColor}20`, color: themeColor }}><LinkIcon size={12}/></div>
                                )}
                                <span className="truncate">{cvData.website}</span>
                              </motion.div>
                            );
                          }
                          return null;
                        })}
                      </div>
                    );
                  })()}

                  {/* Right Column Sections (Reorderable) */}
                  <Reorder.Group 
                    axis="y" 
                    values={filteredRightOrder} 
                    onReorder={(newFilteredOrder) => {
                      const result = [...rightSectionOrder];
                      let newIdx = 0;
                      for (let i = 0; i < result.length; i++) {
                        if (filteredRightOrder.includes(result[i])) {
                          result[i] = newFilteredOrder[newIdx++];
                        }
                      }
                      setRightSectionOrder(result);
                    }} 
                    className="flex flex-col gap-6"
                  >
                    {filteredRightOrder.map((sectionId) => {
                      if (sectionId === 'summary') {
                        return (
                          <SectionWrapper key="summary" column="right" id="summary">
                            <section>
                              <SectionHeader title={t.summary} icon={User} />
                              {renderHTML(cvData.summary, "text-gray-600 text-sm leading-relaxed text-justify px-2")}
                            </section>
                          </SectionWrapper>
                        );
                      }
                      if (sectionId === 'education') {
                        return (
                          <SectionWrapper key="education" column="right" id="education">
                            <section>
                              <SectionHeader title={t.education} icon={GraduationCap} />
                              <div className="space-y-4 px-2">
                                {cvData.education.map((edu, index) => (
                                  <div key={edu.id || `edu-right-${index}`} className="relative pl-5 border-l-2 border-gray-200 pb-2 last:pb-0">
                                    <div className="absolute w-3 h-3 rounded-full -left-[7px] top-1 border-2 border-white shadow-sm" style={{ backgroundColor: themeColor }}></div>
                                    <h4 className="font-bold text-gray-800 text-sm">{edu.school}</h4>
                                    <p className="text-xs text-gray-500 mb-1.5 italic">
                                      {edu.degree} | {edu.startDate} {edu.endDate ? `- ${edu.endDate}` : ''}
                                    </p>
                                    {renderHTML(edu.description, "text-gray-600 text-xs leading-relaxed")}
                                  </div>
                                ))}
                              </div>
                            </section>
                          </SectionWrapper>
                        );
                      }
                      if (sectionId === 'experience') {
                        return (
                          <SectionWrapper key="experience" column="right" id="experience">
                            <section>
                              <SectionHeader title={t.experience} icon={Monitor} />
                              <div className="space-y-4 px-2">
                                {cvData.experience.map((exp, index) => (
                                  <div key={exp.id || `exp-right-${index}`} className="relative pl-5 border-l-2 border-gray-200 pb-2 last:pb-0">
                                    <div className="absolute w-3 h-3 rounded-full -left-[7px] top-1 border-2 border-white shadow-sm" style={{ backgroundColor: themeColor }}></div>
                                    <h4 className="font-bold text-gray-800 text-sm">{exp.title} <span className="text-gray-500 font-normal">| {exp.company}</span></h4>
                                    <p className="text-xs font-medium mb-1.5" style={{ color: themeColor }}>
                                      {exp.startDate} {exp.endDate ? `- ${exp.endDate}` : ''}
                                    </p>
                                    {renderHTML(exp.description, "text-gray-600 text-xs leading-relaxed")}
                                  </div>
                                ))}
                              </div>
                            </section>
                          </SectionWrapper>
                        );
                      }
                      return null;
                    })}
                  </Reorder.Group>

                </div>
              </div>
            </>
          )}
          
          {template === 'modern' && (
            <div className="relative z-10 flex w-full flex-1">
              {/* Modern Template: Sidebar on the left with background */}
              <div className="w-[35%] bg-gray-50 border-r border-gray-200 flex flex-col gap-8 py-12 px-8">
                {/* Left Column Sections (Photo, Skills, Languages, Interests) */}
                <Reorder.Group 
                  axis="y" 
                  values={filteredLeftOrder} 
                  onReorder={(newFilteredOrder) => {
                    const result = [...leftSectionOrder];
                    let newIdx = 0;
                    for (let i = 0; i < result.length; i++) {
                      if (filteredLeftOrder.includes(result[i])) {
                        result[i] = newFilteredOrder[newIdx++];
                      }
                    }
                    setLeftSectionOrder(result);
                  }} 
                  className="flex flex-col gap-8"
                >
                  {filteredLeftOrder.map((sectionId) => {
                    if (sectionId === 'photo') {
                      const photoWidth = photoSize;
                      const photoHeight = photoShape === '4x6' ? (photoSize * 1.5) : photoSize;
                      return (
                        <SectionWrapper key="modern-photo" column="left" id="photo">
                          <div className="flex flex-col items-center text-center">
                            {photoUrl ? (
                              <img 
                                src={photoUrl} 
                                alt="Profile" 
                                style={{ width: photoWidth, height: photoHeight, transform: `translate(${photoPosition.x}px, ${photoPosition.y}px)` }}
                                className={`object-cover border-4 border-white shadow-lg mb-4 ${
                                  photoShape === 'circle' ? 'rounded-full' : 'rounded-none'
                                }`}
                              />
                            ) : (
                              <div 
                                style={{ width: photoWidth, height: photoHeight, transform: `translate(${photoPosition.x}px, ${photoPosition.y}px)` }}
                                className={`bg-gray-200 border-4 border-white shadow-lg mb-4 flex items-center justify-center text-gray-400 ${
                                photoShape === 'circle' ? 'rounded-full' : 'rounded-none'
                              }`}>
                                <User size={photoSize / 3} />
                              </div>
                            )}
                          </div>
                        </SectionWrapper>
                      );
                    }
                    if (sectionId === 'contact') {
                      return (
                        <SectionWrapper key="modern-contact" column="left" id="contact">
                          <div className="space-y-4">
                            <h3 className="text-xs font-bold uppercase tracking-widest text-gray-400 mb-4 border-b pb-1">{t.contact}</h3>
                            <div className="space-y-3 text-[11px] text-gray-600">
                              {contactOrder.map(fieldId => {
                                if (fieldId === 'email' && cvData.email) {
                                  return (
                                    <div key="modern-email" className="flex items-center gap-3">
                                      <Mail size={14} style={{ color: themeColor }} />
                                      <span className="break-all">{cvData.email}</span>
                                    </div>
                                  );
                                }
                                if (fieldId === 'phone' && cvData.phone) {
                                  return (
                                    <div key="modern-phone" className="flex items-center gap-3">
                                      <Phone size={14} style={{ color: themeColor }} />
                                      <span>{cvData.phone}</span>
                                    </div>
                                  );
                                }
                                if (fieldId === 'address' && cvData.address) {
                                  return (
                                    <div key="modern-address" className="flex items-center gap-3">
                                      <MapPin size={14} style={{ color: themeColor }} />
                                      <span>{cvData.address}</span>
                                    </div>
                                  );
                                }
                                if (fieldId === 'website' && cvData.website) {
                                  return (
                                    <div key="modern-website" className="flex items-center gap-3">
                                      <LinkIcon size={14} style={{ color: themeColor }} />
                                      <span className="break-all">{cvData.website}</span>
                                    </div>
                                  );
                                }
                                return null;
                              })}
                            </div>
                          </div>
                        </SectionWrapper>
                      );
                    }
                    if (sectionId === 'skills') {
                      return (
                        <SectionWrapper key="modern-skills" column="left" id="skills">
                          <div>
                            <LeftSectionHeader title={t.skills} icon={Settings} />
                            <div className="space-y-3">
                              {cvData.skills.map((skill, index) => (
                                <div key={skill.id || `skill-modern-${index}`} className="space-y-1">
                                  <div className="flex justify-between text-[10px] font-bold text-gray-700 uppercase tracking-wide">
                                    <span>{skill.name}</span>
                                    <span>{skill.level}/5</span>
                                  </div>
                                  <div className="h-1.5 bg-gray-200 rounded-full overflow-hidden shadow-inner">
                                    <div className="h-full rounded-full" style={{ width: `${(skill.level / 5) * 100}%`, backgroundColor: themeColor }}></div>
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>
                        </SectionWrapper>
                      );
                    }
                    if (sectionId === 'languages') {
                      return (
                        <SectionWrapper key="modern-languages" column="left" id="languages">
                          <div>
                            <LeftSectionHeader title={t.languagesSection} icon={Globe} />
                            <div className="space-y-2">
                              {cvData.languages.map((langItem, index) => (
                                <div key={langItem.id || `lang-modern-${index}`} className="flex items-center justify-between text-[11px]">
                                  <span className="font-bold text-gray-700 uppercase tracking-wide">{langItem.name}</span>
                                  <span className="text-gray-500 italic">
                                    {langItem.level === 5 ? 'Native' : langItem.level >= 4 ? 'Fluent' : langItem.level >= 3 ? 'Intermediate' : 'Basic'}
                                  </span>
                                </div>
                              ))}
                            </div>
                          </div>
                        </SectionWrapper>
                      );
                    }
                    if (sectionId === 'interests') {
                      return (
                        <SectionWrapper key="modern-interests" column="left" id="interests">
                          <div>
                            <LeftSectionHeader title={t.interestsSection} icon={Heart} />
                            <div className="flex flex-wrap gap-2">
                              {cvData.interests.filter(i => i.name.trim() !== '').map((interest, index) => (
                                <span key={interest.id || `interest-modern-${index}`} className="px-2 py-1 bg-white border border-gray-200 rounded text-[10px] text-gray-600 uppercase font-bold tracking-wider shadow-sm">
                                  {interest.name}
                                </span>
                              ))}
                            </div>
                          </div>
                        </SectionWrapper>
                      );
                    }
                    if (sectionId === 'awards') {
                      return (
                        <SectionWrapper key="modern-awards" column="left" id="awards">
                          <div>
                            <LeftSectionHeader title={t.awards} icon={Trophy} />
                            <div className="space-y-3">
                              {cvData.awards.map((award, index) => (
                                <div key={award.id || `award-modern-${index}`} className="flex flex-col text-[11px]">
                                  <span className="font-bold text-gray-700 uppercase tracking-wide">{award.title}</span>
                                  <div className="flex justify-between text-[10px] text-gray-500 italic mt-0.5">
                                    <span>{award.issuer}</span>
                                    <span>{award.year}</span>
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>
                        </SectionWrapper>
                      );
                    }
                    return null;
                  })}
                </Reorder.Group>
              </div>

              {/* Main Content (Right) */}
              <div className="w-[65%] py-12 px-10 flex flex-col gap-10">
                {/* Header */}
                <header className="border-b-4 pb-6" style={{ borderColor: themeColor }}>
                  <h1 className="text-4xl font-black text-gray-900 uppercase leading-tight tracking-tighter mb-2" style={{ fontFamily: nameFontStyle }}>
                    {cvData.fullName || t.fullName}
                  </h1>
                  <h2 className="text-lg font-bold uppercase tracking-[0.2em]" style={{ color: themeColor }}>{cvData.jobTitle || t.jobTitle}</h2>
                </header>

                {/* Right Column Sections (Summary, Experience, Education) */}
                <Reorder.Group 
                  axis="y" 
                  values={filteredRightOrder} 
                  onReorder={(newFilteredOrder) => {
                    const result = [...rightSectionOrder];
                    let newIdx = 0;
                    for (let i = 0; i < result.length; i++) {
                      if (filteredRightOrder.includes(result[i])) {
                        result[i] = newFilteredOrder[newIdx++];
                      }
                    }
                    setRightSectionOrder(result);
                  }} 
                  className="flex flex-col gap-10"
                >
                  {filteredRightOrder.map((sectionId) => {
                    if (sectionId === 'summary') {
                      return (
                        <SectionWrapper key="modern-summary" column="right" id="summary">
                          <section>
                            <div className="flex items-center gap-3 mb-4">
                              <div className="w-1 h-6" style={{ backgroundColor: themeColor }}></div>
                              <h3 className="font-black text-gray-900 uppercase tracking-widest text-sm">{t.summary}</h3>
                            </div>
                            {renderHTML(cvData.summary, "text-gray-600 text-sm leading-relaxed text-justify")}
                          </section>
                        </SectionWrapper>
                      );
                    }
                    if (sectionId === 'experience') {
                      return (
                        <SectionWrapper key="modern-experience" column="right" id="experience">
                          <section>
                            <div className="flex items-center gap-3 mb-6">
                              <div className="w-1 h-6" style={{ backgroundColor: themeColor }}></div>
                              <h3 className="font-black text-gray-900 uppercase tracking-widest text-sm">{t.experience}</h3>
                            </div>
                            <div className="space-y-8">
                              {cvData.experience.map((exp, index) => (
                                <div key={exp.id || `exp-modern-${index}`} className="grid grid-cols-[120px_1fr] gap-6">
                                  <div className="text-[11px] font-bold text-gray-400 pt-1">
                                    {exp.startDate} — {exp.endDate || 'Present'}
                                  </div>
                                  <div>
                                    <h4 className="font-bold text-gray-900 text-base leading-tight mb-1">{exp.title}</h4>
                                    <div className="text-sm font-bold mb-3" style={{ color: themeColor }}>{exp.company}</div>
                                    {renderHTML(exp.description, "text-gray-600 text-xs leading-relaxed")}
                                  </div>
                                </div>
                              ))}
                            </div>
                          </section>
                        </SectionWrapper>
                      );
                    }
                    if (sectionId === 'education') {
                      return (
                        <SectionWrapper key="modern-education" column="right" id="education">
                          <section>
                            <div className="flex items-center gap-3 mb-6">
                              <div className="w-1 h-6" style={{ backgroundColor: themeColor }}></div>
                              <h3 className="font-black text-gray-900 uppercase tracking-widest text-sm">{t.education}</h3>
                            </div>
                            <div className="space-y-6">
                              {cvData.education.map((edu, index) => (
                                <div key={edu.id || `edu-modern-${index}`} className="grid grid-cols-[120px_1fr] gap-6">
                                  <div className="text-[11px] font-bold text-gray-400 pt-1">
                                    {edu.startDate} — {edu.endDate || 'Present'}
                                  </div>
                                  <div>
                                    <h4 className="font-bold text-gray-900 text-sm mb-1">{edu.school}</h4>
                                    <div className="text-xs font-bold mb-2" style={{ color: themeColor }}>{edu.degree}</div>
                                    {renderHTML(edu.description, "text-gray-600 text-[11px] leading-relaxed italic")}
                                  </div>
                                </div>
                              ))}
                            </div>
                          </section>
                        </SectionWrapper>
                      );
                    }
                    return null;
                  })}
                </Reorder.Group>
              </div>
            </div>
          )}

          {template === 'professional' && (
            <div className="relative z-10 flex w-full flex-1 h-full overflow-hidden">
              {/* Sidebar (Left) - Dark */}
              <div className="w-[35%] bg-[#1a2b4b] text-white flex flex-col gap-8 py-12 px-8">
                {/* Photo */}
                {photoUrl && (
                  <div className="flex justify-center mb-2" style={{ transform: `translate(${photoPosition.x}px, ${photoPosition.y}px)` }}>
                    <img 
                      src={photoUrl} 
                      alt="Profile" 
                      className={`w-32 h-32 object-cover border-4 border-white/20 shadow-lg ${photoShape === 'circle' ? 'rounded-full' : 'rounded-lg'}`}
                      referrerPolicy="no-referrer"
                    />
                  </div>
                )}

                {/* About Me */}
                <section>
                  <h3 className="text-sm font-bold uppercase tracking-widest mb-4 border-b border-white/20 pb-1">{t.summary}</h3>
                  {renderHTML(cvData.summary, "text-[11px] text-white/80 leading-relaxed text-justify")}
                </section>

                {/* Skills */}
                <section>
                  <h3 className="text-sm font-bold uppercase tracking-widest mb-4 border-b border-white/20 pb-1">{t.skills}</h3>
                  <div className="space-y-2">
                    {cvData.skills.map((skill, index) => (
                      <div key={skill.id || `skill-prof-${index}`} className="flex justify-between text-[10px] font-bold uppercase tracking-wide">
                        <span>{skill.name}</span>
                        <span className="text-white/60">{skill.level}/5</span>
                      </div>
                    ))}
                  </div>
                </section>

                {/* Languages */}
                <section>
                  <h3 className="text-sm font-bold uppercase tracking-widest mb-4 border-b border-white/20 pb-1">{t.languagesSection}</h3>
                  <div className="space-y-2">
                    {cvData.languages.map((langItem, index) => (
                      <div key={langItem.id || `lang-prof-${index}`} className="flex items-center justify-between text-[11px]">
                        <span className="font-bold uppercase tracking-wide">{langItem.name}</span>
                        <span className="text-white/60 italic">
                          {langItem.level === 5 ? 'Native' : langItem.level >= 4 ? 'Fluent' : langItem.level >= 3 ? 'Intermediate' : 'Basic'}
                        </span>
                      </div>
                    ))}
                  </div>
                </section>

                {/* Awards */}
                <section>
                  <h3 className="text-sm font-bold uppercase tracking-widest mb-4 border-b border-white/20 pb-1">{t.awards}</h3>
                  <div className="space-y-3">
                    {cvData.awards.map((award, index) => (
                      <div key={award.id || `award-prof-${index}`} className="flex flex-col gap-1">
                        <div className="flex items-start gap-2">
                          <span className="text-[11px] font-bold uppercase tracking-wide leading-tight">{award.title}</span>
                        </div>
                        <div className="flex justify-between text-[10px] text-white/60 italic">
                          <span>{award.issuer}</span>
                          <span>{award.year}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </section>

                {/* Interests */}
                <section>
                  <h3 className="text-sm font-bold uppercase tracking-widest mb-4 border-b border-white/20 pb-1">{t.interests}</h3>
                  <div className="flex flex-wrap gap-2">
                    {cvData.interests.map((interest, index) => (
                      <span key={interest.id || `interest-prof-${index}`} className="text-[10px] bg-white/10 px-2 py-1 rounded uppercase tracking-wider font-bold">
                        {interest.name}
                      </span>
                    ))}
                  </div>
                </section>
              </div>

              {/* Main Content (Right) - White */}
              <div className="w-[65%] bg-white py-12 px-10 flex flex-col gap-10">
                {/* Header */}
                <header>
                  <h1 className="text-5xl font-black text-gray-900 uppercase leading-tight tracking-tighter mb-2" style={{ fontFamily: nameFontStyle }}>
                    {cvData.fullName || t.fullName}
                  </h1>
                  <h2 className="text-xl font-bold uppercase tracking-[0.2em]" style={{ color: themeColor }}>{cvData.jobTitle || t.jobTitle}</h2>
                </header>

                {/* Contact */}
                <section>
                  <div className="flex items-center gap-3 mb-4">
                    <div className="w-1 h-6" style={{ backgroundColor: themeColor }}></div>
                    <h3 className="font-black text-gray-900 uppercase tracking-widest text-sm">{t.contact}</h3>
                  </div>
                  <div className="grid grid-cols-2 gap-4 text-[11px] text-gray-600">
                    {cvData.email && (
                      <div className="flex items-center gap-3">
                        <span className="break-all">{cvData.email}</span>
                      </div>
                    )}
                    {cvData.phone && (
                      <div className="flex items-center gap-3">
                        <span>{cvData.phone}</span>
                      </div>
                    )}
                    {cvData.address && (
                      <div className="flex items-center gap-3">
                        <span>{cvData.address}</span>
                      </div>
                    )}
                    {cvData.website && (
                      <div className="flex items-center gap-3">
                        <span className="break-all">{cvData.website}</span>
                      </div>
                    )}
                  </div>
                </section>

                {/* Experience */}
                <section>
                  <div className="flex items-center gap-3 mb-6">
                    <div className="w-1 h-6" style={{ backgroundColor: themeColor }}></div>
                    <h3 className="font-black text-gray-900 uppercase tracking-widest text-sm">{t.experience}</h3>
                  </div>
                  <div className="space-y-8">
                    {cvData.experience.map((exp, index) => (
                      <div key={exp.id || `exp-prof-${index}`} className="relative pl-6 border-l-2 border-gray-100">
                        <div className="flex justify-between items-start mb-1">
                          <h4 className="font-bold text-gray-900 text-base leading-tight">{exp.title}</h4>
                          <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">{exp.startDate} — {exp.endDate || 'Present'}</span>
                        </div>
                        <div className="text-sm font-bold mb-3" style={{ color: themeColor }}>{exp.company}</div>
                        {renderHTML(exp.description, "text-gray-600 text-xs leading-relaxed")}
                      </div>
                    ))}
                  </div>
                </section>

                {/* Education */}
                <section>
                  <div className="flex items-center gap-3 mb-6">
                    <div className="w-1 h-6" style={{ backgroundColor: themeColor }}></div>
                    <h3 className="font-black text-gray-900 uppercase tracking-widest text-sm">{t.education}</h3>
                  </div>
                  <div className="space-y-6">
                    {cvData.education.map((edu, index) => (
                      <div key={edu.id || `edu-prof-${index}`} className="relative pl-6 border-l-2 border-gray-100">
                        <div className="flex justify-between items-start mb-1">
                          <h4 className="font-bold text-gray-900 text-sm">{edu.school}</h4>
                          <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">{edu.startDate} — {edu.endDate || 'Present'}</span>
                        </div>
                        <div className="text-xs font-bold mb-2" style={{ color: themeColor }}>{edu.degree}</div>
                        {renderHTML(edu.description, "text-gray-600 text-[11px] leading-relaxed italic")}
                      </div>
                    ))}
                  </div>
                </section>
              </div>
            </div>
          )}

          {template === 'minimal' && (
            <div className="relative z-10 flex flex-col w-full flex-1 h-full overflow-hidden bg-white p-16">
              {/* Header */}
              <header className="text-center mb-12 flex flex-col items-center">
                {photoUrl && (
                  <img 
                    src={photoUrl} 
                    alt="Profile" 
                    className={`w-28 h-28 object-cover mb-6 ${photoShape === 'circle' ? 'rounded-full' : 'rounded-lg'} shadow-sm`}
                    style={{ transform: `translate(${photoPosition.x}px, ${photoPosition.y}px)` }}
                    referrerPolicy="no-referrer"
                  />
                )}
                <h1 className="text-4xl font-light tracking-[0.3em] text-gray-900 uppercase mb-4" style={{ fontFamily: nameFontStyle }}>
                  {cvData.fullName || t.fullName}
                </h1>
                <h2 className="text-sm font-medium tracking-[0.5em] text-gray-500 uppercase mb-6">{cvData.jobTitle || t.jobTitle}</h2>
                <div className="flex flex-wrap justify-center gap-x-8 gap-y-2 text-[10px] text-gray-400 uppercase tracking-widest border-t border-b border-gray-100 py-4">
                  {cvData.email && <span>{cvData.email}</span>}
                  {cvData.phone && <span>{cvData.phone}</span>}
                  {cvData.address && <span>{cvData.address}</span>}
                  {cvData.website && <span>{cvData.website}</span>}
                </div>
              </header>

              <div className="flex flex-col gap-12 max-w-3xl mx-auto w-full">
                {/* Summary */}
                <section>
                  <h3 className="text-xs font-bold uppercase tracking-[0.3em] text-gray-900 mb-6 flex items-center gap-4">
                    {t.summary}
                    <div className="flex-1 h-px bg-gray-100"></div>
                  </h3>
                  {renderHTML(cvData.summary, "text-xs text-gray-600 leading-relaxed text-justify")}
                </section>

                {/* Experience */}
                <section>
                  <h3 className="text-xs font-bold uppercase tracking-[0.3em] text-gray-900 mb-8 flex items-center gap-4">
                    {t.experience}
                    <div className="flex-1 h-px bg-gray-100"></div>
                  </h3>
                  <div className="space-y-10">
                    {cvData.experience.map((exp, index) => (
                      <div key={exp.id || `exp-min-${index}`} className="group">
                        <div className="flex justify-between items-baseline mb-2">
                          <h4 className="font-bold text-gray-900 text-sm tracking-tight">{exp.title}</h4>
                          <span className="text-[10px] text-gray-400 font-medium">{exp.startDate} — {exp.endDate || 'Present'}</span>
                        </div>
                        <div className="text-xs font-medium mb-3" style={{ color: themeColor }}>{exp.company}</div>
                        {renderHTML(exp.description, "text-xs text-gray-500 leading-relaxed")}
                      </div>
                    ))}
                  </div>
                </section>

                {/* Education & Skills Grid */}
                <div className="grid grid-cols-2 gap-16">
                  <section>
                    <h3 className="text-xs font-bold uppercase tracking-[0.3em] text-gray-900 mb-6 flex items-center gap-4">
                      {t.education}
                      <div className="flex-1 h-px bg-gray-100"></div>
                    </h3>
                    <div className="space-y-6">
                      {cvData.education.map((edu, index) => (
                        <div key={edu.id || `edu-min-${index}`}>
                          <h4 className="font-bold text-gray-900 text-xs mb-1">{edu.school}</h4>
                          <div className="text-[10px] font-medium text-gray-500 mb-1">{edu.degree}</div>
                          <div className="text-[9px] text-gray-400">{edu.startDate} — {edu.endDate || 'Present'}</div>
                        </div>
                      ))}
                    </div>
                  </section>

                  <section>
                    <h3 className="text-xs font-bold uppercase tracking-[0.3em] text-gray-900 mb-6 flex items-center gap-4">
                      {t.skills}
                      <div className="flex-1 h-px bg-gray-100"></div>
                    </h3>
                    <div className="flex flex-wrap gap-2">
                      {cvData.skills.map((skill, index) => (
                        <span key={skill.id || `skill-min-${index}`} className="text-[10px] text-gray-600 border border-gray-200 px-2 py-1 rounded-sm">
                          {skill.name}
                        </span>
                      ))}
                    </div>
                  </section>
                </div>
              </div>
            </div>
          )}

          {template === 'creative' && (
            <div className="relative z-10 flex flex-col w-full flex-1 h-full overflow-hidden bg-white">
              {/* Top Banner */}
              <div className="h-48 w-full relative overflow-hidden" style={{ backgroundColor: themeColor }}>
                <div className="absolute inset-0 opacity-20">
                  <div className="absolute top-0 left-0 w-64 h-64 rounded-full bg-white -translate-x-1/2 -translate-y-1/2"></div>
                  <div className="absolute bottom-0 right-0 w-96 h-96 rounded-full bg-black translate-x-1/3 translate-y-1/3"></div>
                </div>
                <div className="absolute bottom-0 left-0 w-full p-12 flex items-end justify-between">
                  <div className="text-white">
                    <h1 className="text-5xl font-black uppercase tracking-tighter leading-none mb-2" style={{ fontFamily: nameFontStyle }}>
                      {cvData.fullName || t.fullName}
                    </h1>
                    <h2 className="text-lg font-bold opacity-90 tracking-widest uppercase">{cvData.jobTitle || t.jobTitle}</h2>
                  </div>
                  {photoUrl && (
                    <div className={`w-32 h-32 border-4 border-white shadow-xl overflow-hidden bg-white mb-[-64px] ${photoShape === 'circle' ? 'rounded-full' : 'rounded-2xl'}`} style={{ transform: `translate(${photoPosition.x}px, ${photoPosition.y}px)` }}>
                      <img src={photoUrl} alt="Profile" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                    </div>
                  )}
                </div>
              </div>

              <div className="flex-1 flex gap-12 p-12 pt-20">
                {/* Main Content */}
                <div className="flex-[2] flex flex-col gap-10">
                  <section>
                    <div className="flex items-center gap-4 mb-6">
                      <h3 className="text-xl font-black uppercase italic tracking-tighter" style={{ color: themeColor }}>{t.experience}</h3>
                      <div className="flex-1 h-1 bg-gray-100"></div>
                    </div>
                    <div className="space-y-8">
                      {cvData.experience.map((exp, index) => (
                        <div key={exp.id || `exp-crea-${index}`} className="relative pl-6">
                          <div className="absolute left-0 top-1.5 w-2 h-2 rounded-full" style={{ backgroundColor: themeColor }}></div>
                          <div className="flex justify-between items-baseline mb-1">
                            <h4 className="font-bold text-gray-900 text-base">{exp.title}</h4>
                            <span className="text-[10px] font-bold text-gray-400">{exp.startDate} — {exp.endDate || 'Present'}</span>
                          </div>
                          <div className="text-sm font-bold mb-3 opacity-70">{exp.company}</div>
                          {renderHTML(exp.description, "text-gray-600 text-xs leading-relaxed")}
                        </div>
                      ))}
                    </div>
                  </section>

                  <section>
                    <div className="flex items-center gap-4 mb-6">
                      <h3 className="text-xl font-black uppercase italic tracking-tighter" style={{ color: themeColor }}>{t.education}</h3>
                      <div className="flex-1 h-1 bg-gray-100"></div>
                    </div>
                    <div className="grid grid-cols-2 gap-8">
                      {cvData.education.map((edu, index) => (
                        <div key={edu.id || `edu-crea-${index}`}>
                          <h4 className="font-bold text-gray-900 text-sm mb-1">{edu.school}</h4>
                          <div className="text-xs font-bold opacity-70 mb-1">{edu.degree}</div>
                          <div className="text-[10px] text-gray-400">{edu.startDate} — {edu.endDate || 'Present'}</div>
                        </div>
                      ))}
                    </div>
                  </section>
                </div>

                {/* Sidebar */}
                <div className="flex-1 flex flex-col gap-10">
                  <section className="bg-gray-50 p-6 rounded-2xl">
                    <h3 className="text-sm font-black uppercase tracking-widest mb-4 border-b-2 border-gray-200 pb-2">{t.contact}</h3>
                    <div className="space-y-3 text-xs text-gray-600">
                      {cvData.email && <div className="flex flex-col"><span className="font-bold text-[10px] uppercase opacity-50">Email</span>{cvData.email}</div>}
                      {cvData.phone && <div className="flex flex-col"><span className="font-bold text-[10px] uppercase opacity-50">Phone</span>{cvData.phone}</div>}
                      {cvData.address && <div className="flex flex-col"><span className="font-bold text-[10px] uppercase opacity-50">Address</span>{cvData.address}</div>}
                    </div>
                  </section>

                  <section>
                    <h3 className="text-sm font-black uppercase tracking-widest mb-6" style={{ color: themeColor }}>{t.skills}</h3>
                    <div className="space-y-4">
                      {cvData.skills.map((skill, index) => (
                        <div key={skill.id || `skill-crea-${index}`} className="space-y-1.5">
                          <div className="flex justify-between text-[10px] font-bold uppercase">
                            <span>{skill.name}</span>
                            <span>{skill.level}/5</span>
                          </div>
                          <div className="h-1.5 w-full bg-gray-100 rounded-full overflow-hidden">
                            <div className="h-full rounded-full" style={{ width: `${(skill.level / 5) * 100}%`, backgroundColor: themeColor }}></div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </section>

                  <section>
                    <h3 className="text-sm font-black uppercase tracking-widest mb-4">{t.languagesSection}</h3>
                    <div className="flex flex-wrap gap-2">
                      {cvData.languages.map((lang, index) => (
                        <span key={lang.id || `lang-crea-${index}`} className="text-[10px] font-bold bg-gray-100 px-3 py-1.5 rounded-full text-gray-600">
                          {lang.name}
                        </span>
                      ))}
                    </div>
                  </section>
                </div>
              </div>
            </div>
          )}

          {template === 'sidebar-dark' && (
            <div className="relative z-10 flex w-full flex-1 h-full overflow-hidden bg-white">
              {/* Sidebar */}
              <div className="w-[30%] bg-[#1e1e1e] text-white flex flex-col p-8 gap-10">
                <div className="flex flex-col items-center gap-6">
                  {photoUrl ? (
                    <div className={`w-32 h-32 border-4 border-white/20 overflow-hidden bg-gray-800 ${photoShape === 'circle' ? 'rounded-full' : 'rounded-lg'}`} style={{ transform: `translate(${photoPosition.x}px, ${photoPosition.y}px)` }}>
                      <img src={photoUrl} alt="Profile" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                    </div>
                  ) : (
                    <div className={`w-32 h-32 bg-gray-700 flex items-center justify-center border-4 border-white/20 ${photoShape === 'circle' ? 'rounded-full' : 'rounded-lg'}`} style={{ transform: `translate(${photoPosition.x}px, ${photoPosition.y}px)` }}>
                      <User size={64} className="text-gray-500" />
                    </div>
                  )}
                </div>

                <section>
                  <h3 className="text-sm font-black uppercase tracking-widest mb-6 border-b border-white/10 pb-2 flex items-center gap-2">
                    <div className="w-2 h-2 rounded-full bg-white" style={{ backgroundColor: themeColor }}></div>
                    {t.contact}
                  </h3>
                  <div className="space-y-4 text-[11px] opacity-90">
                    {cvData.email && (
                      <div className="flex items-center gap-3">
                        <Mail size={14} style={{ color: themeColor }} />
                        <span className="break-all">{cvData.email}</span>
                      </div>
                    )}
                    {cvData.phone && (
                      <div className="flex items-center gap-3">
                        <Phone size={14} style={{ color: themeColor }} />
                        <span>{cvData.phone}</span>
                      </div>
                    )}
                    {cvData.address && (
                      <div className="flex items-center gap-3">
                        <MapPin size={14} style={{ color: themeColor }} />
                        <span>{cvData.address}</span>
                      </div>
                    )}
                    {cvData.website && (
                      <div className="flex items-center gap-3">
                        <Globe size={14} style={{ color: themeColor }} />
                        <span className="break-all">{cvData.website}</span>
                      </div>
                    )}
                  </div>
                </section>

                <section>
                  <h3 className="text-sm font-black uppercase tracking-widest mb-6 border-b border-white/10 pb-2 flex items-center gap-2">
                    <div className="w-2 h-2 rounded-full bg-white" style={{ backgroundColor: themeColor }}></div>
                    {t.skills}
                  </h3>
                  <div className="space-y-4">
                    {cvData.skills.map((skill, index) => (
                      <div key={skill.id || `skill-sd-${index}`} className="space-y-1.5">
                        <div className="flex justify-between text-[10px] font-bold uppercase opacity-80">
                          <span>{skill.name}</span>
                        </div>
                        <div className="h-1 w-full bg-white/10 rounded-full overflow-hidden">
                          <div className="h-full rounded-full" style={{ width: `${(skill.level / 5) * 100}%`, backgroundColor: themeColor }}></div>
                        </div>
                      </div>
                    ))}
                  </div>
                </section>

                <section>
                  <h3 className="text-sm font-black uppercase tracking-widest mb-6 border-b border-white/10 pb-2 flex items-center gap-2">
                    <div className="w-2 h-2 rounded-full bg-white" style={{ backgroundColor: themeColor }}></div>
                    {t.languagesSection}
                  </h3>
                  <div className="space-y-2">
                    {cvData.languages.map((lang, index) => (
                      <div key={lang.id || `lang-sd-${index}`} className="flex justify-between text-[11px]">
                        <span className="opacity-90">{lang.name}</span>
                        <span className="font-bold" style={{ color: themeColor }}>{lang.level}/5</span>
                      </div>
                    ))}
                  </div>
                </section>
              </div>

              {/* Main Content */}
              <div className="flex-1 flex flex-col bg-white">
                <header className="p-12 pb-8">
                  <div className="mb-4">
                    <h1 className="text-5xl font-black text-gray-900 uppercase tracking-tighter leading-none" style={{ fontFamily: nameFontStyle }}>
                      {cvData.fullName || t.fullName}
                    </h1>
                    <div className="h-2 w-24 mt-4" style={{ backgroundColor: themeColor }}></div>
                  </div>
                  <h2 className="text-xl font-bold text-gray-500 uppercase tracking-widest">{cvData.jobTitle || t.jobTitle}</h2>
                </header>

                <div className="flex-1 overflow-hidden p-12 pt-0 flex flex-col gap-10">
                  <section>
                    <h3 className="text-lg font-black uppercase tracking-tighter mb-4 flex items-center gap-3">
                      <span className="w-8 h-8 rounded-lg flex items-center justify-center text-white" style={{ backgroundColor: themeColor }}>
                        <User size={18} />
                      </span>
                      {t.summary}
                    </h3>
                    {renderHTML(cvData.summary, "text-sm text-gray-600 leading-relaxed")}
                  </section>

                  <section>
                    <h3 className="text-lg font-black uppercase tracking-tighter mb-6 flex items-center gap-3">
                      <span className="w-8 h-8 rounded-lg flex items-center justify-center text-white" style={{ backgroundColor: themeColor }}>
                        <Briefcase size={18} />
                      </span>
                      {t.experience}
                    </h3>
                    <div className="space-y-8">
                      {cvData.experience.map((exp, index) => (
                        <div key={exp.id || `exp-sd-${index}`} className="relative pl-4 border-l-2 border-gray-100">
                          <div className="absolute -left-[5px] top-1.5 w-2 h-2 rounded-full bg-gray-300"></div>
                          <div className="flex justify-between items-baseline mb-1">
                            <h4 className="font-bold text-gray-900 text-base">{exp.title}</h4>
                            <span className="text-[10px] font-bold text-gray-400 uppercase">{exp.startDate} — {exp.endDate || 'Present'}</span>
                          </div>
                          <div className="text-sm font-bold mb-3" style={{ color: themeColor }}>{exp.company}</div>
                          {renderHTML(exp.description, "text-gray-600 text-xs leading-relaxed")}
                        </div>
                      ))}
                    </div>
                  </section>

                  <section>
                    <h3 className="text-lg font-black uppercase tracking-tighter mb-6 flex items-center gap-3">
                      <span className="w-8 h-8 rounded-lg flex items-center justify-center text-white" style={{ backgroundColor: themeColor }}>
                        <GraduationCap size={18} />
                      </span>
                      {t.education}
                    </h3>
                    <div className="grid grid-cols-2 gap-8">
                      {cvData.education.map((edu, index) => (
                        <div key={edu.id || `edu-sd-${index}`}>
                          <h4 className="font-bold text-gray-900 text-sm mb-1">{edu.school}</h4>
                          <div className="text-xs font-bold opacity-70 mb-1">{edu.degree}</div>
                          <div className="text-[10px] text-gray-400">{edu.startDate} — {edu.endDate || 'Present'}</div>
                        </div>
                      ))}
                    </div>
                  </section>
                </div>
              </div>
            </div>
          )}

          {template === 'ribbon' && (
            <div className="relative z-10 flex w-full flex-1 h-full overflow-hidden bg-white">
              {/* Vertical Line */}
              <div className="absolute left-[35%] top-0 bottom-0 w-px bg-gray-200 z-0"></div>

              {/* Left Column (Sidebar) */}
              <div className="w-[35%] flex flex-col p-10 gap-12 z-10">
                <div className="flex flex-col items-center gap-6">
                  {photoUrl && (
                    <div className={`w-40 h-40 border-8 border-gray-50 overflow-hidden shadow-lg ${photoShape === 'circle' ? 'rounded-full' : 'rounded-lg'}`} style={{ transform: `translate(${photoPosition.x}px, ${photoPosition.y}px)` }}>
                      <img src={photoUrl} alt="Profile" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                    </div>
                  )}
                </div>

                <section>
                  <div className="relative mb-6">
                    <div className="absolute -left-10 right-0 h-10 bg-gray-800 flex items-center pl-10 text-white font-black uppercase tracking-widest text-xs rounded-r-full shadow-md">
                      {t.contact}
                    </div>
                    <div className="h-10"></div>
                  </div>
                  <div className="space-y-4 text-xs text-gray-600 pl-2">
                    {cvData.email && <div className="flex flex-col"><span className="font-bold text-[10px] uppercase opacity-50">Email</span>{cvData.email}</div>}
                    {cvData.phone && <div className="flex flex-col"><span className="font-bold text-[10px] uppercase opacity-50">Phone</span>{cvData.phone}</div>}
                    {cvData.address && <div className="flex flex-col"><span className="font-bold text-[10px] uppercase opacity-50">Address</span>{cvData.address}</div>}
                  </div>
                </section>

                <section>
                  <div className="relative mb-6">
                    <div className="absolute -left-10 right-0 h-10 bg-gray-800 flex items-center pl-10 text-white font-black uppercase tracking-widest text-xs rounded-r-full shadow-md">
                      {t.skills}
                    </div>
                    <div className="h-10"></div>
                  </div>
                  <div className="space-y-4 pl-2">
                    {cvData.skills.map((skill, index) => (
                      <div key={skill.id || `skill-rib-${index}`} className="space-y-1.5">
                        <div className="flex justify-between text-[10px] font-bold uppercase">
                          <span>{skill.name}</span>
                        </div>
                        <div className="h-1.5 w-full bg-gray-100 rounded-full overflow-hidden">
                          <div className="h-full rounded-full" style={{ width: `${(skill.level / 5) * 100}%`, backgroundColor: themeColor }}></div>
                        </div>
                      </div>
                    ))}
                  </div>
                </section>

                <section>
                  <div className="relative mb-6">
                    <div className="absolute -left-10 right-0 h-10 bg-gray-800 flex items-center pl-10 text-white font-black uppercase tracking-widest text-xs rounded-r-full shadow-md">
                      {t.languagesSection}
                    </div>
                    <div className="h-10"></div>
                  </div>
                  <div className="flex flex-wrap gap-2 pl-2">
                    {cvData.languages.map((lang, index) => (
                      <span key={lang.id || `lang-rib-${index}`} className="text-[10px] font-bold border-2 border-gray-100 px-3 py-1 rounded-lg text-gray-600">
                        {lang.name}
                      </span>
                    ))}
                  </div>
                </section>
              </div>

              {/* Right Column (Main) */}
              <div className="flex-1 flex flex-col p-12 z-10">
                <header className="mb-16">
                  <h1 className="text-6xl font-black text-gray-900 uppercase tracking-tighter leading-none mb-4" style={{ fontFamily: nameFontStyle }}>
                    {cvData.fullName || t.fullName}
                  </h1>
                  <h2 className="text-xl font-bold tracking-[0.3em] uppercase" style={{ color: themeColor }}>{cvData.jobTitle || t.jobTitle}</h2>
                </header>

                <div className="flex-1 flex flex-col gap-12">
                  <section>
                    <div className="flex items-center gap-4 mb-6">
                      <h3 className="text-sm font-black uppercase tracking-widest text-gray-400">{t.experience}</h3>
                      <div className="flex-1 h-px bg-gray-100"></div>
                    </div>
                    <div className="space-y-10">
                      {cvData.experience.map((exp, index) => (
                        <div key={exp.id || `exp-rib-${index}`} className="relative">
                          <div className="absolute -left-[calc(15%+48px)] top-1.5 w-4 h-4 rounded-full border-4 border-white shadow-sm" style={{ backgroundColor: themeColor }}></div>
                          <div className="flex justify-between items-baseline mb-1">
                            <h4 className="font-bold text-gray-900 text-lg">{exp.title}</h4>
                            <span className="text-[10px] font-black text-gray-300 uppercase tracking-widest">{exp.startDate} — {exp.endDate || 'Present'}</span>
                          </div>
                          <div className="text-sm font-bold mb-4" style={{ color: themeColor }}>{exp.company}</div>
                          {renderHTML(exp.description, "text-gray-600 text-xs leading-relaxed")}
                        </div>
                      ))}
                    </div>
                  </section>

                  <section>
                    <div className="flex items-center gap-4 mb-6">
                      <h3 className="text-sm font-black uppercase tracking-widest text-gray-400">{t.education}</h3>
                      <div className="flex-1 h-px bg-gray-100"></div>
                    </div>
                    <div className="space-y-8">
                      {cvData.education.map((edu, index) => (
                        <div key={edu.id || `edu-rib-${index}`} className="relative">
                          <div className="absolute -left-[calc(15%+48px)] top-1.5 w-4 h-4 rounded-full border-4 border-white shadow-sm" style={{ backgroundColor: themeColor }}></div>
                          <h4 className="font-bold text-gray-900 text-base mb-1">{edu.school}</h4>
                          <div className="text-xs font-bold opacity-70 mb-1">{edu.degree}</div>
                          <div className="text-[10px] text-gray-400">{edu.startDate} — {edu.endDate || 'Present'}</div>
                        </div>
                      ))}
                    </div>
                  </section>
                </div>
              </div>
            </div>
          )}

          {template === 'modern-right' && (
            <div className="relative z-10 flex w-full flex-1 h-full overflow-hidden bg-white">
              <div className="flex-1 flex flex-col overflow-hidden">
                {/* Header */}
                <header className="p-12 pb-6 flex items-center gap-8">
                  {photoUrl && (
                    <div className={`w-32 h-32 border-4 overflow-hidden bg-gray-100 shrink-0 ${photoShape === 'circle' ? 'rounded-full' : 'rounded-lg'}`} style={{ borderColor: themeColor, transform: `translate(${photoPosition.x}px, ${photoPosition.y}px)` }}>
                      <img src={photoUrl} alt="Profile" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                    </div>
                  )}
                  <div>
                    <h1 className="text-5xl font-black text-gray-900 uppercase tracking-tighter leading-none mb-2" style={{ fontFamily: nameFontStyle }}>
                      {cvData.fullName || t.fullName}
                    </h1>
                    <h2 className="text-xl font-bold uppercase tracking-[0.2em]" style={{ color: themeColor }}>{cvData.jobTitle || t.jobTitle}</h2>
                  </div>
                </header>

                <div className="flex-1 overflow-hidden p-12 pt-0 flex flex-col gap-10">
                  <section>
                    <h3 className="text-lg font-black uppercase tracking-widest mb-4 border-b-4 pb-2" style={{ borderColor: themeColor }}>{t.summary}</h3>
                    {renderHTML(cvData.summary, "text-sm text-gray-600 leading-relaxed")}
                  </section>

                  <section>
                    <h3 className="text-lg font-black uppercase tracking-widest mb-6 border-b-4 pb-2" style={{ borderColor: themeColor }}>{t.experience}</h3>
                    <div className="space-y-8">
                      {cvData.experience.map((exp, index) => (
                        <div key={exp.id || `exp-mr-${index}`}>
                          <div className="flex justify-between items-baseline mb-1">
                            <h4 className="font-bold text-gray-900 text-base">{exp.title}</h4>
                            <span className="text-[10px] font-bold text-gray-400 uppercase">{exp.startDate} — {exp.endDate || 'Present'}</span>
                          </div>
                          <div className="text-sm font-bold mb-3" style={{ color: themeColor }}>{exp.company}</div>
                          {renderHTML(exp.description, "text-gray-600 text-xs leading-relaxed")}
                        </div>
                      ))}
                    </div>
                  </section>

                  <section>
                    <h3 className="text-lg font-black uppercase tracking-widest mb-6 border-b-4 pb-2" style={{ borderColor: themeColor }}>{t.education}</h3>
                    <div className="space-y-6">
                      {cvData.education.map((edu, index) => (
                        <div key={edu.id || `edu-mr-${index}`}>
                          <div className="flex justify-between items-baseline mb-1">
                            <h4 className="font-bold text-gray-900 text-sm">{edu.school}</h4>
                            <span className="text-[10px] font-bold text-gray-400 uppercase">{edu.startDate} — {edu.endDate || 'Present'}</span>
                          </div>
                          <div className="text-xs font-bold mb-1 opacity-70">{edu.degree}</div>
                        </div>
                      ))}
                    </div>
                  </section>
                </div>
              </div>

              {/* Sidebar (Right) */}
              <div className="w-[30%] bg-[#1a1a1a] text-white flex flex-col p-8 gap-10">
                <section>
                  <h3 className="text-sm font-black uppercase tracking-widest mb-6 flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full" style={{ backgroundColor: themeColor }}></span>
                    {t.contact}
                  </h3>
                  <div className="space-y-4 text-[11px] opacity-90">
                    {cvData.email && (
                      <div className="flex flex-col gap-1">
                        <span className="font-bold uppercase text-[9px] opacity-50" style={{ color: themeColor }}>Email</span>
                        <span className="break-all">{cvData.email}</span>
                      </div>
                    )}
                    {cvData.phone && (
                      <div className="flex flex-col gap-1">
                        <span className="font-bold uppercase text-[9px] opacity-50" style={{ color: themeColor }}>Phone</span>
                        <span>{cvData.phone}</span>
                      </div>
                    )}
                    {cvData.address && (
                      <div className="flex flex-col gap-1">
                        <span className="font-bold uppercase text-[9px] opacity-50" style={{ color: themeColor }}>Address</span>
                        <span>{cvData.address}</span>
                      </div>
                    )}
                  </div>
                </section>

                <section>
                  <h3 className="text-sm font-black uppercase tracking-widest mb-6 flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full" style={{ backgroundColor: themeColor }}></span>
                    {t.skills}
                  </h3>
                  <div className="space-y-4">
                    {cvData.skills.map((skill, index) => (
                      <div key={skill.id || `skill-mr-${index}`} className="space-y-1.5">
                        <div className="flex justify-between text-[10px] font-bold uppercase opacity-80">
                          <span>{skill.name}</span>
                        </div>
                        <div className="h-1 w-full bg-white/10 rounded-full overflow-hidden">
                          <div className="h-full rounded-full" style={{ width: `${(skill.level / 5) * 100}%`, backgroundColor: themeColor }}></div>
                        </div>
                      </div>
                    ))}
                  </div>
                </section>

                <section>
                  <h3 className="text-sm font-black uppercase tracking-widest mb-6 flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full" style={{ backgroundColor: themeColor }}></span>
                    {t.languagesSection}
                  </h3>
                  <div className="space-y-3">
                    {cvData.languages.map((lang, index) => (
                      <div key={lang.id || `lang-mr-${index}`} className="flex flex-col gap-1">
                        <span className="text-[11px] opacity-90">{lang.name}</span>
                        <div className="flex gap-1">
                          {[1, 2, 3, 4, 5].map((i) => (
                            <div key={i} className={`w-2 h-2 rounded-full ${i <= lang.level ? '' : 'bg-white/10'}`} style={{ backgroundColor: i <= lang.level ? themeColor : undefined }}></div>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              </div>
            </div>
          )}

          {template === 'elegant-header' && (
            <div className="relative z-10 flex flex-col w-full h-full bg-white overflow-hidden">
              {/* Header */}
              <header className="p-12 bg-gray-50 border-b flex items-center gap-10">
                {photoUrl && (
                  <div className={`w-40 h-40 overflow-hidden shadow-lg shrink-0 ${photoShape === 'circle' ? 'rounded-full' : 'rounded-2xl'}`} style={{ transform: `translate(${photoPosition.x}px, ${photoPosition.y}px)` }}>
                    <img src={photoUrl} alt="Profile" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                  </div>
                )}
                <div className="flex-1">
                  <h1 className="text-5xl font-black text-gray-900 mb-2 tracking-tight" style={{ fontFamily: nameFontStyle }}>
                    {cvData.fullName || t.fullName}
                  </h1>
                  <h2 className="text-2xl font-medium text-gray-600 mb-6">{cvData.jobTitle || t.jobTitle}</h2>
                  
                  <div className="grid grid-cols-2 gap-y-2 gap-x-6 text-sm text-gray-500">
                    {cvData.email && (
                      <div className="flex items-center gap-2">
                        <Mail size={14} style={{ color: themeColor }} />
                        <span>{cvData.email}</span>
                      </div>
                    )}
                    {cvData.phone && (
                      <div className="flex items-center gap-2">
                        <Phone size={14} style={{ color: themeColor }} />
                        <span>{cvData.phone}</span>
                      </div>
                    )}
                    {cvData.address && (
                      <div className="flex items-center gap-2">
                        <MapPin size={14} style={{ color: themeColor }} />
                        <span>{cvData.address}</span>
                      </div>
                    )}
                  </div>
                </div>
              </header>

              {/* Content */}
              <div className="flex-1 p-12 grid grid-cols-3 gap-12 overflow-hidden">
                <div className="col-span-2 flex flex-col gap-10">
                  <section>
                    <div className="flex items-center gap-3 mb-6">
                      <div className="p-2 rounded-lg text-white" style={{ backgroundColor: themeColor }}>
                        <User size={20} />
                      </div>
                      <h3 className="text-xl font-bold text-gray-900 uppercase tracking-wider">{t.summary}</h3>
                    </div>
                    {renderHTML(cvData.summary, "text-sm text-gray-600 leading-relaxed")}
                  </section>

                  <section>
                    <div className="flex items-center gap-3 mb-8">
                      <div className="p-2 rounded-lg text-white" style={{ backgroundColor: themeColor }}>
                        <Briefcase size={20} />
                      </div>
                      <h3 className="text-xl font-bold text-gray-900 uppercase tracking-wider">{t.experience}</h3>
                    </div>
                    <div className="space-y-10">
                      {cvData.experience.map((exp, index) => (
                        <div key={exp.id || `exp-eh-${index}`} className="relative pl-6 border-l-2" style={{ borderColor: `${themeColor}40` }}>
                          <div className="absolute -left-[9px] top-0 w-4 h-4 rounded-full border-2 bg-white" style={{ borderColor: themeColor }}></div>
                          <div className="flex justify-between items-baseline mb-2">
                            <h4 className="font-bold text-gray-900 text-lg">{exp.title}</h4>
                            <span className="text-xs font-bold px-2 py-1 rounded bg-gray-100 text-gray-500">{exp.startDate} — {exp.endDate || 'Present'}</span>
                          </div>
                          <div className="text-sm font-bold mb-3" style={{ color: themeColor }}>{exp.company}</div>
                          {renderHTML(exp.description, "text-gray-600 text-xs leading-relaxed")}
                        </div>
                      ))}
                    </div>
                  </section>
                </div>

                <div className="flex flex-col gap-10">
                  <section>
                    <div className="flex items-center gap-3 mb-6">
                      <div className="p-2 rounded-lg text-white" style={{ backgroundColor: themeColor }}>
                        <GraduationCap size={20} />
                      </div>
                      <h3 className="text-lg font-bold text-gray-900 uppercase tracking-wider">{t.education}</h3>
                    </div>
                    <div className="space-y-6">
                      {cvData.education.map((edu, index) => (
                        <div key={edu.id || `edu-eh-${index}`}>
                          <h4 className="font-bold text-gray-900 text-sm">{edu.school}</h4>
                          <div className="text-xs font-medium text-gray-500 mb-1">{edu.degree}</div>
                          <div className="text-[10px] font-bold opacity-60 uppercase">{edu.startDate} — {edu.endDate || 'Present'}</div>
                        </div>
                      ))}
                    </div>
                  </section>

                  <section>
                    <div className="flex items-center gap-3 mb-6">
                      <div className="p-2 rounded-lg text-white" style={{ backgroundColor: themeColor }}>
                        <Award size={20} />
                      </div>
                      <h3 className="text-lg font-bold text-gray-900 uppercase tracking-wider">{t.skills}</h3>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {cvData.skills.map((skill, index) => (
                        <span key={skill.id || `skill-eh-${index}`} className="px-3 py-1.5 bg-gray-100 text-gray-700 text-xs font-bold rounded-full border hover:bg-white transition-colors" style={{ borderColor: `${themeColor}20` }}>
                          {skill.name}
                        </span>
                      ))}
                    </div>
                  </section>

                  <section>
                    <div className="flex items-center gap-3 mb-6">
                      <div className="p-2 rounded-lg text-white" style={{ backgroundColor: themeColor }}>
                        <Languages size={20} />
                      </div>
                      <h3 className="text-lg font-bold text-gray-900 uppercase tracking-wider">{t.languagesSection}</h3>
                    </div>
                    <div className="space-y-4">
                      {cvData.languages.map((lang, index) => (
                        <div key={lang.id || `lang-eh-${index}`} className="flex justify-between items-center">
                          <span className="text-sm text-gray-700 font-medium">{lang.name}</span>
                          <div className="flex gap-1">
                            {[1, 2, 3, 4, 5].map((i) => (
                              <div key={i} className={`w-1.5 h-1.5 rounded-full ${i <= lang.level ? '' : 'bg-gray-200'}`} style={{ backgroundColor: i <= lang.level ? themeColor : undefined }}></div>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  </section>
                </div>
              </div>
            </div>
          )}

          {template === 'timeline-pro' && (
            <div className="relative z-10 flex w-full flex-1 h-full overflow-hidden bg-white">
              {/* Sidebar (Left) */}
              <div className="w-[32%] bg-[#1e293b] text-white flex flex-col overflow-hidden">
                <div className="p-8 flex flex-col items-center gap-6 border-b border-white/10">
                  {photoUrl && (
                    <div className={`w-36 h-36 border-4 border-white/20 overflow-hidden bg-white/5 ${photoShape === 'circle' ? 'rounded-full' : 'rounded-lg'}`} style={{ transform: `translate(${photoPosition.x}px, ${photoPosition.y}px)` }}>
                      <img src={photoUrl} alt="Profile" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                    </div>
                  )}
                  <div className="text-center">
                    <h1 className="text-2xl font-black uppercase tracking-tight mb-1" style={{ fontFamily: nameFontStyle }}>
                      {cvData.fullName || t.fullName}
                    </h1>
                    <h2 className="text-xs font-bold uppercase tracking-[0.2em] opacity-60" style={{ color: themeColor }}>{cvData.jobTitle || t.jobTitle}</h2>
                  </div>
                </div>

                <div className="flex-1 overflow-y-auto p-8 flex flex-col gap-10">
                  <section>
                    <h3 className="text-xs font-black uppercase tracking-[0.2em] mb-6 text-white/40 border-b border-white/10 pb-2">{t.contact}</h3>
                    <div className="space-y-4 text-[11px]">
                      {cvData.email && (
                        <div className="flex items-center gap-3">
                          <div className="w-7 h-7 rounded bg-white/5 flex items-center justify-center shrink-0">
                            <Mail size={12} style={{ color: themeColor }} />
                          </div>
                          <span className="break-all opacity-80">{cvData.email}</span>
                        </div>
                      )}
                      {cvData.phone && (
                        <div className="flex items-center gap-3">
                          <div className="w-7 h-7 rounded bg-white/5 flex items-center justify-center shrink-0">
                            <Phone size={12} style={{ color: themeColor }} />
                          </div>
                          <span className="opacity-80">{cvData.phone}</span>
                        </div>
                      )}
                      {cvData.address && (
                        <div className="flex items-center gap-3">
                          <div className="w-7 h-7 rounded bg-white/5 flex items-center justify-center shrink-0">
                            <MapPin size={12} style={{ color: themeColor }} />
                          </div>
                          <span className="opacity-80">{cvData.address}</span>
                        </div>
                      )}
                    </div>
                  </section>

                  <section>
                    <h3 className="text-xs font-black uppercase tracking-[0.2em] mb-6 text-white/40 border-b border-white/10 pb-2">{t.skills}</h3>
                    <div className="space-y-4">
                      {cvData.skills.map((skill, index) => (
                        <div key={skill.id || `skill-tp-${index}`} className="space-y-2">
                          <div className="flex justify-between text-[10px] font-bold uppercase opacity-80">
                            <span>{skill.name}</span>
                          </div>
                          <div className="h-1 w-full bg-white/5 rounded-full overflow-hidden">
                            <div className="h-full rounded-full" style={{ width: `${(skill.level / 5) * 100}%`, backgroundColor: themeColor }}></div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </section>

                  <section>
                    <h3 className="text-xs font-black uppercase tracking-[0.2em] mb-6 text-white/40 border-b border-white/10 pb-2">{t.languagesSection}</h3>
                    <div className="space-y-3">
                      {cvData.languages.map((lang, index) => (
                        <div key={lang.id || `lang-tp-${index}`} className="flex justify-between items-center">
                          <span className="text-[11px] opacity-80">{lang.name}</span>
                          <span className="text-[9px] font-bold px-2 py-0.5 rounded bg-white/5" style={{ color: themeColor }}>{lang.level}/5</span>
                        </div>
                      ))}
                    </div>
                  </section>
                </div>
              </div>

              {/* Main Content (Right) */}
              <div className="flex-1 flex flex-col p-12 gap-12 overflow-y-auto bg-white">
                <section>
                  <h3 className="text-xl font-black uppercase tracking-widest mb-6 flex items-center gap-4">
                    {t.summary}
                    <div className="flex-1 h-px bg-gray-100"></div>
                  </h3>
                  {renderHTML(cvData.summary, "text-sm text-gray-600 leading-relaxed")}
                </section>

                <section>
                  <h3 className="text-xl font-black uppercase tracking-widest mb-8 flex items-center gap-4">
                    {t.experience}
                    <div className="flex-1 h-px bg-gray-100"></div>
                  </h3>
                  <div className="space-y-0">
                    {cvData.experience.map((exp, index) => (
                      <div key={exp.id || `exp-tp-${index}`} className="relative pl-10 pb-10 last:pb-0">
                        {/* Timeline Line */}
                        <div className="absolute left-[11px] top-2 bottom-0 w-0.5 bg-gray-100"></div>
                        {/* Timeline Dot */}
                        <div className="absolute left-0 top-1.5 w-6 h-6 rounded-full border-4 border-white shadow-sm flex items-center justify-center z-10" style={{ backgroundColor: themeColor }}>
                          <div className="w-1.5 h-1.5 rounded-full bg-white"></div>
                        </div>
                        
                        <div className="flex flex-col gap-1">
                          <div className="flex justify-between items-baseline">
                            <h4 className="font-black text-gray-900 text-lg uppercase tracking-tight">{exp.title}</h4>
                            <span className="text-[10px] font-black text-gray-400 uppercase bg-gray-50 px-2 py-1 rounded">{exp.startDate} — {exp.endDate || 'Present'}</span>
                          </div>
                          <div className="text-sm font-bold mb-4" style={{ color: themeColor }}>{exp.company}</div>
                          {renderHTML(exp.description, "text-gray-600 text-xs leading-relaxed")}
                        </div>
                      </div>
                    ))}
                  </div>
                </section>

                <section>
                  <h3 className="text-xl font-black uppercase tracking-widest mb-8 flex items-center gap-4">
                    {t.education}
                    <div className="flex-1 h-px bg-gray-100"></div>
                  </h3>
                  <div className="space-y-0">
                    {cvData.education.map((edu, index) => (
                      <div key={edu.id || `edu-tp-${index}`} className="relative pl-10 pb-8 last:pb-0">
                        {/* Timeline Line */}
                        <div className="absolute left-[11px] top-2 bottom-0 w-0.5 bg-gray-100"></div>
                        {/* Timeline Dot */}
                        <div className="absolute left-0 top-1.5 w-6 h-6 rounded-full border-4 border-white shadow-sm flex items-center justify-center z-10" style={{ backgroundColor: themeColor }}>
                          <div className="w-1.5 h-1.5 rounded-full bg-white"></div>
                        </div>
                        
                        <div className="flex flex-col gap-1">
                          <div className="flex justify-between items-baseline">
                            <h4 className="font-black text-gray-900 text-base uppercase tracking-tight">{edu.school}</h4>
                            <span className="text-[10px] font-black text-gray-400 uppercase bg-gray-50 px-2 py-1 rounded">{edu.startDate} — {edu.endDate || 'Present'}</span>
                          </div>
                          <div className="text-xs font-bold opacity-60">{edu.degree}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  </div>
  <DonationModal 
    isOpen={showPremiumModal} 
    onClose={() => setShowPremiumModal(false)} 
    onConfirm={() => {
      if (pendingPremiumTemplate) {
        setTemplate(pendingPremiumTemplate);
      }
      setShowPremiumModal(false);
    }} 
  />
</div>
  );
}
